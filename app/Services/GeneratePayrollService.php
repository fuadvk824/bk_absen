<?php

namespace App\Services;

use App\Models\Attendance;
use App\Models\Employee;
use App\Models\Holiday;
use App\Models\Leave;
use App\Models\Overtime;
use App\Models\OvertimeRate;
use App\Models\Payroll;
use App\Models\PayrollItem;
use App\Models\Reimbursement;
use App\Models\Salary;

use Carbon\Carbon;
use Carbon\CarbonPeriod;
use Illuminate\Support\Collection;
use Illuminate\Support\Facades\DB;

class GeneratePayrollService
{
    /**
     * Generate payroll berdasarkan periode dan pilihan karyawan.
     *
     * $employeeIds = null  : semua karyawan
     * $employeeIds = [1,2] : karyawan tertentu
     */
    public function handle(
        Carbon|string $periodStart,
        Carbon|string $periodEnd,
        ?array $employeeIds = null
    ): array {
        $start = Carbon::parse($periodStart)->startOfDay();
        $end = Carbon::parse($periodEnd)->startOfDay();

        if ($start->gt($end)) {
            throw new \InvalidArgumentException(
                'Tanggal awal periode tidak boleh melebihi tanggal akhir.'
            );
        }

        $employees = Employee::query()
            ->whereIn('status', ['magang', 'kontrak'])
            ->when(
                $employeeIds !== null,
                fn ($query) => $query->whereIn('id', $employeeIds)
            )
            ->get();

        $generated = [];
        $skipped = [];

        foreach ($employees as $employee) {
            $result = DB::transaction(function () use (
                $employee,
                $start,
                $end
            ) {
                // Cegah payroll ganda untuk karyawan dan periode yang sama.
                $existingPayroll = Payroll::query()
                    ->where('employee_id', $employee->id)
                    ->whereDate('period_start', $start->toDateString())
                    ->whereDate('period_end', $end->toDateString())
                    ->exists();

                if ($existingPayroll) {
                    return [
                        'status' => 'skipped',
                        'employee' => $employee->name,
                        'reason' => 'Payroll periode ini sudah tersedia.',
                    ];
                }

                $salary = $this->getEmployeeSalary($employee, $end);

                if (!$salary) {
                    return [
                        'status' => 'skipped',
                        'employee' => $employee->name,
                        'reason' => 'Data gaji tidak ditemukan.',
                    ];
                }

                $dailySalary = (float) $salary->daily_salary;
                $bpjs = (float) ($salary->bpjs ?? 0);

                // Ambil data selama periode payroll.
                $attendances = Attendance::query()
                    ->where('employee_id', $employee->id)
                    ->whereBetween('tanggal', [
                        $start->toDateString(),
                        $end->toDateString(),
                    ])
                    ->get()
                    ->keyBy(fn ($item) => Carbon::parse(
                        $item->tanggal
                    )->toDateString());

                $leaves = Leave::query()
                    ->where('employee_id', $employee->id)
                    ->where('status', 'approved')
                    ->whereDate('start_date', '<=', $end->toDateString())
                    ->whereDate('end_date', '>=', $start->toDateString())
                    ->get();

                $holidays = $this->getEmployeeHolidays(
                    $employee,
                    $start,
                    $end
                );

                // Basic salary hanya dari hari kerja yang dihadiri.
                $basicSalary = 0;

                // Addition terpisah.
                $leavePayments = [];
                $holidayPayments = [];

                // Deductions.
                $lateDeduction = 0;
                $earlyDeduction = 0;

                /*
                 * Hitung gaji harian.
                 *
                 * Normal:
                 * - Hadir = basic salary
                 * - Cuti approved tanpa absensi = leave addition
                 *
                 * Holiday 50:
                 * - Hadir = basic salary + bonus 50%
                 * - Tidak hadir = tidak dibayar
                 *
                 * Holiday 100:
                 * - Hadir atau tidak = holiday addition 100%
                 */
                $period = CarbonPeriod::create(
                    $start->copy(),
                    $end->copy()
                );

                foreach ($period as $date) {
                    $dateString = $date->toDateString();

                    $attendance = $attendances->get($dateString);

                    $holiday = $holidays->get($dateString);

                    /*
                     * HOLIDAY TYPE 100
                     *
                     * Dibayar 100% meskipun tidak hadir.
                     * Tidak dimasukkan ke basic salary.
                     */
                    if ($holiday && (string) $holiday->type === '100') {
                        $this->addDailyPayment(
                            $holidayPayments,
                            $holiday,
                            $dailySalary,
                            'Gaji Hari Libur'
                        );

                        continue;
                    }

                    /*
                     * HOLIDAY TYPE 50
                     *
                     * Jika hadir:
                     * - Gaji normal masuk basic salary.
                     * - Bonus 50% masuk holiday addition.
                     *
                     * Jika tidak hadir:
                     * - Tidak mendapatkan pembayaran.
                     */
                    if ($holiday && (string) $holiday->type === '50') {
                        if ($attendance) {
                            $basicSalary += $dailySalary;

                            $this->addDailyPayment(
                                $holidayPayments,
                                $holiday,
                                $dailySalary * 0.5,
                                'Bonus Hari Libur'
                            );
                        }

                        // Cuti tidak dibayarkan pada holiday tipe 50.
                        continue;
                    }

                    /*
                     * HARI KERJA NORMAL
                     *
                     * Jika hadir, masuk basic salary.
                     */
                    if ($attendance) {
                        $basicSalary += $dailySalary;
                        continue;
                    }

                    /*
                     * Jika tidak hadir tetapi ada cuti approved,
                     * pembayaran dibuat sebagai payroll_item addition.
                     */
                    $approvedLeave = $this->findApprovedLeave(
                        $leaves,
                        $date
                    );

                    if ($approvedLeave) {
                        $leaveId = $approvedLeave->id;

                        if (!isset($leavePayments[$leaveId])) {
                            $leavePayments[$leaveId] = [
                                'leave' => $approvedLeave,
                                'amount' => 0,
                                'dates' => [],
                            ];
                        }

                        $leavePayments[$leaveId]['amount'] += $dailySalary;

                        $leavePayments[$leaveId]['dates'][] = $dateString;
                    }
                }

                /*
                 * Hitung denda keterlambatan dan pulang cepat.
                 */
                foreach ($attendances as $attendance) {
                    $lateAmount = $this->calculateLatePenalty(
                        $attendance
                    );

                    if ($lateAmount > 0) {
                        $lateDeduction += $lateAmount;
                    }

                    $earlyAmount = $this->calculateEarlyPenalty(
                        $attendance,
                        $dailySalary,
                        Carbon::parse($attendance->tanggal)->toDateString()
                    );

                    if ($earlyAmount > 0) {
                        $earlyDeduction += $earlyAmount;
                    }
                }

                /*
                 * Ambil overtime approved yang belum dialokasikan
                 * ke payroll.
                 */
                $overtimes = Overtime::query()
                    ->where('employee_id', $employee->id)
                    ->where('status', 'approved')
                    ->where('is_paid', false)
                    ->whereBetween('date', [
                        $start->toDateString(),
                        $end->toDateString(),
                    ])
                    ->lockForUpdate()
                    ->get();

                $overtimeRates = OvertimeRate::query()
                    ->whereIn(
                        'id',
                        $overtimes->pluck('overtime_rate_id')->unique()
                    )
                    ->get()
                    ->keyBy('id');

                /*
                 * Ambil reimbursement approved yang belum
                 * dialokasikan ke payroll.
                 */
                $reimbursements = Reimbursement::query()
                    ->where('employee_id', $employee->id)
                    ->where('status', 'approved')
                    ->where('is_paid', false)
                    ->whereBetween('date', [
                        $start->toDateString(),
                        $end->toDateString(),
                    ])
                    ->lockForUpdate()
                    ->get();

                /*
                 * Hitung total overtime.
                 */
                $overtimeTotal = 0;
                $overtimeItems = [];

                foreach ($overtimes as $overtime) {
                    $rate = $overtimeRates->get(
                        $overtime->overtime_rate_id
                    );

                    if (!$rate) {
                        continue;
                    }

                    $hours = $this->calculateOvertimeHours($overtime);

                    if ($hours <= 0) {
                        continue;
                    }

                    $amount = $hours * (float) $rate->rate_per_hour;

                    if ($amount <= 0) {
                        continue;
                    }

                    $overtimeTotal += $amount;

                    $overtimeItems[] = [
                        'model' => $overtime,
                        'hours' => $hours,
                        'amount' => $amount,
                        'rate' => (float) $rate->rate_per_hour,
                    ];
                }

                /*
                 * Hitung reimbursement.
                 */
                $reimbursementTotal = (float) $reimbursements->sum(
                    'amount'
                );

                /*
                 * Hitung total addition.
                 */
                $leaveTotal = collect($leavePayments)->sum('amount');

                $holidayTotal = collect($holidayPayments)->sum('amount');

                $totalAdditions =
                    $leaveTotal +
                    $holidayTotal +
                    $overtimeTotal +
                    $reimbursementTotal;

                /*
                 * Hitung total deduction.
                 */
                $totalDeductions =
                    $bpjs +
                    $lateDeduction +
                    $earlyDeduction;

                /*
                 * Jika benar-benar tidak ada komponen payroll,
                 * tidak perlu membuat payroll kosong.
                 */
                if (
                    $basicSalary <= 0 &&
                    $totalAdditions <= 0 &&
                    $totalDeductions <= 0
                ) {
                    return [
                        'status' => 'skipped',
                        'employee' => $employee->name,
                        'reason' => 'Tidak ada data payroll.',
                    ];
                }

                /*
                 * Net salary.
                 */
                $netSalary = $basicSalary
                    + $totalAdditions
                    - $totalDeductions;

                /*
                 * Simpan payroll utama.
                 */
                $payroll = Payroll::create([
                    'employee_id' => $employee->id,
                    'period_start' => $start->toDateString(),
                    'period_end' => $end->toDateString(),

                    'basic_salary' => $basicSalary,
                    'total_additions' => $totalAdditions,
                    'total_deductions' => $totalDeductions,
                    'net_salary' => $netSalary,

                    'is_locked' => 'bayar',
                ]);

                /*
                 * ==========================================
                 * ADDITION: CUTI APPROVED
                 * ==========================================
                 */
                foreach ($leavePayments as $payment) {
                    $dates = implode(', ', $payment['dates']);

                    $this->createPayrollItem(
                        $payroll,
                        $payment['leave'],
                        'Gaji Cuti',
                        'Pembayaran cuti approved tanggal ' . $dates,
                        'addition',
                        $payment['amount']
                    );
                }

                /*
                 * ==========================================
                 * ADDITION: HOLIDAY
                 * ==========================================
                 */
                foreach ($holidayPayments as $payment) {
                    $holiday = $payment['holiday'];

                    $this->createPayrollItem(
                        $payroll,
                        $holiday,
                        $payment['name'] . ' - ' . $holiday->name,
                        'Pembayaran hari libur tanggal ' .
                            Carbon::parse($holiday->date)->format('d-m-Y'),
                        'addition',
                        $payment['amount']
                    );
                }

                /*
                 * ==========================================
                 * ADDITION: OVERTIME
                 * ==========================================
                 */
                foreach ($overtimeItems as $item) {
                    $this->createPayrollItem(
                        $payroll,
                        $item['model'],
                        'Upah Lembur',
                        'Lembur tanggal ' .
                            Carbon::parse($item['model']->date)->format('d-m-Y') .
                            ' (' . number_format($item['hours'], 2) .
                            ' jam x Rp' .
                            number_format($item['rate'], 0, ',', '.') .
                            ')',
                        'addition',
                        $item['amount']
                    );

                    // Menandai overtime sudah dialokasikan ke payroll.
                    $item['model']->update([
                        'is_paid' => true,
                    ]);
                }

                /*
                 * ==========================================
                 * ADDITION: REIMBURSEMENT
                 * ==========================================
                 */
                foreach ($reimbursements as $reimbursement) {
                    $this->createPayrollItem(
                        $payroll,
                        $reimbursement,
                        $reimbursement->name ?: 'Reimbursement Transport',
                        $reimbursement->description ??
                            'Reimbursement tanggal ' .
                            Carbon::parse($reimbursement->date)->format('d-m-Y'),
                        'addition',
                        (float) $reimbursement->amount
                    );

                    // Menandai reimbursement sudah dialokasikan.
                    $reimbursement->update([
                        'is_paid' => true,
                    ]);
                }

                /*
                 * ==========================================
                 * DEDUCTION: BPJS
                 * ==========================================
                 */
                if ($bpjs > 0) {
                    $this->createPayrollItem(
                        $payroll,
                        $salary,
                        'Potongan BPJS',
                        'Potongan BPJS periode payroll',
                        'deduction',
                        $bpjs
                    );
                }

                /*
                 * ==========================================
                 * DEDUCTION: KETERLAMBATAN
                 * ==========================================
                 */
                foreach ($attendances as $attendance) {
                    $lateAmount = $this->calculateLatePenalty(
                        $attendance
                    );

                    if ($lateAmount <= 0) {
                        continue;
                    }

                    $this->createPayrollItem(
                        $payroll,
                        $attendance,
                        'Denda Keterlambatan',
                        'Keterlambatan ' .
                            ($attendance->late_minutes ?? 0) .
                            ' menit pada tanggal ' .
                            Carbon::parse($attendance->tanggal)->format('d-m-Y'),
                        'deduction',
                        $lateAmount
                    );
                }

                /*
                 * ==========================================
                 * DEDUCTION: PULANG CEPAT
                 * ==========================================
                 */
                foreach ($attendances as $attendance) {
                    $earlyAmount = $this->calculateEarlyPenalty(
                        $attendance,
                        $dailySalary,
                        Carbon::parse($attendance->tanggal)->toDateString()
                    );

                    if ($earlyAmount <= 0) {
                        continue;
                    }

                    $this->createPayrollItem(
                        $payroll,
                        $attendance,
                        'Potongan Pulang Cepat',
                        'Potongan pulang cepat tanggal ' .
                            Carbon::parse($attendance->tanggal)->format('d-m-Y'),
                        'deduction',
                        $earlyAmount
                    );
                }

                return [
                    'status' => 'generated',
                    'employee' => $employee->name,
                    'payroll_id' => $payroll->id,
                    'basic_salary' => $basicSalary,
                    'total_additions' => $totalAdditions,
                    'total_deductions' => $totalDeductions,
                    'net_salary' => $netSalary,
                ];
            });

            if ($result['status'] === 'generated') {
                $generated[] = $result;
            } else {
                $skipped[] = $result;
            }
        }

        return [
            'generated' => $generated,
            'skipped' => $skipped,
        ];
    }

    /**
     * Ambil gaji terakhir yang berlaku sampai akhir periode.
     */
    private function getEmployeeSalary(
        Employee $employee,
        Carbon $periodEnd
    ): ?Salary {
        return Salary::query()
            ->where('employee_id', $employee->id)
            ->whereDate('effective_from', '<=', $periodEnd->toDateString())
            ->orderByDesc('effective_from')
            ->first();
    }

    /**
     * Ambil hari libur global atau khusus kantor karyawan.
     */
    private function getEmployeeHolidays(
        Employee $employee,
        Carbon $start,
        Carbon $end
    ): Collection {
        return Holiday::query()
            ->whereBetween('date', [
                $start->toDateString(),
                $end->toDateString(),
            ])
            ->where(function ($query) use ($employee) {
                $query->where('is_global', true);

                if ($employee->office_id) {
                    $query->orWhereHas('offices', function ($officeQuery) use ($employee) {
                        $officeQuery->where(
                            'offices.id',
                            $employee->office_id
                        );
                    });
                }
            })
            ->get()
            ->keyBy(fn ($holiday) => Carbon::parse(
                $holiday->date
            )->toDateString());
    }

    /**
     * Tambahkan pembayaran harian ke kelompok holiday.
     */
    private function addDailyPayment(
        array &$payments,
        Holiday $holiday,
        float $amount,
        string $name
    ): void {
        $holidayId = $holiday->id;

        if (!isset($payments[$holidayId])) {
            $payments[$holidayId] = [
                'holiday' => $holiday,
                'name' => $name,
                'amount' => 0,
            ];
        }

        $payments[$holidayId]['amount'] += $amount;
    }

    /**
     * Cari cuti approved yang mencakup tanggal tertentu.
     */
    private function findApprovedLeave(
        Collection $leaves,
        Carbon $date
    ): ?Leave {
        return $leaves->first(function ($leave) use ($date) {
            return $date->betweenIncluded(
                Carbon::parse($leave->start_date)->startOfDay(),
                Carbon::parse($leave->end_date)->startOfDay()
            );
        });
    }

    /**
     * Hitung denda keterlambatan.
     *
     * Tidak dikenakan denda jika statusAprv approved atau onTime.
     * Denda Rp10.000 untuk setiap jam keterlambatan atau bagiannya.
     */
    private function calculateLatePenalty(
        Attendance $attendance
    ): float {
        $statusApproval = strtolower(
            (string) $attendance->statusAprv
        );

        if (in_array($statusApproval, ['approved', 'ontime'], true)) {
            return 0;
        }

        $lateMinutes = (int) ($attendance->late_minutes ?? 0);
        $tolerance = (int) ($attendance->toleransi_late ?? 0);

        if ($lateMinutes <= $tolerance) {
            return 0;
        }

        $lateHours = (int) ceil($lateMinutes / 60);

        return $lateHours * 10000;
    }

    /**
     * Hitung potongan pulang cepat.
     *
     * Formula:
     * (Gaji harian / 9 jam) x jumlah jam lebih cepat.
     *
     * Hasil dibulatkan ke ratusan rupiah terdekat.
     */
    private function calculateEarlyPenalty(
        Attendance $attendance,
        float $dailySalary,
        string $date
    ): float {
        // Tidak ada checkout aktual = tidak ada potongan.
        if (
            empty($attendance->check_out) ||
            empty($attendance->checkout_time)
        ) {
            return 0;
        }

        $actualCheckout = Carbon::parse(
            $date . ' ' . $attendance->check_out
        );

        $scheduledCheckout = Carbon::parse(
            $date . ' ' . $attendance->checkout_time
        );

        /*
         * Jika jadwal shift melewati tengah malam,
         * checkout terjadwal dianggap hari berikutnya.
         */
        if (
            !empty($attendance->checkin_time) &&
            $attendance->checkout_time <= $attendance->checkin_time
        ) {
            $scheduledCheckout->addDay();

            if ($attendance->check_out < $attendance->checkin_time) {
                $actualCheckout->addDay();
            }
        }

        // Tidak pulang lebih awal.
        if ($actualCheckout->greaterThanOrEqualTo($scheduledCheckout)) {
            return 0;
        }

        $missingMinutes = $actualCheckout->diffInMinutes(
            $scheduledCheckout
        );

        $missingHours = $missingMinutes / 60;

        $amount = ($dailySalary / 9) * $missingHours;

        // Pembulatan ke ratusan rupiah terdekat.
        return (float) round($amount, -2);
    }

    /**
     * Hitung durasi lembur dalam jam.
     * Mendukung lembur yang melewati tengah malam.
     */
    private function calculateOvertimeHours(
        Overtime $overtime
    ): float {
        if (!$overtime->time_from || !$overtime->time_to) {
            return 0;
        }

        $start = Carbon::parse(
            $overtime->date . ' ' . $overtime->time_from
        );

        $end = Carbon::parse(
            $overtime->date . ' ' . $overtime->time_to
        );

        if ($end->lessThanOrEqualTo($start)) {
            $end->addDay();
        }

        $minutes = $start->diffInMinutes($end);

        return $minutes / 60;
    }

    /**
     * Membuat payroll item.
     */
    private function createPayrollItem(
        Payroll $payroll,
        ?object $source,
        string $name,
        ?string $description,
        string $type,
        float $amount
    ): void {
        if ($amount <= 0) {
            return;
        }

        PayrollItem::create([
            'payroll_id' => $payroll->id,

            'source_type' => $source ? get_class($source) : null,
            'source_id' => $source?->getKey(),

            'name' => $name,
            'keterangan' => $description,
            'type' => $type,
            'amount' => $amount,
        ]);
    }
}

<?php

namespace App\Services;

use App\Enums\PayrollItemName;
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
                fn($query) => $query->whereIn('id', $employeeIds)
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

                $attendances = Attendance::query()
                    ->where('employee_id', $employee->id)
                    ->whereBetween('tanggal', [
                        $start->toDateString(),
                        $end->toDateString(),
                    ])
                    ->get()
                    ->keyBy(fn($item) => Carbon::parse(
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

                $basicSalary = 0;

                $leavePayments = [];
                $holidayPayments = [];

                $lateDeduction = 0;
                $earlyDeduction = 0;
                $halfDeduction = 0;

                $period = CarbonPeriod::create(
                    $start->copy(),
                    $end->copy()
                );

                foreach ($period as $date) {
                    $dateString = $date->toDateString();
                    $attendance = $attendances->get($dateString);
                    $holiday = $holidays->get($dateString);


                    if ($holiday && (string) $holiday->type === '100') {
                        $this->addDailyPayment(
                            $holidayPayments,
                            $holiday,
                            $dailySalary,
                            PayrollItemName::HOLIDAY_PAY
                        );

                        continue;
                    }

                    if ($holiday && (string) $holiday->type === '50') {
                        if ($attendance) {
                            $basicSalary += $dailySalary;

                            $this->addDailyPayment(
                                $holidayPayments,
                                $holiday,
                                $dailySalary * 0.5,
                                PayrollItemName::HOLIDAY_BONUS
                            );
                        }

                        continue;
                    }

                    if ($attendance) {
                        $basicSalary += $dailySalary;
                        continue;
                    }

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

                foreach ($attendances as $attendance) {
                    if ($attendance->statusAprv === 'half') {
                        $halfDeduction += $dailySalary * 0.5;
                    }

                    $lateAmount = $this->calculateLatePenalty(
                        $attendance
                    );

                    if ($lateAmount > 0) {
                        $lateDeduction += $lateAmount;
                    }

                    $earlyResult = $this->calculateEarlyPenalty(
                        $attendance,
                        $dailySalary,
                        Carbon::parse($attendance->tanggal)->toDateString()
                    );

                    if ($earlyResult['amount'] > 0) {
                        $earlyDeduction += $earlyResult['amount'];
                    }
                }

                $overtimes = Overtime::query()
                    ->where('employee_id', $employee->id)
                    ->where('status', 'approved')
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

                $reimbursements = Reimbursement::query()
                    ->where('employee_id', $employee->id)
                    ->where('status', 'approved')
                    ->whereBetween('date', [
                        $start->toDateString(),
                        $end->toDateString(),
                    ])
                    ->lockForUpdate()
                    ->get();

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

                $reimbursementTotal = (float) $reimbursements->sum(
                    'amount'
                );

                $leaveTotal = collect($leavePayments)->sum('amount');
                $holidayTotal = collect($holidayPayments)->sum('amount');

                $totalAdditions = $leaveTotal + $holidayTotal + $overtimeTotal + $reimbursementTotal;

                $totalDeductions = $bpjs + $lateDeduction + $earlyDeduction + $halfDeduction;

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

                $netSalary = $basicSalary
                    + $totalAdditions
                    - $totalDeductions;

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

                if ($basicSalary > 0) {
                    $attendanceCount = $attendances->filter(function ($attendance) use ($holidays) {
                        $date = Carbon::parse($attendance->tanggal)->toDateString();
                        $holiday = $holidays->get($date);

                        return !$holiday || (string) $holiday->type === '50';
                    })->count();

                    $this->createPayrollItem(
                        $payroll,
                        null,
                        PayrollItemName::BASIC_SALARY->value,
                        'Gaji harian berdasarkan ' . $attendanceCount . ' hari kehadiran',
                        'addition',
                        $basicSalary
                    );
                }

                foreach ($leavePayments as $payment) {
                    $dates = collect($payment['dates'])
                        ->map(fn($date) => Carbon::parse($date)->format('d-m-Y'))
                        ->implode(', ');

                    $this->createPayrollItem(
                        $payroll,
                        $payment['leave'],
                        PayrollItemName::LEAVE->value,
                        'Pembayaran cuti approved pada tanggal ' . $dates,
                        'addition',
                        $payment['amount']
                    );
                }

                foreach ($overtimeItems as $item) {
                    $overtime = $item['model'];

                    $this->createPayrollItem(
                        $payroll,
                        $overtime,
                        PayrollItemName::OVERTIME->value,
                        'Lembur (' .
                            number_format($item['hours'], 2) .
                            ' jam x Rp' .
                            number_format($item['rate'], 0, ',', '.') .
                            ') pada tanggal ' .
                            Carbon::parse($overtime->date)->format('d-m-Y'),
                        'addition',
                        $item['amount']
                    );

                    $overtime->update([
                        'is_paid' => true,
                    ]);
                }

                foreach ($reimbursements as $reimbursement) {
                    $this->createPayrollItem(
                        $payroll,
                        $reimbursement,
                        PayrollItemName::REIMBURSEMENT->value,
                        $reimbursement->name . ' pada tanggal ' .  Carbon::parse($reimbursement->date)->format('d-m-Y'),
                        'addition',
                        (float) $reimbursement->amount
                    );

                    $reimbursement->update([
                        'is_paid' => true,
                    ]);
                }

                foreach ($holidayPayments as $payment) {
                    $holiday = $payment['holiday'];

                    $this->createPayrollItem(
                        $payroll,
                        $holiday,
                        $payment['name']->value,
                        $holiday->name . ' bonus ' . $holiday->type . '% pada tanggal ' . Carbon::parse($holiday->date)->format('d-m-Y'),
                        'addition',
                        $payment['amount']
                    );
                }

                if ($bpjs > 0) {
                    $this->createPayrollItem(
                        $payroll,
                        $salary,
                        PayrollItemName::BPJS->value,
                        'Potongan BPJS periode payroll',
                        'deduction',
                        $bpjs
                    );
                }

                foreach ($attendances as $attendance) {
                    if ($attendance->statusAprv !== 'half') {
                        continue;
                    }

                    $this->createPayrollItem(
                        $payroll,
                        $attendance,
                        PayrollItemName::HALF->value,
                        'Masuk setengah hari potongan 50% gaji harian pada tanggal ' .
                            Carbon::parse($attendance->tanggal)->format('d-m-Y'),
                        'deduction',
                        $dailySalary * 0.5
                    );
                }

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
                        PayrollItemName::LATE_PENALTY->value,
                        'Keterlambatan ' .
                            ($attendance->late_minutes ?? 0) .
                            ' menit pada tanggal ' .
                            Carbon::parse($attendance->tanggal)->format('d-m-Y'),
                        'deduction',
                        $lateAmount
                    );
                }

                foreach ($attendances as $attendance) {
                    $earlyResult = $this->calculateEarlyPenalty(
                        $attendance,
                        $dailySalary,
                        Carbon::parse($attendance->tanggal)->toDateString()
                    );

                    if ($earlyResult['amount'] <= 0) {
                        continue;
                    }

                    $this->createPayrollItem(
                        $payroll,
                        $attendance,
                        PayrollItemName::EARLY_CHECKOUT_PENALTY->value,
                        'Pulang cepat ' .
                            $earlyResult['minutes'] .
                            ' menit pada tanggal ' .
                            Carbon::parse($attendance->tanggal)->format('d-m-Y'),
                        'deduction',
                        $earlyResult['amount']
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
            ->keyBy(fn($holiday) => Carbon::parse(
                $holiday->date
            )->toDateString());
    }

    private function addDailyPayment(
        array &$payments,
        Holiday $holiday,
        float $amount,
        PayrollItemName $name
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
 
    private function calculateLatePenalty(
        Attendance $attendance
    ): float {
        $statusApproval = strtolower(
            trim((string) $attendance->statusAprv)
        );

        if (in_array($statusApproval, [
            'approved',
            'ontime',
            'half',
        ], true)) {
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
 
    private function calculateEarlyPenalty(
        Attendance $attendance,
        float $dailySalary,
        string $date
    ): array {
        $statusApproval = strtolower(
            trim((string) $attendance->statusAprv)
        );

        if ($statusApproval === 'half') {
            return [
                'amount' => 0,
                'minutes' => 0,
            ];
        }


        if (
            empty($attendance->check_out) ||
            empty($attendance->checkout_time)
        ) {
            return [
                'amount' => 0,
                'minutes' => 0,
            ];
        }

        $actualCheckout = Carbon::parse(
            $date . ' ' . $attendance->check_out
        );

        $scheduledCheckout = Carbon::parse(
            $date . ' ' . $attendance->checkout_time
        );

        if (
            !empty($attendance->checkin_time) &&
            $attendance->checkout_time <= $attendance->checkin_time
        ) {
            $scheduledCheckout->addDay();

            if ($attendance->check_out < $attendance->checkin_time) {
                $actualCheckout->addDay();
            }
        }

        if ($actualCheckout->greaterThanOrEqualTo($scheduledCheckout)) {
            return [
                'amount' => 0,
                'minutes' => 0,
            ];
        }

        $missingMinutes = $actualCheckout->diffInMinutes(
            $scheduledCheckout
        );

        $missingHours = $missingMinutes / 60;

        $amount = ($dailySalary / 9) * $missingHours;

        return [
            'amount' => (float) round($amount, -2),
            'minutes' => $missingMinutes,
        ];
    }

    private function calculateOvertimeHours(
        Overtime $overtime
    ): float {
        if (!$overtime->time_from || !$overtime->time_to) {
            return 0;
        }

        $date = Carbon::parse($overtime->date)->toDateString();

        $timeFrom = Carbon::parse($overtime->time_from)->format('H:i:s');
        $timeTo = Carbon::parse($overtime->time_to)->format('H:i:s');

        $start = Carbon::parse($date . ' ' . $timeFrom);
        $end = Carbon::parse($date . ' ' . $timeTo);

        if ($end->lessThanOrEqualTo($start)) {
            $end->addDay();
        }

        $minutes = $start->diffInMinutes($end);

        return $minutes / 60;
    }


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

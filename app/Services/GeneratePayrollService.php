<?php

namespace App\Services;

use App\Models\Attendance;
use App\Models\Employee;
use App\Models\Holiday;
use App\Models\Leave;
use App\Models\Overtime;
use App\Models\Payroll;
use App\Models\PayrollItem;
use App\Models\Reimbursement;
use App\Models\Salary;
use Carbon\Carbon;
use Carbon\CarbonPeriod;
use Illuminate\Support\Collection;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\ValidationException;

class GeneratePayrollService
{
    private const LATE_PENALTY_PER_HOUR = 10000;
    private const WORKING_HOURS = 9;

    public function handle(
        Carbon|string $periodStart,
        Carbon|string $periodEnd,
        ?array $employeeIds = null
    ): array {

        $periodStart = Carbon::parse($periodStart)->startOfDay();
        $periodEnd = Carbon::parse($periodEnd)->endOfDay();

        if ($periodStart->gt($periodEnd)) {
            throw ValidationException::withMessages([
                'period' => 'Tanggal awal periode tidak boleh melebihi tanggal akhir.',
            ]);
        }

        return DB::transaction(function () use (
            $periodStart,
            $periodEnd,
            $employeeIds
        ) {

            $employees = Employee::query()
                ->whereIn('status', ['magang', 'kontrak'])
                ->when(
                    $employeeIds !== null,
                    fn($query) => $query->whereIn('id', $employeeIds)
                )
                ->orderBy('id')
                ->get();

            $generated = 0;
            $skipped = 0;

            foreach ($employees as $employee) {

                $exists = Payroll::where(
                    'employee_id',
                    $employee->id
                )
                    ->whereDate(
                        'period_start',
                        $periodStart->toDateString()
                    )
                    ->whereDate(
                        'period_end',
                        $periodEnd->toDateString()
                    )
                    ->exists();

                if ($exists) {
                    $skipped++;
                    continue;
                }

                $salary = $this->getSalary(
                    $employee,
                    $periodEnd
                );

                if (!$salary || !$salary->daily_salary) {
                    $skipped++;
                    continue;
                }

                $result = $this->calculateEmployeePayroll(
                    $employee,
                    $salary,
                    $periodStart,
                    $periodEnd
                );
 
                if (!$result['has_payroll_data']) {
                    $skipped++;
                    continue;
                }

                $payroll = Payroll::create([
                    'employee_id' => $employee->id,
                    'period_start' => $periodStart->toDateString(),
                    'period_end' => $periodEnd->toDateString(),
                    'basic_salary' => $result['basic_salary'],
                    'total_additions' => $result['total_additions'],
                    'total_deductions' => $result['total_deductions'],
                    'net_salary' => $result['net_salary'],
                    'is_locked' => 'bayar',
                ]);

                foreach ($result['items'] as $item) {
                    $payroll->items()->create($item);
                }

                if ($result['overtime_ids']->isNotEmpty()) {
                    Overtime::whereIn(
                        'id',
                        $result['overtime_ids']
                    )->update([
                        'is_paid' => true,
                    ]);
                }

                if ($result['reimbursement_ids']->isNotEmpty()) {
                    Reimbursement::whereIn(
                        'id',
                        $result['reimbursement_ids']
                    )->update([
                        'is_paid' => true,
                    ]);
                }

                $generated++;
            }

            return [
                'success' => true,
                'message' => 'Payroll berhasil digenerate.',
                'generated' => $generated,
                'skipped' => $skipped,
            ];
        });
    }

    private function getSalary(
        Employee $employee,
        Carbon $periodEnd
    ): ?Salary {

        return Salary::query()
            ->where('employee_id', $employee->id)
            ->where(
                'effective_from',
                '<=',
                $periodEnd->toDateString()
            )
            ->orderByDesc('effective_from')
            ->first();
    }
 
    private function calculateEmployeePayroll(
        Employee $employee,
        Salary $salary,
        Carbon $periodStart,
        Carbon $periodEnd
    ): array {

        $dailySalary = (float) $salary->daily_salary;

        $bpjs = (float) ($salary->bpjs ?? 0);

        $attendances = Attendance::query()
            ->where('employee_id', $employee->id)
            ->whereBetween('tanggal', [
                $periodStart->toDateString(),
                $periodEnd->toDateString(),
            ])
            ->get()
            ->keyBy(
                fn($attendance) =>
                Carbon::parse($attendance->tanggal)->toDateString()
            );

        $leaves = Leave::query()
            ->where('employee_id', $employee->id)
            ->where('status', 'approved')
            ->whereDate(
                'start_date',
                '<=',
                $periodEnd->toDateString()
            )
            ->whereDate(
                'end_date',
                '>=',
                $periodStart->toDateString()
            )
            ->get();

        $holidays = $this->getEmployeeHolidays(
            $employee,
            $periodStart,
            $periodEnd
        );

        $basicSalary = 0;
        $holidayBonus = 0;
        $latePenalty = 0;
        $earlyPenalty = 0;

        $items = [];

        $period = CarbonPeriod::create(
            $periodStart->toDateString(),
            $periodEnd->toDateString()
        );

        foreach ($period as $date) {

            $dateString = $date->toDateString();
            $attendance = $attendances->get($dateString);
            $holiday = $holidays->get($dateString);
            $isPresent = $attendance !== null;
            $isApprovedLeave = $this->hasApprovedLeave(
                $leaves,
                $dateString
            );

            $dailyPay = 0;
            $bonus = 0;

            if ($holiday) {

                if ($holiday->type === '50') {
                    if ($isPresent) {
                        $dailyPay = $dailySalary;
                        $bonus = $dailySalary * 0.5;
                    }
                } elseif ($holiday->type === '100') {
                    $dailyPay = $dailySalary;
                }
            } else {
                if ($isPresent || $isApprovedLeave) {
                    $dailyPay = $dailySalary;
                }
            }
 
            if ($dailyPay > 0) {

                $basicSalary += $dailyPay;

                $items[] = [
                    'source_type' => $attendance
                        ? Attendance::class
                        : null,

                    'source_id' => $attendance?->id,
                    'name' => 'Gaji Pokok',
                    'keterangan' => 'Gaji tanggal ' . $dateString,
                    'type' => 'addition',
                    'amount' => $dailyPay,
                ];
            }

            if ($bonus > 0) {

                $holidayBonus += $bonus;

                $items[] = [
                    'source_type' => Holiday::class,
                    'source_id' => $holiday->id,
                    'name' => 'Bonus Tanggal Merah',
                    'keterangan' =>
                    $holiday->name . ' tanggal ' . $dateString,
                    'type' => 'addition',
                    'amount' => $bonus,
                ];
            }
 
            if ($attendance) {

                $latePenalty += $this->calculateLatePenalty(
                    $attendance
                );

                $earlyPenalty += $this->calculateEarlyPenalty(
                    $attendance,
                    $dailySalary,
                    $dateString
                );
            }
        }

        $overtimes = Overtime::query()
            ->with('overtimeRate')
            ->where('employee_id', $employee->id)
            ->where('status', 'approved')
            ->where('is_paid', false)
            ->whereBetween('date', [
                $periodStart->toDateString(),
                $periodEnd->toDateString(),
            ])
            ->lockForUpdate()
            ->get();

        $totalOvertime = 0;

        foreach ($overtimes as $overtime) {

            if (!$overtime->overtimeRate) {
                continue;
            }

            $hours = $this->calculateOvertimeHours(
                $overtime
            );

            $amount = $hours *
                (float) $overtime->overtimeRate->rate_per_hour;

            if ($amount <= 0) {
                continue;
            }

            $totalOvertime += $amount;

            $items[] = [
                'source_type' => Overtime::class,
                'source_id' => $overtime->id,
                'name' => 'Lembur',
                'keterangan' =>
                'Lembur tanggal ' . $overtime->date .
                    ' (' . number_format($hours, 2) . ' jam)',
                'type' => 'addition',
                'amount' => $amount,
            ];
        }

        $reimbursements = Reimbursement::query()
            ->where('employee_id', $employee->id)
            ->where('status', 'approved')
            ->where('is_paid', false)
            ->whereBetween('date', [
                $periodStart->toDateString(),
                $periodEnd->toDateString(),
            ])
            ->lockForUpdate()
            ->get();

        $totalTransport = 0;

        foreach ($reimbursements as $reimbursement) {

            $amount = (float) $reimbursement->amount;

            if ($amount <= 0) {
                continue;
            }

            $totalTransport += $amount;

            $items[] = [
                'source_type' => Reimbursement::class,
                'source_id' => $reimbursement->id,
                'name' => 'Transport Khusus',
                'keterangan' => $reimbursement->name,
                'type' => 'addition',
                'amount' => $amount,
            ];
        }

        if ($bpjs > 0) {

            $items[] = [
                'source_type' => null,
                'source_id' => null,
                'name' => 'BPJS',
                'keterangan' => 'Potongan BPJS',
                'type' => 'deduction',
                'amount' => $bpjs,
            ];
        }

        if ($latePenalty > 0) {

            $items[] = [
                'source_type' => null,
                'source_id' => null,
                'name' => 'Denda Keterlambatan',
                'keterangan' => 'Total denda keterlambatan',
                'type' => 'deduction',
                'amount' => $latePenalty,
            ];
        }

        if ($earlyPenalty > 0) {

            $items[] = [
                'source_type' => null,
                'source_id' => null,
                'name' => 'Potongan Pulang Cepat',
                'keterangan' => 'Total potongan pulang cepat',
                'type' => 'deduction',
                'amount' => $earlyPenalty,
            ];
        }

        $totalAdditions =
            $holidayBonus +
            $totalOvertime +
            $totalTransport;

        $totalDeductions =
            $bpjs +
            $latePenalty +
            $earlyPenalty;

        $netSalary =
            $basicSalary +
            $totalAdditions -
            $totalDeductions;

        return [
            'basic_salary' => $basicSalary,
            'total_additions' => $totalAdditions,
            'total_deductions' => $totalDeductions,
            'net_salary' => $netSalary,
            'items' => $items,
            'overtime_ids' => $overtimes
                ->filter(fn($item) => $item->overtimeRate !== null)
                ->pluck('id'),
            'reimbursement_ids' => $reimbursements
                ->filter(fn($item) => (float) $item->amount > 0)
                ->pluck('id'),
            'has_payroll_data' =>
            $basicSalary > 0 ||
                $totalAdditions > 0 ||
                $totalDeductions > 0,
        ];
    }
 
    private function getEmployeeHolidays(
        Employee $employee,
        Carbon $periodStart,
        Carbon $periodEnd
    ): Collection {

        return Holiday::query()
            ->whereBetween('date', [
                $periodStart->toDateString(),
                $periodEnd->toDateString(),
            ])
            ->where(function ($query) use ($employee) {

                $query->where('is_global', true)
                    ->orWhereHas('offices', function ($officeQuery) use ($employee) {
                        $officeQuery->where(
                            'offices.id',
                            $employee->office_id
                        );
                    });
            })
            ->get()
            ->keyBy(
                fn($holiday) =>
                Carbon::parse($holiday->date)->toDateString()
            );
    }
 
    private function hasApprovedLeave(
        Collection $leaves,
        string $date
    ): bool {

        return $leaves->contains(function ($leave) use ($date) {

            $start = Carbon::parse($leave->start_date)
                ->toDateString();

            $end = Carbon::parse($leave->end_date)
                ->toDateString();

            return $date >= $start && $date <= $end;
        });
    }
 
    private function calculateLatePenalty(
        Attendance $attendance
    ): float {

        if (in_array(
            $attendance->statusAprv,
            ['approved', 'onTime']
        )) {
            return 0;
        }

        $lateMinutes = (int) $attendance->late_minutes;
        $tolerance = (int) $attendance->toleransi_late;

        if ($lateMinutes <= $tolerance || $lateMinutes <= 0) {
            return 0;
        }

        $lateHours = (int) ceil($lateMinutes / 60);

        return $lateHours * self::LATE_PENALTY_PER_HOUR;
    }
 
    private function calculateEarlyPenalty(
        Attendance $attendance,
        float $dailySalary,
        string $date
    ): float {

        if (
            !$attendance->check_out ||
            !$attendance->checkout_time
        ) {
            return 0;
        }

        $actualCheckout = Carbon::parse(
            $date . ' ' . $attendance->check_out
        );

        $scheduledCheckout = Carbon::parse(
            $date . ' ' . $attendance->checkout_time
        );

        if (
            $attendance->checkin_time &&
            $attendance->checkout_time <= $attendance->checkin_time
        ) {
            $scheduledCheckout->addDay();

            if ($attendance->check_out < $attendance->checkin_time) {
                $actualCheckout->addDay();
            }
        }

        if ($actualCheckout->gte($scheduledCheckout)) {
            return 0;
        }

        $missingMinutes = $actualCheckout->diffInMinutes(
            $scheduledCheckout
        );

        return (
            $dailySalary / self::WORKING_HOURS
        ) * ($missingMinutes / 60);
    }

    private function calculateOvertimeHours(
        Overtime $overtime
    ): float {

        $from = Carbon::parse(
            $overtime->date . ' ' . $overtime->time_from
        );

        $to = Carbon::parse(
            $overtime->date . ' ' . $overtime->time_to
        );
 
        if ($to->lt($from)) {
            $to->addDay();
        }

        return $from->diffInMinutes($to) / 60;
    }
}

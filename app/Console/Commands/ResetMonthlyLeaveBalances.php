<?php

namespace App\Console\Commands;

use App\Models\Employee;
use App\Models\LeaveBalance;
use App\Models\LeaveCategory;
use App\Services\LeaveQuotaService;
use Illuminate\Console\Command;
use Illuminate\Support\Facades\DB;

class ResetMonthlyLeaveBalances extends Command
{
    protected $signature = 'leave:reset-monthly';
    protected $description = 'Reset saldo cuti bulanan karyawan';

    public function handle(LeaveQuotaService $quotaService)
    {
        $year = now()->year;
        $month = now()->month;
        $previousYear = $year - 1;

        $categories = LeaveCategory::where('reset', 'bulanan')->get();

        foreach ($categories as $leave) {

            $employeeIds = LeaveBalance::query()
                ->where('leave_category_id', $leave->id)
                ->where('year', $year)
                ->pluck('employee_id');

            if ($month === 1) {
                $previousEmployeeIds = LeaveBalance::query()
                    ->where('leave_category_id', $leave->id)
                    ->where('year', $previousYear)
                    ->pluck('employee_id');

                $employeeIds = $employeeIds
                    ->merge($previousEmployeeIds)
                    ->unique()
                    ->values();
            }

            foreach ($employeeIds as $employeeId) {

                DB::transaction(function () use (
                    $employeeId,
                    $leave,
                    $year,
                    $month,
                    $quotaService
                ) {

                    $employee = Employee::query()
                        ->whereKey($employeeId)
                        ->lockForUpdate()
                        ->first();

                    if (!$employee) {
                        return;
                    }

                    $result = $quotaService->calculate(
                        $employee,
                        $leave,
                        $year,
                        $month
                    );

                    if (!$result['eligible']) {
                        return;
                    }

                    $quota = $result['quota'];

                    $balance = LeaveBalance::firstOrNew([
                        'employee_id' => $employee->id,
                        'leave_category_id' => $leave->id,
                        'year' => $year,
                    ]);
 
                    $balance->month = $month;
                    $balance->total_quota = $quota;
                    $balance->used_days = 0;
                    $balance->remaining_days = $quota;

                    $balance->save();
                });
            }
        }

        $this->info(
            "Reset cuti bulanan berhasil untuk {$month}/{$year}."
        );

        return self::SUCCESS;
    }
}

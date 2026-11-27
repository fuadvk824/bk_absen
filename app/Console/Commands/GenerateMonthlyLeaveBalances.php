<?php

namespace App\Console\Commands;

use App\Models\Employee;
use App\Models\LeaveCategory;
use App\Models\LeaveBalance;
use Carbon\Carbon;
use Illuminate\Console\Command;
use Illuminate\Support\Facades\DB;

class GenerateMonthlyLeaveBalances extends Command
{
    protected $signature = 'leave:generate-monthly-balances
                            {--year= : Tahun saldo}
                            {--month= : Bulan saldo}';

    protected $description = 'Generate saldo cuti bulanan karyawan';

    public function handle(): int
    {
        $year = (int) ($this->option('year') ?? now()->year);
        $month = (int) ($this->option('month') ?? now()->month);

        if ($year < 2000 || $year > 2100 || $month < 1 || $month > 12) {
            $this->error('Periode tahun atau bulan tidak valid.');

            return self::FAILURE;
        }

        $periodEnd = Carbon::create($year, $month, 1)->endOfMonth();

        $categories = LeaveCategory::query()
            ->where('reset', 'bulanan')
            ->get();

        $created = 0;

        DB::transaction(function () use (
            $categories,
            $year,
            $month,
            $periodEnd,
            &$created
        ) {
            foreach ($categories as $leave) {
                Employee::query()
                    ->whereNotNull('tanggal_awal_kerja')
                    ->where('status', '!=', 'inactive')
                    ->chunkById(200, function ($employees) use (
                        $leave,
                        $year,
                        $month,
                        $periodEnd,
                        &$created
                    ) {
                        foreach ($employees as $employee) {
                            $tanggalMemenuhiMasaBakti = Carbon::parse(
                                $employee->tanggal_awal_kerja
                            )->addMonthsNoOverflow(
                                (int) ($leave->masa_bakti ?? 0)
                            );

                            // Bulan saat masa bakti terpenuhi
                            // langsung memperoleh kuota penuh.
                            if ($tanggalMemenuhiMasaBakti->gt($periodEnd)) {
                                continue;
                            }

                            $balance = LeaveBalance::firstOrCreate(
                                [
                                    'employee_id' => $employee->id,
                                    'leave_category_id' => $leave->id,
                                    'year' => $year,
                                    'month' => $month,
                                ],
                                [
                                    'total_quota' => $leave->max_days,
                                    'used_days' => 0,
                                    'remaining_days' => $leave->max_days,
                                ]
                            );

                            if ($balance->wasRecentlyCreated) {
                                $created++;
                            }
                        }
                    });
            }
        });

        $this->info(
            "Berhasil membuat {$created} saldo cuti untuk {$month}/{$year}."
        );

        return self::SUCCESS;
    }
}

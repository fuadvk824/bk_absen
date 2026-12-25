<?php

namespace App\Console\Commands;

use Illuminate\Console\Command;
use Illuminate\Support\Facades\DB;
use Carbon\CarbonImmutable;

class GenerateLeaveBalances extends Command
{
    protected $signature = 'leave-balances:generate {--year= : Tahun saldo cuti yang akan dibuat}';
    protected $description = 'Generate saldo cuti karyawan kontrak dan magang untuk tahun berikutnya';

    public function handle()
    {
        $targetYear = (int) ($this->option('year') ?: now()->year + 1);

        $eligibilityDate = CarbonImmutable::create($targetYear, 1, 1)->startOfDay();

        $this->info("Generate leave balances untuk tahun {$targetYear}");

        $categories = DB::table('leave_categories')
            ->whereIn('reset', ['tahunan', 'bulanan'])
            ->whereNotNull('max_days')
            ->get();

        if ($categories->isEmpty()) {
            $this->warn('Tidak ada kategori cuti yang memenuhi syarat.');
            return self::SUCCESS;
        }

        $created = 0;
        $skipped = 0;

        DB::table('employees')
            ->whereIn('status', ['kontrak', 'magang'])
            ->whereNotNull('tanggal_awal_kerja')
            ->orderBy('id')
            ->chunkById(100, function ($employees) use (
                $categories,
                $targetYear,
                $eligibilityDate,
                &$created,
                &$skipped
            ) {
                foreach ($employees as $employee) {

                    $tanggalMulaiKerja = CarbonImmutable::parse(
                        $employee->tanggal_awal_kerja
                    );

                    foreach ($categories as $category) {

                        $masaBakti = (int) ($category->masa_bakti ?? 0);

                        $tanggalMemenuhiSyarat = $tanggalMulaiKerja
                            ->addMonthsNoOverflow($masaBakti);

                        if ($tanggalMemenuhiSyarat->gt($eligibilityDate)) {
                            $skipped++;
                            continue;
                        }

                        $months = $category->reset === 'tahunan'
                            ? [0]
                            : [1];

                        $now = now();

                        $rows = [];

                        foreach ($months as $month) {
                            $rows[] = [
                                'employee_id' => $employee->id,
                                'leave_category_id' => $category->id,
                                'total_quota' => $category->max_days,
                                'used_days' => 0,
                                'remaining_days' => $category->max_days,
                                'year' => $targetYear,
                                'month' => $month,
                                'created_at' => $now,
                                'updated_at' => $now,
                            ];
                        }

                        $created += DB::table('leave_balances')
                            ->insertOrIgnore($rows);
                    }
                }
            });

        $this->newLine();
        $this->info('Proses generate leave balances selesai.');
        $this->info("Tahun              : {$targetYear}");
        $this->info("Data berhasil dibuat: {$created}");
        $this->info("Kategori dilewati  : {$skipped}");

        return self::SUCCESS;
    }
}

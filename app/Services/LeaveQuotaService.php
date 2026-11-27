<?php

namespace App\Services;

use App\Models\Employee;
use App\Models\LeaveCategory;
use Carbon\Carbon;

class LeaveQuotaService
{
    public function calculate(
        Employee $employee,
        LeaveCategory $leave,
        int $year,
        int $month = 0
    ): array {
        $maxDays = (int) ($leave->max_days ?? 0);
        $masaBakti = (int) ($leave->masa_bakti ?? 0);

        if (!$employee->tanggal_awal_kerja) {
            return [
                'eligible' => false,
                'quota' => 0,
                'quota_type' => null,
                'months' => 0,
                'eligible_date' => null,
            ];
        }

        // Tanggal ketika masa bakti terpenuhi.
        $masaBaktiTerpenuhi = Carbon::parse(
            $employee->tanggal_awal_kerja
        )->addMonthsNoOverflow($masaBakti);

        // Hak cuti dimulai pada bulan berikutnya.
        $eligibleDate = $masaBaktiTerpenuhi
            ->startOfMonth()
            ->addMonth()
            ->startOfMonth();

        $eligibleYear = $eligibleDate->year;

        /*
         * CUTI TAHUNAN
         */
        if ($leave->reset === 'tahunan') {

            // Belum memasuki tahun pertama berhak cuti.
            if ($year < $eligibleYear) {
                return [
                    'eligible' => false,
                    'quota' => 0,
                    'quota_type' => null,
                    'months' => 0,
                    'eligible_date' => $eligibleDate,
                ];
            }

            // Tahun pertama: prorata.
            if ($year === $eligibleYear) {

                // Bulan mulai berhak dihitung.
                $months = 13 - $eligibleDate->month;

                $quota = (int) floor(
                    ($maxDays * $months) / 12
                );

                return [
                    'eligible' => $quota > 0,
                    'quota' => $quota,
                    'quota_type' => 'prorata',
                    'months' => $months,
                    'eligible_date' => $eligibleDate,
                ];
            }

            // Tahun berikutnya: kuota penuh.
            return [
                'eligible' => $maxDays > 0,
                'quota' => $maxDays,
                'quota_type' => 'full',
                'months' => 12,
                'eligible_date' => $eligibleDate,
            ];
        }

        /*
         * CUTI BULANAN
         * Bulan terpenuhi masa bakti mendapat kuota penuh.
         */
        if ($leave->reset === 'bulanan') {

            $periodEnd = Carbon::create($year, $month, 1)
                ->endOfMonth();

            $eligible = $eligibleDate->lte($periodEnd);

            return [
                'eligible' => $eligible,
                'quota' => $eligible ? $maxDays : 0,
                'quota_type' => $eligible ? 'full' : null,
                'months' => 0,
                'eligible_date' => $eligibleDate,
            ];
        }

        return [
            'eligible' => false,
            'quota' => 0,
            'quota_type' => null,
            'months' => 0,
            'eligible_date' => $eligibleDate,
        ];
    }
}

<?php

namespace App\Http\Resources\Web;

use App\Services\LeaveQuotaService;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;
use Carbon\Carbon;

class AssignLeaveResource extends JsonResource
{
     public function toArray(Request $request): array
    {
        $leave = $request->route('leave');

        $year = $request->integer('year', now()->year);

        $month = $leave->reset === 'bulanan'
            ? $request->integer('month', now()->month)
            : 0;

        $quotaResult = app(LeaveQuotaService::class)->calculate(
            $this->resource,
            $leave,
            $year,
            $month
        );

        $tanggalAwalKerja = $this->tanggal_awal_kerja
            ? Carbon::parse($this->tanggal_awal_kerja)
            : null;

        $masaKerjaBulan = $tanggalAwalKerja
            ? (int) $tanggalAwalKerja->diffInMonths(now())
            : 0;

        $tahun = intdiv($masaKerjaBulan, 12);
        $bulan = $masaKerjaBulan % 12;

        $masaKerjaFormatted = collect([
            $tahun > 0 ? "{$tahun} tahun" : null,
            $bulan > 0 ? "{$bulan} bulan" : null,
        ])->filter()->implode(' ') ?: '< 1 bulan';

        $alreadyAssigned = $this->leaveBalances()
            ->where('leave_category_id', $leave->id)
            ->where('year', $year)
            ->where('month', $month)
            ->exists();

        return [
            'id' => $this->id,
            'name' => $this->name,
            'tanggal_awal_kerja' => $this->tanggal_awal_kerja,

            'office' => [
                'name' => $this->office?->name,
            ],

            'masa_kerja' => $masaKerjaFormatted,

            'eligible' => $quotaResult['eligible'],

            'quota' => $quotaResult['quota'],

            'quota_type' => $quotaResult['quota_type'],

            'eligible_date' => $quotaResult['eligible_date']?->format('Y-m-d'),

            'already_assigned' => $alreadyAssigned,
        ];
    }
    // public function toArray(Request $request): array
    // {
    //     $tanggalAwalKerja = $this->tanggal_awal_kerja
    //         ? Carbon::parse($this->tanggal_awal_kerja)
    //         : null;

    //     $masaKerjaBulan = $tanggalAwalKerja
    //         ? (int) $tanggalAwalKerja->diffInMonths(now())
    //         : 0;

    //     $tahun = intdiv($masaKerjaBulan, 12);
    //     $bulan = $masaKerjaBulan % 12;

    //     $masaKerjaFormatted = collect([
    //         $tahun > 0 ? "{$tahun} tahun" : null,
    //         $bulan > 0 ? "{$bulan} bulan" : null,
    //     ])->filter()->implode(' ') ?: '< 1 bulan';


    //     $leave = $request->route('leave');

    //     $leaveId = $leave->id;
    //     $masaBakti = (int) ($leave->masa_bakti ?? 0);

    //     $isMonthly = $leave->reset === 'bulanan';


    //     $year = $request->integer('year', now()->year);

    //     $month = $isMonthly
    //         ? $request->integer('month', now()->month)
    //         : 0;

    //     $tanggalMemenuhiMasaBakti = $tanggalAwalKerja
    //         ? $tanggalAwalKerja->copy()->addMonthsNoOverflow($masaBakti)
    //         : null;

    //     if ($isMonthly) {

    //         $periodEnd = Carbon::create($year, $month, 1)
    //             ->endOfMonth();

    //         $eligible = $tanggalMemenuhiMasaBakti
    //             && $tanggalMemenuhiMasaBakti->lte($periodEnd);
    //     } else {
    //         $eligible = $tanggalMemenuhiMasaBakti
    //             && $tanggalMemenuhiMasaBakti->lte(now());
    //     }

    //     $alreadyAssigned = $this->leaveBalances()
    //         ->where('leave_category_id', $leaveId)
    //         ->where('year', $year)
    //         ->where('month', $month)
    //         ->exists();

    //     return [
    //         'id' => $this->id,

    //         'name' => $this->name,

    //         'office' => [
    //             'name' => $this->office?->name,
    //         ],

    //         'masa_kerja' => $masaKerjaFormatted,

    //         'eligible' => $eligible,

    //         'already_assigned' => $alreadyAssigned,
    //     ];
    // }
    
}

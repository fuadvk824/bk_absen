<?php

namespace App\Http\Controllers\Web;

use App\Http\Controllers\Controller;
use App\Http\Resources\Web\AssignLeaveResource;
use App\Models\BusinessUnit;
use App\Models\Employee;
use App\Models\LeaveBalance;
use App\Models\LeaveCategory;
use App\Models\Office;
use App\Services\LeaveQuotaService;
use Carbon\Carbon;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Inertia\Inertia;

class AssignLeaveController extends Controller
{
    public function edit(Request $request, LeaveCategory $leave)
    {
        $perPage = $request->get('perPage', 10);

        $request->validate([
            'year' => ['sometimes', 'integer', 'between:2000,2100'],
            'month' => ['sometimes', 'integer', 'between:1,12'],
        ]);

        $year = $request->integer('year', now()->year);
        $month = $request->integer('month', now()->month);

        $employees = Employee::with('office:id,name')
            ->whereIn('status', ['magang', 'kontrak'])
            ->when($request->office_id, function ($q) use ($request) {
                $q->where('office_id', $request->office_id);
            })
            ->when($request->filled('business_unit_id'), function ($q) use ($request) {
                $q->whereHas('office', function ($office) use ($request) {
                    $office->where('business_unit_id', $request->business_unit_id);
                });
            })
            ->when($request->name, function ($q) use ($request) {
                $q->where('name', 'like', "%{$request->name}%");
            })

            ->when($request->masa_kerja, function ($q) use ($request) {
                $months = (int) $request->masa_kerja;

                $q->whereDate(
                    'tanggal_awal_kerja',
                    '<=',
                    Carbon::now()->subMonths($months)
                );
            })

            ->paginate($perPage)
            ->withQueryString();

        return Inertia::render('kategori/cuti/assignLeave', [
            'leave' => $leave,

            'employees' => AssignLeaveResource::collection($employees)
                ->response()
                ->getData(true),

            'offices' => Office::select(['id', 'name'])->get(),
            'businessUnits' => BusinessUnit::query()
                ->where('status', 'active')
                ->select('id', 'name')
                ->orderBy('name')
                ->get(),

            'filters' => [
                'year' => $year,
                'month' => $month,
                'office_id' => $request->office_id,
                'business_unit_id' => $request->business_unit_id,
                'name' => $request->name,
                'masa_kerja' => $request->masa_kerja,
                'perPage' => $perPage,
            ],
        ]);
    }

    public function patch(
        Request $request,
        LeaveCategory $leave,
        LeaveQuotaService $quotaService
    ) {
        $validated = $request->validate([
            'year' => ['required', 'integer', 'between:2000,2100'],
            'month' => ['nullable', 'integer', 'between:1,12'],
            'employee_ids' => ['required', 'array', 'min:1'],
            'employee_ids.*' => [
                'required',
                'integer',
                'distinct',
                'exists:employees,id',
            ],
        ]);

        $year = (int) $validated['year'];

        // Tahunan = month 0.
        // Bulanan = month 1-12.
        $month = $leave->reset === 'bulanan'
            ? (int) ($validated['month'] ?? now()->month)
            : 0;

        $employees = Employee::query()->whereIn(
            'id',
            $validated['employee_ids'],
        )->get();

        $assigned = [];
        $rejected = [];

        DB::transaction(function () use (
            $employees,
            $leave,
            $year,
            $month,
            $quotaService,
            &$assigned,
            &$rejected
        ) {
            foreach ($employees as $employee) {

                // Hitung kelayakan dan kuota.
                $result = $quotaService->calculate(
                    $employee,
                    $leave,
                    $year,
                    $month
                );

                if (!$result['eligible']) {
                    $rejected[] = "{$employee->name} (belum memenuhi masa bakti atau tidak mendapatkan kuota)";
                    continue;
                }

                $quota = $result['quota'];

                // Cegah assign ulang pada periode yang sama.
                $balance = LeaveBalance::firstOrCreate(
                    [
                        'employee_id' => $employee->id,
                        'leave_category_id' => $leave->id,
                        'year' => $year,
                        'month' => $month,
                    ],
                    [
                        'total_quota' => $quota,
                        'used_days' => 0,
                        'remaining_days' => $quota,
                    ]
                );

                if (!$balance->wasRecentlyCreated) {
                    $rejected[] = "{$employee->name} (sudah mendapatkan cuti pada periode ini)";
                    continue;
                }

                $assigned[] = [
                    'name' => $employee->name,
                    'quota' => $quota,
                    'type' => $result['quota_type'],
                ];
            }
        });

        $period = $month > 0
            ? "bulan {$month} tahun {$year}"
            : "tahun {$year}";

        $successMessage = count($assigned)
            . ' karyawan berhasil mendapatkan hak cuti kategori "'
            . $leave->leave_name
            . '" periode '
            . $period
            . '.';

        if (count($rejected) > 0) {
            return back()
                ->with('success', $successMessage)
                ->with(
                    'error',
                    'Karyawan tidak diproses: '
                        . implode(', ', $rejected)
                );
        }

        return back()->with('success', $successMessage);
    }
}

<?php

namespace App\Http\Controllers\Web;


use App\Http\Controllers\Controller;
use App\Http\Resources\Web\MonitoringAbsensiResource;
use App\Models\BusinessUnit;
use App\Models\Office;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Carbon\Carbon;
use Inertia\Inertia;

class MonitoringAbsensiController extends Controller
{
    public function index(Request $request)
    {
        $request->validate([
            'date' => ['nullable', 'date_format:Y-m-d'],
        ]);

        $perPage = $request->integer('perPage', 10);
        $perPage = max(1, min($perPage, 100));

        $officeId = $request->input('office_id');

        if ($officeId === 'all' || $officeId === '') {
            $officeId = null;
        }
        $businessUnitId = $request->input('business_unit_id');

        if ($businessUnitId === 'all' || $businessUnitId === '') {
            $businessUnitId = null;
        }

        // Gunakan tanggal pilihan, default hari ini
        $date = $request->input('date') ?: Carbon::today()->toDateString();

        $employees = DB::table('employees as e')
            ->leftJoin('offices as o', 'o.id', '=', 'e.office_id')
            ->leftJoin('departments as d', 'd.id', '=', 'e.department_id')
            ->leftJoin('positions as p', 'p.id', '=', 'e.position_id')

            ->select([
                'e.id',
                'e.employee_code',
                'e.name',
                'e.status',
                'o.name as office_name',
                'd.name as department_name',
                'p.name as position_name',
            ])
            ->selectSub(function ($query) use ($date) {
                $query->from('work_schedule_days as wsd')
                    ->join(
                        'work_schedules as ws',
                        'ws.id',
                        '=',
                        'wsd.work_schedule_id'
                    )
                    ->whereColumn('ws.employee_id', 'e.id')
                    ->where('wsd.work_date', $date)
                    ->where('ws.start_date', '<=', $date)
                    ->where('ws.end_date', '>=', $date)
                    ->where('wsd.is_off', false)
                    ->selectRaw(
                        'COALESCE(wsd.shift_id, e.shift_id)'
                    )
                    ->orderByDesc('ws.start_date')
                    ->limit(1);
            }, 'shift_id')
            ->selectSub(function ($query) use ($date) {
                $query->from('work_schedule_days as wsd')
                    ->join(
                        'work_schedules as ws',
                        'ws.id',
                        '=',
                        'wsd.work_schedule_id'
                    )
                    ->leftJoin('shifts as s', function ($join) {
                        $join->on(
                            's.id',
                            '=',
                            DB::raw('COALESCE(wsd.shift_id, e.shift_id)')
                        );
                    })
                    ->whereColumn('ws.employee_id', 'e.id')
                    ->where('wsd.work_date', $date)
                    ->where('ws.start_date', '<=', $date)
                    ->where('ws.end_date', '>=', $date)
                    ->where('wsd.is_off', false)
                    ->select('s.name_shift')
                    ->orderByDesc('ws.start_date')
                    ->limit(1);
            }, 'name_shift')

            ->whereExists(function ($query) use ($date) {
                $query->select(DB::raw(1))
                    ->from('work_schedule_days as wsd')
                    ->join(
                        'work_schedules as ws',
                        'ws.id',
                        '=',
                        'wsd.work_schedule_id'
                    )
                    ->whereColumn('ws.employee_id', 'e.id')
                    ->where('wsd.work_date', $date)
                    ->where('ws.start_date', '<=', $date)
                    ->where('ws.end_date', '>=', $date)
                    ->where('wsd.is_off', false);
            })

            ->whereNotExists(function ($query) use ($date) {
                $query->select(DB::raw(1))
                    ->from('attendances as a')
                    ->whereColumn('a.employee_id', 'e.id')
                    ->where('a.tanggal', $date);
            })
            ->whereNotExists(function ($query) use ($date) {
                $query->select(DB::raw(1))
                    ->from('leaves as l')
                    ->whereColumn('l.employee_id', 'e.id')
                    ->where('l.status', 'approved')
                    ->where('l.start_date', '<=', $date)
                    ->where('l.end_date', '>=', $date);
            })

            ->where('e.status', '!=', 'inactive')

            ->when($request->filled('search'), function ($query) use ($request) {
                $search = $request->search;
                $query->where(function ($q) use ($search) {
                    $q->where('e.name', 'like', "%{$search}%")
                        ->orWhere('e.employee_code', 'like', "%{$search}%");
                });
            })
            ->when($businessUnitId, function ($query) use ($businessUnitId) {
                $query->whereExists(function ($subQuery) use ($businessUnitId) {
                    $subQuery->select(DB::raw(1))
                        ->from('offices as office_filter')
                        ->whereColumn('office_filter.id', 'e.office_id')
                        ->where('office_filter.business_unit_id', $businessUnitId);
                });
            })

            ->when($officeId, function ($query) use ($officeId) {
                $query->where('e.office_id', $officeId);
            })

            ->orderBy('e.name')

            ->paginate($perPage)
            ->withQueryString();

        return Inertia::render(
            'kehadiran/monitoring-absensi/index',
            [
                'employees' => MonitoringAbsensiResource::collection($employees)
                    ->response()
                    ->getData(true),
                'offices' => Office::select(['id', 'name'])->get(),
                'businessUnits' => BusinessUnit::where('status', 'active')
                    ->select('id', 'name')
                    ->orderBy('name')
                    ->get(),

                'filters' => [
                    'search' => $request->search,
                    'perPage' => $perPage,
                    'office_id' => $officeId,
                      'business_unit_id' => $businessUnitId,
                    'date' => $date,
                ],

                'today' => $date,
            ]
        );
    }
}

<?php

namespace App\Http\Controllers\Web;

use App\Http\Controllers\Controller;
use App\Http\Resources\Web\MonitoringNotReadyResource;
use App\Models\BusinessUnit;
use App\Models\Office;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Inertia\Inertia;

class MonitoringNotReadyController extends Controller
{
    public function index(Request $request)
    {
        $request->validate([
            'search' => ['nullable', 'string'],
            'office_id' => ['nullable'],
            'business_unit_id' => ['nullable'],
        ]);

        $perPage = $request->integer('perPage', 10);
        $officeId = $request->input('office_id');

        if ($officeId === 'all' || $officeId === '') {
            $officeId = null;
        }

        $businessUnitId = $request->input('business_unit_id');

        if ($businessUnitId === 'all' || $businessUnitId === '') {
            $businessUnitId = null;
        }

        $workSchedules = DB::table('work_schedules as ws')
            ->join('employees as e', 'e.id', '=', 'ws.employee_id')
            ->leftJoin('offices as o', 'o.id', '=', 'e.office_id')

            ->select([
                'ws.id',
                'ws.employee_id',

                'e.employee_code',
                'e.name',

                'o.name as office_name',

                'ws.start_date',
                'ws.end_date',

                'ws.is_ready',
            ])

            ->whereNotExists(function ($query) {
                $query->select(DB::raw(1))
                    ->from('work_schedules as ws_newer')
                    ->whereColumn(
                        'ws_newer.employee_id',
                        'ws.employee_id'
                    )
                    ->where(function ($q) {
                        $q->whereColumn(
                            'ws_newer.start_date',
                            '>',
                            'ws.start_date'
                        )
                            ->orWhere(function ($subQuery) {
                                $subQuery->whereColumn(
                                    'ws_newer.start_date',
                                    '=',
                                    'ws.start_date'
                                )
                                    ->whereColumn(
                                        'ws_newer.id',
                                        '>',
                                        'ws.id'
                                    );
                            });
                    });
            })
            ->where('ws.is_ready', false)
            ->where('e.status', '!=', 'inactive')
            ->when($request->filled('search'), function ($query) use ($request) {
                $search = $request->input('search');

                $query->where(function ($q) use ($search) {
                    $q->where('e.name', 'like', "%{$search}%")
                        ->orWhere('e.employee_code', 'like', "%{$search}%");
                });
            })

            ->when($businessUnitId, function ($query) use ($businessUnitId) {
                $query->whereExists(function ($subQuery) use ($businessUnitId) {
                    $subQuery->select(DB::raw(1))
                        ->from('offices as office_filter')
                        ->whereColumn(
                            'office_filter.id',
                            'e.office_id'
                        )
                        ->where(
                            'office_filter.business_unit_id',
                            $businessUnitId
                        );
                });
            })

            ->when($officeId, function ($query) use ($officeId) {
                $query->where('e.office_id', $officeId);
            })

            ->orderByDesc('ws.start_date')
            ->orderBy('e.name')

            ->paginate($perPage)
            ->withQueryString();

        return Inertia::render(
            'pengajuan/monitoring-notready/index',
            [
                'workSchedules' => MonitoringNotReadyResource::collection(
                    $workSchedules
                )->response()->getData(true),

                'offices' => Office::select([
                    'id',
                    'name',
                ])->orderBy('name', 'asc')->get(),

                'businessUnits' => BusinessUnit::where('status', 'active')
                    ->select([
                        'id',
                        'name',
                    ])
                    ->orderBy('name', 'asc')
                    ->get(),

                'filters' => [
                    'search' => $request->search,
                    'perPage' => $perPage,
                    'office_id' => $officeId,
                    'business_unit_id' => $businessUnitId,
                ],
            ]
        );
    }
}

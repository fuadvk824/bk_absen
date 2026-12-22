<?php

namespace App\Http\Controllers\Web;

use App\Http\Controllers\Controller;
use App\Http\Resources\Web\AttendanceDeviceResource;
use App\Models\Attendance;
use App\Models\BusinessUnit;
use App\Models\Office;
use Carbon\Carbon;
use Illuminate\Http\Request;
use Inertia\Inertia;

class AttendanceDeviceController extends Controller
{
    public function index(Request $request)
    {
        $perPage = $request->integer('perPage', 10);

        $deviceType = $request->get('deviceType', 'all');

        if (!in_array($deviceType, ['all', 'apk', 'pwa'], true)) {
            $deviceType = 'all';
        }

        $officeId = $request->integer('office_id') ?: null;
        $businessUnitId = $request->integer('business_unit_id') ?: null;

        $timezone = 'Asia/Jakarta';
        $today = Carbon::now($timezone)->startOfDay();

        if ($today->day >= 26) {
            $periodStart = $today->copy()
                ->startOfMonth()
                ->day(26);
        } else {
            $periodStart = $today->copy()
                ->subMonthNoOverflow()
                ->startOfMonth()
                ->day(26);
        }

        $periodEnd = $periodStart->copy()
            ->addMonthNoOverflow()
            ->day(25);

        $startDate = $periodStart->toDateString();
        $endDate = $periodEnd->toDateString();


        $latestAttendances = Attendance::query()
            ->selectRaw('employee_id, MAX(tanggal) as latest_date')
            ->whereBetween('tanggal', [$startDate, $endDate])
            ->groupBy('employee_id');

        $baseQuery = function () use ($latestAttendances) {
            return Attendance::query()
                ->joinSub(
                    $latestAttendances,
                    'latest_attendances',
                    function ($join) {
                        $join->on(
                            'attendances.employee_id',
                            '=',
                            'latest_attendances.employee_id'
                        )->on(
                            'attendances.tanggal',
                            '=',
                            'latest_attendances.latest_date'
                        );
                    }
                )
                ->select('attendances.*');
        };

        $applyOrganizationFilters = function ($query) use (
            $officeId,
            $businessUnitId
        ) {
            $query
                ->when($officeId, function ($query) use ($officeId) {
                    $query->whereHas('employee', function ($employee) use ($officeId) {
                        $employee->where('office_id', $officeId);
                    });
                })
                ->when($businessUnitId, function ($query) use ($businessUnitId) {
                    $query->whereHas('employee.office', function ($office) use ($businessUnitId) {
                        $office->where(
                            'business_unit_id',
                            $businessUnitId
                        );
                    });
                });

            return $query;
        };

        $deviceCounts = [
            'all' => $applyOrganizationFilters(
                $baseQuery()
            )->count(),

            'apk' => $applyOrganizationFilters(
                $baseQuery()
            )
                ->where('attendances.device', 'like', 'apk-%')
                ->count(),

            'pwa' => $applyOrganizationFilters(
                $baseQuery()
            )
                ->where('attendances.device', 'like', 'pwa-%')
                ->count(),
        ];

        $attendances = $applyOrganizationFilters(
            $baseQuery()
        )
            ->with(['employee.office'])

            ->when(
                in_array($deviceType, ['apk', 'pwa'], true),
                function ($query) use ($deviceType) {
                    $query->where(
                        'attendances.device',
                        'like',
                        $deviceType . '-%'
                    );
                }
            )

            ->when($request->filled('search'), function ($query) use ($request) {
                $search = $request->search;

                $query->where(function ($q) use ($search) {
                    $q->whereHas('employee', function ($employee) use ($search) {
                        $employee->where('name', 'like', "%{$search}%")
                            ->orWhereHas('office', function ($office) use ($search) {
                                $office->where(
                                    'name',
                                    'like',
                                    "%{$search}%"
                                );
                            });
                    })->orWhere(
                        'attendances.device',
                        'like',
                        "%{$search}%"
                    );
                });
            })

            ->orderByDesc('attendances.tanggal')
            ->paginate($perPage)
            ->withQueryString();

        $businessUnits = BusinessUnit::query()
            ->where('status', 'active')
            ->orderBy('name')
            ->get(['id', 'name']);

        $offices = Office::query()
            ->orderBy('name')
            ->get(['id', 'name', 'business_unit_id']);

        return Inertia::render('developer/attendance-device-logs/index', [
            'attendances' => AttendanceDeviceResource::collection($attendances)
                ->response()
                ->getData(true),

            'deviceCounts' => $deviceCounts,
            'businessUnits' => $businessUnits,
            'offices' => $offices,

            'filters' => [
                'search' => $request->search,
                'perPage' => $perPage,
                'deviceType' => $deviceType,
                'office_id' => $officeId,
                'business_unit_id' => $businessUnitId,
            ],

            'period' => [
                'start' => $startDate,
                'end' => $endDate,
            ],
        ]);
    }
}

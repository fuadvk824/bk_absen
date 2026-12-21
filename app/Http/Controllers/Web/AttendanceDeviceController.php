<?php

namespace App\Http\Controllers\Web;

use App\Http\Controllers\Controller;
use App\Http\Resources\Web\AttendanceDeviceResource;
use App\Models\Attendance;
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

        // Periode absensi tanggal 26 sampai 25.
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

        // Query dasar periode aktif.
        $baseQuery = function () use ($startDate, $endDate) {
            return Attendance::query()
                ->whereBetween('tanggal', [$startDate, $endDate]);
        };

        // Hitung karyawan unik, bukan jumlah record attendance.
        $deviceCounts = [
            'all' => $baseQuery()
                ->distinct()
                ->count('employee_id'),

            'apk' => $baseQuery()
                ->where('device', 'like', 'apk-%')
                ->distinct()
                ->count('employee_id'),

            'pwa' => $baseQuery()
                ->where('device', 'like', 'pwa-%')
                ->distinct()
                ->count('employee_id'),
        ];

        // Data tabel tetap menampilkan record attendance.
        $attendances = $baseQuery()
            ->with(['employee.office'])
            ->when(
                in_array($deviceType, ['apk', 'pwa'], true),
                function ($query) use ($deviceType) {
                    $query->where(
                        'device',
                        'like',
                        $deviceType . '-%'
                    );
                }
            )
            ->when($request->filled('search'), function ($query) use ($request) {
                $search = $request->search;

                $query->where(function ($q) use ($search) {
                    $q->whereHas('employee', function ($employee) use ($search) {
                        $employee->where(
                            'name',
                            'like',
                            "%{$search}%"
                        )->orWhereHas('office', function ($office) use ($search) {
                            $office->where(
                                'name',
                                'like',
                                "%{$search}%"
                            );
                        });
                    })->orWhere(
                        'device',
                        'like',
                        "%{$search}%"
                    );
                });
            })
            ->latest('tanggal')
            ->paginate($perPage)
            ->withQueryString();

        return Inertia::render('developer/attendance-device-logs/index', [
            'attendances' => AttendanceDeviceResource::collection($attendances)
                ->response()
                ->getData(true),

            'deviceCounts' => $deviceCounts,

            'filters' => [
                'search' => $request->search,
                'perPage' => $perPage,
                'deviceType' => $deviceType,
            ],

            'period' => [
                'start' => $startDate,
                'end' => $endDate,
            ],
        ]);
    }
}

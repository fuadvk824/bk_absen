<?php

namespace App\Http\Controllers\Web;


use App\Http\Controllers\Controller;
use App\Http\Resources\Web\AttendanceSyncLogResource;
use App\Models\AttendanceSyncLog;
use Illuminate\Http\Request;
use Inertia\Inertia;

class AttendanceSyncLogController extends Controller
{
    public function index(Request $request)
    {
        $perPage = $request->integer('perPage', 10);

        $date = $request->input('date');
        $search = $request->get('search');

        $logs = AttendanceSyncLog::query()
            ->with('employee:id,name')

            ->when($date, function ($q) use ($date) {
                $q->whereDate('created_at', $date);
            })

            ->when($search, function ($q) use ($search) {
                $q->where(function ($query) use ($search) {
                    $query->where('client_event_id', 'like', "%{$search}%")
                        ->orWhere('report_id', 'like', "%{$search}%")
                        ->orWhere('employee_id', 'like', "%{$search}%")
                        ->orWhere('user_id', 'like', "%{$search}%")
                        ->orWhere('attendance_type', 'like', "%{$search}%")
                        ->orWhere('error_stage', 'like', "%{$search}%")
                        ->orWhere('error_code', 'like', "%{$search}%")
                        ->orWhere('error_message', 'like', "%{$search}%");
                });
            })

            ->latest('created_at')
            ->paginate($perPage)
            ->withQueryString();

        return Inertia::render('developer/attendance-sync-logs/index', [
            'logs' => AttendanceSyncLogResource::collection($logs)
                ->response()
                ->getData(true),

            'filters' => [
                'search' => $search,
                'perPage' => $perPage,
                'date' => $date,
            ],
        ]);
    }
}

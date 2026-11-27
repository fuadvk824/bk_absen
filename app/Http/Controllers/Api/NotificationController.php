<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Http\Resources\Api\NotificationResource;
use App\Models\Employee;
use App\Models\Notification;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\AnonymousResourceCollection;

class NotificationController extends Controller
{
    private function employee(Request $request): Employee
    {
        return Employee::query()
            ->where('user_id', $request->user()->id)
            ->whereIn('status', ['magang', 'kontrak'])
            ->firstOrFail();
    }

    public function index(Request $request): AnonymousResourceCollection
    {
        $employee = $this->employee($request);

        $perPage = min(
            max($request->integer('perPage', 15), 1),
            100
        );

        $notifications = Notification::query()
            ->where('employee_id', $employee->id)
            ->with('campaign')
            ->latest()
            ->paginate($perPage);

        return NotificationResource::collection($notifications);
    }

    public function unreadCount(Request $request)
    {
        $employee = $this->employee($request);

        $count = Notification::query()
            ->where('employee_id', $employee->id)
            ->unread()
            ->count();

        return response()->json([
            'unread_count' => $count,
        ]);
    }

    public function markAsRead(Request $request, int $notification)
    {
        $employee = $this->employee($request);

        $notification = Notification::query()
            ->where('employee_id', $employee->id)
            ->whereKey($notification)
            ->firstOrFail();

        if ($notification->read_at === null) {
            $notification->update([
                'read_at' => now(),
            ]);
        }

        $notification->load('campaign');

        return response()->json([
            'message' => 'Notifikasi berhasil ditandai sudah dibaca.',
            'notification' => new NotificationResource($notification),
        ]);
    }

    public function readAll(Request $request)
    {
        $employee = $this->employee($request);

        $updated = Notification::query()
            ->where('employee_id', $employee->id)
            ->unread()
            ->update([
                'read_at' => now(),
                'updated_at' => now(),
            ]);

        return response()->json([
            'message' => 'Semua notifikasi berhasil ditandai sudah dibaca.',
            'updated_count' => $updated,
        ]);
    }
}

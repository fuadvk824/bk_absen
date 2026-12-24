<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use Illuminate\Http\Request;
use App\Models\AttendanceSyncLog;

class AttendanceSyncLogController extends Controller
{
    public function store(Request $request)
    {
        $validated = $request->validate([
            'client_event_id' => [
                'required',
                'uuid',
            ],

            'report_id' => [
                'required',
                'uuid',
            ],

            'attendance_type' => [
                'required',
            ],

            'attendance_at' => [
                'nullable',
                'date',
            ],

            'error_stage' => [
                'required',
                'string',
                'max:60',
            ],

            'http_status' => [
                'nullable',
                'integer',
                'between:100,599',
            ],

            'error_code' => [
                'nullable',
                'string',
                'max:100',
            ],

            'error_message' => [
                'required',
                'string',
                'max:10000',
            ],

            'attempt_number' => [
                'required',
                'integer',
                'min:1',
                'max:65535',
            ],

            'app_version' => [
                'nullable',
                'string',
                'max:50',
            ],

            'device_info' => [
                'nullable',
                'string',
                'max:255',
            ],

            'metadata' => [
                'nullable',
                'array',
            ],
        ]);

        $user = $request->user();
        if (!$user->employee) {
            return response()->json([
                'success' => false,
                'message' => 'Akun tidak terhubung dengan data karyawan',
            ], 422);
        }

        $employeeId = $user->employee?->id;

        $log = AttendanceSyncLog::updateOrCreate(
            [
                'report_id' => $validated['report_id'],
            ],
            [
                'user_id' => $user->id,
                'employee_id' => $employeeId,

                'client_event_id' => $validated['client_event_id'],
                'attendance_type' => $validated['attendance_type'],
                'attendance_at' => $validated['attendance_at'] ?? null,

                'error_stage' => $validated['error_stage'],
                'http_status' => $validated['http_status'] ?? null,
                'error_code' => $validated['error_code'] ?? null,
                'error_message' => $validated['error_message'],

                'attempt_number' => $validated['attempt_number'],

                'app_version' => $validated['app_version'] ?? null,
                'device_info' => $validated['device_info'] ?? null,
                'metadata' => $validated['metadata'] ?? null,

                'status' => 'failed',
            ]
        );

        return response()->json([
            'success' => true,
            'message' => 'Laporan sinkronisasi berhasil disimpan',
            'data' => [
                'id' => $log->id,
                'status' => $log->status,
            ],
        ], 201);
    }
}

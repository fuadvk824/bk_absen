<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class AttendanceSyncLog extends Model
{
    protected $fillable = [
        'user_id',
        'employee_id',
        'client_event_id',
        'report_id',
        'attendance_type',
        'attendance_at',
        'error_stage',
        'http_status',
        'error_code',
        'error_message',
        'attempt_number',
        'app_version',
        'device_info',
        'metadata',
        'status',
        'resolved_at',
    ];

    protected function casts(): array
    {
        return [
            'attendance_at' => 'datetime',
            'resolved_at' => 'datetime',
            'metadata' => 'array',
        ];
    }


    public function employee()
    {
        return $this->belongsTo(Employee::class);
    }
}

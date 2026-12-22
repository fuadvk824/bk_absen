
export interface AttendanceSyncLog {
    id: number;
    employee_id: number | null;
    employee_name: string;

    attendance_type: string;
    attendance_at: string | null;

    error_stage: string;
    http_status: number | null;
    error_code: string | null;
    error_message: string;

    attempt_number: number;
    status: string;

    is_duplicate: boolean;

    created_at: string | null;
}

// export interface AttendanceSyncLog {
//     id: number;

//     user_id: number | null;
//     employee_id: number | null;

//     client_event_id: string;
//     report_id: string;

//     attendance_type: 'checkin' | 'checkout' | string;
//     attendance_at: string | null;

//     error_stage: string;
//     http_status: number | null;
//     error_code: string | null;
//     error_message: string;

//     attempt_number: number;

//     app_version: string | null;
//     device_info: string | null;

//     metadata: Record<string, unknown> | null;

//     status: 'failed' | 'resolved' | string;

//     resolved_at: string | null;
//     created_at: string | null;
//     updated_at: string | null;
// }


import type { ColumnDef } from '@tanstack/react-table';

import type { AttendanceSyncLog } from '@/types/type-table/attendance-sync-log';

const formatDate = (value: string | null) => {
    if (!value) return '-';

    return new Intl.DateTimeFormat('id-ID', {
        dateStyle: 'medium',
        timeStyle: 'short',
    }).format(new Date(value));
};

export const columnAttendanceSyncLogs: ColumnDef<AttendanceSyncLog>[] = [
    {
        id: 'nomor',
        header: () => (
            <div className="flex w-10! items-center justify-center">
                No.
            </div>
        ),
        cell: ({ row }) => (
            <div className="w-10! text-center">
                {row.index + 1}.
            </div>
        ),
        enableHiding: false,
    },

    {
        accessorKey: 'employee_id',
        header: 'Employee ID',
        cell: ({ row }) => (
            <span className="text-xs text-muted-foreground">
                {row.original.employee_id ?? '-'}
            </span>
        ),
    },

    {
        accessorKey: 'attendance_type',
        header: 'Type',
        cell: ({ row }) => {
            const type = row.original.attendance_type;

            return (
                <span className="text-xs font-medium uppercase">
                    {type}
                </span>
            );
        },
    },

    {
        accessorKey: 'attendance_at',
        header: 'Attendance At',
        cell: ({ row }) => (
            <span className="text-xs whitespace-nowrap">
                {formatDate(row.original.attendance_at)}
            </span>
        ),
    },

    {
        accessorKey: 'error_stage',
        header: 'Error Stage',
        cell: ({ row }) => (
            <span className="text-xs">
                {row.original.error_stage}
            </span>
        ),
    },

    {
        accessorKey: 'http_status',
        header: 'HTTP',
        cell: ({ row }) => (
            <span className="text-xs">
                {row.original.http_status ?? '-'}
            </span>
        ),
    },

    {
        accessorKey: 'error_code',
        header: 'Error Code',
        cell: ({ row }) => (
            <span className="text-xs text-muted-foreground">
                {row.original.error_code ?? '-'}
            </span>
        ),
    },

    {
        accessorKey: 'error_message',
        header: 'Error Message',
        cell: ({ row }) => (
            <div
                className="max-w-64 truncate text-xs"
                title={row.original.error_message}
            >
                {row.original.error_message}
            </div>
        ),
    },

    {
        accessorKey: 'attempt_number',
        header: 'Attempt',
        cell: ({ row }) => (
            <div className="text-center text-xs">
                {row.original.attempt_number}x
            </div>
        ),
    },

    {
        accessorKey: 'status',
        header: 'Status',
        cell: ({ row }) => {
            const status = row.original.status;
            const resolved = status === 'resolved';

            return (
                <span
                    className={`inline-flex rounded-md px-2 py-1 text-[11px] font-medium ${
                        resolved
                            ? 'bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-400'
                            : 'bg-red-100 text-red-700 dark:bg-red-900/30 dark:text-red-400'
                    }`}
                >
                    {status.toUpperCase()}
                </span>
            );
        },
    },

    {
        accessorKey: 'created_at',
        header: 'Created At',
        cell: ({ row }) => (
            <span className="text-xs whitespace-nowrap text-muted-foreground">
                {formatDate(row.original.created_at)}
            </span>
        ),
    },
];

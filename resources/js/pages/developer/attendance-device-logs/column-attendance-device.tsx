import type { ColumnDef } from '@tanstack/react-table';
import type { AttendanceDevice } from '@/types/type-table/attendance-device';

export const columnAttendanceDevice: ColumnDef<AttendanceDevice>[] = [
    {
        id: 'nomor',
        header: () => <div className="flex w-10! items-center justify-center">No.</div>,
        cell: ({ row }) => <div className="w-10! text-center">{row.index + 1}.</div>,
    },
    {
        accessorKey: 'employee_name',
        header: 'Nama Karyawan',
        cell: ({ row }) => <span className="font-medium">{row.original.employee_name}</span>,
    },
    {
        accessorKey: 'office_name',
        header: 'Nama Office',
        cell: ({ row }) => row.original.office_name,
    },
    {
        accessorKey: 'device',
        header: 'Device',
        cell: ({ row }) => <span className="text-xs text-muted-foreground">{row.original.device}</span>,
    },
];

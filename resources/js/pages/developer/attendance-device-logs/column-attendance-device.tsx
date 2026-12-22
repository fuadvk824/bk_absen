import type { ColumnDef } from '@tanstack/react-table';
import { Badge } from '@/components/ui/badge';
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
        accessorKey: 'platform',
        header: 'Platform',
        cell: ({ row }) => {
            const platform = row.original.platform;

            return (
                <Badge variant={platform === 'APK' ? 'default' : platform === 'PWA' ? 'secondary' : 'destructive'}>
                    {platform}
                </Badge>
            );
        },
    },
    {
        accessorKey: 'version',
        header: 'Versi Aplikasi',
        cell: ({ row }) => <span className="text-xs font-medium text-muted-foreground">{row.original.version}</span>,
    },
    {
        accessorKey: 'tanggal',
        header: 'Absensi Terakhir',
        cell: ({ row }) => <span className="text-xs text-muted-foreground">{row.original.tanggal}</span>,
    },
];

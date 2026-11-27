import { Badge } from '@/components/ui/badge';
import { ColumnDef } from '@tanstack/react-table';
import { NotificationRecipient } from '@/types/type-table/notification';

export const columns: ColumnDef<NotificationRecipient>[] = [
    {
        accessorKey: 'employee.employee_code',
        header: 'Kode Karyawan',
        cell: ({ row }) => <span>{row.original.employee?.employee_code ?? '-'}</span>,
    },
    {
        accessorKey: 'employee.name',
        header: 'Nama Karyawan',
        cell: ({ row }) => <span className="font-medium">{row.original.employee?.name ?? '-'}</span>,
    },
    {
        accessorKey: 'employee.office',
        header: 'Kantor',
        cell: ({ row }) => <span>{row.original.employee?.office ?? '-'}</span>,
    },
    {
        accessorKey: 'employee.status',
        header: 'Status Karyawan',
        cell: ({ row }) => {
            const status = row.original.employee?.status;

            return (
                <Badge variant="secondary">
                    {status === 'magang' ? 'Magang' : status === 'kontrak' ? 'Kontrak' : (status ?? '-')}
                </Badge>
            );
        },
    },
    {
        accessorKey: 'is_read',
        header: 'Status Notifikasi',
        cell: ({ row }) => (
            <Badge variant={row.original.is_read ? 'default' : 'destructive'}>
                {row.original.is_read ? 'Sudah Dibaca' : 'Belum Dibaca'}
            </Badge>
        ),
    },
    {
        accessorKey: 'read_at',
        header: 'Waktu Dibaca',
        cell: ({ row }) => {
            const readAt = row.original.read_at;

            return readAt ? new Date(readAt).toLocaleString('id-ID') : '-';
        },
    },
];

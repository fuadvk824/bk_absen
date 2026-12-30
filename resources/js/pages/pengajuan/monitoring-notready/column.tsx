import { MonitoringNotReady } from '@/types/pengajuan/monitoring-notready';
import { ColumnDef } from '@tanstack/react-table';

export const columns: ColumnDef<MonitoringNotReady>[] = [
    {
        id: 'nomor',
        header: () => <div className="flex w-10! items-center justify-center">No.</div>,
        cell: ({ row }) => <div className="w-10! text-center">{row.index + 1}.</div>,
    },
    {
        accessorKey: 'employee_code',
        header: 'Kode Karyawan',
        cell: ({ row }) => <span className="font-medium">{row.original.employee_code}</span>,
    },
    {
        accessorKey: 'name',
        header: 'Nama Karyawan',
        cell: ({ row }) => <span className="font-medium">{row.original.name}</span>,
    },
    {
        accessorKey: 'office_name',
        header: 'Kantor',
        cell: ({ row }) => row.original.office_name ?? '-',
    },
    {
        accessorKey: 'start_date',
        header: 'Tanggal Mulai',
        cell: ({ row }) => row.original.start_date,
    },
    {
        accessorKey: 'end_date',
        header: 'Tanggal Selesai',
        cell: ({ row }) => row.original.end_date,
    },
    {
        accessorKey: 'is_ready',
        header: 'Status',
        cell: ({ row }) => {
            const isReady = row.original.is_ready;

            return (
                <span
                    className={`inline-flex rounded-full px-2.5 py-1 text-xs font-medium ${
                        isReady ? 'bg-green-100 text-green-700' : 'bg-red-100 text-red-700'
                    }`}
                >
                    {isReady ? 'Sudah Pengajuan' : 'Belum Pengajuan'}
                </span>
            );
        },
    },
];

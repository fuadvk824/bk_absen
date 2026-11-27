import { ColumnDef } from '@tanstack/react-table';
import { MonitoringAbsensi } from '@/types/kehadiran/monitoring-absensi';

export const columns: ColumnDef<MonitoringAbsensi>[] = [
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
        accessorKey: 'department_name',
        header: 'Departemen',
        cell: ({ row }) => row.original.department_name ?? '-',
    },
    {
        accessorKey: 'position_name',
        header: 'Jabatan',
        cell: ({ row }) => row.original.position_name ?? '-',
    },
    {
        accessorKey: 'name_shift',
        header: 'Shift',
        cell: ({ row }) => row.original.name_shift ?? '-',
    },
    {
        accessorKey: 'status',
        header: 'Status Karyawan',
        cell: ({ row }) => {
            const status = row.original.status;

            const labels: Record<string, string> = {
                new: 'Baru',
                magang: 'Magang',
                kontrak: 'Kontrak',
                inactive: 'Tidak Aktif',
            };

            return labels[status] ?? status;
        },
    },
    {
        id: 'attendance_status',
        header: 'Status Absensi',
        cell: () => (
            <span className="inline-flex rounded-full bg-red-100 px-2.5 py-1 text-xs font-medium text-red-700">
                Belum Absen
            </span>
        ),
    },
];

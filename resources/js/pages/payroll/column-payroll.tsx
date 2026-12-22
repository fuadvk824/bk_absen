import type { ColumnDef } from '@tanstack/react-table';
import { router } from '@inertiajs/react';
import { route } from 'ziggy-js';

import { MoreHorizontal, Eye, FileText, Lock } from 'lucide-react';

import { Button } from '@/components/ui/button';
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from '@/components/ui/dropdown-menu';

import {
    AlertDialog,
    AlertDialogAction,
    AlertDialogCancel,
    AlertDialogContent,
    AlertDialogDescription,
    AlertDialogFooter,
    AlertDialogHeader,
    AlertDialogMedia,
    AlertDialogTitle,
    AlertDialogTrigger,
} from '@/components/ui/alert-dialog';
import { Payroll } from '@/types/payroll/payrollList';

const formatRupiah = (value: number) =>
    new Intl.NumberFormat('id-ID', {
        style: 'currency',
        currency: 'IDR',
        maximumFractionDigits: 0,
    }).format(value);

const formatDate = (date: string) =>
    new Date(`${date}T00:00:00`).toLocaleDateString('id-ID', {
        day: '2-digit',
        month: 'short',
        year: 'numeric',
    });

const handleLock = (id: number) => {
    router.patch(
        route('payroll.lock', { payroll: id }),
        {},
        {
            preserveScroll: true,
        },
    );
};

export const columnPayrolls: ColumnDef<Payroll>[] = [
    {
        id: 'nomor',
        header: () => <div className="flex w-10! items-center justify-center">No.</div>,
        cell: ({ row }) => <div className="w-10! text-center">{row.index + 1}.</div>,
    },
    {
        accessorKey: 'employee.employee_code',
        header: 'Kode Karyawan',
        cell: ({ row }) => (
            <span className="text-xs text-muted-foreground">{row.original.employee?.employee_code ?? '-'}</span>
        ),
    },
    {
        accessorKey: 'employee.name',
        header: 'Nama Karyawan',
        cell: ({ row }) => <span className="font-medium">{row.original.employee?.name ?? '-'}</span>,
    },
    {
        id: 'office',
        header: 'Kantor',
        cell: ({ row }) => row.original.employee?.office?.name ?? '-',
    },
    {
        id: 'department',
        header: 'Departemen',
        cell: ({ row }) => row.original.employee?.department?.name ?? '-',
    },
    {
        id: 'period',
        header: 'Periode Payroll',
        cell: ({ row }) => (
            <div className="text-xs">
                {formatDate(row.original.period_start)}
                <span className="mx-1">-</span>
                {formatDate(row.original.period_end)}
            </div>
        ),
    },
    {
        accessorKey: 'basic_salary',
        header: 'Gaji Pokok',
        cell: ({ row }) => <span className="text-xs">{formatRupiah(Number(row.original.basic_salary))}</span>,
    },
    {
        accessorKey: 'total_additions',
        header: 'Tambahan',
        cell: ({ row }) => (
            <span className="text-xs text-green-600">{formatRupiah(Number(row.original.total_additions))}</span>
        ),
    },
    {
        accessorKey: 'total_deductions',
        header: 'Potongan',
        cell: ({ row }) => (
            <span className="text-xs text-red-600">{formatRupiah(Number(row.original.total_deductions))}</span>
        ),
    },
    {
        accessorKey: 'net_salary',
        header: 'Gaji Bersih',
        cell: ({ row }) => <span className="text-xs font-semibold">{formatRupiah(Number(row.original.net_salary))}</span>,
    },
    {
        accessorKey: 'is_locked',
        header: 'Status',
        cell: ({ row }) => {
            const isLocked = row.original.is_locked === 'lunas';

            return (
                <span
                    className={`rounded-md px-2 py-1 text-[11px] font-medium ${
                        isLocked ? 'bg-green-100 text-green-700' : 'bg-yellow-100 text-yellow-700'
                    }`}
                >
                    {isLocked ? 'Lunas' : 'Belum Lunas'}
                </span>
            );
        },
    },
    {
        id: 'actions',
        header: 'Action',
        enableHiding: false,
        cell: ({ row }) => {
            const payroll = row.original;

            return (
                <DropdownMenu>
                    <DropdownMenuTrigger asChild>
                        <Button variant="ghost" size="icon">
                            <MoreHorizontal />
                        </Button>
                    </DropdownMenuTrigger>

                    <DropdownMenuContent align="end">
                        <DropdownMenuItem
                            className="cursor-pointer"
                            onClick={() =>
                                router.get(
                                    route('payroll.show', {
                                        payroll: payroll.id,
                                    }),
                                )
                            }
                        >
                            <Eye className="h-4 w-4" />
                            Detail Payroll
                        </DropdownMenuItem>

                        <DropdownMenuItem
                            className="cursor-pointer"
                            onClick={() =>
                                window.open(
                                    route('payroll.pdf', {
                                        payroll: payroll.id,
                                    }),
                                    '_blank',
                                )
                            }
                        >
                            <FileText className="h-4 w-4" />
                            Cetak Slip Gaji
                        </DropdownMenuItem>

                        {payroll.is_locked !== 'lunas' && (
                            <AlertDialog>
                                <AlertDialogTrigger asChild>
                                    <DropdownMenuItem
                                        className="cursor-pointer text-green-600"
                                        onSelect={(e) => e.preventDefault()}
                                    >
                                        <Lock className="h-4 w-4" />
                                        Tandai Lunas
                                    </DropdownMenuItem>
                                </AlertDialogTrigger>

                                <AlertDialogContent size="sm">
                                    <AlertDialogHeader>
                                        <AlertDialogMedia>
                                            <Lock className="text-green-600" />
                                        </AlertDialogMedia>

                                        <AlertDialogTitle>Konfirmasi Payroll</AlertDialogTitle>

                                        <AlertDialogDescription>
                                            Apakah kamu yakin ingin menandai payroll{' '}
                                            <span className="font-semibold">{payroll.employee?.name}</span> sebagai lunas?
                                        </AlertDialogDescription>
                                    </AlertDialogHeader>

                                    <AlertDialogFooter>
                                        <AlertDialogCancel className="cursor-pointer">Batal</AlertDialogCancel>

                                        <AlertDialogAction
                                            className="cursor-pointer bg-green-600"
                                            onClick={() => handleLock(payroll.id)}
                                        >
                                            Ya, Tandai Lunas
                                        </AlertDialogAction>
                                    </AlertDialogFooter>
                                </AlertDialogContent>
                            </AlertDialog>
                        )}
                    </DropdownMenuContent>
                </DropdownMenu>
            );
        },
    },
];

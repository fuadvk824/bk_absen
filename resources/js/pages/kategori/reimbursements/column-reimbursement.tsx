import { router } from '@inertiajs/react';
import type { ColumnDef } from '@tanstack/react-table';
import { MoreHorizontal, SquarePen, Trash2, FileText } from 'lucide-react';
import { route } from 'ziggy-js';
import { useState } from 'react';
import { toast } from 'sonner';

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
import { Reimbursement } from '@/types/kategori/reimbursement';

const handleDelete = (id: number) => {
    router.delete(route('reimbursement.destroy', id), {
        preserveScroll: true,
        onSuccess: (page: any) => {
            if (page.props.flash?.success) {
                toast.success(page.props.flash.success);
            }
        },
    });
};

export const columnReimbursements = (onEdit: (reimbursement: Reimbursement) => void): ColumnDef<Reimbursement>[] => [
    {
        id: 'nomor',
        header: () => <div className="w-10 text-center">No.</div>,
        cell: ({ row }) => <div className="w-10 text-center">{row.index + 1}.</div>,
    },
    {
        accessorKey: 'employee.name',
        header: 'Karyawan',
        cell: ({ row }) => {
            const employee = row.original.employee;

            return (
                <div>
                    <p className="font-medium">{employee.name}</p>
                    <p className="text-xs text-muted-foreground">{employee.employee_code}</p>
                </div>
            );
        },
    },
    {
        accessorKey: 'date',
        header: 'Tanggal',
        cell: ({ row }) => new Date(`${row.original.date}T00:00:00`).toLocaleDateString('id-ID'),
    },
    {
        accessorKey: 'name',
        header: 'Pengeluaran',
    },
    {
        accessorKey: 'amount',
        header: 'Nominal',
        cell: ({ row }) =>
            new Intl.NumberFormat('id-ID', {
                style: 'currency',
                currency: 'IDR',
                maximumFractionDigits: 0,
            }).format(Number(row.original.amount)),
    },
    {
        accessorKey: 'status',
        header: 'Status',
        cell: ({ row }) => {
            const status = row.original.status;

            const styles = {
                pending: 'bg-yellow-100 text-yellow-700',
                approved: 'bg-green-100 text-green-700',
                rejected: 'bg-red-100 text-red-700',
            };

            return (
                <span className={`rounded-full px-2 py-1 text-xs font-medium ${styles[status]}`}>
                    {status.toUpperCase()}
                </span>
            );
        },
    },
    {
        accessorKey: 'is_paid',
        header: 'Pembayaran',
        cell: ({ row }) => (
            <span
                className={
                    row.original.is_paid ? 'text-xs font-medium text-green-600' : 'text-xs font-medium text-orange-600'
                }
            >
                {row.original.is_paid ? 'Sudah Dibayar' : 'Belum Dibayar'}
            </span>
        ),
    },
    {
        id: 'file',
        header: 'Bukti',
        cell: ({ row }) =>
            row.original.file ? (
                <a
                    href={row.original.file}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="flex items-center gap-1 text-xs text-blue-600 hover:underline"
                >
                    <FileText className="h-4 w-4" />
                    Lihat
                </a>
            ) : (
                '-'
            ),
    },
    {
        id: 'actions',
        header: 'Action',
        enableHiding: false,
        cell: ({ row }) => {
            const reimbursement = row.original;
            const [open, setOpen] = useState(false);

            return (
                <DropdownMenu open={open} onOpenChange={setOpen}>
                    <DropdownMenuTrigger asChild>
                        <Button variant="ghost" size="icon">
                            <MoreHorizontal />
                        </Button>
                    </DropdownMenuTrigger>

                    <DropdownMenuContent align="end">
                        <DropdownMenuItem onClick={() => onEdit(reimbursement)} className="cursor-pointer">
                            <SquarePen /> Edit
                        </DropdownMenuItem>

                        <AlertDialog>
                            <AlertDialogTrigger asChild>
                                <DropdownMenuItem
                                    className="cursor-pointer text-red-600"
                                    onSelect={(e) => e.preventDefault()}
                                >
                                    <Trash2 /> Delete
                                </DropdownMenuItem>
                            </AlertDialogTrigger>

                            <AlertDialogContent size="sm">
                                <AlertDialogHeader>
                                    <AlertDialogMedia>
                                        <Trash2 className="text-red-600" />
                                    </AlertDialogMedia>

                                    <AlertDialogTitle>Delete Reimbursement</AlertDialogTitle>

                                    <AlertDialogDescription>
                                        Apakah kamu yakin ingin menghapus reimbursement{' '}
                                        <span className="text-red-600 underline">{reimbursement.name}</span> milik{' '}
                                        {reimbursement.employee.name}?
                                    </AlertDialogDescription>
                                </AlertDialogHeader>

                                <AlertDialogFooter>
                                    <AlertDialogCancel>Cancel</AlertDialogCancel>

                                    <AlertDialogAction className="bg-red-600" onClick={() => handleDelete(reimbursement.id)}>
                                        Delete
                                    </AlertDialogAction>
                                </AlertDialogFooter>
                            </AlertDialogContent>
                        </AlertDialog>
                    </DropdownMenuContent>
                </DropdownMenu>
            );
        },
    },
];

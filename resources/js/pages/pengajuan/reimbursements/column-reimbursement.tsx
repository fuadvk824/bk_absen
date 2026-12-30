import { router } from '@inertiajs/react';
import type { ColumnDef } from '@tanstack/react-table';
import { route } from 'ziggy-js';
import { FileText, Check, X } from 'lucide-react';
import { toast } from 'sonner';

import { Button } from '@/components/ui/button';
import { Reimbursement } from '@/types/pengajuan/reimbursement';
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from '@/components/ui/tooltip';

const handleApproval = (id: number, status: 'approved' | 'rejected') => {
    router.patch(
        route('reimbursement.updateStatus', id),
        { status },
        {
            preserveScroll: true,
            onSuccess: (page: any) => {
                if (page.props.flash?.success) {
                    toast.success(page.props.flash.success);
                }
            },
            onError: () => {
                toast.error('Gagal memperbarui status reimbursement.');
            },
        },
    );
};

type ApprovalStatus = 'approved' | 'rejected';

export const columnReimbursements = (
    handleStatusAction: (reimbursement: Reimbursement, status: ApprovalStatus) => void,
): ColumnDef<Reimbursement>[] => [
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
        accessorKey: 'description',
        header: 'Alasan',
        cell: ({ row }) => {
            const description = row.original.description;

            if (!description) {
                return <span className="text-xs text-muted-foreground">-</span>;
            }

            return (
                <TooltipProvider delayDuration={200}>
                    <Tooltip>
                        <TooltipTrigger asChild>
                            <div className="max-w-56 cursor-help truncate text-xs">{description}</div>
                        </TooltipTrigger>

                        <TooltipContent side="top" align="start" className="max-w-md wrap-break-word">
                            <p className="text-xs leading-relaxed">{description}</p>
                        </TooltipContent>
                    </Tooltip>
                </TooltipProvider>
            );
        },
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

            return <span className={`rounded-full px-2 py-1 text-xs font-medium ${styles[status]}`}>{status}</span>;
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
        header: 'Approval',
        enableHiding: false,
        cell: ({ row }) => {
            const reimbursement = row.original;

            if (reimbursement.status !== 'pending') {
                return <span className="text-xs text-muted-foreground">Sudah diproses</span>;
            }

            return (
                <div className="flex items-center gap-1">
                    <Button
                        size="sm"
                        variant="outline"
                        className="h-8 border-green-600 text-green-600 hover:bg-green-50 hover:text-green-700"
                        onClick={() => handleStatusAction(reimbursement, 'approved')}
                    >
                        <Check className="h-3.5 w-3.5" />
                        Approve
                    </Button>

                    <Button
                        size="sm"
                        variant="outline"
                        className="h-8 border-red-600 text-red-600 hover:bg-red-50 hover:text-red-700"
                        onClick={() => handleStatusAction(reimbursement, 'rejected')}
                    >
                        <X className="h-3.5 w-3.5" />
                        Reject
                    </Button>
                </div>
            );
        },
    },
];

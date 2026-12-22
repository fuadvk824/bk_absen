import type { ColumnDef } from '@tanstack/react-table';
import { CheckCheck, MoreHorizontal, Pencil, X } from 'lucide-react';

import { Button } from '@/components/ui/button';
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from '@/components/ui/dropdown-menu';
import { OvertimeList } from '@/types/pengajuan/overtimeList';
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from '@/components/ui/tooltip';

type ApprovalStatus = 'approved' | 'rejected';
type StatusAction = (overtime: OvertimeList, status: ApprovalStatus) => void;
type EditAction = (overtime: OvertimeList) => void;

export const columnOvertime = (onStatusAction: StatusAction, onEdit: EditAction): ColumnDef<OvertimeList>[] => [
    {
        id: 'nomor',
        header: () => <div className="flex w-10! items-center justify-center">No.</div>,
        cell: ({ row }) => <div className="w-10! text-center">{row.index + 1}.</div>,
    },

    {
        accessorKey: 'employee_name',
        header: 'Nama Karyawan',
        cell: ({ row }) => <span className="font-medium">{row.getValue('employee_name') ?? '-'}</span>,
    },

    {
        accessorKey: 'date',
        header: 'Tanggal',
        cell: ({ row }) => row.getValue('date') ?? '-',
    },

    {
        id: 'waktu',
        header: 'Waktu',
        cell: ({ row }) => {
            const { time_from, time_to } = row.original;

            return `${time_from} - ${time_to}`;
        },
    },

    {
        accessorKey: 'reason',
        header: 'Pekerjaan',
        cell: ({ row }) => {
            const reason = row.original.reason;

            if (!reason) {
                return <span className="text-xs text-muted-foreground">-</span>;
            }

            return (
                <TooltipProvider delayDuration={200}>
                    <Tooltip>
                        <TooltipTrigger asChild>
                            <div className="max-w-56 cursor-help truncate text-xs">{reason}</div>
                        </TooltipTrigger>

                        <TooltipContent side="top" align="start" className="max-w-md wrap-break-word">
                            <p className="text-xs leading-relaxed">{reason}</p>
                        </TooltipContent>
                    </Tooltip>
                </TooltipProvider>
            );
        },
    },

    {
        accessorKey: 'reason_reject',
        header: 'Alasan Ditolak',

        cell: ({ row }) => <div className="max-w-56 truncate">{row.getValue('reason_reject') ?? '-'}</div>,
    },

    {
        accessorKey: 'created_at',
        header: 'Waktu Pengajuan',
        cell: ({ row }) => row.getValue('created_at') ?? '-',
    },

    {
        accessorKey: 'status',
        header: 'Status',
        cell: ({ row }) => {
            const status = row.getValue<string>('status');

            const color =
                status === 'approved'
                    ? 'bg-green-500 text-black'
                    : status === 'rejected'
                      ? 'bg-red-500 text-black'
                      : 'bg-yellow-500 text-black';

            return <span className={`rounded-md px-2 py-1 text-xs capitalize ${color}`}>{status}</span>;
        },
    },

    {
        id: 'actions',
        header: 'Action',
        enableHiding: false,

        cell: ({ row }) => {
            const overtime = row.original;

            return (
                <DropdownMenu>
                    <DropdownMenuTrigger asChild>
                        <Button variant="ghost" size="icon">
                            <MoreHorizontal />
                        </Button>
                    </DropdownMenuTrigger>

                    <DropdownMenuContent align="end">
                        <DropdownMenuItem className="cursor-pointer" onSelect={() => onEdit(overtime)}>
                            <Pencil className="mr-2 h-4 w-4" />
                            Edit
                        </DropdownMenuItem>
                        <DropdownMenuItem
                            className="cursor-pointer text-green-600"
                            disabled={overtime.status === 'approved'}
                            onSelect={() => onStatusAction(overtime, 'approved')}
                        >
                            <CheckCheck className="mr-2 h-4 w-4" />
                            Approved
                        </DropdownMenuItem>

                        <DropdownMenuItem
                            className="cursor-pointer text-red-600"
                            disabled={overtime.status === 'rejected'}
                            onSelect={() => onStatusAction(overtime, 'rejected')}
                        >
                            <X className="mr-2 h-4 w-4" />
                            Rejected
                        </DropdownMenuItem>
                    </DropdownMenuContent>
                </DropdownMenu>
            );
        },
    },
];

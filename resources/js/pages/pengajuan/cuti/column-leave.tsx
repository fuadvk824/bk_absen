
import type { ColumnDef } from '@tanstack/react-table';

import {
    DropdownMenu,
    DropdownMenuContent,
    DropdownMenuItem,
    DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';

import { Button } from '@/components/ui/button';
import {
    CheckCheck,
    MoreHorizontal,
    X,
    FileText,
    ExternalLink,
} from 'lucide-react';

import { router } from '@inertiajs/react';
import { route } from 'ziggy-js';

import { LeaveSubmitList } from '@/types/pengajuan/leavesubmitList';
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from '@/components/ui/tooltip';

type ApprovalStatus = 'approved' | 'rejected';

type StatusAction = (leave: LeaveSubmitList, status: ApprovalStatus) => void;

const formatDate = (date: string) => {
    const d = new Date(date);

    const day = String(d.getDate()).padStart(2, '0');
    const month = String(d.getMonth() + 1).padStart(2, '0');
    const year = d.getFullYear();

    return `${day}-${month}-${year}`;
};

export const columnLeave = (
    onStatusAction: StatusAction,
): ColumnDef<LeaveSubmitList>[] => [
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
    },
    {
        accessorKey: 'employee_name',
        header: 'Nama Karyawan',
    },
    {
        accessorKey: 'leave_category',
        header: 'Kategori',
    },
    {
        accessorKey: 'start_date',
        header: 'Mulai',
        cell: ({ row }) => formatDate(row.getValue('start_date')),
    },
    {
        accessorKey: 'end_date',
        header: 'Selesai',
        cell: ({ row }) => formatDate(row.getValue('end_date')),
    },
    {
        accessorKey: 'total_days',
        header: 'Hari',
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

            return (
                <span className={`rounded-md px-2 py-1 text-xs ${color}`}>
                    {status}
                </span>
            );
        },
    },
  {
    accessorKey: 'reason',
    header: 'Alasan Cuti',
    cell: ({ row }) => {
        const reason = row.original.reason;

        if (!reason) {
            return <span className="text-xs text-muted-foreground">-</span>;
        }

        return (
            <TooltipProvider delayDuration={200}>
                <Tooltip>
                    <TooltipTrigger asChild>
                        <div className="max-w-56 cursor-help truncate text-xs">
                            {reason}
                        </div>
                    </TooltipTrigger>

                    <TooltipContent
                        side="top"
                        align="start"
                        className="max-w-md wrap-break-word"
                    >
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
    cell: ({ row }) => {
        const reason = row.original.reason_reject;

        if (!reason) {
            return <span className="text-xs text-muted-foreground">-</span>;
        }

        return (
            <TooltipProvider delayDuration={200}>
                <Tooltip>
                    <TooltipTrigger asChild>
                        <div className="max-w-56 cursor-help truncate text-xs">
                            {reason}
                        </div>
                    </TooltipTrigger>

                    <TooltipContent
                        side="top"
                        align="start"
                        className="max-w-md wrap-break-word"
                    >
                        <p className="text-xs leading-relaxed">{reason}</p>
                    </TooltipContent>
                </Tooltip>
            </TooltipProvider>
        );
    },
},
    {
        id: 'actions',
        header: 'Action',
        enableHiding: false,

        cell: ({ row }) => {
            const leave = row.original;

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
                            disabled={!leave.file}
                            onSelect={() => {
                                router.get(
                                    route('leavesubmit.file', {
                                        leavesubmit: leave.id,
                                    }),
                                );
                            }}
                        >
                            <FileText className="mr-2 h-4 w-4" />
                            Lihat File
                            <ExternalLink className="ml-auto h-3 w-3" />
                        </DropdownMenuItem>

                        <DropdownMenuItem
                            className="cursor-pointer text-green-600"
                            disabled={leave.status === 'approved'}
                            onSelect={() =>
                                onStatusAction(leave, 'approved')
                            }
                        >
                            <CheckCheck className="mr-2 h-4 w-4" />
                            Approved
                        </DropdownMenuItem>

                        <DropdownMenuItem
                            className="cursor-pointer text-red-600"
                            disabled={leave.status === 'rejected'}
                            onSelect={() =>
                                onStatusAction(leave, 'rejected')
                            }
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

import { router } from '@inertiajs/react';
import type { ColumnDef } from '@tanstack/react-table';
import { MoreHorizontal, SquarePen, Trash2 } from 'lucide-react';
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
import { Holiday } from '@/types/kategori/holiday';


const handleDelete = (id: number) => {
    router.delete(route('holiday.destroy', id), {
        preserveScroll: true,
        onSuccess: (page: any) => {
            if (page.props.flash?.success) {
                toast.success(page.props.flash.success);
            }
        },
    });
};

export const columnHolidays = (onEdit: (holiday: Holiday) => void): ColumnDef<Holiday>[] => [
    {
        id: 'nomor',
        header: () => <div className="w-10 text-center">No.</div>,
        cell: ({ row }) => <div className="w-10 text-center">{row.index + 1}.</div>,
    },
    {
        accessorKey: 'name',
        header: 'Nama Hari Libur',
    },
    {
        accessorKey: 'date',
        header: 'Tanggal',
        cell: ({ row }) => {
            const date = row.original.date;

            return new Date(`${date}T00:00:00`).toLocaleDateString('id-ID', {
                day: '2-digit',
                month: 'long',
                year: 'numeric',
            });
        },
    },
    {
        accessorKey: 'type',
        header: 'Tipe',
        cell: ({ row }) => `${row.original.type}%`,
    },
    {
        accessorKey: 'is_global',
        header: 'Cakupan',
        cell: ({ row }) => {
            const holiday = row.original;

            return holiday.is_global ? 'Semua Kantor' : holiday.offices.map((office) => office.name).join(', ');
        },
    },
    {
        accessorKey: 'description',
        header: 'Keterangan',
        cell: ({ row }) => row.original.description ?? '-',
    },
    {
        id: 'actions',
        header: 'Action',
        enableHiding: false,
        cell: ({ row }) => {
            const holiday = row.original;
            const [open, setOpen] = useState(false);

            return (
                <DropdownMenu open={open} onOpenChange={setOpen}>
                    <DropdownMenuTrigger asChild>
                        <Button variant="ghost" size="icon">
                            <MoreHorizontal />
                        </Button>
                    </DropdownMenuTrigger>

                    <DropdownMenuContent align="end">
                        <DropdownMenuItem onClick={() => onEdit(holiday)} className="cursor-pointer">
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

                                    <AlertDialogTitle>Delete Holiday</AlertDialogTitle>

                                    <AlertDialogDescription>
                                        Apakah kamu yakin ingin menghapus hari libur{' '}
                                        <span className="text-red-600 underline">{holiday.name}</span>?
                                    </AlertDialogDescription>
                                </AlertDialogHeader>

                                <AlertDialogFooter>
                                    <AlertDialogCancel>Cancel</AlertDialogCancel>

                                    <AlertDialogAction className="bg-red-600" onClick={() => handleDelete(holiday.id)}>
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

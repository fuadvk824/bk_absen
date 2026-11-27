import type { ColumnDef } from '@tanstack/react-table';
import { ListChecks, MoreHorizontal, SquarePen, Trash2 } from 'lucide-react';
import { router } from '@inertiajs/react';
import { route } from 'ziggy-js';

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
import { BusinessUnitList } from '@/types/type-table/business-unit';
import { toast } from 'sonner';

export const columnBusinessUnits: ColumnDef<BusinessUnitList>[] = [
    {
        id: 'nomor',
        header: () => <div className="flex w-10! items-center justify-center">No.</div>,
        cell: ({ row }) => <div className="w-10! text-center">{row.index + 1}.</div>,
    },

    {
        accessorKey: 'code',
        header: 'Kode Unit',
        cell: ({ row }) => <span className="text-xs text-muted-foreground">{row.getValue('code')}</span>,
    },

    {
        accessorKey: 'name',
        header: 'Nama Unit Bisnis',
        cell: ({ row }) => row.getValue('name') ?? '-',
    },

    {
        accessorKey: 'description',
        header: 'Deskripsi',
        cell: ({ row }) => <div className="max-w-64 truncate">{row.getValue('description') ?? '-'}</div>,
    },

    {
        accessorKey: 'offices_count',
        header: 'Jumlah Office',
        cell: ({ row }) => <span className="font-medium">{row.original.offices_count ?? 0}</span>,
    },

    {
        accessorKey: 'status',
        header: 'Status',
        cell: ({ row }) => {
            const status = row.getValue<'active' | 'inactive'>('status');

            return (
                <span
                    className={`rounded-md px-2 py-1 text-xs text-black ${
                        status === 'active' ? 'bg-green-500' : 'bg-red-500'
                    }`}
                >
                    {status}
                </span>
            );
        },
    },

    {
        id: 'actions',
        header: 'Action',
        enableHiding: false,
        cell: ({ row }) => {
            const businessUnit = row.original;

            return (
                <DropdownMenu>
                    <DropdownMenuTrigger asChild>
                        <Button variant="ghost" size="icon" className="cursor-pointer">
                            <MoreHorizontal />
                        </Button>
                    </DropdownMenuTrigger>

                    <DropdownMenuContent align="end">
                        <DropdownMenuItem
                            className="cursor-pointer"
                            onSelect={(e) => e.preventDefault()}
                            onClick={() =>
                                router.visit(
                                    route('business-unit.assign-offices', {
                                        business_unit: businessUnit.id,
                                    }),
                                )
                            }
                        >
                            <ListChecks className="h-4 w-4" />
                            Assign Office
                        </DropdownMenuItem>
                        <DropdownMenuItem
                            onClick={() =>
                                router.visit(
                                    route('business-unit.edit', {
                                        business_unit: businessUnit.id,
                                    }),
                                )
                            }
                            className="cursor-pointer text-gray-500"
                        >
                            <SquarePen className="text-gray-500" />
                            Edit
                        </DropdownMenuItem>

                        <AlertDialog>
                            <AlertDialogTrigger asChild>
                                <DropdownMenuItem
                                    className="cursor-pointer text-red-600"
                                    onSelect={(e) => e.preventDefault()}
                                >
                                    <Trash2 className="text-red-600" />
                                    Delete
                                </DropdownMenuItem>
                            </AlertDialogTrigger>

                            <AlertDialogContent size="sm">
                                <AlertDialogHeader>
                                    <AlertDialogMedia>
                                        <Trash2 className="text-red-600" />
                                    </AlertDialogMedia>

                                    <AlertDialogTitle>Delete Unit Bisnis</AlertDialogTitle>

                                    <AlertDialogDescription>
                                        Apakah kamu yakin ingin menghapus data{' '}
                                        <span className="text-red-600 underline">{businessUnit.name}</span>?
                                    </AlertDialogDescription>
                                </AlertDialogHeader>

                                <AlertDialogFooter>
                                    <AlertDialogCancel className="cursor-pointer">Cancel</AlertDialogCancel>

                                    <AlertDialogAction
                                        className="cursor-pointer bg-red-600"
                                        onClick={() => {
                                            router.delete(
                                                route('business-unit.destroy', {
                                                    business_unit: businessUnit.id,
                                                }),
                                                {
                                                    onSuccess: () => {
                                                        toast.success('Unit bisnis berhasil dihapus!', {
                                                            description: `${businessUnit.name} telah dihapus dari daftar.`,
                                                        });
                                                    },
                                                    onError: () => {
                                                        toast.error('Gagal menghapus unit bisnis!', {
                                                            description: 'Terjadi kesalahan saat menghapus data.',
                                                        });
                                                    },
                                                },
                                            );
                                        }}
                                    >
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

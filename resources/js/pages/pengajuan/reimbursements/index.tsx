import { Head, router } from '@inertiajs/react';
import type { VisibilityState } from '@tanstack/react-table';
import { useCallback, useMemo, useRef, useState } from 'react';
import { route } from 'ziggy-js';
import { toast } from 'sonner';
import { RefreshCw, CheckCheck, X } from 'lucide-react';

import { DataTable } from '@/components/table/datatable';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';

import {
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue,
} from '@/components/ui/select';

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
} from '@/components/ui/alert-dialog';

import AppLayout from '@/layouts/app-layout';

import type { PaginationMeta } from '@/types/pagination';
import type { Reimbursement } from '@/types/pengajuan/reimbursement';

import { columnReimbursements } from './column-reimbursement';

type ApprovalStatus = 'approved' | 'rejected';

interface Props {
    reimbursements: {
        data: Reimbursement[];
        meta: PaginationMeta;
    };

    filters: {
        search?: string;
        status?: string;
        is_paid?: string;
        perPage?: number;
    };
}

export default function Index({ reimbursements, filters }: Props) {
    const [columnVisibility, setColumnVisibility] = useState<VisibilityState>({});

    const [isRefreshing, setIsRefreshing] = useState(false);

    const [localFilters, setLocalFilters] = useState({
        search: filters.search ?? '',
        status: filters.status ?? 'all',
        is_paid: filters.is_paid ?? 'all',
        perPage: filters.perPage ?? 10,
    });

    // Approval dialog
    const [dialogOpen, setDialogOpen] = useState(false);
    const [selectedReimbursement, setSelectedReimbursement] = useState<Reimbursement | null>(null);
    const [pendingStatus, setPendingStatus] = useState<ApprovalStatus | null>(null);
    const [reasonReject, setReasonReject] = useState('');
    const [processing, setProcessing] = useState(false);

    const searchTimeout = useRef<ReturnType<typeof setTimeout> | null>(null);

    // Apply filters
    const applyFilters = (updated: typeof localFilters) => {
        const params = {
            ...updated,
            status: updated.status === 'all' ? '' : updated.status,
            is_paid: updated.is_paid === 'all' ? '' : updated.is_paid,
        };

        router.get(route('reimbursement.index'), params, {
            preserveState: true,
            preserveScroll: true,
            replace: true,
        });
    };

    // Search
    const handleSearchChange = (value: string) => {
        const updated = {
            ...localFilters,
            search: value,
        };

        setLocalFilters(updated);

        if (searchTimeout.current) {
            clearTimeout(searchTimeout.current);
        }

        if (value.trim().length < 3 && value.trim().length !== 0) {
            return;
        }

        searchTimeout.current = setTimeout(() => {
            applyFilters(updated);
        }, 500);
    };

    // Filter change
    const handleFilterChange = (
        key: 'status' | 'is_paid' | 'perPage',
        value: string | number,
    ) => {
        const updated = {
            ...localFilters,
            [key]: value,
        };

        setLocalFilters(updated);
        applyFilters(updated);
    };

    // Reset filters
    const handleResetFilters = () => {
        setIsRefreshing(true);

        const defaultFilters = {
            search: '',
            status: 'all',
            is_paid: 'all',
            perPage: 10,
        };

        setLocalFilters(defaultFilters);

        if (searchTimeout.current) {
            clearTimeout(searchTimeout.current);
        }

        router.get(route('reimbursement.index'), {}, {
            replace: true,
            onFinish: () => setIsRefreshing(false),
        });
    };

    // Open approval dialog
    const handleStatusAction = useCallback(
        (reimbursement: Reimbursement, status: ApprovalStatus) => {
            setSelectedReimbursement(reimbursement);
            setPendingStatus(status);
            setReasonReject('');
            setDialogOpen(true);
        },
        [],
    );

    const columns = useMemo(
        () => columnReimbursements(handleStatusAction),
        [handleStatusAction],
    );

    // Submit approval status
    const submitStatus = () => {
        if (!selectedReimbursement || !pendingStatus || processing) {
            return;
        }

        if (pendingStatus === 'rejected' && !reasonReject.trim()) {
            toast.error('Alasan penolakan wajib diisi.');
            return;
        }

        setProcessing(true);

        router.patch(
            route('reimbursement.updateStatus', {
                reimbursement: selectedReimbursement.id,
            }),
            {
                status: pendingStatus,
                reason_reject: pendingStatus === 'rejected'
                    ? reasonReject.trim()
                    : null,
            },
            {
                preserveScroll: true,

                onSuccess: (page) => {
                    const flash = page.props.flash as {
                        success?: string;
                        error?: string;
                    };

                    if (flash.success) {
                        toast.success(flash.success);
                        setDialogOpen(false);
                        setSelectedReimbursement(null);
                        setPendingStatus(null);
                        setReasonReject('');
                    }

                    if (flash.error) {
                        toast.error(flash.error);
                    }
                },

                onError: (errors) => {
                    if (errors.status) {
                        toast.error(errors.status);
                    } else if (errors.reason_reject) {
                        toast.error(errors.reason_reject);
                    } else {
                        toast.error('Gagal memperbarui status reimbursement.');
                    }
                },

                onFinish: () => {
                    setProcessing(false);
                },
            },
        );
    };

    return (
        <AppLayout
            breadcrumbs={[
                {
                    title: 'Kategori',
                    href: '#',
                },
                {
                    title: 'Reimbursement',
                    href: route('reimbursement.index'),
                },
            ]}
        >
            <Head title="Reimbursement" />

            <div className="space-y-4 p-5">
                <div className="flex items-center justify-between">
                    <h1 className="text-xl font-semibold">
                        Data Reimbursement
                    </h1>

                    <Button
                        variant="outline"
                        onClick={handleResetFilters}
                        disabled={isRefreshing}
                    >
                        <RefreshCw
                            className={`h-4 w-4 ${
                                isRefreshing ? 'animate-spin' : ''
                            }`}
                        />
                        <span className="hidden sm:block">Refresh</span>
                    </Button>
                </div>

                <div className="grid grid-cols-1 gap-3 rounded-xl border p-4 sm:grid-cols-2 lg:grid-cols-3">
                    <div className="space-y-1">
                        <Label>Nama Karyawan / Pengeluaran</Label>

                        <Input
                            placeholder="Cari minimal 3 huruf..."
                            value={localFilters.search}
                            onChange={(e) =>
                                handleSearchChange(e.target.value)
                            }
                            className="h-8"
                        />
                    </div>

                    <div className="space-y-1">
                        <Label>Status Pengajuan</Label>

                        <Select
                            value={localFilters.status}
                            onValueChange={(value) =>
                                handleFilterChange('status', value)
                            }
                        >
                            <SelectTrigger className="h-8 w-full">
                                <SelectValue placeholder="Pilih Status" />
                            </SelectTrigger>

                            <SelectContent>
                                <SelectItem value="all">
                                    Semua Status
                                </SelectItem>
                                <SelectItem value="pending">
                                    Pending
                                </SelectItem>
                                <SelectItem value="approved">
                                    Approved
                                </SelectItem>
                                <SelectItem value="rejected">
                                    Rejected
                                </SelectItem>
                            </SelectContent>
                        </Select>
                    </div>

                    <div className="space-y-1">
                        <Label>Status Pembayaran</Label>

                        <Select
                            value={localFilters.is_paid}
                            onValueChange={(value) =>
                                handleFilterChange('is_paid', value)
                            }
                        >
                            <SelectTrigger className="h-8 w-full">
                                <SelectValue placeholder="Status Pembayaran" />
                            </SelectTrigger>

                            <SelectContent>
                                <SelectItem value="all">
                                    Semua Pembayaran
                                </SelectItem>
                                <SelectItem value="1">
                                    Sudah Dibayar
                                </SelectItem>
                                <SelectItem value="0">
                                    Belum Dibayar
                                </SelectItem>
                            </SelectContent>
                        </Select>
                    </div>
                </div>

                <DataTable<Reimbursement>
                    columns={columns}
                    data={reimbursements.data}
                    meta={reimbursements.meta}
                    columnVisibility={columnVisibility}
                    onColumnVisibilityChange={setColumnVisibility}
                    perPage={localFilters.perPage}
                    onPerPageChange={(value) =>
                        handleFilterChange('perPage', value)
                    }
                />

                <AlertDialog
                    open={dialogOpen}
                    onOpenChange={(open) => {
                        if (!processing) {
                            setDialogOpen(open);
                        }
                    }}
                >
                    <AlertDialogContent size="sm">
                        <AlertDialogHeader className="items-center text-center">
                            <AlertDialogMedia>
                                {pendingStatus === 'approved' ? (
                                    <CheckCheck className="text-green-600" />
                                ) : (
                                    <X className="text-red-600" />
                                )}
                            </AlertDialogMedia>

                            <AlertDialogTitle>
                                {pendingStatus === 'approved'
                                    ? 'Approve Reimbursement'
                                    : 'Reject Reimbursement'}
                            </AlertDialogTitle>

                            <AlertDialogDescription>
                                {pendingStatus === 'approved'
                                    ? `Apakah kamu yakin ingin menyetujui reimbursement ${selectedReimbursement?.name}?`
                                    : `Masukkan alasan penolakan reimbursement ${selectedReimbursement?.name}.`}
                            </AlertDialogDescription>
                        </AlertDialogHeader>

                        {pendingStatus === 'rejected' && (
                            <div className="space-y-2">
                                <Label htmlFor="reason_reject">
                                    Alasan Penolakan
                                </Label>

                                <Textarea
                                    id="reason_reject"
                                    placeholder="Tuliskan alasan penolakan..."
                                    value={reasonReject}
                                    onChange={(e) =>
                                        setReasonReject(e.target.value)
                                    }
                                    rows={4}
                                    disabled={processing}
                                />
                            </div>
                        )}

                        <AlertDialogFooter className="sm:justify-center">
                            <AlertDialogCancel
                                disabled={processing}
                                className="cursor-pointer"
                            >
                                Cancel
                            </AlertDialogCancel>

                            <AlertDialogAction
                                className={
                                    pendingStatus === 'approved'
                                        ? 'cursor-pointer bg-green-600! hover:bg-green-700!'
                                        : 'cursor-pointer bg-red-600! hover:bg-red-700!'
                                }
                                disabled={
                                    processing ||
                                    (pendingStatus === 'rejected' &&
                                        !reasonReject.trim())
                                }
                                onClick={(e) => {
                                    e.preventDefault();
                                    submitStatus();
                                }}
                            >
                                {processing
                                    ? 'Processing...'
                                    : pendingStatus === 'approved'
                                      ? 'Approve'
                                      : 'Reject'}
                            </AlertDialogAction>
                        </AlertDialogFooter>
                    </AlertDialogContent>
                </AlertDialog>
            </div>
        </AppLayout>
    );
}

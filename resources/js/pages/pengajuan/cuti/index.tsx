import { Head, Link, router } from '@inertiajs/react';
import type { VisibilityState } from '@tanstack/react-table';
import { useCallback, useMemo, useRef, useState } from 'react';
import { route } from 'ziggy-js';

import { DataTable } from '@/components/table/datatable';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import AppLayout from '@/layouts/app-layout';

import type { PaginationMeta } from '@/types/pagination';

import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Label } from '@/components/ui/label';

import { useTableActions } from '@/lib/useTableAction';
import { columnLeave } from './column-leave';

import { LeaveSubmitList } from '@/types/pengajuan/leavesubmitList';

import { CalendarIcon, FileSpreadsheet, Plus, RefreshCw } from 'lucide-react';
import { format } from 'date-fns';
import { Calendar } from '@/components/ui/calendar';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';

import { Textarea } from '@/components/ui/textarea';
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
import { CheckCheck, X } from 'lucide-react';
import { toast } from 'sonner';

interface OfficeOption {
    id: number;
    name: string;
}

interface BusinessUnitOption {
    id: number;
    name: string;
}

interface LeaveCategoryOption {
    id: number;
    leave_name: string;
}

interface EmployeeOption {
    id: number;
    name: string;
}

interface EmployeeOption {
    id: number;
    name: string;
}

interface Props {
    leaves: {
        data: LeaveSubmitList[];
        meta: PaginationMeta;
    };

    filters: {
        search?: string;
        office_id?: number;
        business_unit_id?: number;
        leave_category_id?: number;
        start_date?: string;
        end_date?: string;
        status?: string;
        perPage?: number;
    };

    offices: OfficeOption[];
    businessUnits: BusinessUnitOption[];
    leaveCategories: LeaveCategoryOption[];
    employees: EmployeeOption[];
}

export default function Index({ leaves, filters, offices, businessUnits, leaveCategories, employees }: Props) {
    const [columnVisibility, setColumnVisibility] = useState<VisibilityState>({});
    const [isRefreshing, setIsRefreshing] = useState(false);
    const allColumns = ['employee_name', 'leave_category', 'start_date', 'end_date', 'total_days', 'file', 'status'];

    type ApprovalStatus = 'approved' | 'rejected';

    const [dialogOpen, setDialogOpen] = useState(false);
    const [selectedLeave, setSelectedLeave] = useState<LeaveSubmitList | null>(null);
    const [pendingStatus, setPendingStatus] = useState<ApprovalStatus | null>(null);
    const [reasonReject, setReasonReject] = useState('');
    const [processing, setProcessing] = useState(false);

    const [localFilters, setLocalFilters] = useState({
        search: filters.search ?? '',
        office_id: filters.office_id ?? undefined,
        business_unit_id: filters.business_unit_id ?? undefined,
        leave_category_id: filters.leave_category_id ?? undefined,
        start_date: filters.start_date ?? '',
        end_date: filters.end_date ?? '',
        status: filters.status ?? undefined,
        perPage: filters.perPage ?? 10,
    });

    const { handleFilterChange, handleExport } = useTableActions({
        filters: localFilters,
        indexRoute: 'leavesubmit.index',
        exportRoute: 'leavesubmit.export',
        allColumns,
    });

    const searchTimeout = useRef<ReturnType<typeof setTimeout> | null>(null);

    const handleSearchChange = (value: string) => {
        setLocalFilters((prev) => ({
            ...prev,
            search: value,
        }));

        if (searchTimeout.current) {
            clearTimeout(searchTimeout.current);
        }

        if (value.trim().length < 3 && value.trim().length !== 0) {
            return;
        }

        searchTimeout.current = setTimeout(() => {
            handleFilterChange({ ...localFilters, search: value }, setLocalFilters, 'search', value);
        }, 500);
    };

    const handleResetFilters = () => {
        setIsRefreshing(true);
        const defaultFilters = {
            search: '',
            office_id: undefined,
            business_unit_id: undefined,
            leave_category_id: undefined,
            start_date: '',
            end_date: '',
            status: undefined,
            perPage: 10,
        };

        setLocalFilters(defaultFilters);

        router.get(
            route('leavesubmit.index'),
            {},
            {
                replace: true,
                onFinish: () => setIsRefreshing(false),
            },
        );
    };

    const handleStatusAction = useCallback((leave: LeaveSubmitList, status: ApprovalStatus) => {
        setSelectedLeave(leave);
        setPendingStatus(status);
        setReasonReject('');
        setDialogOpen(true);
    }, []);

    const columns = useMemo(() => columnLeave(handleStatusAction), [handleStatusAction]);

    const submitStatus = () => {
        if (!selectedLeave || !pendingStatus) return;

        if (pendingStatus === 'rejected' && !reasonReject.trim()) {
            toast.error('Alasan penolakan wajib diisi');
            return;
        }

        setProcessing(true);

        router.patch(
            route('leavesubmit.updateStatus', {
                leavesubmit: selectedLeave.id,
            }),
            {
                status: pendingStatus,
                reason_reject: pendingStatus === 'rejected' ? reasonReject.trim() : null,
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
                        setSelectedLeave(null);
                    }

                    if (flash.error) {
                        toast.error(flash.error);
                    }
                },

                onError: () => {
                    toast.error('Gagal memperbarui status pengajuan cuti');
                },

                onFinish: () => {
                    setProcessing(false);
                },
            },
        );
    };

    return (
        <AppLayout breadcrumbs={[{ title: 'Pengajuan Cuti', href: route('leavesubmit.index') }]}>
            <Head title="Cuti" />

            <div className="space-y-4 p-5">
                <div className="flex items-center justify-between">
                    <h1 className="text-xl font-semibold">Pengajuan Cuti</h1>

                    <div className="flex gap-2">
                        <Button variant="outline" onClick={handleResetFilters}>
                            <RefreshCw className={`h-4 w-4 ${isRefreshing ? 'animate-spin' : ''}`} />
                            <span className="hidden sm:block">Refresh</span>
                        </Button>

                        <Button variant="outline" disabled onClick={() => handleExport(columnVisibility)}>
                            <FileSpreadsheet className="h-4 w-4" /> <span className="hidden sm:block">Export</span>
                        </Button>

                        <Button asChild>
                            <Link href={route('leavesubmit.create')}>
                                <Plus className="h-4 w-4" />
                                Pengajuan
                            </Link>
                        </Button>
                    </div>
                </div>

                <div className="grid grid-cols-1 gap-3 rounded-xl border p-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
                    <div className="space-y-1">
                        <Label>Nama Karyawan</Label>
                        <Input
                            placeholder="Cari nama karyawan (min. 3 huruf)..."
                            value={localFilters.search}
                            onChange={(e) => handleSearchChange(e.target.value)}
                            className="h-7 p-4 placeholder:text-xs"
                        />
                    </div>

                    <div className="space-y-1">
                        <Label>Kantor</Label>
                        <Select
                            value={localFilters.office_id?.toString() ?? 'all'}
                            onValueChange={(value) => handleFilterChange(localFilters, setLocalFilters, 'office_id', value)}
                        >
                            <SelectTrigger className="h-7 p-4">
                                <SelectValue placeholder="Pilih Kantor" />
                            </SelectTrigger>
                            <SelectContent>
                                <SelectItem value="all">Semua Kantor</SelectItem>
                                {offices.map((office) => (
                                    <SelectItem key={office.id} value={office.id.toString()}>
                                        {office.name}
                                    </SelectItem>
                                ))}
                            </SelectContent>
                        </Select>
                    </div>
                    <div className="space-y-1">
                        <Label>Unit Bisnis</Label>

                        <Select
                            value={localFilters.business_unit_id?.toString() ?? 'all'}
                            onValueChange={(value) =>
                                handleFilterChange(localFilters, setLocalFilters, 'business_unit_id', value)
                            }
                        >
                            <SelectTrigger className="h-7 p-4">
                                <SelectValue placeholder="Pilih unit bisnis" />
                            </SelectTrigger>

                            <SelectContent>
                                <SelectItem value="all">Semua Unit Bisnis</SelectItem>

                                {businessUnits.map((unit) => (
                                    <SelectItem key={unit.id} value={unit.id.toString()}>
                                        {unit.name}
                                    </SelectItem>
                                ))}
                            </SelectContent>
                        </Select>
                    </div>

                    <div className="space-y-1">
                        <Label>Kategori Cuti</Label>
                        <Select
                            value={localFilters.leave_category_id?.toString() ?? 'all'}
                            onValueChange={(value) =>
                                handleFilterChange(localFilters, setLocalFilters, 'leave_category_id', value)
                            }
                        >
                            <SelectTrigger className="h-7 p-4">
                                <SelectValue placeholder="Pilih Kategori" />
                            </SelectTrigger>
                            <SelectContent>
                                <SelectItem value="all">Semua</SelectItem>
                                {leaveCategories.map((cat) => (
                                    <SelectItem key={cat.id} value={cat.id.toString()}>
                                        {cat.leave_name}
                                    </SelectItem>
                                ))}
                            </SelectContent>
                        </Select>
                    </div>
                    <div className="space-y-1">
                        <Label>Status</Label>
                        <Select
                            value={localFilters.status ?? 'all'}
                            onValueChange={(value) => handleFilterChange(localFilters, setLocalFilters, 'status', value)}
                        >
                            <SelectTrigger className="h-7 p-4">
                                <SelectValue placeholder="Pilih status" />
                            </SelectTrigger>
                            <SelectContent>
                                <SelectItem value="all">Semua</SelectItem>
                                <SelectItem value="pending">Pending</SelectItem>
                                <SelectItem value="approved">Approved</SelectItem>
                                <SelectItem value="rejected">Rejected</SelectItem>
                            </SelectContent>
                        </Select>
                    </div>
                    <div className="space-y-1">
                        <Label>Periode</Label>

                        <div className="flex items-center gap-2">
                            <Popover>
                                <PopoverTrigger asChild>
                                    <Button variant="outline" className="h-7 flex-1 justify-start p-4 font-normal">
                                        <CalendarIcon className="h-3 w-3" />

                                        {localFilters.start_date
                                            ? format(new Date(localFilters.start_date), 'dd/MM/yyyy')
                                            : 'From'}
                                    </Button>
                                </PopoverTrigger>

                                <PopoverContent className="w-auto p-0">
                                    <Calendar
                                        mode="single"
                                        selected={localFilters.start_date ? new Date(localFilters.start_date) : undefined}
                                        onSelect={(date) =>
                                            handleFilterChange(
                                                localFilters,
                                                setLocalFilters,
                                                'start_date',
                                                date ? format(date, 'yyyy-MM-dd') : '',
                                            )
                                        }
                                        captionLayout="dropdown"
                                        fromYear={2000}
                                        toYear={2050}
                                        initialFocus
                                    />
                                </PopoverContent>
                            </Popover>

                            <span className="text-[10px] whitespace-nowrap text-muted-foreground">s/d</span>

                            <Popover>
                                <PopoverTrigger asChild>
                                    <Button variant="outline" className="h-7 flex-1 justify-start p-4 font-normal">
                                        <CalendarIcon className="h-3 w-3" />

                                        {localFilters.end_date
                                            ? format(new Date(localFilters.end_date), 'dd/MM/yyyy')
                                            : 'To'}
                                    </Button>
                                </PopoverTrigger>

                                <PopoverContent className="w-auto p-0">
                                    <Calendar
                                        mode="single"
                                        selected={localFilters.end_date ? new Date(localFilters.end_date) : undefined}
                                        onSelect={(date) =>
                                            handleFilterChange(
                                                localFilters,
                                                setLocalFilters,
                                                'end_date',
                                                date ? format(date, 'yyyy-MM-dd') : '',
                                            )
                                        }
                                        captionLayout="dropdown"
                                        fromYear={2000}
                                        toYear={2050}
                                        initialFocus
                                    />
                                </PopoverContent>
                            </Popover>
                        </div>
                    </div>
                </div>

                <DataTable<LeaveSubmitList>
                    columns={columns}
                    data={leaves.data}
                    meta={leaves.meta}
                    columnVisibility={columnVisibility}
                    onColumnVisibilityChange={setColumnVisibility}
                    perPage={localFilters.perPage}
                    onPerPageChange={(value) => handleFilterChange(localFilters, setLocalFilters, 'perPage', value)}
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
                                {pendingStatus === 'approved' ? 'Approve Pengajuan Cuti' : 'Reject Pengajuan Cuti'}
                            </AlertDialogTitle>

                            <AlertDialogDescription>
                                {pendingStatus === 'approved'
                                    ? 'Apakah kamu yakin ingin menyetujui pengajuan cuti ini?'
                                    : 'Masukkan alasan penolakan pengajuan cuti ini.'}
                            </AlertDialogDescription>
                        </AlertDialogHeader>

                        {pendingStatus === 'rejected' && (
                            <div className="space-y-2">
                                <Label htmlFor="reason_reject">Alasan Penolakan</Label>

                                <Textarea
                                    id="reason_reject"
                                    placeholder="Tuliskan alasan penolakan..."
                                    value={reasonReject}
                                    onChange={(e) => setReasonReject(e.target.value)}
                                    rows={4}
                                    disabled={processing}
                                />
                            </div>
                        )}

                        <AlertDialogFooter className="sm:justify-center">
                            <AlertDialogCancel disabled={processing} className="cursor-pointer">
                                Cancel
                            </AlertDialogCancel>

                            <AlertDialogAction
                                className={
                                    pendingStatus === 'approved'
                                        ? 'cursor-pointer bg-green-600! hover:bg-green-700!'
                                        : 'cursor-pointer bg-red-600! hover:bg-red-700!'
                                }
                                disabled={processing || (pendingStatus === 'rejected' && !reasonReject.trim())}
                                onClick={(e) => {
                                    e.preventDefault();
                                    submitStatus();
                                }}
                            >
                                {processing ? 'Processing...' : pendingStatus === 'approved' ? 'Approve' : 'Reject'}
                            </AlertDialogAction>
                        </AlertDialogFooter>
                    </AlertDialogContent>
                </AlertDialog>
            </div>
        </AppLayout>
    );
}

import { Head, router } from '@inertiajs/react';
import type { VisibilityState } from '@tanstack/react-table';
import { useRef, useState, useCallback, useMemo } from 'react';
import { route } from 'ziggy-js';

import { DataTable } from '@/components/table/datatable';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import AppLayout from '@/layouts/app-layout';

import type { PaginationMeta } from '@/types/pagination';

import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';

import { useTableActions } from '@/lib/useTableAction';
import { OvertimeList } from '@/types/pengajuan/overtimeList';
import { Label } from '@/components/ui/label';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { CalendarIcon, FileSpreadsheet, RefreshCw } from 'lucide-react';
import { format } from 'date-fns';
import { Calendar } from '@/components/ui/calendar';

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
import { columnOvertime } from './column-overtime';

interface Option {
    id: number;
    name: string;
}

interface Props {
    overtimes: {
        data: OvertimeList[];
        meta: PaginationMeta;
    };
    filters: {
        search?: string;
        office_id?: number;
        business_unit_id?: number;
        department_id?: number;
        start_date?: string;
        end_date?: string;
        status?: string;
        perPage?: number;
    };
    offices: Option[];
    businessUnits: Option[];
    departments: Option[];
}

export default function Index({ overtimes, filters, offices, businessUnits, departments }: Props) {
    const [columnVisibility, setColumnVisibility] = useState<VisibilityState>({});
    const [isRefreshing, setIsRefreshing] = useState(false);
    const allColumns = ['employee_name', 'date', 'waktu', 'reason', 'status', 'created_at'];

    type ApprovalStatus = 'approved' | 'rejected';

    const [dialogOpen, setDialogOpen] = useState(false);
    const [selectedOvertime, setSelectedOvertime] = useState<OvertimeList | null>(null);
    const [pendingStatus, setPendingStatus] = useState<ApprovalStatus | null>(null);
    const [reasonReject, setReasonReject] = useState('');
    const [processing, setProcessing] = useState(false);

    const [localFilters, setLocalFilters] = useState({
        search: filters.search ?? '',
        office_id: filters.office_id ?? undefined,
        business_unit_id: filters.business_unit_id ?? undefined,
        department_id: filters.department_id ?? undefined,
        start_date: filters.start_date ?? '',
        end_date: filters.end_date ?? '',
        status: filters.status ?? undefined,
        perPage: filters.perPage ?? 10,
    });

    const { handleFilterChange, handleExport } = useTableActions({
        filters: localFilters,
        indexRoute: 'overtime.index',
        exportRoute: 'overtime.export',
        allColumns,
    });
    const [editDialogOpen, setEditDialogOpen] = useState(false);
    const [editingOvertime, setEditingOvertime] = useState<OvertimeList | null>(null);
    const [editForm, setEditForm] = useState({
        date: '',
        time_from: '',
        time_to: '',
    });

    const [editProcessing, setEditProcessing] = useState(false);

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
            department_id: undefined,
            start_date: '',
            end_date: '',
            status: undefined,
            perPage: 10,
        };

        setLocalFilters(defaultFilters);

        router.get(
            route('overtime.index'),
            {},
            {
                replace: true,
                onFinish: () => setIsRefreshing(false),
            },
        );
    };

    const handleStatusAction = useCallback((overtime: OvertimeList, status: ApprovalStatus) => {
        setSelectedOvertime(overtime);
        setPendingStatus(status);
        setReasonReject('');
        setDialogOpen(true);
    }, []);

    const handleEdit = useCallback((overtime: OvertimeList) => {
        setEditingOvertime(overtime);

        setEditForm({
            date: overtime.date,
            time_from: overtime.time_from.substring(0, 5),
            time_to: overtime.time_to.substring(0, 5),
        });

        setEditDialogOpen(true);
    }, []);

    const columns = useMemo(() => columnOvertime(handleStatusAction, handleEdit), [handleStatusAction, handleEdit]);

    const submitStatus = () => {
        if (!selectedOvertime || !pendingStatus) return;

        if (pendingStatus === 'rejected' && !reasonReject.trim()) {
            toast.error('Alasan penolakan wajib diisi');
            return;
        }

        setProcessing(true);

        router.patch(
            route('overtime.updateStatus', {
                overtime: selectedOvertime.id,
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

                    if (flash.success) toast.success(flash.success);
                    if (flash.error) toast.error(flash.error);

                    setDialogOpen(false);
                    setSelectedOvertime(null);
                },

                onError: () => {
                    toast.error('Gagal memperbarui status');
                },

                onFinish: () => {
                    setProcessing(false);
                },
            },
        );
    };

    const submitEdit = () => {
        if (!editingOvertime) return;

        setEditProcessing(true);

        router.put(
            route('overtime.update', {
                overtime: editingOvertime.id,
            }),
            editForm,
            {
                preserveScroll: true,

                onSuccess: (page) => {
                    const flash = page.props.flash as {
                        success?: string;
                        error?: string;
                    };

                    if (flash.success) toast.success(flash.success);
                    if (flash.error) toast.error(flash.error);

                    setEditDialogOpen(false);
                    setEditingOvertime(null);
                },

                onError: (errors) => {
                    Object.values(errors).forEach((message) => {
                        toast.error(String(message));
                    });
                },

                onFinish: () => {
                    setEditProcessing(false);
                },
            },
        );
    };

    return (
        <AppLayout breadcrumbs={[{ title: 'Pengajuan Lembur', href: route('overtime.index') }]}>
            <Head title="Pengajuan Lembur" />

            <div className="space-y-4 p-5">
                <div className="flex items-center justify-between">
                    <h1 className="text-xl font-semibold">Pengajuan Lembur</h1>

                    <div className="flex gap-2">
                        <Button variant="outline" onClick={handleResetFilters} className="cursor-pointer">
                            <RefreshCw className={`h-4 w-4 ${isRefreshing ? 'animate-spin' : ''}`} />
                            <span className="hidden sm:block">Refresh</span>
                        </Button>
                        <Button variant="outline" disabled onClick={() => handleExport(columnVisibility)}>
                            <FileSpreadsheet className="h-4 w-4" /> <span className="hidden sm:block">Export</span>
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
                        <Label>Departemen</Label>
                        <Select
                            value={localFilters.department_id?.toString() ?? 'all'}
                            onValueChange={(value) =>
                                handleFilterChange(localFilters, setLocalFilters, 'department_id', value)
                            }
                        >
                            <SelectTrigger className="h-7 p-4">
                                <SelectValue placeholder="Pilih Departemen" />
                            </SelectTrigger>
                            <SelectContent>
                                <SelectItem value="all">Semua Departemen</SelectItem>
                                {departments.map((dep) => (
                                    <SelectItem key={dep.id} value={dep.id.toString()}>
                                        {dep.name}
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
                                <SelectItem value="all">Semua Status</SelectItem>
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

                <DataTable<OvertimeList>
                    columns={columns}
                    data={overtimes.data}
                    meta={overtimes.meta}
                    columnVisibility={columnVisibility}
                    onColumnVisibilityChange={setColumnVisibility}
                    perPage={localFilters.perPage}
                    onPerPageChange={(value) => handleFilterChange(localFilters, setLocalFilters, 'perPage', value)}
                />

                <AlertDialog
                    open={editDialogOpen}
                    onOpenChange={(open) => {
                        if (!editProcessing) setEditDialogOpen(open);
                    }}
                >
                    <AlertDialogContent size="sm">
                        <AlertDialogHeader>
                            <AlertDialogTitle>Edit Pengajuan Lembur</AlertDialogTitle>
                            <AlertDialogDescription>Ubah tanggal dan waktu pengajuan lembur.</AlertDialogDescription>
                        </AlertDialogHeader>

                        <div className="space-y-4">
                            <div className="space-y-2">
                                <Label>Tanggal Lembur</Label>
                                <Input
                                    type="date"
                                    value={editForm.date}
                                    onChange={(e) =>
                                        setEditForm((prev) => ({
                                            ...prev,
                                            date: e.target.value,
                                        }))
                                    }
                                    disabled={editProcessing}
                                />
                            </div>

                            <div className="grid grid-cols-2 gap-3">
                                <div className="space-y-2">
                                    <Label>Jam Mulai</Label>
                                    <Input
                                        type="time"
                                        value={editForm.time_from}
                                        onChange={(e) =>
                                            setEditForm((prev) => ({
                                                ...prev,
                                                time_from: e.target.value,
                                            }))
                                        }
                                        disabled={editProcessing}
                                    />
                                </div>

                                <div className="space-y-2">
                                    <Label>Jam Selesai</Label>
                                    <Input
                                        type="time"
                                        value={editForm.time_to}
                                        onChange={(e) =>
                                            setEditForm((prev) => ({
                                                ...prev,
                                                time_to: e.target.value,
                                            }))
                                        }
                                        disabled={editProcessing}
                                    />
                                </div>
                            </div>
                        </div>

                        <AlertDialogFooter>
                            <AlertDialogCancel disabled={editProcessing}>Batal</AlertDialogCancel>

                            <Button
                                onClick={submitEdit}
                                disabled={editProcessing || !editForm.date || !editForm.time_from || !editForm.time_to}
                            >
                                {editProcessing ? 'Menyimpan...' : 'Simpan Perubahan'}
                            </Button>
                        </AlertDialogFooter>
                    </AlertDialogContent>
                </AlertDialog>

                <AlertDialog
                    open={dialogOpen}
                    onOpenChange={(open) => {
                        if (!processing) setDialogOpen(open);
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
                                {pendingStatus === 'approved' ? 'Approve Overtime' : 'Reject Overtime'}
                            </AlertDialogTitle>

                            <AlertDialogDescription>
                                {pendingStatus === 'approved'
                                    ? 'Apakah kamu yakin ingin menyetujui pengajuan lembur ini?'
                                    : 'Masukkan alasan penolakan pengajuan lembur ini.'}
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
                            <AlertDialogCancel className="cursor-pointer" disabled={processing}>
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

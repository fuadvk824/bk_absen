import { Head, router } from '@inertiajs/react';
import { route } from 'ziggy-js';
import { useRef, useState } from 'react';
import type { VisibilityState } from '@tanstack/react-table';

import { DataTable } from '@/components/table/datatable';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import AppLayout from '@/layouts/app-layout';

import type { PaginationMeta } from '@/types/pagination';

import { columnReimbursements } from './column-reimbursement';
import { Cog, RefreshCw } from 'lucide-react';

import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog';

import Form from './form';
import { Reimbursement, ReimbursementEmployeeOption } from '@/types/kategori/reimbursement';

interface Props {
    reimbursements: {
        data: Reimbursement[];
        meta: PaginationMeta;
    };
    employees: ReimbursementEmployeeOption[];
    filters: {
        search?: string;
        status?: string;
        is_paid?: string;
        employee_id?: string;
        perPage?: number;
    };
}

export default function Index({ reimbursements, employees, filters }: Props) {
    const [columnVisibility, setColumnVisibility] = useState<VisibilityState>({});
    const [isRefreshing, setIsRefreshing] = useState(false);

    const [localFilters, setLocalFilters] = useState({
        search: filters.search ?? '',
        status: filters.status ?? '',
        is_paid: filters.is_paid ?? '',
        employee_id: filters.employee_id ?? '',
        perPage: filters.perPage ?? 10,
    });

    const [open, setOpen] = useState(false);
    const [selectedReimbursement, setSelectedReimbursement] = useState<Reimbursement | null>(null);

    const searchTimeout = useRef<ReturnType<typeof setTimeout> | null>(null);

    const applyFilters = (updated: typeof localFilters) => {
        router.get(route('reimbursement.index'), updated, {
            preserveState: true,
            preserveScroll: true,
            replace: true,
        });
    };

    const handleSearchChange = (value: string) => {
        const updated = { ...localFilters, search: value };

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

    const handleReset = () => {
        setIsRefreshing(true);

        const defaultFilters = {
            search: '',
            status: '',
            is_paid: '',
            employee_id: '',
            perPage: 10,
        };

        setLocalFilters(defaultFilters);

        router.get(
            route('reimbursement.index'),
            {},
            {
                replace: true,
                onFinish: () => setIsRefreshing(false),
            },
        );
    };

    const openCreate = () => {
        setSelectedReimbursement(null);
        setOpen(true);
    };

    const openEdit = (reimbursement: Reimbursement) => {
        setSelectedReimbursement(reimbursement);
        setOpen(true);
    };

    const changeFilter = (key: 'status' | 'is_paid' | 'employee_id', value: string) => {
        const updated = { ...localFilters, [key]: value };

        setLocalFilters(updated);
        applyFilters(updated);
    };

    return (
        <AppLayout
            breadcrumbs={[
                { title: 'Kategori', href: '#' },
                {
                    title: 'Reimbursement',
                    href: route('reimbursement.index'),
                },
            ]}
        >
            <Head title="Reimbursement" />

            <div className="space-y-4 p-5">
                <div className="flex items-center justify-between">
                    <h1 className="text-xl font-semibold">Data Reimbursement</h1>

                    <div className="flex gap-2">
                        <Button variant="outline" onClick={handleReset}>
                            <RefreshCw className={`h-4 w-4 ${isRefreshing ? 'animate-spin' : ''}`} />
                            <span className="hidden sm:block">Refresh</span>
                        </Button>

                        <Button onClick={openCreate}>
                            <Cog className="h-4 w-4" />
                            <span className="hidden sm:block">Tambah</span>
                        </Button>
                    </div>
                </div>

                <div className="grid grid-cols-1 gap-3 rounded-xl border p-4 sm:grid-cols-2 lg:grid-cols-4">
                    <div className="space-y-1">
                        <Label className="text-[11px]">Cari Data</Label>

                        <Input
                            placeholder="Nama karyawan/pengeluaran..."
                            value={localFilters.search}
                            onChange={(e) => handleSearchChange(e.target.value)}
                            className="h-8"
                        />
                    </div>

                    <div className="space-y-1">
                        <Label className="text-[11px]">Karyawan</Label>

                        <select
                            value={localFilters.employee_id}
                            onChange={(e) => changeFilter('employee_id', e.target.value)}
                            className="h-8 w-full rounded-md border bg-background px-3 text-sm"
                        >
                            <option value="">Semua Karyawan</option>

                            {employees.map((employee) => (
                                <option key={employee.id} value={employee.id}>
                                    {employee.employee_code} - {employee.name}
                                </option>
                            ))}
                        </select>
                    </div>

                    <div className="space-y-1">
                        <Label className="text-[11px]">Status Pengajuan</Label>

                        <select
                            value={localFilters.status}
                            onChange={(e) => changeFilter('status', e.target.value)}
                            className="h-8 w-full rounded-md border bg-background px-3 text-sm"
                        >
                            <option value="">Semua Status</option>
                            <option value="pending">Pending</option>
                            <option value="approved">Approved</option>
                            <option value="rejected">Rejected</option>
                        </select>
                    </div>

                    <div className="space-y-1">
                        <Label className="text-[11px]">Status Pembayaran</Label>

                        <select
                            value={localFilters.is_paid}
                            onChange={(e) => changeFilter('is_paid', e.target.value)}
                            className="h-8 w-full rounded-md border bg-background px-3 text-sm"
                        >
                            <option value="">Semua</option>
                            <option value="1">Sudah Dibayar</option>
                            <option value="0">Belum Dibayar</option>
                        </select>
                    </div>
                </div>

                <Dialog open={open} onOpenChange={setOpen}>
                    <DialogContent className="sm:max-w-lg">
                        <DialogHeader>
                            <DialogTitle>
                                {selectedReimbursement ? 'Edit Reimbursement' : 'Tambah Reimbursement'}
                            </DialogTitle>

                            <DialogDescription>
                                {selectedReimbursement
                                    ? 'Perbarui data reimbursement karyawan.'
                                    : 'Tambahkan pengajuan reimbursement baru.'}
                            </DialogDescription>
                        </DialogHeader>

                        <Form
                            close={() => setOpen(false)}
                            employees={employees}
                            initialData={selectedReimbursement ?? undefined}
                        />
                    </DialogContent>
                </Dialog>

                <DataTable<Reimbursement>
                    columns={columnReimbursements(openEdit)}
                    data={reimbursements.data}
                    meta={reimbursements.meta}
                    columnVisibility={columnVisibility}
                    onColumnVisibilityChange={setColumnVisibility}
                    perPage={localFilters.perPage}
                    onPerPageChange={(value) => {
                        const updated = {
                            ...localFilters,
                            perPage: value,
                        };

                        setLocalFilters(updated);
                        applyFilters(updated);
                    }}
                />
            </div>
        </AppLayout>
    );
}

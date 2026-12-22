import { Head, router, useForm } from '@inertiajs/react';
import { route } from 'ziggy-js';
import type { VisibilityState } from '@tanstack/react-table';
import { useRef, useState } from 'react';

import { DataTable } from '@/components/table/datatable';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import AppLayout from '@/layouts/app-layout';

import type { PaginationMeta } from '@/types/pagination';

import { columnPayrolls } from './column-payroll';
import { useTableActions } from '@/lib/useTableAction';

import { Label } from '@/components/ui/label';
import { CalendarDays, RefreshCw, Wallet } from 'lucide-react';

import { Payroll } from '@/types/payroll/payrollList';
import GeneratePayrollDialog from './generate-payroll-dialog';

interface Props {
    payrolls: {
        data: Payroll[];
        meta: PaginationMeta;
    };
    offices: {
        id: number;
        name: string;
    }[];
    employees: {
        id: number;
        employee_code: string;
        name: string;
        office_id: number | null;
    }[];
    filters: {
        search?: string;
        office_id?: number | string;
        period_start?: string;
        period_end?: string;
        perPage?: number;
    };
}

export default function Index({ payrolls, filters, offices, employees }: Props) {
    const [columnVisibility, setColumnVisibility] = useState<VisibilityState>({});
    const [isRefreshing, setIsRefreshing] = useState(false);
    const [open, setOpen] = useState(false);

    const allColumns = [
        'employee_code',
        'employee_name',
        'office',
        'department',
        'position',
        'period',
        'basic_salary',
        'total_additions',
        'total_deductions',
        'net_salary',
        'is_locked',
    ];

    const [localFilters, setLocalFilters] = useState({
        search: filters.search ?? '',
        office_id: filters.office_id ?? '',
        period_start: filters.period_start ?? '',
        period_end: filters.period_end ?? '',
        perPage: filters.perPage ?? 10,
    });

    const { handleFilterChange } = useTableActions({
        filters: localFilters,
        indexRoute: 'payroll.index',
        exportRoute: 'payroll.export',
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
            office_id: '',
            period_start: '',
            period_end: '',
            perPage: 10,
        };

        setLocalFilters(defaultFilters);

        router.get(
            route('payroll.index'),
            {},
            {
                replace: true,
                onFinish: () => setIsRefreshing(false),
            },
        );
    };

    const handleDateFilter = (field: 'period_start' | 'period_end', value: string) => {
        handleFilterChange({ ...localFilters, [field]: value }, setLocalFilters, field, value);
    };

    const generateForm = useForm({
        period_start: '',
        period_end: '',
    });

    const handleGenerate = (e: React.FormEvent) => {
        e.preventDefault();

        generateForm.post(route('payroll.generate'), {
            preserveScroll: true,
            onSuccess: () => {
                setOpen(false);
                generateForm.reset();
            },
        });
    };

    return (
        <AppLayout
            breadcrumbs={[
                {
                    title: 'Payroll',
                    href: route('payroll.index'),
                },
            ]}
        >
            <Head title="Payroll" />

            <div className="space-y-4 p-5">
                <div className="flex items-center justify-between">
                    <h1 className="text-xl font-semibold">
                        <span className="hidden sm:inline">Data</span> Payroll
                    </h1>

                    <div className="flex gap-2">
                        <Button variant="outline" onClick={handleResetFilters} className="cursor-pointer">
                            <RefreshCw className={`h-4 w-4 ${isRefreshing ? 'animate-spin' : ''}`} />
                            <span className="hidden sm:block">Refresh</span>
                        </Button>

                        <Button className="cursor-pointer text-xs" onClick={() => setOpen(true)}>
                            <Wallet className="h-4 w-4" />
                            <span className="hidden sm:block">Generate Payroll</span>
                        </Button>
                    </div>
                </div>

                <div className="grid grid-cols-1 gap-3 rounded-xl border p-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
                    <div className="space-y-1">
                        <Label className="text-[11px]">Nama / Kode Karyawan</Label>

                        <Input
                            placeholder="Cari karyawan (min. 3 huruf)..."
                            value={localFilters.search}
                            onChange={(e) => handleSearchChange(e.target.value)}
                            className="h-7 p-4 placeholder:text-xs"
                        />
                    </div>

                    <div className="space-y-1">
                        <Label className="text-[11px]">Periode Mulai</Label>

                        <Input
                            type="date"
                            value={localFilters.period_start}
                            onChange={(e) => handleDateFilter('period_start', e.target.value)}
                            className="h-7 p-4 text-xs"
                        />
                    </div>

                    <div className="space-y-1">
                        <Label className="text-[11px]">Periode Akhir</Label>

                        <Input
                            type="date"
                            value={localFilters.period_end}
                            onChange={(e) => handleDateFilter('period_end', e.target.value)}
                            className="h-7 p-4 text-xs"
                        />
                    </div>
                </div>

                {/* <Dialog open={open} onOpenChange={setOpen}>
                    <DialogContent className="sm:max-w-lg">
                        <DialogHeader>
                            <DialogTitle>Generate Payroll</DialogTitle>

                            <DialogDescription>
                                Pilih periode payroll yang akan diproses. Perhitungan akan mengambil data absensi, lembur,
                                reimbursement, dan potongan karyawan.
                            </DialogDescription>
                        </DialogHeader>

                        <form onSubmit={handleGenerate} className="space-y-4">
                            <div className="space-y-1">
                                <Label>Periode Mulai</Label>

                                <Input
                                    type="date"
                                    value={generateForm.data.period_start}
                                    onChange={(e) => generateForm.setData('period_start', e.target.value)}
                                    required
                                />

                                {generateForm.errors.period_start && (
                                    <p className="text-xs text-red-500">{generateForm.errors.period_start}</p>
                                )}
                            </div>

                            <div className="space-y-1">
                                <Label>Periode Akhir</Label>

                                <Input
                                    type="date"
                                    value={generateForm.data.period_end}
                                    onChange={(e) => generateForm.setData('period_end', e.target.value)}
                                    required
                                />

                                {generateForm.errors.period_end && (
                                    <p className="text-xs text-red-500">{generateForm.errors.period_end}</p>
                                )}
                            </div>

                            <div className="flex justify-end gap-2">
                                <Button type="button" variant="outline" onClick={() => setOpen(false)}>
                                    Batal
                                </Button>

                                <Button type="submit" disabled={generateForm.processing}>
                                    {generateForm.processing ? 'Memproses...' : 'Generate'}
                                </Button>
                            </div>
                        </form>
                    </DialogContent>
                </Dialog> */}

                <GeneratePayrollDialog open={open} onOpenChange={setOpen} offices={offices} employees={employees} />
                
                <DataTable<Payroll>
                    columns={columnPayrolls}
                    data={payrolls.data}
                    meta={payrolls.meta}
                    columnVisibility={columnVisibility}
                    onColumnVisibilityChange={setColumnVisibility}
                    perPage={localFilters.perPage}
                    onPerPageChange={(value) => handleFilterChange(localFilters, setLocalFilters, 'perPage', value)}
                />
            </div>
        </AppLayout>
    );
}

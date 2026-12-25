import { Head, router } from '@inertiajs/react';
import { route } from 'ziggy-js';
import { useRef, useState } from 'react';
import type { VisibilityState } from '@tanstack/react-table';
import { RefreshCw, Search } from 'lucide-react';

import AppLayout from '@/layouts/app-layout';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';

import { columnBalance, LeaveBalanceList } from './column-balances';
import { PaginationMeta } from '@/types/pagination';
import { DataTable } from '@/components/table/datatable';
import { Badge } from '@/components/ui/badge';

type Option = {
    id: number;
    name: string;
};

type FilterKey = 'year' | 'month' | 'perPage' | 'search' | 'office_id' | 'business_unit_id';

interface Props {
    leave: {
        id: number;
        leave_code: string;
        leave_name: string;
        reset: 'bulanan' | 'tahunan';
    };
    balances: {
        data: LeaveBalanceList[];
        meta: PaginationMeta;
    };
    filters: {
        year?: number;
        month?: number;
        perPage?: number;
        search?: string;
        office_id?: number | string | null;
        business_unit_id?: number | string | null;
    };
    offices: Option[];
    businessUnits: Option[];
}

export default function LeaveBalancesIndex({ leave, balances, filters, offices, businessUnits }: Props) {
    const [columnVisibility, setColumnVisibility] = useState<VisibilityState>({});

    const [isRefreshing, setIsRefreshing] = useState(false);

    const [localFilters, setLocalFilters] = useState({
        year: filters.year ?? new Date().getFullYear(),
        month: filters.month ?? new Date().getMonth() + 1,
        perPage: filters.perPage ?? 10,
        search: filters.search ?? '',
        office_id: filters.office_id?.toString() ?? 'all',
        business_unit_id: filters.business_unit_id?.toString() ?? 'all',
    });

    const searchTimeout = useRef<ReturnType<typeof setTimeout> | null>(null);

    const breadcrumbs = [
        {
            title: 'Kategori Cuti',
            href: route('leave.index'),
        },
        {
            title: 'Sisa Cuti Karyawan',
            href: route('leave.balances', { leave: leave.id }),
        },
    ];

    const applyFilters = (nextFilters: typeof localFilters) => {
        router.get(
            route('leave.balances', { leave: leave.id }),
            {
                year: nextFilters.year,
                month: leave.reset === 'bulanan' ? nextFilters.month : 0,
                perPage: nextFilters.perPage,
                search: nextFilters.search.trim(),
                office_id: nextFilters.office_id === 'all' ? '' : nextFilters.office_id,
                business_unit_id: nextFilters.business_unit_id === 'all' ? '' : nextFilters.business_unit_id,
            },
            {
                preserveState: true,
                preserveScroll: true,
                replace: true,
            },
        );
    };

    const handleFilterChange = (key: FilterKey, value: string | number) => {
        if (searchTimeout.current) {
            clearTimeout(searchTimeout.current);
        }

        const nextFilters = {
            ...localFilters,
            [key]: value,
        };

        setLocalFilters(nextFilters);

        if (key === 'search') {
            const search = String(value).trim();

            if (search.length > 0 && search.length < 3) {
                return;
            }

            searchTimeout.current = setTimeout(() => {
                applyFilters({
                    ...nextFilters,
                    search,
                });
            }, 500);

            return;
        }

        applyFilters(nextFilters);
    };

    const handleResetFilters = () => {
        if (searchTimeout.current) {
            clearTimeout(searchTimeout.current);
        }

        setIsRefreshing(true);

        const defaultFilters = {
            year: new Date().getFullYear(),
            month: new Date().getMonth() + 1,
            perPage: 10,
            search: '',
            office_id: 'all',
            business_unit_id: 'all',
        };

        setLocalFilters(defaultFilters);

        router.get(
            route('leave.balances', { leave: leave.id }),
            {
                year: defaultFilters.year,
                month: leave.reset === 'bulanan' ? defaultFilters.month : 0,
                perPage: defaultFilters.perPage,
            },
            {
                replace: true,
                preserveScroll: true,
                onFinish: () => setIsRefreshing(false),
            },
        );
    };

    const currentYear = new Date().getFullYear();

    const years = Array.from({ length: 5 }, (_, index) => currentYear - 2 + index);

    const months = [
        { value: 1, label: 'Januari' },
        { value: 2, label: 'Februari' },
        { value: 3, label: 'Maret' },
        { value: 4, label: 'April' },
        { value: 5, label: 'Mei' },
        { value: 6, label: 'Juni' },
        { value: 7, label: 'Juli' },
        { value: 8, label: 'Agustus' },
        { value: 9, label: 'September' },
        { value: 10, label: 'Oktober' },
        { value: 11, label: 'November' },
        { value: 12, label: 'Desember' },
    ];

    return (
        <AppLayout breadcrumbs={breadcrumbs}>
            <Head title={`Sisa Cuti - ${leave.leave_name}`} />

            <div className="flex h-full flex-1 flex-col gap-4 overflow-x-auto rounded-xl p-4">
                <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
                    <div className="space-y-2">
                        <h1 className="text-xl font-semibold">Sisa Cuti Karyawan</h1>

                        <div className="mt-2 flex flex-wrap items-center gap-2">
                            <Badge variant="outline">Kategori: {leave.leave_code}</Badge>
                            <Badge variant="secondary">{leave.leave_name}</Badge>
                        </div>
                    </div>

                    <Button type="button" variant="outline" size="sm" disabled={isRefreshing} onClick={handleResetFilters}>
                        <RefreshCw className={`mr-2 h-4 w-4 ${isRefreshing ? 'animate-spin' : ''}`} />
                        Reset Filter
                    </Button>
                </div>

                <div className="grid grid-cols-1 gap-3 rounded-xl border p-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
                    <div className="space-y-1">
                        <Label className="text-[11px]">Cari Nama Karyawan</Label>

                        <div className="relative">
                            <Search className="absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-muted-foreground" />

                            <Input
                                value={localFilters.search}
                                onChange={(event) => handleFilterChange('search', event.target.value)}
                                placeholder="Ketik minimal 3 karakter..."
                                className="h-9 pr-9 pl-9"
                            />
                        </div>
                    </div>

                    <div className="space-y-1">
                        <Label>Kantor</Label>

                        <Select
                            value={localFilters.office_id}
                            onValueChange={(value) => handleFilterChange('office_id', value)}
                        >
                            <SelectTrigger className="h-9 w-full">
                                <SelectValue placeholder="Pilih kantor" />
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
                            value={localFilters.business_unit_id}
                            onValueChange={(value) => handleFilterChange('business_unit_id', value)}
                        >
                            <SelectTrigger className="h-9 w-full">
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
                        <Label className="text-[11px]">Tahun Cuti</Label>

                        <Select
                            value={String(localFilters.year)}
                            onValueChange={(value) => handleFilterChange('year', Number(value))}
                        >
                            <SelectTrigger className="h-9 w-full">
                                <SelectValue placeholder="Pilih tahun" />
                            </SelectTrigger>

                            <SelectContent>
                                {years.map((year) => (
                                    <SelectItem key={year} value={String(year)}>
                                        {year}
                                    </SelectItem>
                                ))}
                            </SelectContent>
                        </Select>
                    </div>

                    {leave.reset === 'bulanan' && (
                        <div className="space-y-1">
                            <Label className="text-[11px]">Bulan Cuti</Label>

                            <Select
                                value={String(localFilters.month)}
                                onValueChange={(value) => handleFilterChange('month', Number(value))}
                            >
                                <SelectTrigger className="h-9 w-full">
                                    <SelectValue placeholder="Pilih bulan" />
                                </SelectTrigger>

                                <SelectContent>
                                    {months.map((month) => (
                                        <SelectItem key={month.value} value={String(month.value)}>
                                            {month.label}
                                        </SelectItem>
                                    ))}
                                </SelectContent>
                            </Select>
                        </div>
                    )}
                </div>

                <DataTable<LeaveBalanceList>
                    columns={columnBalance}
                    data={balances.data}
                    meta={balances.meta}
                    columnVisibility={columnVisibility}
                    onColumnVisibilityChange={setColumnVisibility}
                    perPage={localFilters.perPage}
                    onPerPageChange={(value) => handleFilterChange('perPage', value)}
                />
            </div>
        </AppLayout>
    );
}

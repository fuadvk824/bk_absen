import { Head, router } from '@inertiajs/react';
import { route } from 'ziggy-js';
import type { VisibilityState } from '@tanstack/react-table';
import { useRef, useState } from 'react';
import { RefreshCw } from 'lucide-react';

import { DataTable } from '@/components/table/datatable';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';

import AppLayout from '@/layouts/app-layout';
import { useTableActions } from '@/lib/useTableAction';

import type { PaginationMeta } from '@/types/pagination';
import type { MonitoringAbsensi } from '@/types/kehadiran/monitoring-absensi';

import { columns } from './column';
import { Label } from '@/components/ui/label';

interface Props {
    employees: {
        data: MonitoringAbsensi[];
        meta: PaginationMeta;
    };
    offices: {
        id: number;
        name: string;
    }[];
    businessUnits: {
        id: number;
        name: string;
    }[];
    filters: {
        search?: string;
        perPage?: number;
        office_id?: number | string | null;
        business_unit_id?: number | string | null;
        date?: string;
    };
    today: string;
}

const allColumns = [
    'employee_code',
    'name',
    'office_name',
    'department_name',
    'position_name',
    'name_shift',
    'status',
    'attendance_status',
];

export default function Index({ employees, offices, businessUnits, filters, today }: Props) {
    const [columnVisibility, setColumnVisibility] = useState<VisibilityState>({});
    const [isRefreshing, setIsRefreshing] = useState(false);

    const [localFilters, setLocalFilters] = useState({
        search: filters.search ?? '',
        office_id: filters.office_id ? filters.office_id.toString() : 'all',
        business_unit_id: filters.business_unit_id ? filters.business_unit_id.toString() : 'all',
        perPage: filters.perPage ?? 10,
        date: filters.date ?? today,
    });
    const [selectedDate, setSelectedDate] = useState(filters.date ?? today);

    const { handleFilterChange } = useTableActions({
        filters: localFilters,
        indexRoute: 'attendance.monitoring-absensi.index',
        exportRoute: 'attendance.monitoring-absensi.export',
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
            office_id: 'all',
            business_unit_id: 'all',
            perPage: 10,
            date: today,
        };

        setSelectedDate(today);
        setLocalFilters(defaultFilters);

        router.get(
            route('attendance.monitoring-absensi.index'),
            {},
            {
                replace: true,
                onFinish: () => setIsRefreshing(false),
            },
        );
    };

    return (
        <AppLayout breadcrumbs={[{ title: 'Belum Absen', href: route('attendance.monitoring-absensi.index') }]}>
            <Head title="Belum Absen" />

            <div className="space-y-4 p-5 text-sm">
                <div className="flex items-center justify-between">
                    <h1 className="text-xl font-semibold">Belum Absen Tanggal - {today}</h1>

                    <div className="flex gap-2">
                        <Button variant="outline" onClick={handleResetFilters} className="cursor-pointer">
                            <RefreshCw className={`h-4 w-4 ${isRefreshing ? 'animate-spin' : ''}`} />
                            <span className="hidden sm:block">Refresh</span>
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
                        <Label>Tanggal Absensi</Label>

                        <Input
                            type="date"
                            value={selectedDate}
                            max={today}
                            onChange={(e) => {
                                const date = e.target.value;

                                if (!date) return;

                                setSelectedDate(date);

                                handleFilterChange(localFilters, setLocalFilters, 'date', date);
                            }}
                            className="h-7 p-4"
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
                            value={localFilters.business_unit_id}
                            onValueChange={(value) =>
                                handleFilterChange(localFilters, setLocalFilters, 'business_unit_id', value)
                            }
                        >
                            <SelectTrigger className="h-7 p-4">
                                <SelectValue placeholder="Pilih Unit Bisnis" />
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
                </div>

                <DataTable
                    columns={columns}
                    data={employees.data}
                    meta={employees.meta}
                    columnVisibility={columnVisibility}
                    onColumnVisibilityChange={setColumnVisibility}
                    perPage={localFilters.perPage}
                    onPerPageChange={(value) => handleFilterChange(localFilters, setLocalFilters, 'perPage', value)}
                />
            </div>
        </AppLayout>
    );
}

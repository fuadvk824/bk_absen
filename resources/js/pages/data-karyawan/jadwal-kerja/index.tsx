import { Head, router } from '@inertiajs/react';
import { route } from 'ziggy-js';
import type { VisibilityState } from '@tanstack/react-table';
import { useMemo, useRef, useState } from 'react';

import { DataTable } from '@/components/table/datatable';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import AppLayout from '@/layouts/app-layout';

import type { PaginationMeta } from '@/types/pagination';
import { useTableActions } from '@/lib/useTableAction';
import { columnWorkSchedules } from './column-workschedule';
import { Shift, WorkSchedule } from '@/types/data-karyawan/work-schedule-list';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Button } from '@/components/ui/button';
import { FileSpreadsheet, RefreshCw } from 'lucide-react';
import { WorkScheduleSearch } from './work-schedule-search';

interface Option {
    id: number;
    name: string;
}

interface PeriodDate {
    date: string;
    day: number;
    month: number;
    year: number;
    day_name: string;
}

interface Props {
    employees: {
        data: WorkSchedule[];
        meta: PaginationMeta;
    };
    periodDates: PeriodDate[];
    periodLabel: string;
    offices: Option[];
    businessUnits: Option[];
    departments: Option[];
    positions: Option[];
    shifts: Shift[];
    filters: {
        search: string;
        office_id: number;
        business_unit_id?: number;
        department_id: number;
        position_id: number;
        month?: number;
        year?: number;
        perPage?: number;
    };
}

export default function Index({
    employees,
    filters,
    periodDates,
    periodLabel,
    offices,
    businessUnits,
    departments,
    positions,
    shifts,
}: Props) {
    const [columnVisibility, setColumnVisibility] = useState<VisibilityState>({});
    const [isRefreshing, setIsRefreshing] = useState(false);
    const allColumns = ['employee_code', 'employee_name'];

    const today = new Date();
    const defaultMonth = today.getDate() >= 26 ? today.getMonth() + 1 : today.getMonth();

    const [localFilters, setLocalFilters] = useState<{
        search: string;
        office_id?: number;
        business_unit_id?: number;
        department_id?: number;
        position_id?: number;
        month: number;
        year: number;
        perPage: number;
    }>({
        search: filters.search ?? '',
        office_id: filters.office_id ?? undefined,
        business_unit_id: filters.business_unit_id ?? undefined,
        department_id: filters.department_id ?? undefined,
        position_id: filters.position_id ?? undefined,
        month: filters.month ?? defaultMonth,
        year: filters.year ?? new Date().getFullYear(),
        perPage: filters.perPage ?? 10,
    });

    const { handleFilterChange, handleExport } = useTableActions({
        filters: localFilters,
        indexRoute: 'workschedule.index',
        exportRoute: 'workschedule.export',
        allColumns,
    });

    const employeesOptimized = useMemo(() => {
        return employees.data.map((emp) => {
            const schedule = emp.work_schedule?.[0] ?? null;
            const dayMap: Record<string, any> = {};

            schedule?.days?.forEach((d) => {
                dayMap[d.work_date] = d;
            });

            return {
                ...emp,
                dayMap,
            };
        });
    }, [employees.data]);

    const bulkRow: WorkSchedule = {
        id: 0,
        name: 'Atur Semua',
        shift: {} as Shift,
        work_schedule: [],
        dayMap: {},
        is_bulk: true,
    };

    const employeesWithBulk = useMemo(() => [bulkRow, ...employeesOptimized], [employeesOptimized]);

    const columns = useMemo(
        () =>
            columnWorkSchedules(periodDates, shifts, {
                office_id: localFilters.office_id,
            }),
        [periodDates, shifts, localFilters.office_id],
    );

    const months = [
        { value: 12, label: '26 Des - 25 Jan' },
        { value: 1, label: '26 Jan - 25 Feb' },
        { value: 2, label: '26 Feb - 25 Mar' },
        { value: 3, label: '26 Mar - 25 Apr' },
        { value: 4, label: '26 Apr - 25 Mei' },
        { value: 5, label: '26 Mei - 25 Jun' },
        { value: 6, label: '26 Jun - 25 Jul' },
        { value: 7, label: '26 Jul - 25 Ags' },
        { value: 8, label: '26 Ags - 25 Sep' },
        { value: 9, label: '26 Sep - 25 Okt' },
        { value: 10, label: '26 Okt - 25 Nov' },
        { value: 11, label: '26 Nov - 25 Des' },
    ];

    const currentYear = new Date().getFullYear();
    const years = Array.from({ length: 20 }, (_, i) => currentYear - 2 + i);

    const handleResetFilters = () => {
        setIsRefreshing(true);
        const defaultFilters = {
            search: '',
            office_id: undefined,
            business_unit_id: undefined,
            month: new Date().getMonth() + 1,
            year: new Date().getFullYear(),
            perPage: 10,
        };

        setLocalFilters(defaultFilters);

        router.get(
            route('workschedule.index'),
            {},
            {
                replace: true,
                onFinish: () => setIsRefreshing(false),
            },
        );
    };

    return (
        <AppLayout breadcrumbs={[{ title: 'Work Schedule', href: route('workschedule.index') }]}>
            <Head title="Work Schedule" />

            <div className="space-y-4 p-5">
                <div className="flex items-center justify-between">
                    <div className="flex flex-col items-baseline gap-0 sm:flex-row sm:items-center sm:gap-2">
                        <h1 className="text-lg font-semibold sm:text-xl">Jadwal Kerja </h1>
                        <span className="text-xs text-muted-foreground sm:text-sm">({periodLabel})</span>
                    </div>
                    <div className="flex gap-2">
                        <Button variant="outline" onClick={handleResetFilters} className="cursor-pointer">
                            <RefreshCw className={`h-4 w-4 ${isRefreshing ? 'animate-spin' : ''}`} />
                            <span className="hidden sm:block">Refresh</span>
                        </Button>
                        <Button variant="outline" onClick={() => handleExport(columnVisibility)} className="cursor-pointer">
                            <FileSpreadsheet className="h-4 w-4" /> <span className="hidden sm:block">Export</span>
                        </Button>
                    </div>
                </div>

                <div className="grid grid-cols-1 gap-3 rounded-xl border p-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
                    <div className="space-y-1">
                        <Label>Search Nama</Label>

                        <WorkScheduleSearch
                            initialValue={localFilters.search}
                            onSearch={(value) => {
                                if (value === localFilters.search) return;

                                handleFilterChange({ ...localFilters, search: value }, setLocalFilters, 'search', value);
                            }}
                        />
                    </div>
                    <div className="space-y-1">
                        <Label>Kantor</Label>
                        <Select
                            value={localFilters.office_id?.toString() ?? 'all'}
                            onValueChange={(value) => handleFilterChange(localFilters, setLocalFilters, 'office_id', value)}
                        >
                            <SelectTrigger className="h-7 p-4">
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
                                <SelectValue placeholder="Pilih departemen" />
                            </SelectTrigger>
                            <SelectContent>
                                <SelectItem value="all">Semua Departemen</SelectItem>
                                {departments.map((department) => (
                                    <SelectItem key={department.id} value={department.id.toString()}>
                                        {department.name}
                                    </SelectItem>
                                ))}
                            </SelectContent>
                        </Select>
                    </div>
                    <div className="space-y-1">
                        <Label>Jabatan</Label>
                        <Select
                            value={localFilters.position_id?.toString() ?? 'all'}
                            onValueChange={(value) =>
                                handleFilterChange(localFilters, setLocalFilters, 'position_id', value)
                            }
                        >
                            <SelectTrigger className="h-7 p-4">
                                <SelectValue placeholder="Pilih jabatan" />
                            </SelectTrigger>
                            <SelectContent>
                                <SelectItem value="all">Semua Jabatan</SelectItem>
                                {positions.map((position) => (
                                    <SelectItem key={position.id} value={position.id.toString()}>
                                        {position.name}
                                    </SelectItem>
                                ))}
                            </SelectContent>
                        </Select>
                    </div>
                    <div className="space-y-1">
                        <Label>Bulan</Label>
                        <Select
                            value={localFilters.month?.toString()}
                            onValueChange={(value) =>
                                handleFilterChange(localFilters, setLocalFilters, 'month', Number(value))
                            }
                        >
                            <SelectTrigger className="h-7 p-4">
                                <SelectValue placeholder="Pilih Bulan" />
                            </SelectTrigger>
                            <SelectContent>
                                {months.map((m) => (
                                    <SelectItem key={m.value} value={m.value.toString()}>
                                        {m.label}
                                    </SelectItem>
                                ))}
                            </SelectContent>
                        </Select>
                    </div>

                    <div className="space-y-1">
                        <Label>Tahun</Label>
                        <Select
                            value={localFilters.year?.toString()}
                            onValueChange={(value) =>
                                handleFilterChange(localFilters, setLocalFilters, 'year', Number(value))
                            }
                        >
                            <SelectTrigger className="h-7 p-4">
                                <SelectValue placeholder="Pilih Tahun" />
                            </SelectTrigger>
                            <SelectContent>
                                {years.map((year) => (
                                    <SelectItem key={year} value={year.toString()}>
                                        {year}
                                    </SelectItem>
                                ))}
                            </SelectContent>
                        </Select>
                    </div>
                </div>

                <DataTable<WorkSchedule>
                    columns={columns}
                    // data={employeesOptimized}
                    data={employeesWithBulk}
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

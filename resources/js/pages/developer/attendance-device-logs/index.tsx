import { Head, router } from '@inertiajs/react';
import { route } from 'ziggy-js';
import type { VisibilityState } from '@tanstack/react-table';
import { useEffect, useMemo, useRef, useState } from 'react';

import { DataTable } from '@/components/table/datatable';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import AppLayout from '@/layouts/app-layout';

import type { PaginationMeta } from '@/types/pagination';
import type { AttendanceDevice, BusinessUnitOption, OfficeOption } from '@/types/type-table/attendance-device';

import { columnAttendanceDevice } from './column-attendance-device';

import { Label } from '@/components/ui/label';
import { RefreshCw, Search } from 'lucide-react';

import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';

interface Props {
    attendances: {
        data: AttendanceDevice[];
        meta: PaginationMeta;
    };

    deviceCounts: {
        all: number;
        apk: number;
        pwa: number;
    };

    businessUnits: BusinessUnitOption[];
    offices: OfficeOption[];

    filters: {
        search?: string;
        perPage?: number;
        deviceType?: 'all' | 'apk' | 'pwa';
        office_id?: number | null;
        business_unit_id?: number | null;
    };

    period: {
        start: string;
        end: string;
    };
}

type FilterState = {
    search: string;
    perPage: number;
    deviceType: 'all' | 'apk' | 'pwa';
    office_id: string;
    business_unit_id: string;
};

export default function Index({ attendances, filters, deviceCounts, businessUnits, offices, period }: Props) {
    const [columnVisibility, setColumnVisibility] = useState<VisibilityState>({});

    const [isRefreshing, setIsRefreshing] = useState(false);

    const [localFilters, setLocalFilters] = useState<FilterState>({
        search: filters.search ?? '',
        perPage: filters.perPage ?? 10,
        deviceType: filters.deviceType ?? 'all',
        office_id: filters.office_id ? String(filters.office_id) : 'all',
        business_unit_id: filters.business_unit_id ? String(filters.business_unit_id) : 'all',
    });

    const searchTimeout = useRef<ReturnType<typeof setTimeout> | null>(null);

    const filteredOffices = useMemo(() => {
        if (localFilters.business_unit_id === 'all') {
            return offices;
        }

        return offices.filter((office) => String(office.business_unit_id) === localFilters.business_unit_id);
    }, [offices, localFilters.business_unit_id]);

    useEffect(() => {
        setLocalFilters({
            search: filters.search ?? '',
            perPage: filters.perPage ?? 10,
            deviceType: filters.deviceType ?? 'all',
            office_id: filters.office_id ? String(filters.office_id) : 'all',
            business_unit_id: filters.business_unit_id ? String(filters.business_unit_id) : 'all',
        });
    }, [filters.search, filters.perPage, filters.deviceType, filters.office_id, filters.business_unit_id]);

    useEffect(() => {
        return () => {
            if (searchTimeout.current) {
                clearTimeout(searchTimeout.current);
            }
        };
    }, []);

    const applyFilters = (updatedFilters: FilterState) => {
        router.get(
            route('attendance-device-log.index'),
            {
                search: updatedFilters.search,
                perPage: updatedFilters.perPage,
                deviceType: updatedFilters.deviceType,
                office_id: updatedFilters.office_id === 'all' ? '' : updatedFilters.office_id,
                business_unit_id: updatedFilters.business_unit_id === 'all' ? '' : updatedFilters.business_unit_id,
            },
            {
                preserveState: true,
                preserveScroll: true,
                replace: true,
            },
        );
    };

    const handleSearchChange = (value: string) => {
        const updatedFilters = {
            ...localFilters,
            search: value,
        };

        setLocalFilters(updatedFilters);

        if (searchTimeout.current) {
            clearTimeout(searchTimeout.current);
        }

        if (value.trim().length < 3 && value.trim().length !== 0) {
            return;
        }

        searchTimeout.current = setTimeout(() => {
            applyFilters(updatedFilters);
        }, 500);
    };

    const handlePerPageChange = (value: number) => {
        const updatedFilters = {
            ...localFilters,
            perPage: value,
        };

        setLocalFilters(updatedFilters);
        applyFilters(updatedFilters);
    };

    const handleDeviceFilter = (value: 'all' | 'apk' | 'pwa') => {
        const updatedFilters = {
            ...localFilters,
            deviceType: value,
        };

        setLocalFilters(updatedFilters);
        applyFilters(updatedFilters);
    };

    const handleBusinessUnitFilter = (value: string) => {
        if (searchTimeout.current) {
            clearTimeout(searchTimeout.current);
        }

        const updatedFilters = {
            ...localFilters,
            business_unit_id: value,
            office_id: 'all',
        };

        setLocalFilters(updatedFilters);
        applyFilters(updatedFilters);
    };

    const handleOfficeFilter = (value: string) => {
        if (searchTimeout.current) {
            clearTimeout(searchTimeout.current);
        }

        const updatedFilters = {
            ...localFilters,
            office_id: value,
        };

        setLocalFilters(updatedFilters);
        applyFilters(updatedFilters);
    };

    const handleResetFilters = () => {
        setIsRefreshing(true);

        if (searchTimeout.current) {
            clearTimeout(searchTimeout.current);
        }

        setLocalFilters({
            search: '',
            perPage: 10,
            deviceType: 'all',
            office_id: 'all',
            business_unit_id: 'all',
        });

        router.get(
            route('attendance-device-log.index'),
            {},
            {
                replace: true,
                preserveScroll: true,
                onFinish: () => setIsRefreshing(false),
            },
        );
    };

    return (
        <AppLayout
            breadcrumbs={[
                {
                    title: 'Attendance Device Logs',
                    href: route('attendance-device-log.index'),
                },
            ]}
        >
            <Head title="Attendance Device Logs" />

            <div className="space-y-4 p-5">
                {/* Header */}
                <div className="flex items-center justify-between">
                    <div>
                        <h1 className="text-xl font-semibold">Device Logs</h1>

                        <p className="text-xs text-muted-foreground">
                            Periode: {period.start} s/d {period.end}
                        </p>

                    </div>

                    <Button
                        variant="outline"
                        onClick={handleResetFilters}
                        disabled={isRefreshing}
                        className="cursor-pointer"
                    >
                        <RefreshCw className={`h-4 w-4 ${isRefreshing ? 'animate-spin' : ''}`} />

                        <span className="hidden sm:block">Refresh</span>
                    </Button>
                </div>

                {/* Filter */}
                <div className="grid grid-cols-1 gap-3 rounded-xl border p-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
                    {/* Search */}
                    <div className="space-y-1">
                        <Label className="text-[11px]">Cari Nama / Office / Device</Label>

                        <div className="relative">
                            <Search className="absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-muted-foreground" />

                            <Input
                                placeholder="Cari (min. 3 huruf)..."
                                value={localFilters.search}
                                onChange={(e) => handleSearchChange(e.target.value)}
                                className="h-8 pl-9 text-xs"
                            />
                        </div>
                    </div>

                    {/* Business Unit */}
                    <div className="space-y-1">
                        <Label className="text-[11px]">Business Unit</Label>

                        <Select value={localFilters.business_unit_id} onValueChange={handleBusinessUnitFilter}>
                            <SelectTrigger className="h-8 w-full text-xs">
                                <SelectValue placeholder="Semua Business Unit" />
                            </SelectTrigger>

                            <SelectContent>
                                <SelectItem value="all">Semua Business Unit</SelectItem>

                                {businessUnits.map((unit) => (
                                    <SelectItem key={unit.id} value={String(unit.id)}>
                                        {unit.name}
                                    </SelectItem>
                                ))}
                            </SelectContent>
                        </Select>
                    </div>

                    {/* Office */}
                    <div className="space-y-1">
                        <Label className="text-[11px]">Office</Label>

                        <Select value={localFilters.office_id} onValueChange={handleOfficeFilter}>
                            <SelectTrigger className="h-8 w-full text-xs">
                                <SelectValue placeholder="Semua Office" />
                            </SelectTrigger>

                            <SelectContent>
                                <SelectItem value="all">Semua Office</SelectItem>

                                {filteredOffices.map((office) => (
                                    <SelectItem key={office.id} value={String(office.id)}>
                                        {office.name}
                                    </SelectItem>
                                ))}
                            </SelectContent>
                        </Select>
                    </div>

                    {/* Device */}
                    <div className="space-y-1">
                        <Label className="text-[11px]">Jenis Device</Label>

                        <Select value={localFilters.deviceType} onValueChange={handleDeviceFilter}>
                            <SelectTrigger className="h-8 w-full text-xs">
                                <SelectValue placeholder="Pilih Device" />
                            </SelectTrigger>

                            <SelectContent>
                                <SelectItem value="all">Semua Device ({deviceCounts.all})</SelectItem>

                                <SelectItem value="apk">APK ({deviceCounts.apk})</SelectItem>

                                <SelectItem value="pwa">PWA ({deviceCounts.pwa})</SelectItem>
                            </SelectContent>
                        </Select>
                    </div>
                </div>

                {/* Table */}
                <DataTable<AttendanceDevice>
                    columns={columnAttendanceDevice}
                    data={attendances.data}
                    meta={attendances.meta}
                    columnVisibility={columnVisibility}
                    onColumnVisibilityChange={setColumnVisibility}
                    perPage={localFilters.perPage}
                    onPerPageChange={handlePerPageChange}
                />
            </div>
        </AppLayout>
    );
}

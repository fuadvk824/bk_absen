import { Head, router } from '@inertiajs/react';
import { route } from 'ziggy-js';
import type { VisibilityState } from '@tanstack/react-table';
import { useRef, useState } from 'react';

import { DataTable } from '@/components/table/datatable';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import AppLayout from '@/layouts/app-layout';

import type { PaginationMeta } from '@/types/pagination';
import type { AttendanceDevice } from '@/types/type-table/attendance-device';
import { columnAttendanceDevice } from './column-attendance-device';

import { Label } from '@/components/ui/label';
import { RefreshCw, Search } from 'lucide-react';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Badge } from '@/components/ui/badge';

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
    filters: {
        search?: string;
        perPage?: number;
        deviceType?: 'all' | 'apk' | 'pwa';
    };
    period: {
        start: string;
        end: string;
    };
}

export default function Index({ attendances, filters, deviceCounts, period }: Props) {
    const [columnVisibility, setColumnVisibility] = useState<VisibilityState>({});
    const [isRefreshing, setIsRefreshing] = useState(false);

    const [localFilters, setLocalFilters] = useState({
        search: filters.search ?? '',
        perPage: filters.perPage ?? 10,
        deviceType: filters.deviceType ?? 'all',
    });

    const searchTimeout = useRef<ReturnType<typeof setTimeout> | null>(null);

    const handleFilterChange = (key: 'search' | 'perPage', value: string | number) => {
        const updatedFilters = {
            ...localFilters,
            [key]: value,
        };

        setLocalFilters(updatedFilters);

        router.get(route('attendance-device-log.index'), updatedFilters, {
            preserveState: true,
            preserveScroll: true,
            replace: true,
        });
    };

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
            const updatedFilters = {
                ...localFilters,
                search: value,
            };

            setLocalFilters(updatedFilters);

            router.get(route('attendance-device-log.index'), updatedFilters, {
                preserveState: true,
                preserveScroll: true,
                replace: true,
            });
        }, 500);
    };

    const handleResetFilters = () => {
        setIsRefreshing(true);

        setLocalFilters({
            search: '',
            perPage: 10,
            deviceType: 'all',
        });

        if (searchTimeout.current) {
            clearTimeout(searchTimeout.current);
        }

        router.get(
            route('attendance-device-log.index'),
            {},
            {
                replace: true,
                onFinish: () => setIsRefreshing(false),
            },
        );
    };

    const handleDeviceFilter = (deviceType: 'all' | 'apk' | 'pwa') => {
        const updatedFilters = {
            ...localFilters,
            deviceType,
        };

        setLocalFilters(updatedFilters);

        router.get(route('attendance-device-log.index'), updatedFilters, {
            preserveState: true,
            preserveScroll: true,
            replace: true,
        });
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
                <div className="flex items-center justify-between">
                    <div>
                        <h1 className="text-xl font-semibold">Device Logs</h1>
                        <p className="text-xs text-muted-foreground">
                            Periode: {period.start} s/d {period.end}
                        </p>
                    </div>

                    <Button variant="outline" onClick={handleResetFilters} className="cursor-pointer">
                        <RefreshCw className={`h-4 w-4 ${isRefreshing ? 'animate-spin' : ''}`} />
                        <span className="hidden sm:block">Refresh</span>
                    </Button>
                </div>

                <div className="grid grid-cols-1 gap-3 rounded-xl border p-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
                    <div className="space-y-1">
                        <Label className="text-[11px]">Cari Nama / Office Karyawan </Label>

                        <Input
                            placeholder="Cari (min. 3 huruf)..."
                            value={localFilters.search}
                            onChange={(e) => handleSearchChange(e.target.value)}
                            className="h-7 p-4 placeholder:text-xs"
                        />
                    </div>
                    <div className="space-y-1">
                        <Label className="text-[11px]">Jenis Device</Label>

                        <Select
                            value={localFilters.deviceType}
                            onValueChange={(value: 'all' | 'apk' | 'pwa') => handleDeviceFilter(value)}
                        >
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

                <DataTable<AttendanceDevice>
                    columns={columnAttendanceDevice}
                    data={attendances.data}
                    meta={attendances.meta}
                    columnVisibility={columnVisibility}
                    onColumnVisibilityChange={setColumnVisibility}
                    perPage={localFilters.perPage}
                    onPerPageChange={(value) => handleFilterChange('perPage', value)}
                />
            </div>
        </AppLayout>
    );
}

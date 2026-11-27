
import { Head, router } from '@inertiajs/react';
import { route } from 'ziggy-js';
import type { VisibilityState } from '@tanstack/react-table';
import { useEffect, useRef, useState } from 'react';

import { DataTable } from '@/components/table/datatable';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';

import AppLayout from '@/layouts/app-layout';

import type { PaginationMeta } from '@/types/pagination';
import type { AttendanceSyncLog } from '@/types/type-table/attendance-sync-log';

import { columnAttendanceSyncLogs } from './column';
import { useTableActions } from '@/lib/useTableAction';

import {
    FileSpreadsheet,
    RefreshCw,
} from 'lucide-react';

interface Props {
    logs: {
        data: AttendanceSyncLog[];
        meta: PaginationMeta;
    };

    filters: {
        search?: string;
        perPage?: number;
    };
}

export default function Index({ logs, filters }: Props) {
    const [columnVisibility, setColumnVisibility] =
        useState<VisibilityState>({});

    const [isRefreshing, setIsRefreshing] = useState(false);

    const allColumns = [
        'employee_id',
        'attendance_type',
        'attendance_at',
        'error_stage',
        'http_status',
        'error_code',
        'error_message',
        'attempt_number',
        'status',
        'created_at',
    ];

    const [localFilters, setLocalFilters] = useState({
        search: filters.search ?? '',
        perPage: filters.perPage ?? 10,
    });

    const { handleFilterChange, handleExport } = useTableActions({
        filters: localFilters,
        indexRoute: 'attendance-sync-log.index',
        exportRoute: 'attendance-sync-log.export',
        allColumns,
    });

    const searchTimeout = useRef<ReturnType<typeof setTimeout> | null>(
        null
    );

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
            handleFilterChange(
                {
                    ...localFilters,
                    search: value,
                },
                setLocalFilters,
                'search',
                value
            );
        }, 500);
    };

    useEffect(() => {
        return () => {
            if (searchTimeout.current) {
                clearTimeout(searchTimeout.current);
            }
        };
    }, []);

    const handleResetFilters = () => {
        setIsRefreshing(true);

        const defaultFilters = {
            search: '',
            perPage: 10,
        };

        setLocalFilters(defaultFilters);

        router.get(
            route('attendance-sync-log.index'),
            {},
            {
                replace: true,
                onFinish: () => setIsRefreshing(false),
            }
        );
    };

    return (
        <AppLayout
            breadcrumbs={[
                {
                    title: 'Attendance Sync Logs',
                    href: route('attendance-sync-log.index'),
                },
            ]}
        >
            <Head title="Attendance Sync Logs" />

            <div className="space-y-4 p-5">

                {/* Header */}
                <div className="flex items-center justify-between">
                    <h1 className="text-xl font-semibold">
                        <span className="hidden sm:inline">
                            Data
                        </span>{' '}
                        Attendance Sync Logs
                    </h1>

                    <div className="flex gap-2">

                        <Button
                            variant="outline"
                            onClick={handleResetFilters}
                            className="cursor-pointer"
                        >
                            <RefreshCw
                                className={`h-4 w-4 ${
                                    isRefreshing ? 'animate-spin' : ''
                                }`}
                            />

                            <span className="hidden sm:block">
                                Refresh
                            </span>
                        </Button>

                        <Button
                            variant="outline"
                            onClick={() => handleExport(columnVisibility)}
                            className="cursor-pointer text-xs"
                        >
                            <FileSpreadsheet className="h-4 w-4" />

                            <span className="hidden sm:block">
                                Export
                            </span>
                        </Button>

                    </div>
                </div>

                {/* Filters */}
                <div className="grid grid-cols-1 gap-3 rounded-xl border p-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">

                    <div className="space-y-1">
                        <Label className="text-[11px]">
                            Pencarian
                        </Label>

                        <Input
                            placeholder="Cari error, employee ID, report ID (min. 3 huruf)..."
                            value={localFilters.search}
                            onChange={(e) =>
                                handleSearchChange(e.target.value)
                            }
                            className="h-7 p-4 placeholder:text-xs"
                        />
                    </div>

                </div>

                {/* Table */}
                <DataTable<AttendanceSyncLog>
                    columns={columnAttendanceSyncLogs}
                    data={logs.data}
                    meta={logs.meta}
                    columnVisibility={columnVisibility}
                    onColumnVisibilityChange={setColumnVisibility}
                    perPage={localFilters.perPage}
                    onPerPageChange={(value) =>
                        handleFilterChange(
                            localFilters,
                            setLocalFilters,
                            'perPage',
                            value
                        )
                    }
                />

            </div>
        </AppLayout>
    );
}

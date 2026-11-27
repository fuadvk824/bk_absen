import { Head, Link, router } from '@inertiajs/react';
import { route } from 'ziggy-js';
import { useRef, useState } from 'react';
import type { VisibilityState } from '@tanstack/react-table';

import { DataTable } from '@/components/table/datatable';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';

import AppLayout from '@/layouts/app-layout';
import type { PaginationMeta } from '@/types/pagination';

import { columnBusinessUnits } from './column-business-units';
import { useTableActions } from '@/lib/useTableAction';

import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';

import { Label } from '@/components/ui/label';
import { HousePlus, RefreshCw } from 'lucide-react';
import { BusinessUnitList } from '@/types/type-table/business-unit';

interface Props {
    businessUnits: {
        data: BusinessUnitList[];
        meta: PaginationMeta;
    };

    filters: {
        search?: string;
        status?: string;
        perPage?: number;
    };
}

export default function Index({ businessUnits, filters }: Props) {
    const [columnVisibility, setColumnVisibility] = useState<VisibilityState>({});

    const [isRefreshing, setIsRefreshing] = useState(false);

    const allColumns = ['code', 'name', 'description', 'offices_count', 'status'];

    const [localFilters, setLocalFilters] = useState({
        search: filters.search ?? '',
        status: filters.status ?? undefined,
        perPage: filters.perPage ?? 10,
    });

    const { handleFilterChange } = useTableActions({
        filters: localFilters,
        indexRoute: 'business-unit.index',
        exportRoute: 'office.export',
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
            status: '',
            perPage: 10,
        };

        setLocalFilters(defaultFilters);

        router.get(
            route('business-unit.index'),
            {},
            {
                replace: true,
                onFinish: () => setIsRefreshing(false),
            },
        );
    };

    return (
        <AppLayout
            breadcrumbs={[
                {
                    title: 'Unit Bisnis',
                    href: route('business-unit.index'),
                },
            ]}
        >
            <Head title="Unit Bisnis" />

            <div className="space-y-4 p-5">
                <div className="flex items-center justify-between">
                    <h1 className="text-xl font-semibold">Data Unit Bisnis</h1>

                    <div className="flex flex-wrap gap-2">
                        <Button variant="outline" onClick={handleResetFilters} className="cursor-pointer">
                            <RefreshCw className={`h-4 w-4 ${isRefreshing ? 'animate-spin' : ''}`} />
                            <span className="hidden sm:block">Refresh</span>
                        </Button>

                        <Link href={route('business-unit.create')}>
                            <Button>
                                <HousePlus className="h-4 w-4" />
                                <span className="hidden sm:block">Tambah</span>
                            </Button>
                        </Link>
                    </div>
                </div>

                <div className="grid grid-cols-1 gap-3 rounded-xl border p-4 sm:grid-cols-2 lg:grid-cols-3">
                    <div className="space-y-1">
                        <Label>Nama / Kode Unit Bisnis</Label>

                        <Input
                            placeholder="Cari unit bisnis (min. 3 huruf)..."
                            value={localFilters.search}
                            onChange={(e) => handleSearchChange(e.target.value)}
                            className="h-7 p-4 placeholder:text-xs"
                        />
                    </div>

                    <div className="space-y-1">
                        <Label>Status</Label>

                        <Select
                            value={localFilters.status ?? 'all'}
                            onValueChange={(value) => handleFilterChange(localFilters, setLocalFilters, 'status', value)}
                        >
                            <SelectTrigger className="h-7 p-4">
                                <SelectValue placeholder="Status Unit Bisnis" />
                            </SelectTrigger>

                            <SelectContent>
                                <SelectItem value="all">Semua Status</SelectItem>

                                <SelectItem value="active">Aktif</SelectItem>

                                <SelectItem value="inactive">Non Aktif</SelectItem>
                            </SelectContent>
                        </Select>
                    </div>
                </div>

                <DataTable<BusinessUnitList>
                    columns={columnBusinessUnits}
                    data={businessUnits.data}
                    meta={businessUnits.meta}
                    columnVisibility={columnVisibility}
                    onColumnVisibilityChange={setColumnVisibility}
                    perPage={localFilters.perPage}
                    onPerPageChange={(value) => handleFilterChange(localFilters, setLocalFilters, 'perPage', value)}
                />
            </div>
        </AppLayout>
    );
}

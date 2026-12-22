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

import { columnHolidays } from './column-holiday';
import { Cog, RefreshCw } from 'lucide-react';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog';

import Form from './form';
import { Holiday, HolidayOfficeOption } from '@/types/kategori/holiday';

interface Props {
    holidays: {
        data: Holiday[];
        meta: PaginationMeta;
    };
    offices: HolidayOfficeOption[];
    filters: {
        search?: string;
        type?: string;
        scope?: string;
        perPage?: number;
    };
}

export default function Index({ holidays, offices, filters }: Props) {
    const [columnVisibility, setColumnVisibility] = useState<VisibilityState>({});
    const [isRefreshing, setIsRefreshing] = useState(false);

    const [localFilters, setLocalFilters] = useState({
        search: filters.search ?? '',
        type: filters.type ?? '',
        scope: filters.scope ?? '',
        perPage: filters.perPage ?? 10,
    });

    const [open, setOpen] = useState(false);
    const [selectedHoliday, setSelectedHoliday] = useState<Holiday | null>(null);

    const searchTimeout = useRef<ReturnType<typeof setTimeout> | null>(null);

    const applyFilters = (filtersData: typeof localFilters) => {
        router.get(route('holiday.index'), filtersData, {
            preserveState: true,
            preserveScroll: true,
            replace: true,
        });
    };

    const handleSearchChange = (value: string) => {
        const updated = { ...localFilters, search: value };
        setLocalFilters(updated);

        if (searchTimeout.current) clearTimeout(searchTimeout.current);

        if (value.trim().length < 3 && value.trim().length !== 0) return;

        searchTimeout.current = setTimeout(() => {
            applyFilters(updated);
        }, 500);
    };

    const openCreate = () => {
        setSelectedHoliday(null);
        setOpen(true);
    };

    const openEdit = (holiday: Holiday) => {
        setSelectedHoliday(holiday);
        setOpen(true);
    };

    const handleReset = () => {
        setIsRefreshing(true);

        setLocalFilters({
            search: '',
            type: '',
            scope: '',
            perPage: 10,
        });

        router.get(
            route('holiday.index'),
            {},
            {
                replace: true,
                onFinish: () => setIsRefreshing(false),
            },
        );
    };

    const handlePerPage = (value: number) => {
        const updated = { ...localFilters, perPage: value };
        setLocalFilters(updated);
        applyFilters(updated);
    };

    return (
        <AppLayout
            breadcrumbs={[
                { title: 'Kategori', href: '#' },
                { title: 'Hari Libur', href: route('holiday.index') },
            ]}
        >
            <Head title="Hari Libur" />

            <div className="space-y-4 p-5">
                <div className="flex items-center justify-between">
                    <h1 className="text-xl font-semibold">Data Hari Libur</h1>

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

                <div className="grid grid-cols-1 gap-3 rounded-xl border p-4 sm:grid-cols-2 lg:grid-cols-3">
                    <div className="space-y-1">
                        <Label className="text-[11px]">Nama Hari Libur</Label>
                        <Input
                            placeholder="Cari nama (min. 3 huruf)..."
                            value={localFilters.search}
                            onChange={(e) => handleSearchChange(e.target.value)}
                            className="h-8"
                        />
                    </div>

                    <div className="space-y-1">
                        <Label className="text-[11px]">Tipe Libur</Label>
                        <select
                            value={localFilters.type}
                            onChange={(e) => {
                                const updated = {
                                    ...localFilters,
                                    type: e.target.value,
                                };
                                setLocalFilters(updated);
                                applyFilters(updated);
                            }}
                            className="h-8 w-full rounded-md border bg-background px-3 text-sm"
                        >
                            <option value="">Semua Tipe</option>
                            <option value="50">50%</option>
                            <option value="100">100%</option>
                        </select>
                    </div>

                    <div className="space-y-1">
                        <Label className="text-[11px]">Cakupan</Label>
                        <select
                            value={localFilters.scope}
                            onChange={(e) => {
                                const updated = {
                                    ...localFilters,
                                    scope: e.target.value,
                                };
                                setLocalFilters(updated);
                                applyFilters(updated);
                            }}
                            className="h-8 w-full rounded-md border bg-background px-3 text-sm"
                        >
                            <option value="">Semua Cakupan</option>
                            <option value="global">Global</option>
                            <option value="office">Per Kantor</option>
                        </select>
                    </div>
                </div>

                <Dialog open={open} onOpenChange={setOpen}>
                    <DialogContent className="sm:max-w-lg">
                        <DialogHeader>
                            <DialogTitle>{selectedHoliday ? 'Edit Hari Libur' : 'Tambah Hari Libur'}</DialogTitle>

                            <DialogDescription>
                                {selectedHoliday ? 'Perbarui informasi hari libur.' : 'Tambahkan hari libur baru ke sistem.'}
                            </DialogDescription>
                        </DialogHeader>

                        <Form
                            close={() => setOpen(false)}
                            offices={offices}
                            initialData={
                                selectedHoliday
                                    ? {
                                          id: selectedHoliday.id,
                                          name: selectedHoliday.name,
                                          date: selectedHoliday.date,
                                          type: selectedHoliday.type,
                                          is_global: selectedHoliday.is_global,
                                          description: selectedHoliday.description ?? '',
                                          office_ids: selectedHoliday.offices.map((office) => office.id),
                                      }
                                    : undefined
                            }
                        />
                    </DialogContent>
                </Dialog>

                <DataTable<Holiday>
                    columns={columnHolidays(openEdit)}
                    data={holidays.data}
                    meta={holidays.meta}
                    columnVisibility={columnVisibility}
                    onColumnVisibilityChange={setColumnVisibility}
                    perPage={localFilters.perPage}
                    onPerPageChange={handlePerPage}
                />
            </div>
        </AppLayout>
    );
}

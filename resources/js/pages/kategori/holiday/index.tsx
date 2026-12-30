import { Head, router } from '@inertiajs/react';
import { route } from 'ziggy-js';
import { useRef, useState } from 'react';
import type { VisibilityState } from '@tanstack/react-table';

import { DataTable } from '@/components/table/datatable';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';

import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';

import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog';

import AppLayout from '@/layouts/app-layout';

import type { PaginationMeta } from '@/types/pagination';
import { Holiday, HolidayOfficeOption } from '@/types/kategori/holiday';

import { columnHolidays } from './column-holiday';
import Form from './form';

import { CalendarHeart, RefreshCw } from 'lucide-react';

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
        const updated = {
            ...localFilters,
            search: value,
        };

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

    const handleFilterChange = (key: 'type' | 'scope', value: string) => {
        const updated = {
            ...localFilters,
            [key]: value === 'all' ? '' : value,
        };

        setLocalFilters(updated);
        applyFilters(updated);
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
        if (searchTimeout.current) {
            clearTimeout(searchTimeout.current);
        }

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
                preserveScroll: true,
                onFinish: () => setIsRefreshing(false),
            },
        );
    };

    const handlePerPage = (value: number) => {
        const updated = {
            ...localFilters,
            perPage: value,
        };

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

            <div className="space-y-5 p-5">
                <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                    <div>
                        <h1 className="text-xl font-semibold tracking-tight">Data Hari Libur</h1>

                        <p className="text-sm text-muted-foreground">Kelola data hari libur dan cakupan kantor.</p>
                    </div>

                    <div className="flex items-center gap-2">
                        <Button variant="outline" size="sm" onClick={handleReset} disabled={isRefreshing}>
                            <RefreshCw className={`mr-2 h-4 w-4 ${isRefreshing ? 'animate-spin' : ''}`} />
                            Refresh
                        </Button>

                        <Button size="sm" onClick={openCreate}>
                            <CalendarHeart className="mr-2 h-4 w-4" />
                            Tambah
                        </Button>
                    </div>
                </div>

                <div className="grid grid-cols-1 gap-3 rounded-xl border p-4 sm:grid-cols-2 lg:grid-cols-4">
                    <div className="space-y-2">
                        <Label htmlFor="search">Nama Hari Libur</Label>

                        <Input
                            id="search"
                            placeholder="Cari nama hari libur..."
                            value={localFilters.search}
                            onChange={(e) => handleSearchChange(e.target.value)}
                        />
                    </div>

                    <div className="space-y-2">
                        <Label>Tipe Libur</Label>

                        <Select
                            value={localFilters.type || 'all'}
                            onValueChange={(value) => handleFilterChange('type', value)}
                        >
                            <SelectTrigger className="w-full">
                                <SelectValue placeholder="Semua Tipe" />
                            </SelectTrigger>

                            <SelectContent>
                                <SelectItem value="all">Semua Tipe</SelectItem>

                                <SelectItem value="50">50%</SelectItem>

                                <SelectItem value="100">100%</SelectItem>
                            </SelectContent>
                        </Select>
                    </div>

                    <div className="space-y-2">
                        <Label>Cakupan</Label>

                        <Select
                            value={localFilters.scope || 'all'}
                            onValueChange={(value) => handleFilterChange('scope', value)}
                        >
                            <SelectTrigger className="w-full">
                                <SelectValue placeholder="Semua Cakupan" />
                            </SelectTrigger>

                            <SelectContent>
                                <SelectItem value="all">Semua Cakupan</SelectItem>

                                <SelectItem value="global">Global</SelectItem>

                                <SelectItem value="office">Per Kantor</SelectItem>
                            </SelectContent>
                        </Select>
                    </div>
                </div>

                <Dialog open={open} onOpenChange={setOpen}>
                    <DialogContent className="flex max-h-[90dvh] flex-col gap-0 overflow-hidden p-0 sm:max-w-lg">
                        <DialogHeader className="shrink-0 border-b px-6 py-4">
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

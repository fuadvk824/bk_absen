import { Head, router } from '@inertiajs/react';
import { route } from 'ziggy-js';
import type { VisibilityState } from '@tanstack/react-table';
import { useRef, useState } from 'react';

import { DataTable } from '@/components/table/datatable';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';

import AppLayout from '@/layouts/app-layout';

import type {
    NotificationCampaignPage,
    NotificationFilters,
    NotificationEmployeeOption,
    NotificationOfficeOption,
} from '@/types/type-table/notification';

import { columnNotifications } from './column-notification';
import { useTableActions } from '@/lib/useTableAction';

import { RefreshCw, Plus } from 'lucide-react';

import Form from './form';

interface Props {
    campaigns: NotificationCampaignPage;
    filters: NotificationFilters;

    offices?: NotificationOfficeOption[];
    employees?: NotificationEmployeeOption[];
}
export default function Index({ campaigns, filters, offices, employees }: Props) {
    const [columnVisibility, setColumnVisibility] = useState<VisibilityState>({});

    const [isRefreshing, setIsRefreshing] = useState(false);
    const searchTimeout = useRef<ReturnType<typeof setTimeout> | null>(null);

    const allColumns = [
        'title',
        'category_label',
        'priority_label',
        'target_type_label',
        'recipients_count',
        'read_count',
        'unread_count',
        'creator.name',
        'sent_at',
    ];

    const [localFilters, setLocalFilters] = useState({
        search: filters.search ?? '',
        perPage: filters.perPage ?? 10,
    });

    const { handleFilterChange } = useTableActions({
        filters: localFilters,
        indexRoute: 'notification-campaign.index',
        exportRoute: 'notification-campaign.export',
        allColumns,
    });

    const handleSearchChange = (value: string) => {
        const nextFilters = {
            ...localFilters,
            search: value,
        };

        setLocalFilters(nextFilters);

        if (searchTimeout.current) {
            clearTimeout(searchTimeout.current);
        }

        if (value.trim().length < 3 && value.trim().length !== 0) {
            return;
        }

        searchTimeout.current = setTimeout(() => {
            handleFilterChange(nextFilters, setLocalFilters, 'search', value);
        }, 500);
    };

    const handleResetFilters = () => {
        if (searchTimeout.current) {
            clearTimeout(searchTimeout.current);
            searchTimeout.current = null;
        }

        setIsRefreshing(true);

        const defaultFilters = {
            search: '',
            perPage: 10,
        };

        setLocalFilters(defaultFilters);

        router.get(
            route('notification-campaign.index'),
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
                    title: 'Notifikasi',
                    href: route('notification-campaign.index'),
                },
            ]}
        >
            <Head title="Notifikasi" />

            <div className="space-y-4 p-5">
                <div className="flex items-center justify-between">
                    <h1 className="text-xl font-semibold">Notifikasi</h1>

                    <div className="flex gap-2">
                        <Button variant="outline" onClick={handleResetFilters} className="cursor-pointer">
                            <RefreshCw className={`h-4 w-4 ${isRefreshing ? 'animate-spin' : ''}`} />
                            <span className="hidden sm:block">Refresh</span>
                        </Button>

                        <Button
                            onClick={() => router.visit(route('notification-campaign.create'))}
                            className="cursor-pointer text-xs"
                        >
                            <Plus className="h-4 w-4" />
                            <span className="hidden sm:block">Buat Notifikasi</span>
                        </Button>
                    </div>
                </div>

                <div className="grid grid-cols-1 gap-3 rounded-xl border p-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
                    <div className="space-y-1">
                        <Label className="text-[11px]">Cari Notifikasi</Label>

                        <Input
                            placeholder="Cari judul (min. 3 huruf)..."
                            value={localFilters.search}
                            onChange={(e) => handleSearchChange(e.target.value)}
                            className="h-7 p-4 placeholder:text-xs"
                        />
                    </div>
                </div>

                <DataTable
                    columns={columnNotifications}
                    data={campaigns.data}
                    meta={campaigns.meta}
                    columnVisibility={columnVisibility}
                    onColumnVisibilityChange={setColumnVisibility}
                    perPage={localFilters.perPage}
                    onPerPageChange={(value) => handleFilterChange(localFilters, setLocalFilters, 'perPage', value)}
                />
            </div>
        </AppLayout>
    );
}

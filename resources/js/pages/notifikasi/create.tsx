import { Head, router } from '@inertiajs/react';
import { route } from 'ziggy-js';
import { ArrowLeft } from 'lucide-react';

import { Button } from '@/components/ui/button';
import AppLayout from '@/layouts/app-layout';

import type { NotificationEmployeeOption, NotificationOfficeOption } from '@/types/type-table/notification';

import Form from './form';

interface Props {
    offices: NotificationOfficeOption[];
    employees: NotificationEmployeeOption[];
}

export default function Create({ offices, employees }: Props) {
    const breadcrumbs = [
        {
            title: 'Notifikasi',
            href: route('notification-campaign.index'),
        },
        {
            title: 'Buat Notifikasi',
            href: route('notification-campaign.create'),
        },
    ];

    return (
        <AppLayout breadcrumbs={breadcrumbs}>
            <Head title="Buat Notifikasi" />

            <div className="space-y-4 p-5">
                <div className="flex items-center justify-between">
                    <div>
                        <h1 className="text-xl font-semibold">Buat Notifikasi</h1>

                        <p className="text-sm text-muted-foreground">Buat dan kirim informasi kepada karyawan.</p>
                    </div>

                    <Button variant="outline" onClick={() => router.visit(route('notification-campaign.index'))}>
                        <ArrowLeft className="h-4 w-4" />
                        Kembali
                    </Button>
                </div>

                <div className="w-full rounded-xl border p-5">
                    <Form
                        close={() => router.visit(route('notification-campaign.index'))}
                        offices={offices}
                        employees={employees}
                    />
                </div>
            </div>
        </AppLayout>
    );
}

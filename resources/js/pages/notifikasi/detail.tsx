import { Head, Link, router } from '@inertiajs/react';
import { useState } from 'react';
import { route } from 'ziggy-js';
import { ArrowLeft, Users, CheckCircle2, CircleAlert } from 'lucide-react';

import AppLayout from '@/layouts/app-layout';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';

import { columns } from './column-notification-detail';

import type { NotificationCampaign, NotificationRecipientPage } from '@/types/type-table/notification';

import type { VisibilityState } from '@tanstack/react-table';
import { DataTable } from '@/components/table/datatable';

interface Props {
    campaign: NotificationCampaign;
    notifications: NotificationRecipientPage;
    perPage: number;
}
const formatDate = (date: string | null) => {
    if (!date) return '-';

    return new Date(date).toLocaleString('id-ID', {
        dateStyle: 'long',
        timeStyle: 'short',
    });
};
export default function Detail({ campaign, notifications, perPage }: Props) {
    const [columnVisibility, setColumnVisibility] = useState<VisibilityState>({});
    const handlePerPageChange = (value: number) => {
        router.get(
            route('notification-campaign.show', campaign.id),
            {
                per_page: value,
                page: 1,
            },
            {
                preserveState: true,
                preserveScroll: true,
                replace: true,
            },
        );
    };

    return (
        <AppLayout
            breadcrumbs={[
                {
                    title: 'Detail Notifikasi',
                    href: route('notification-campaign.index'),
                },
            ]}
        >
            <Head title={`Detail Notifikasi - ${campaign.title}`} />

            <div className="space-y-6 p-4 md:p-6">
                <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                    <div>
                        <h1 className="text-2xl font-semibold">Detail Notifikasi</h1>
                        <p className="text-sm text-muted-foreground">Informasi campaign dan daftar penerima notifikasi.</p>
                    </div>

                    <Button variant="outline" asChild>
                        <Link href={route('notification-campaign.index')}>
                            <ArrowLeft className="mr-2 h-4 w-4" />
                            Kembali
                        </Link>
                    </Button>
                </div>

                <Card>
                    <CardHeader>
                        <div className="flex flex-wrap items-center justify-between gap-2">
                            <CardTitle>Informasi Notifikasi</CardTitle>

                            <Badge variant="default">{campaign.status_label}</Badge>
                        </div>
                    </CardHeader>

                    <CardContent className="space-y-5">
                        <div>
                            <p className="text-sm text-muted-foreground">Judul Notifikasi</p>
                            <p className="font-semibold">{campaign.title}</p>
                        </div>

                        <div>
                            <p className="text-sm text-muted-foreground">Pesan</p>
                            <p className="text-sm whitespace-pre-wrap">{campaign.message}</p>
                        </div>

                        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
                            <div>
                                <p className="text-sm text-muted-foreground">Kategori</p>
                                <Badge variant="secondary">{campaign.category_label}</Badge>
                            </div>

                            <div>
                                <p className="text-sm text-muted-foreground">Prioritas</p>
                                <Badge
                                    variant={
                                        campaign.priority === 'urgent' || campaign.priority === 'high'
                                            ? 'destructive'
                                            : 'secondary'
                                    }
                                >
                                    {campaign.priority_label}
                                </Badge>
                            </div>

                            <div>
                                <p className="text-sm text-muted-foreground">Target Penerima</p>
                                <p className="font-medium">{campaign.target_type_label}</p>
                            </div>

                            <div>
                                <p className="text-sm text-muted-foreground">Dibuat Oleh</p>
                                <p className="font-medium">{campaign.creator?.name ?? '-'}</p>
                            </div>

                            <div>
                                <p className="text-sm text-muted-foreground">Tanggal Dibuat</p>
                                <p className="text-sm">{formatDate(campaign.created_at)}</p>
                            </div>

                            <div>
                                <p className="text-sm text-muted-foreground">Tanggal Dikirim</p>
                                <p className="text-sm">{formatDate(campaign.sent_at)}</p>
                            </div>
                        </div>
                    </CardContent>
                </Card>

                <div className="grid gap-4 sm:grid-cols-3">
                    <Card>
                        <CardContent className="flex items-center gap-3 p-5">
                            <Users className="h-8 w-8 text-muted-foreground" />
                            <div>
                                <p className="text-sm text-muted-foreground">Total Penerima</p>
                                <p className="text-2xl font-bold">{campaign.recipients_count}</p>
                            </div>
                        </CardContent>
                    </Card>

                    <Card>
                        <CardContent className="flex items-center gap-3 p-5">
                            <CheckCircle2 className="h-8 w-8 text-green-600" />
                            <div>
                                <p className="text-sm text-muted-foreground">Sudah Dibaca</p>
                                <p className="text-2xl font-bold">{campaign.read_count}</p>
                            </div>
                        </CardContent>
                    </Card>

                    <Card>
                        <CardContent className="flex items-center gap-3 p-5">
                            <CircleAlert className="h-8 w-8 text-orange-500" />
                            <div>
                                <p className="text-sm text-muted-foreground">Belum Dibaca</p>
                                <p className="text-2xl font-bold">{campaign.unread_count}</p>
                            </div>
                        </CardContent>
                    </Card>
                </div>

                <Card>
                    <CardHeader>
                        <CardTitle>Daftar Penerima Notifikasi</CardTitle>
                        <p className="text-sm text-muted-foreground">Daftar karyawan yang menerima notifikasi ini.</p>
                    </CardHeader>

                    <CardContent>
                        <DataTable
                            columns={columns}
                            data={notifications.data}
                            meta={notifications.meta}
                            columnVisibility={columnVisibility}
                            onColumnVisibilityChange={setColumnVisibility}
                            perPage={perPage}
                            onPerPageChange={handlePerPageChange}
                        />
                    </CardContent>
                </Card>
            </div>
        </AppLayout>
    );
}

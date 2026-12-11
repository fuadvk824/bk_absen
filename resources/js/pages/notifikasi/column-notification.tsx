import type { ColumnDef } from '@tanstack/react-table';
import { Eye } from 'lucide-react';
import { Link } from '@inertiajs/react';
import { route } from 'ziggy-js';

import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';

import type { NotificationCampaign } from '@/types/type-table/notification';

export const columnNotifications: ColumnDef<NotificationCampaign>[] = [
    {
        id: 'nomor',
        header: () => <div className="flex w-10! items-center justify-center">No.</div>,
        cell: ({ row }) => <div className="w-10! text-center">{row.index + 1}.</div>,
    },
    {
        accessorKey: 'title',
        header: 'Judul Notifikasi',
        cell: ({ row }) => (
            <div className="min-w-40">
                <p className="font-medium">{row.original.title}</p>
                <p className="max-w-60 truncate text-xs text-muted-foreground">{row.original.message}</p>
            </div>
        ),
    },
    {
        accessorKey: 'category_label',
        header: 'Kategori',
        cell: ({ row }) => row.original.category_label,
    },
    {
        accessorKey: 'priority_label',
        header: 'Prioritas',
        cell: ({ row }) => {
            const priority = row.original.priority;

            const variant = priority === 'urgent' ? 'destructive' : priority === 'high' ? 'default' : 'secondary';

            return <Badge variant={variant}>{row.original.priority_label}</Badge>;
        },
    },
    {
        accessorKey: 'target_type_label',
        header: 'Target',
        cell: ({ row }) => row.original.target_type_label,
    },
    {
        accessorKey: 'recipients_count',
        header: 'Penerima',
        cell: ({ row }) => <div className="text-center tabular-nums">{row.original.recipients_count}</div>,
    },
    {
        id: 'read_count',
        header: 'Dibaca',
        cell: ({ row }) => <div className="text-center text-green-600 tabular-nums">{row.original.read_count}</div>,
    },
    {
        id: 'unread_count',
        header: 'Belum Dibaca',
        cell: ({ row }) => <div className="text-center text-orange-600 tabular-nums">{row.original.unread_count}</div>,
    },
    {
        accessorKey: 'creator.name',
        header: 'Dibuat Oleh',
        cell: ({ row }) => row.original.creator?.name ?? '-',
    },
    {
        accessorKey: 'sent_at',
        header: 'Tanggal Kirim',
        cell: ({ row }) => {
            const sentAt = row.original.sent_at;

            if (!sentAt) return '-';

            return (
                <span className="text-xs text-muted-foreground">
                    {new Date(sentAt).toLocaleString('id-ID', {
                        dateStyle: 'medium',
                        timeStyle: 'short',
                    })}
                </span>
            );
        },
    },
    {
        id: 'actions',
        header: 'Action',
        enableHiding: false,
        cell: ({ row }) => (
            <Button asChild variant="ghost" size="default" title="Lihat detail">
                <Link
                    href={route('notification-campaign.show', {
                        campaign: row.original.id,
                    })}
                >
                    <Eye className="h-4 w-4" />Detail
                </Link>
            </Button>
        ),
    },
];

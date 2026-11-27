
import type { PaginationMeta } from '@/types/pagination';

export type NotificationCategory =
    | 'announcement'
    | 'warning'
    | 'system'
    | 'reminder';

export type NotificationPriority =
    | 'low'
    | 'normal'
    | 'high'
    | 'urgent';

export type NotificationStatus =
    | 'draft'
    | 'scheduled'
    | 'sent'
    | 'failed'
    | 'cancelled';

export type NotificationTargetType =
    | 'all'
    | 'office'
    | 'employee';

export interface NotificationCreator {
    id: number;
    employee_code: string;
    name: string;
}

export interface NotificationCampaign {
    id: number;
    title: string;
    message: string;

    category: NotificationCategory;
    category_label: string;

    priority: NotificationPriority;
    priority_label: string;

    target_type: NotificationTargetType;
    target_type_label: string;
    target_data: {
        office_ids?: number[];
        employee_ids?: number[];
    } | null;

    status: NotificationStatus;
    status_label: string;

    sent_at: string | null;
    created_at: string;

    creator?: NotificationCreator | null;

    recipients_count: number;
    read_count: number;
    unread_count: number;
}

export interface NotificationEmployeeOption {
    id: number;
    employee_code: string;
    name: string;
    status: 'magang' | 'kontrak';
    office_id: number | null;
    office_name: string | null;
}

export interface NotificationOfficeOption {
    id: number;
    name: string;
}

export interface NotificationCampaignPage {
    data: NotificationCampaign[];
    meta: PaginationMeta;
}

export interface NotificationFilters {
    search?: string;
    perPage?: number;
}

export interface NotificationRecipient {
    id: number;
    campaign_id: number;
    employee_id: number;
    read_at: string | null;
    is_read: boolean;
    created_at: string;

    employee?: {
        id: number;
        employee_code: string;
        name: string;
        status: string;
        office: string | null;
    } | null;
}

export interface NotificationRecipientPage {
    data: NotificationRecipient[];
    meta: PaginationMeta;
}

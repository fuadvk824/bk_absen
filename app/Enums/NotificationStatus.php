<?php

namespace App\Enums;

enum NotificationStatus: string
{
    case DRAFT = 'draft';
    case SCHEDULED = 'scheduled';
    case SENT = 'sent';
    case FAILED = 'failed';
    case CANCELLED = 'cancelled';

    public function label(): string
    {
        return match ($this) {
            self::DRAFT => 'Draft',
            self::SCHEDULED => 'Terjadwal',
            self::SENT => 'Terkirim',
            self::FAILED => 'Gagal',
            self::CANCELLED => 'Dibatalkan',
        };
    }
}

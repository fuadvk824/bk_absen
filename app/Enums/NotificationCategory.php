<?php

namespace App\Enums;

enum NotificationCategory: string
{
    case ANNOUNCEMENT = 'announcement';
    case WARNING = 'warning';
    case SYSTEM = 'system';
    case REMINDER = 'reminder';

    public function label(): string
    {
        return match ($this) {
            self::ANNOUNCEMENT => 'Pengumuman',
            self::WARNING => 'Peringatan',
            self::SYSTEM => 'Sistem',
            self::REMINDER => 'Pengingat',
        };
    }
}
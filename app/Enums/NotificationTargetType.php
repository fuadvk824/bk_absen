<?php

namespace App\Enums;

enum NotificationTargetType: string
{
    case ALL = 'all';
    case OFFICE = 'office';
    case EMPLOYEE = 'employee';

    public function label(): string
    {
        return match ($this) {
            self::ALL => 'Semua Karyawan',
            self::OFFICE => 'Berdasarkan Kantor',
            self::EMPLOYEE => 'Karyawan Tertentu',
        };
    }
}

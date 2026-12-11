<?php

namespace App\Enums;

enum NotificationCategory: string
{
    case LEAVE = 'leave';
    case OVERTIME = 'overtime';
    case OFFDAY = 'offday';
    case SP = 'sp';
    case PAYROLL = 'payroll';
    case ANNOUNCEMENT = 'announcement';


    public function label(): string
    {
        return match ($this) {
            self::LEAVE => 'Cuti',
            self::OVERTIME => 'Lembur',
            self::OFFDAY => 'Libur',
            self::SP => 'Sp',
            self::PAYROLL => 'Payroll',
            self::ANNOUNCEMENT => 'Announcement',
        };
    }
} 


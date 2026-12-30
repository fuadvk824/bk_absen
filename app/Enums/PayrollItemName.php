<?php

namespace App\Enums;

enum PayrollItemName: string
{
    case BASIC_SALARY = 'basic_salary';
    case LEAVE = 'leave';
    case HOLIDAY_PAY = 'holiday_pay';
    case HOLIDAY_BONUS = 'holiday_bonus';
    case OVERTIME = 'overtime';
    case REIMBURSEMENT = 'reimbursement';

    case BPJS = 'bpjs';
    case HALF = 'half';
    case LATE_PENALTY = 'late_penalty';
    case EARLY_CHECKOUT_PENALTY = 'early_checkout_penalty';

    public function label(): string
    {
        return match ($this) {
            self::BASIC_SALARY => 'Gaji Pokok Harian',
            self::LEAVE => 'Gaji Cuti',
            self::HOLIDAY_PAY => 'Gaji Hari Libur',
            self::HOLIDAY_BONUS => 'Bonus Hari Libur',
            self::OVERTIME => 'Upah Lembur',
            self::REIMBURSEMENT => 'Reimbursement',

            self::BPJS => 'Potongan BPJS',
            self::HALF => 'Potongan Masuk Setengah Hari',
            self::LATE_PENALTY => 'Denda Keterlambatan',
            self::EARLY_CHECKOUT_PENALTY => 'Potongan Pulang Cepat',
        };
    }
}

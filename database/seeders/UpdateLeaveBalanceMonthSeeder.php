<?php

namespace Database\Seeders;

use Illuminate\Database\Seeder;
use Illuminate\Support\Facades\DB;

class UpdateLeaveBalanceMonthSeeder extends Seeder
{
    public function run(): void
    {
        $currentMonth = now()->month;

        DB::transaction(function () use ($currentMonth) {
            $monthlyCategoryIds = DB::table('leave_categories')
                ->where('reset', 'bulanan')
                ->pluck('id');

            $updated = DB::table('leave_balances')
                ->whereIn('leave_category_id', $monthlyCategoryIds)
                ->where('month', 0)
                ->update([
                    'month' => $currentMonth,
                    'updated_at' => now(),
                ]);

            $this->command->info(
                "Berhasil memperbarui {$updated} data leave_balances ke bulan {$currentMonth}."
            );
        });
    }
}

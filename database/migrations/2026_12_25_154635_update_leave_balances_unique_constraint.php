<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('leave_balances', function (Blueprint $table) {
            $table->dropUnique('leave_balance_period_unique');

            $table->unique(
                ['employee_id', 'leave_category_id', 'year'],
                'leave_balance_employee_category_year_unique'
            );
        });
    }

    public function down(): void
    {
        Schema::table('leave_balances', function (Blueprint $table) {
            $table->dropUnique(
                'leave_balance_employee_category_year_unique'
            );

            $table->unique(
                ['employee_id', 'leave_category_id', 'year', 'month'],
                'leave_balance_period_unique'
            );
        });
    }
};

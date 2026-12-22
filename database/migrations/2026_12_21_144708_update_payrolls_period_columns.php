<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    /**
     * Run the migrations.
     */
    public function up(): void
    {
        Schema::table('payrolls', function (Blueprint $table) {
            $table->date('period_start')->nullable();
            $table->date('period_end')->nullable();
        });

        Schema::table('payrolls', function (Blueprint $table) {
            $table->dropUnique(
                'payrolls_employee_id_month_year_unique'
            );

            $table->dropColumn(['month', 'year']);

            $table->unique(
                ['employee_id', 'period_start'],
                'payroll_employee_period_unique'
            );
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::table('payrolls', function (Blueprint $table) {
            $table->dropUnique('payroll_employee_period_unique');

            $table->unsignedTinyInteger('month')->nullable();
            $table->unsignedSmallInteger('year')->nullable();
        });

        Schema::table('payrolls', function (Blueprint $table) {
            $table->dropColumn([
                'period_start',
                'period_end',
            ]);

            $table->unique([
                'employee_id',
                'month',
                'year',
            ]);
        });
    }
};

<?php

namespace Database\Seeders;

use Illuminate\Database\Seeder;
use Illuminate\Support\Facades\DB;

class SinceSeeder extends Seeder
{
    /**
     * Run the database seeds.
     */
    public function run(): void
    {
        // DB::table('offday_requests')
        //     ->whereNull('since')
        //     ->whereNotNull('created_at')
        //     ->update([
        //         'since' => DB::raw('created_at'),
        //     ]);
        
         DB::table('work_schedules')->update([
            'is_ready' => true,
        ]);
    }
}

<?php

namespace Database\Seeders;

use App\Models\AppVersion;
use Illuminate\Database\Seeder;
use Illuminate\Support\Facades\DB;

class VersionSeeder extends Seeder
{
    /**
     * Run the database seeds.
     */
    public function run(): void
    {
        DB::transaction(function () {
            AppVersion::query()->update([
                'force_update' => false,
            ]);

            AppVersion::create([
                'version' => '1.0.3',
                'apk_url' => 'https://absensi.bisakulak.my.id/apk/bisa-absen-v1.0.3.apk',
                'force_update' => true,
                'message' => 'Versi terbaru tersedia',
            ]);
        });
    }
}

<?php

namespace App\Console\Commands;

use Carbon\Carbon;
use Illuminate\Console\Command;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Storage;

class FixNovemberAttendancePhotos extends Command
{
    protected $signature = 'attendance:fix-november-photos
                            {--dry-run : Simulasi tanpa perubahan file dan database}';

    protected $description = 'Memperbaiki foto attendance yang salah menggunakan tanggal Desember 2026';

    public function handle()
    {
        $disk = Storage::disk('public');
        $dryRun = $this->option('dry-run');

        $attendances = DB::table('attendances')
            ->join('employees', 'employees.id', '=', 'attendances.employee_id')
            ->where(function ($query) {
                $query->where('attendances.gambar_checkin', 'like', '%202612%')
                    ->orWhere('attendances.gambar_checkout', 'like', '%202612%');
            })
            ->select(
                'attendances.id',
                'attendances.tanggal',
                'employees.employee_code',
                'attendances.gambar_checkin',
                'attendances.gambar_checkout'
            )
            ->get();

        if ($attendances->isEmpty()) {
            $this->info('Tidak ditemukan foto dengan tanggal 202612.');
            return self::SUCCESS;
        }

        $this->info("Ditemukan {$attendances->count()} data attendance.");

        if ($dryRun) {
            $this->warn('MODE DRY RUN: Tidak ada perubahan file atau database.');
        }

        $moved = 0;
        $updated = 0;
        $skipped = 0;
        $processed = 0;

        foreach ($attendances as $attendance) {

            $date = Carbon::parse($attendance->tanggal);
            $dateCode = $date->format('Ymd');

            $employeeCode = $attendance->employee_code;

            $monthFolder = strtolower($date->format('M')) . $date->format('Y');

            $targetDirectory = "attendance/{$monthFolder}/{$employeeCode}";

            $updates = [];

            foreach (['gambar_checkin', 'gambar_checkout'] as $column) {

                $oldPath = $attendance->{$column};

                if (empty($oldPath) || !str_contains($oldPath, '202612')) {
                    continue;
                }

                $oldFilename = basename($oldPath);

                if (!preg_match(
                    '/^att(\d{8})([a-zA-Z0-9]{5})(\.[a-zA-Z0-9]+)$/',
                    $oldFilename,
                    $matches
                )) {
                    $this->warn("Format nama file tidak sesuai: {$oldPath}");
                    $skipped++;
                    continue;
                }

                if (!str_starts_with($matches[1], '202612')) {
                    continue;
                }

                $newFilename = "att{$dateCode}{$matches[2]}{$matches[3]}";

                $newPath = "{$targetDirectory}/{$newFilename}";

                $sourceExists = $disk->exists($oldPath);
                $targetExists = $disk->exists($newPath);

                $this->newLine();
                $this->line("Attendance ID : {$attendance->id}");
                $this->line("Tanggal       : {$attendance->tanggal}");
                $this->line("Employee      : {$employeeCode}");
                $this->line("Kolom         : {$column}");
                $this->line("OLD           : {$oldPath}");
                $this->line("NEW           : {$newPath}");

                $processed++;

                if ($dryRun) {
                    continue;
                }

                if ($sourceExists && $targetExists) {
                    $this->warn("File tujuan sudah ada. Dilewati: {$newPath}");
                    $skipped++;
                    continue;
                }

                if (!$sourceExists && $targetExists) {
                    $updates[$column] = $newPath;
                    continue;
                }

                if (!$sourceExists && !$targetExists) {
                    $this->error("File tidak ditemukan: {$oldPath}");
                    $skipped++;
                    continue;
                }

                $disk->makeDirectory($targetDirectory);

                if (!$disk->move($oldPath, $newPath)) {
                    $this->error("Gagal memindahkan: {$oldPath}");
                    $skipped++;
                    continue;
                }

                $moved++;

                $updates[$column] = $newPath;
            }

            if (!empty($updates) && !$dryRun) {
                DB::table('attendances')
                    ->where('id', $attendance->id)
                    ->update($updates);

                $updated++;
            }
        }

        $this->newLine();

        $this->table(
            ['Keterangan', 'Jumlah'],
            [
                ['Foto yang ditemukan dan diproses', $processed],
                ['File berhasil dipindahkan', $moved],
                ['Data attendance diperbarui', $updated],
                ['Dilewati / perlu pemeriksaan', $skipped],
            ]
        );

        if ($dryRun) {
            $this->warn('Simulasi selesai. Belum ada file atau database yang diubah.');
        } else {
            $this->info('Proses perbaikan selesai.');
        }

        return self::SUCCESS;
    }
}

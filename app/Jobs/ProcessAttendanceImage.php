<?php

namespace App\Jobs;

use App\Models\Attendance;
use App\Services\ImageUploadService;
use Illuminate\Bus\Queueable;
use Illuminate\Contracts\Queue\ShouldQueue;
use Illuminate\Foundation\Bus\Dispatchable;
use Illuminate\Queue\InteractsWithQueue;
use Illuminate\Queue\SerializesModels;
use Illuminate\Support\Facades\Storage;


class ProcessAttendanceImage implements ShouldQueue
{
    use Dispatchable, InteractsWithQueue, Queueable, SerializesModels;

    public int $tries = 3;

    public int $timeout = 120;

    public function __construct(
        public int $attendanceId,
        public string $column,
        public string $temporaryPath,
        public string $nameFile,
        public string $employeeCode,
    ) {}

    public function handle(ImageUploadService $imageService): void
    {
        $attendance = Attendance::find($this->attendanceId);

        if (
            !$attendance ||
            $attendance->{$this->column} !== $this->temporaryPath
        ) {

            Storage::disk('public')->delete($this->temporaryPath);
            return;
        }

        // Proses kompresi gambar
        $finalPath = $imageService->processTemporary(
            $this->temporaryPath,
            $this->nameFile,
            $this->employeeCode,
            'attendance'
        );

        // Update hanya jika path belum berubah
        $updated = Attendance::whereKey($this->attendanceId)
            ->where($this->column, $this->temporaryPath)
            ->update([
                $this->column => $finalPath
            ]);

        if ($updated) {
            Storage::disk('public')->delete($this->temporaryPath);
        } else {
            Storage::disk('public')->delete($finalPath);
        }
    }
}

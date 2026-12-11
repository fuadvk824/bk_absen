<?php

namespace App\Services;

use Illuminate\Support\Facades\Storage;
use Illuminate\Support\Str;
use Carbon\Carbon;
use Intervention\Image\ImageManager;
use Intervention\Image\Drivers\Gd\Driver;
use Illuminate\Http\UploadedFile;
use RuntimeException;

class ImageUploadService
{
    
    public function storeTemporary(
        UploadedFile $file,
        string $nameFile,
        string $codeFolder,
        string $indukFolder
    ): string {

        $filename = strtolower(
            $nameFile .
                Carbon::now()->format('YmdHis') .
                Str::random(10) .
                '.' .
                $file->extension()
        );

        $folder = $indukFolder . '/tmp/' . $codeFolder;

        $path = Storage::disk('public')->putFileAs(
            $folder,
            $file,
            $filename
        );

        if (!$path) {
            throw new RuntimeException('Gagal menyimpan gambar sementara');
        }

        return $path;
    }

   
    public function processTemporary(
        string $temporaryPath,
        string $nameFile,
        string $codeFolder,
        string $indukFolder
    ): string {

        $disk = Storage::disk('public');

        if (!$disk->exists($temporaryPath)) {
            throw new RuntimeException('File gambar sementara tidak ditemukan');
        }

        $now = Carbon::now();
        $folder = strtolower($now->format('M') . $now->format('Y'));
        $newFolderPath = $indukFolder . '/' . $folder . '/' . $codeFolder;
        $filename = strtolower(
            $nameFile .
                $now->format('Ymd') .
                Str::random(5) .
                '.webp'
        );

        // Baca gambar
        $manager = new ImageManager(new Driver());
        $image = $manager->read(
            $disk->path($temporaryPath)
        );

        // Resize maksimal 1200px
        $image->scaleDown(width: 1200);

        // Kompres WebP kualitas 80
        $encoded = $image->toWebp(80);
        $disk->makeDirectory($newFolderPath);
        $finalPath = $newFolderPath . '/' . $filename;

        $saved = $disk->put(
            $finalPath,
            (string) $encoded
        );

        if (!$saved) {
            throw new RuntimeException('Gagal menyimpan gambar WebP');
        }

        return $finalPath;
    }
}

 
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
        Schema::create('attendance_sync_logs', function (Blueprint $table) {
            $table->id();

            // Identitas user yang mengirim laporan
            $table->foreignId('user_id')
                ->nullable()
                ->constrained()
                ->nullOnDelete();

            $table->foreignId('employee_id')
                ->nullable()
                ->constrained()
                ->nullOnDelete();

            // ID untuk mengelompokkan laporan dari satu data absensi
            $table->uuid('client_event_id')->index();

            // ID unik laporan agar pengiriman ulang laporan yang sama
            // tidak membuat baris duplikat
            $table->uuid('report_id')->unique();

            $table->string('attendance_type', 20);
            // checkin / checkout

            $table->timestamp('attendance_at')->nullable();

            // Tahap proses yang gagal
            // contoh: upload_attendance, upload_image, server_validation
            $table->string('error_stage', 60);

            $table->unsignedSmallInteger('http_status')->nullable();

            $table->string('error_code', 100)->nullable();

            $table->text('error_message');

            $table->unsignedSmallInteger('attempt_number')->default(1);

            $table->string('app_version', 50)->nullable();

            $table->string('device_info', 255)->nullable();

            $table->json('metadata')->nullable();

            // failed / resolved
            $table->string('status', 20)->default('failed');

            $table->timestamp('resolved_at')->nullable();

            $table->timestamps();

            $table->index(['employee_id', 'created_at']);
            $table->index(['status', 'created_at']);
            $table->index(['client_event_id', 'created_at']);
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::dropIfExists('attendance_sync_logs');
    }
};

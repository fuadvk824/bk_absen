// Schema::create('notifications', function (Blueprint $table) {
//     $table->id();

//     // Pengirim notifikasi (HRD, Admin, atau System)
//     $table->foreignId('sender_id')
//         ->nullable()
//         ->constrained('users')
//         ->nullOnDelete();

//     // Jenis notifikasi
//     $table->string('type');
//     // broadcast, sp, leave_reminder, contract_reminder, attendance, dll.

//     // Judul dan isi pesan
//     $table->string('title');
//     $table->text('message');

//     // Prioritas notifikasi
//     $table->enum('priority', [
//         'low',
//         'normal',
//         'high',
//         'urgent'
//     ])->default('normal');

//     // Referensi data jika notifikasi berasal dari suatu proses
//     $table->nullableMorphs('reference');

//     // Apakah notifikasi dikirim ke semua karyawan?
//     $table->boolean('is_broadcast')->default(false);

//     // Jadwal pengiriman
//     $table->timestamp('scheduled_at')->nullable();

//     // Waktu notifikasi dipublikasikan
//     $table->timestamp('published_at')->nullable();

//     $table->timestamps();

//     $table->index(['type', 'created_at']);
//     $table->index(['is_broadcast', 'published_at']);
// });


// /////////////////////////////////////////////////////////////////////

// Schema::create('notification_recipients', function (Blueprint $table) {
//     $table->id();

//     $table->foreignId('notification_id')
//         ->constrained()
//         ->cascadeOnDelete();

//     $table->foreignId('user_id')
//         ->constrained()
//         ->cascadeOnDelete();

//     // Status dibaca
//     $table->timestamp('read_at')->nullable();

//     // Status pengiriman
//     $table->timestamp('delivered_at')->nullable();

//     // Apakah notifikasi disembunyikan oleh penerima?
//     $table->timestamp('archived_at')->nullable();

//     $table->timestamps();

//     // Satu notifikasi tidak boleh tercatat dua kali
//     $table->unique(['notification_id', 'user_id']);

//     $table->index(['user_id', 'read_at']);
// });
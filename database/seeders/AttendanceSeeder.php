<?php

namespace Database\Seeders;


use Carbon\Carbon;
use Illuminate\Database\Seeder;
use Illuminate\Support\Facades\DB;
use RuntimeException;

class AttendanceSeeder extends Seeder
{
    public function run(): void
    {
        $employeeId = 86;

        $startDate = '2026-12-26';
        $endDate = '2027-01-25';

        $leaveCategoryId = 5;
        $overtimeRateId = 1;

        $timezone = config('app.timezone', 'Asia/Jakarta');

        $dayNames = [
            1 => 'senin',
            2 => 'selasa',
            3 => 'rabu',
            4 => 'kamis',
            5 => 'jumat',
            6 => 'sabtu',
            7 => 'minggu',
        ];

        // Pastikan employee tersedia.
        $employee = DB::table('employees')
            ->where('id', $employeeId)
            ->first();

        if (!$employee) {
            throw new RuntimeException(
                "Employee ID {$employeeId} tidak ditemukan."
            );
        }

        // Pastikan kategori cuti dan tarif lembur tersedia.
        if (!DB::table('leave_categories')->where('id', $leaveCategoryId)->exists()) {
            throw new RuntimeException("Leave category ID {$leaveCategoryId} tidak ditemukan.");
        }

        if (!DB::table('overtime_rates')->where('id', $overtimeRateId)->exists()) {
            throw new RuntimeException("Overtime rate ID {$overtimeRateId} tidak ditemukan.");
        }

        // Ambil jadwal kerja employee.
        $schedules = DB::table('work_schedule_days as wsd')
            ->join('work_schedules as ws', 'ws.id', '=', 'wsd.work_schedule_id')
            ->where('ws.employee_id', $employeeId)
            ->whereBetween('wsd.work_date', [$startDate, $endDate])
            ->select(
                'wsd.work_date',
                'wsd.is_off',
                'wsd.shift_id as day_shift_id',
                'ws.shift_id as schedule_shift_id'
            )
            ->orderBy('wsd.work_date')
            ->get()
            ->keyBy('work_date');

        if ($schedules->isEmpty()) {
            throw new RuntimeException(
                "Jadwal kerja employee {$employeeId} tidak ditemukan."
            );
        }

        $absentDates = [];
        $halfAttendanceDates = [];
        $leaveDates = [];
        $holiday50Dates = collect();
        $holiday100Dates = collect();
        
        DB::transaction(function () use (
            $employeeId,
            $startDate,
            $endDate,
            $leaveCategoryId,
            $overtimeRateId,
            $timezone,
            $dayNames,
            $schedules,
            &$absentDates,
            &$halfAttendanceDates,
            &$leaveDates,
            &$holiday50Dates,
            &$holiday100Dates
        ) {
            /*
            |--------------------------------------------------------------------------
            | CLEAN DATA SEBELUMNYA
            |--------------------------------------------------------------------------
            */

            DB::table('attendances')
                ->where('employee_id', $employeeId)
                ->whereBetween('tanggal', [$startDate, $endDate])
                ->delete();

            DB::table('overtimes')
                ->where('employee_id', $employeeId)
                ->whereBetween('date', [$startDate, $endDate])
                ->delete();

            DB::table('leaves')
                ->where('employee_id', $employeeId)
                ->whereBetween('start_date', [$startDate, $endDate])
                ->delete();

            DB::table('reimbursements')
                ->where('employee_id', $employeeId)
                ->whereBetween('date', [$startDate, $endDate])
                ->delete();

            DB::table('holidays')
                ->whereBetween('date', [$startDate, $endDate])
                ->where('name', 'LIKE', 'Seeder HRIS - Employee 86 -%')
                ->delete();

            /*
            |--------------------------------------------------------------------------
            | PERSIAPAN DATA
            |--------------------------------------------------------------------------
            */

            $attendanceData = [];

            $fullAttendanceDates = [];

            $workDates = [];

            $date = Carbon::parse($startDate, $timezone);
            $end = Carbon::parse($endDate, $timezone);

            // Ambil seluruh hari kerja yang memiliki shift valid.
            while ($date->lte($end)) {
                $tanggal = $date->toDateString();
                $schedule = $schedules->get($tanggal);

                if (!$schedule || $schedule->is_off) {
                    $date->addDay();
                    continue;
                }

                $shiftId = $schedule->day_shift_id
                    ?? $schedule->schedule_shift_id;

                if (!$shiftId) {
                    $date->addDay();
                    continue;
                }

                $dayName = $dayNames[$date->dayOfWeekIso];

                $shift = DB::table('shifts')
                    ->where('id', $shiftId)
                    ->first();

                $shiftDetail = DB::table('shift_details')
                    ->where('shift_id', $shiftId)
                    ->where('day_of_week', $dayName)
                    ->where('is_active', true)
                    ->first();

                if (
                    !$shift ||
                    !$shiftDetail ||
                    !$shiftDetail->checkin_time ||
                    !$shiftDetail->checkout_time
                ) {
                    $date->addDay();
                    continue;
                }

                $workDates[] = [
                    'date' => $tanggal,
                    'shift' => $shift,
                    'detail' => $shiftDetail,
                ];

                $date->addDay();
            }

            if (count($workDates) < 10) {
                throw new RuntimeException(
                    'Jumlah jadwal kerja valid kurang dari 10 hari.'
                );
            }

            /*
            |--------------------------------------------------------------------------
            | GENERATE ATTENDANCE
            |--------------------------------------------------------------------------
            */

            foreach ($workDates as $index => $work) {
                $tanggal = $work['date'];
                $shift = $work['shift'];
                $detail = $work['detail'];

                /*
                 * Pola:
                 * Setiap 11 hari = cuti.
                 * Setiap 7 hari = bolos.
                 * Setiap 5 hari = half.
                 * Hari lainnya = attendance.
                 *
                 * Prioritas: cuti > bolos > half.
                 */

                if ($index % 11 === 0) {
                    $leaveDates[] = $tanggal;
                    continue;
                }

                if ($index % 7 === 0) {
                    $absentDates[] = $tanggal;
                    continue;
                }

                $isHalf = $index % 5 === 0;

                $scheduledCheckin = $detail->checkin_time;
                $scheduledCheckout = $detail->checkout_time;

                $checkinDateTime = Carbon::parse(
                    "{$tanggal} {$scheduledCheckin}",
                    $timezone
                );

                $checkoutDateTime = Carbon::parse(
                    "{$tanggal} {$scheduledCheckout}",
                    $timezone
                );

                // Shift malam.
                if ($checkoutDateTime->lte($checkinDateTime)) {
                    $checkoutDateTime->addDay();
                }

                $toleransi = (int) $shift->toleransi_late;

                /*
                |--------------------------------------------------------------------------
                | CHECK-IN
                |--------------------------------------------------------------------------
                */

                // Pola keterlambatan:
                // 1. Tepat waktu
                // 2. Terlambat dengan toleransi
                // 3. Terlambat tanpa toleransi (approved)
                // 4. Terlambat tanpa toleransi (rejected)

                $lateType = $index % 4;

                $lateMinutes = match ($lateType) {
                    0 => 0,
                    1 => max(1, min(5, $toleransi)),
                    2, 3 => max($toleransi + 5, random_int(10, 60)),
                };

                $actualCheckin = $checkinDateTime->copy();

                if ($lateMinutes > 0) {
                    $actualCheckin->addMinutes($lateMinutes);
                } else {
                    $actualCheckin->subMinutes(random_int(0, 5));
                }

                if ($lateMinutes === 0) {
                    $statusUtama = 'Tepat Waktu';
                } elseif ($lateMinutes <= $toleransi) {
                    $statusUtama = 'Terlambat Dengan Toleransi';
                } else {
                    $statusUtama = 'Terlambat Tanpa Toleransi';
                }

                $locationCheckin = random_int(1, 100) <= 85
                    ? 'Dalam Jangkauan'
                    : 'Luar Jangkauan';

                $statusCheckin = "{$statusUtama} - {$locationCheckin}";

                $lateReason = $lateMinutes > $toleransi
                    ? 'Default alasan terlambat dari sistem'
                    : null;

                /*
                |--------------------------------------------------------------------------
                | CHECK-OUT
                |--------------------------------------------------------------------------
                */

                $actualCheckout = $checkoutDateTime->copy();

                $earlyMinutes = 0;
                $earlyReason = null;

                if ($isHalf) {
                    // Pulang sekitar setengah durasi kerja.
                    $workDuration = $checkinDateTime->diffInMinutes(
                        $checkoutDateTime
                    );

                    $actualCheckout = $checkinDateTime->copy()
                        ->addMinutes((int) floor($workDuration / 2));

                    $statusCheckout = 'Setengah Hari - Dalam Jangkauan';
                } else {
                    $isEarly = random_int(1, 100) <= 15;

                    if ($isEarly) {
                        $earlyMinutes = random_int(15, 60);

                        $actualCheckout->subMinutes($earlyMinutes);

                        $earlyReason = 'Default alasan pulang cepat dari sistem';

                        $statusCheckout = 'Lebih Cepat - Dalam Jangkauan';
                    } else {
                        $actualCheckout->addMinutes(random_int(0, 10));

                        $statusCheckout = 'Tepat Waktu - Dalam Jangkauan';
                    }
                }

                /*
                |--------------------------------------------------------------------------
                | TOTAL WAKTU KERJA
                |--------------------------------------------------------------------------
                */

                $totalWaktu = max(
                    0,
                    $actualCheckin->diffInMinutes(
                        $actualCheckout,
                        false
                    )
                );

                /*
                |--------------------------------------------------------------------------
                | APPROVAL
                |--------------------------------------------------------------------------
                */

                if ($isHalf) {
                    $statusApproval = 'half';
                } elseif ($lateMinutes > $toleransi) {
                    $statusApproval = $lateType === 2
                        ? 'approved'
                        : 'rejected';
                } else {
                    $statusApproval = 'onTime';
                }

                /*
                |--------------------------------------------------------------------------
                | SIMPAN ATTENDANCE
                |--------------------------------------------------------------------------
                */

                $attendanceData[] = [
                    'employee_id' => $employeeId,

                    'gambar_checkin' => null,
                    'gambar_checkout' => null,

                    'tanggal' => $tanggal,
                    'name_shift' => $shift->name_shift,

                    'check_in' => $actualCheckin->format('H:i:s'),
                    'check_out' => $actualCheckout->format('H:i:s'),

                    'checkin_time' => $scheduledCheckin,
                    'checkout_time' => $scheduledCheckout,

                    'toleransi_late' => $toleransi,
                    'late_minutes' => $lateMinutes,
                    'total_waktu' => $totalWaktu,

                    'status_checkin' => $statusCheckin,
                    'status_checkout' => $statusCheckout,

                    'status' => $lateMinutes > 0 ? 'late' : 'ontime',

                    'late_reason' => $lateReason,
                    'late_proof' => null,
                    'early_reason' => $earlyReason,

                    'statusAprv' => $statusApproval,

                    'latitude_checkin' => null,
                    'longitude_checkin' => null,
                    'distance_checkin' => null,

                    'latitude_checkout' => null,
                    'longitude_checkout' => null,
                    'distance_checkout' => null,

                    'device' => 'Seeder',

                    'created_at' => now(),
                    'updated_at' => now(),
                ];

                if ($isHalf) {
                    $halfAttendanceDates[] = $tanggal;
                } else {
                    $fullAttendanceDates[] = $tanggal;
                }
            }

            if (!empty($attendanceData)) {
                DB::table('attendances')->insert($attendanceData);
            }

            /*
            |--------------------------------------------------------------------------
            | GENERATE LEAVE
            |--------------------------------------------------------------------------
            */

            foreach ($leaveDates as $tanggal) {
                DB::table('leaves')->insert([
                    'employee_id' => $employeeId,
                    'leave_categories_id' => $leaveCategoryId,

                    'submit' => Carbon::parse($tanggal)
                        ->subDays(3)
                        ->toDateString(),

                    'start_date' => $tanggal,
                    'end_date' => $tanggal,
                    'total_days' => 1,

                    'file' => null,
                    'reason' => 'Simulasi cuti dari Attendance Seeder',

                    'status' => 'approved',

                    'created_at' => now(),
                    'updated_at' => now(),
                ]);
            }

            /*
            |--------------------------------------------------------------------------
            | GENERATE OVERTIME
            |--------------------------------------------------------------------------
            */

            // Lembur hanya pada hari attendance penuh.
            // Tidak dibuat pada hari half.

            $overtimeDates = collect($fullAttendanceDates)
                ->shuffle()
                ->take(min(4, count($fullAttendanceDates)));

            foreach ($overtimeDates as $tanggal) {
                $attendance = collect($attendanceData)
                    ->firstWhere('tanggal', $tanggal);

                $checkin = Carbon::parse(
                    "{$tanggal} {$attendance['checkin_time']}",
                    $timezone
                );

                $checkout = Carbon::parse(
                    "{$tanggal} {$attendance['checkout_time']}",
                    $timezone
                );

                if ($checkout->lte($checkin)) {
                    $checkout->addDay();
                }

                // Lembur dimulai setelah jam pulang.
                $timeFrom = $checkout->copy()
                    ->addMinutes(15);

                $timeTo = $timeFrom->copy()
                    ->addHours(random_int(1, 3));

                DB::table('overtimes')->insert([
                    'employee_id' => $employeeId,
                    'overtime_rate_id' => $overtimeRateId,

                    'date' => $tanggal,
                    'time_from' => $timeFrom->format('H:i:s'),
                    'time_to' => $timeTo->format('H:i:s'),

                    'reason' => 'Simulasi lembur pekerjaan tambahan',

                    'status' => random_int(1, 100) <= 75
                        ? 'approved'
                        : 'pending',

                    'is_paid' => false,

                    'created_at' => now(),
                    'updated_at' => now(),
                ]);
            }

            /*
            |--------------------------------------------------------------------------
            | GENERATE REIMBURSEMENT
            |--------------------------------------------------------------------------
            */

            $reimbursementDates = collect($fullAttendanceDates)
                ->shuffle()
                ->take(min(4, count($fullAttendanceDates)));

            $reimbursementItems = [
                [
                    'name' => 'Transportasi',
                    'description' => 'Biaya transportasi operasional',
                    'amount' => 50000,
                ],
                [
                    'name' => 'Konsumsi',
                    'description' => 'Biaya konsumsi saat bekerja',
                    'amount' => 35000,
                ],
                [
                    'name' => 'Parkir',
                    'description' => 'Biaya parkir kendaraan',
                    'amount' => 10000,
                ],
                [
                    'name' => 'Pembelian ATK',
                    'description' => 'Pembelian alat tulis kantor',
                    'amount' => 75000,
                ],
            ];

            foreach ($reimbursementDates as $index => $tanggal) {
                $item = $reimbursementItems[$index];

                DB::table('reimbursements')->insert([
                    'employee_id' => $employeeId,

                    'date' => $tanggal,
                    'name' => $item['name'],
                    'description' => $item['description'],
                    'amount' => $item['amount'],

                    'file' => null,

                    'status' => $index % 2 === 0
                        ? 'approved'
                        : 'pending',

                    'is_paid' => false,

                    'created_at' => now(),
                    'updated_at' => now(),
                ]);
            }

            /*
            |--------------------------------------------------------------------------
            | GENERATE HOLIDAY 50%
            |--------------------------------------------------------------------------
            */

            // Hari libur 50%: employee tetap masuk.
            $holiday50Dates = collect($fullAttendanceDates)
                ->shuffle()
                ->take(min(2, count($fullAttendanceDates)));

            foreach ($holiday50Dates as $tanggal) {
                DB::table('holidays')->insert([
                    'name' => 'Seeder HRIS - Employee 86 - Holiday 50%',
                    'date' => $tanggal,
                    'type' => '50',
                    'is_global' => true,
                    'description' => 'Simulasi hari libur dengan perhitungan 50%',

                    'created_at' => now(),
                    'updated_at' => now(),
                ]);
            }

            /*
            |--------------------------------------------------------------------------
            | GENERATE HOLIDAY 100%
            |--------------------------------------------------------------------------
            */

            // Hari libur 100%: tidak ada attendance.
            // Gunakan tanggal bolos agar tidak bertabrakan dengan cuti.

            $holiday100Dates = collect($absentDates)
                ->shuffle()
                ->take(min(2, count($absentDates)));

            foreach ($holiday100Dates as $tanggal) {
                DB::table('holidays')->insert([
                    'name' => 'Seeder HRIS - Employee 86 - Holiday 100%',
                    'date' => $tanggal,
                    'type' => '100',
                    'is_global' => true,
                    'description' => 'Simulasi hari libur dengan perhitungan 100%',

                    'created_at' => now(),
                    'updated_at' => now(),
                ]);
            }
        });

        /*
        |--------------------------------------------------------------------------
        | SUMMARY
        |--------------------------------------------------------------------------
        */

        $this->command->info('======================================');
        $this->command->info('ATTENDANCE SEEDER BERHASIL');
        $this->command->info('======================================');

        $this->command->info("Employee ID : {$employeeId}");
        $this->command->info("Periode     : {$startDate} s/d {$endDate}");

        $this->command->info(
            'Attendance  : ' .
                DB::table('attendances')
                ->where('employee_id', $employeeId)
                ->whereBetween('tanggal', [$startDate, $endDate])
                ->count()
        );

        $this->command->info(
            'Bolos       : ' . count($absentDates)
        );

        $this->command->info(
            'Half        : ' . count($halfAttendanceDates)
        );

        $this->command->info(
            'Cuti        : ' . count($leaveDates)
        );

        $this->command->info(
            'Overtime    : ' .
                DB::table('overtimes')
                ->where('employee_id', $employeeId)
                ->whereBetween('date', [$startDate, $endDate])
                ->count()
        );

        $this->command->info(
            'Reimburse   : ' .
                DB::table('reimbursements')
                ->where('employee_id', $employeeId)
                ->whereBetween('date', [$startDate, $endDate])
                ->count()
        );

        $this->command->info(
            'Holiday 50% : ' . $holiday50Dates->count()
        );

        $this->command->info(
            'Holiday 100%: ' . $holiday100Dates->count()
        );

        $this->command->info('======================================');
    }
}

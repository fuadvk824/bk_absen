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

        $employee = DB::table('employees')
            ->where('id', $employeeId)
            ->first();

        if (!$employee) {
            throw new RuntimeException(
                "Employee ID {$employeeId} tidak ditemukan."
            );
        }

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

        $insertData = [];

        DB::transaction(function () use (
            $employeeId,
            $startDate,
            $endDate,
            $schedules,
            $dayNames,
            $timezone,
            &$insertData
        ) {
            // Hapus data attendance sebelumnya untuk periode ini.
            DB::table('attendances')
                ->where('employee_id', $employeeId)
                ->whereBetween('tanggal', [$startDate, $endDate])
                ->delete();

            $date = Carbon::parse($startDate, $timezone);
            $end = Carbon::parse($endDate, $timezone);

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

                // 12% kemungkinan bolos.
                if (random_int(1, 100) <= 12) {
                    $date->addDay();
                    continue;
                }

                $scheduledCheckin = $shiftDetail->checkin_time;
                $scheduledCheckout = $shiftDetail->checkout_time;

                $checkinDateTime = Carbon::parse(
                    "{$tanggal} {$scheduledCheckin}",
                    $timezone
                );

                $checkoutDateTime = Carbon::parse(
                    "{$tanggal} {$scheduledCheckout}",
                    $timezone
                );

                // Mendukung shift malam.
                if ($checkoutDateTime->lte($checkinDateTime)) {
                    $checkoutDateTime->addDay();
                }

                $toleransi = (int) $shift->toleransi_late;

                /*
                 * CHECK-IN
                 */

                $isLate = random_int(1, 100) <= 25;

                if ($isLate) {
                    $lateMinutes = random_int(5, 90);

                    $actualCheckin = $checkinDateTime
                        ->copy()
                        ->addMinutes($lateMinutes);
                } else {
                    $lateMinutes = 0;

                    $actualCheckin = $checkinDateTime
                        ->copy()
                        ->subMinutes(random_int(0, 5));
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

                $statusCheckin = $statusUtama . ' - ' . $locationCheckin;

                $lateReason = null;

                if ($lateMinutes > $toleransi) {
                    $lateReason = 'Default alasan terlambat dari sistem';
                }

                /*
                 * CHECK-OUT
                 */

                $noCheckout = random_int(1, 100) <= 12;
                $isEarly = random_int(1, 100) <= 15;

                $actualCheckout = null;
                $earlyMinutes = 0;
                $earlyReason = null;
                $statusCheckout = null;

                if (!$noCheckout) {
                    if ($isEarly) {
                        $earlyMinutes = random_int(15, 90);

                        $actualCheckout = $checkoutDateTime
                            ->copy()
                            ->subMinutes($earlyMinutes);

                        $earlyReason = 'Default alasan pulang cepat dari sistem';

                        $statusUtamaCheckout = 'Lebih Cepat';
                    } else {
                        $actualCheckout = $checkoutDateTime
                            ->copy()
                            ->addMinutes(random_int(0, 10));

                        $statusUtamaCheckout = 'Tepat Waktu';
                    }

                    $locationCheckout = random_int(1, 100) <= 85
                        ? 'Dalam Jangkauan'
                        : 'Luar Jangkauan';

                    $statusCheckout = $statusUtamaCheckout
                        . ' - ' . $locationCheckout;
                }

                /*
                 * TOTAL WAKTU KERJA
                 */

                $totalWaktu = 0;

                if ($actualCheckout) {
                    $totalWaktu = max(
                        0,
                        $actualCheckin->diffInMinutes(
                            $actualCheckout,
                            false
                        )
                    );
                }

                /*
                 * STATUS APPROVAL
                 */

                $statusApproval = 'onTime';

                if ($lateMinutes > $toleransi) {
                    $statusApproval = random_int(1, 100) <= 50
                        ? 'approved'
                        : 'pending';
                }

                $insertData[] = [
                    'employee_id' => $employeeId,

                    'gambar_checkin' => null,
                    'gambar_checkout' => null,

                    'tanggal' => $tanggal,
                    'name_shift' => $shift->name_shift,

                    'check_in' => $actualCheckin->format('H:i:s'),
                    'check_out' => $actualCheckout?->format('H:i:s'),

                    'checkin_time' => $scheduledCheckin,
                    'checkout_time' => $scheduledCheckout,

                    'toleransi_late' => $toleransi,
                    'late_minutes' => $lateMinutes,
                    'total_waktu' => $totalWaktu,

                    'status_checkin' => $statusCheckin,
                    'status_checkout' => $statusCheckout,

                    // Status utama tetap mengikuti enum migration.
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

                $date->addDay();
            }

            if (!empty($insertData)) {
                DB::table('attendances')->insert($insertData);
            }
        });

        $this->command->info(
            "Attendance employee {$employeeId} berhasil dibuat."
        );

        $this->command->info(
            "Total data attendance: " . count($insertData)
        );
    }
}

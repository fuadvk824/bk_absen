<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Jobs\ProcessAttendanceImage;
use App\Services\ImageUploadService;
use Carbon\Carbon;
use App\Models\Attendance;
use App\Models\Employee;
use App\Models\Leave;
use App\Models\ShiftDetail;
use App\Models\WorkSchedule;
use App\Models\WorkScheduleDay;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;

class HomeController extends Controller
{
    public function me(Request $request)
    {
        $user = $request->user();

        $employee = $user
            ->employee()
            ->with(['office', 'department', 'position', 'shift.shiftDetails'])
            ->first();

        if (!$employee) {
            return response()->json(
                [
                    'message' => 'Employee tidak ditemukan',
                ],
                404,
            );
        }

        $today = Carbon::now()->locale('id')->translatedFormat('l');
        $today = strtolower($today);

        $shiftDetail = $employee->shift?->shiftDetails()->where('day_of_week', $today)->first();

        return response()->json([
            'employeeId' => $employee->id,
            'userId' => $user->id,
            'name' => $user->name,
            'jenis_kelamin' => $user->jenis_kelamin,

            'key_status' => $user->key_status,

            'department' => optional($employee->department)->name,
            'position' => optional($employee->position)->name,

            'checkin_time' => $shiftDetail?->checkin_time,
            'checkout_time' => $shiftDetail?->checkout_time,
            'toleransi_late' => $employee->shift?->toleransi_late,

            'office_name' => $employee->office?->name,
            'office_address' => $employee->office?->address,

            'office_latitude' => $employee->office?->latitude,
            'office_longitude' => $employee->office?->longitude,
            'office_radius' => $employee->office?->radius_meter,
        ]);
    }

    public function attendance(Request $request)
    {

        $today = Carbon::today()->toDateString();
        $employeeId = $request->user()->employee->id;

        $attendance = Attendance::query()
            ->where('employee_id', $employeeId)
            ->where('tanggal', $today)->first();

        $scheduleDay = WorkScheduleDay::whereDate('work_date', $today)
            ->whereHas('workSchedule', function ($q) use ($employeeId) {
                $q->where('employee_id', $employeeId);
            })
            ->first();


        $todayDate = Carbon::today();
        if ($todayDate->day >= 20) {
            $periodStart = $todayDate->copy()->startOfMonth()->day(26);
            $periodEnd = $periodStart->copy()->addMonth()->day(25);
        } else {
            $periodStart = $todayDate->copy()->subMonth()->startOfMonth()->day(26);
            $periodEnd = $todayDate->copy()->day(25);
        }
        $holiday = WorkSchedule::where('employee_id', $employeeId)
            ->whereDate('start_date', $periodStart->toDateString())
            ->whereDate('end_date', $periodEnd->toDateString())
            ->latest('id')
            ->first();

        $workSchedule = WorkSchedule::where('employee_id', $employeeId)
            ->whereDate('start_date', '<=', $today)
            ->whereDate('end_date', '>=', $today)
            ->latest('id')
            ->first();

        $isScheduleReady = (bool) ($workSchedule?->is_ready ?? false);
        $isSubmitHoliday = (bool) ($holiday?->is_ready ?? false);

        $leave = Leave::query()->where('employee_id', $employeeId)
            ->where('status', 'approved')
            ->whereDate('start_date', '<=', $today)
            ->whereDate('end_date', '>=', $today)
            ->first();

        $limitLate = null;
        $hasShift = false;
        $shiftDetail = null;

        if ($scheduleDay && $scheduleDay->shift_id) {
            $dayName = strtolower(Carbon::parse($today)->locale('id')->dayName);
            $shiftDetail = ShiftDetail::where('shift_id', $scheduleDay->shift_id)
                ->where('day_of_week', $dayName)
                ->where('is_active', true)
                ->first();

            if ($shiftDetail && $shiftDetail->checkin_time) {
                $checkinTime = Carbon::parse($shiftDetail->checkin_time);
                $toleransi = $scheduleDay->shift?->toleransi_late ?? 0;
                $limitLate = $checkinTime->copy()->addMinutes($toleransi);
                $limitLate = $limitLate->format('H:i:s');
            }
            $hasShift = !is_null($scheduleDay);
        }

        $is_leave = !is_null($leave);
        $is_off = ($scheduleDay?->is_off ?? false) || $is_leave;

        if (!$attendance) {
            return response()->json([
                'tanggal' => $today,
                'check_in' => null,
                'check_out' => null,
                'total_waktu' => null,

                'is_off' => $is_off,
                'is_leave' => $is_leave,
                'has_shift' => $hasShift,
                'limit_late' => $limitLate,
                'is_schedule_ready' => $isScheduleReady,
                'is_submit_holiday' => $isSubmitHoliday,
            ]);
        }

        $totalWaktu = null;

        if ($attendance->check_in && $attendance->check_out) {
            $checkIn = Carbon::parse($attendance->check_in);
            $checkOut = Carbon::parse($attendance->check_out);

            $totalMenit = $checkIn->diffInMinutes($checkOut);

            $jam = floor($totalMenit / 60);
            $menit = $totalMenit % 60;

            if ($jam > 0 && $menit > 0) {
                $totalWaktu = "{$jam} jam {$menit} menit";
            } elseif ($jam > 0) {
                $totalWaktu = "{$jam} jam";
            } else {
                $totalWaktu = "{$menit} menit";
            }
        }

        return response()->json([
            'tanggal' => (string) $attendance->tanggal,
            'check_in' => $attendance->check_in ? substr($attendance->check_in, 0, 5) : null,
            'check_out' => $attendance->check_out ? substr($attendance->check_out, 0, 5) : null,
            'total_waktu' => $totalWaktu ?? null,

            'is_off' => $is_off,
            'is_leave' => $is_leave,
            'has_shift' => $hasShift,
            'is_schedule_ready' => $isScheduleReady,
            'is_submit_holiday' => $isSubmitHoliday,
        ]);
    }

    public function checkIn(Request $request, ImageUploadService $imageService)
    {
        $employee = $request->user()->employee;
        $employeeId = $employee->id;
        $employeeCode = $employee->employee_code;

        $request->validate([
            'location_status' => 'required',

            'gambar_checkin' => 'nullable|image',

            'late_reason' => 'nullable|string',
            'late_proof' => 'nullable|image',
            'checkin_at' => 'nullable|date',
            'device' => 'nullable|string',
        ]);

        $employee = Employee::with(['shift', 'office'])->findOrFail($employeeId);

        if ($employee->status === 'inactive') {
            return response()->json([
                'message' => 'Employee sudah tidak aktif, tidak bisa melakukan check-in',
            ], 403);
        }

        $timezone = $employee->office?->timezone ?? 'Asia/Jakarta';

        if ($request->filled('checkin_at')) {
            $checkInTime = Carbon::parse(
                $request->checkin_at,
                $timezone
            );
        } else {
            $checkInTime = Carbon::now($timezone);
        }


        /*
|--------------------------------------------------------------------------
| Koreksi data offline khusus Employee ID 91
|--------------------------------------------------------------------------
| Data Hive tersimpan dengan tanggal 5 Desember 2026 pukul 00:25,
| padahal seharusnya check-in tanggal 24 Desember 2026 pukul 07:25.
*/
        if (
            $employeeId === 91 &&
            $request->filled('checkin_at') &&
            $checkInTime->format('Y-m-d H:i') === '2026-12-05 00:25'
        ) {
            $checkInTime = Carbon::parse(
                '2026-12-04 07:25:00',
                $timezone
            );

            logger('Koreksi timestamp check-in offline', [
                'employee_id' => $employeeId,
                'original_time' => '2026-12-05 00:25',
                'corrected_time' => $checkInTime->toDateTimeString(),
            ]);
        }

        /*
|--------------------------------------------------------------------------
| Koreksi timestamp offline khusus Employee ID 60
|--------------------------------------------------------------------------
| Data Hive: 29 November 2026 pukul 00:59
| Seharusnya: 29 November 2026 pukul 07:30
*/
        if (
            $employeeId === 60 &&
            $request->filled('checkin_at') &&
            $checkInTime->format('Y-m-d H:i') === '2026-11-29 00:59'
        ) {
            $checkInTime = Carbon::parse(
                '2026-11-29 07:30:00',
                $timezone
            );

            logger('Koreksi timestamp check-in offline', [
                'employee_id' => $employeeId,
                'original_time' => '2026-11-29 00:59',
                'corrected_time' => $checkInTime->toDateTimeString(),
            ]);
        }
        /* coba tes */

        $todayDate = $checkInTime->toDateString();

        $scheduleDay = WorkScheduleDay::whereDate('work_date', $todayDate)
            ->whereHas('workSchedule', function ($q) use ($employeeId) {
                $q->where('employee_id', $employeeId);
            })
            ->first();

        $leave = Leave::where('employee_id', $employeeId)
            ->where('status', 'approved')
            ->whereDate('start_date', '<=', $todayDate)
            ->whereDate('end_date', '>=', $todayDate)
            ->first();

        if (!$scheduleDay) {
            return response()->json([
                'message' => 'Jadwal tidak ditemukan'
            ], 422);
        }

        if ($scheduleDay->is_off || $leave) {
            $message = $leave
                ? 'Anda sedang cuti, tidak bisa checkin'
                : 'Hari ini libur, tidak bisa checkin';

            return response()->json([
                'message' => $message
            ], 422);
        }

        $exists = Attendance::where('employee_id', $employeeId)
            ->where('tanggal', $todayDate)->first();

        if ($exists) {
            return response()->json([
                'message' => 'Sudah checkin hari ini'
            ], 400);
        }

        $deviceLabel = $this->getDeviceLabel($request);

        return DB::transaction(function () use (
            $request,
            $employeeId,
            $todayDate,
            $checkInTime,
            $timezone,
            $imageService,
            $employeeCode,
            $deviceLabel
        ) {
            $employee = Employee::with('shift')->findOrFail($employeeId);

            if (!$employee->shift) {
                return response()->json([
                    'message' => 'Shift belum diatur'
                ], 400);
            }

            $todayDay = Carbon::parse($todayDate, $timezone)->locale('id')->dayName;
            $todayDay = strtolower($todayDay);

            $shiftDetail = ShiftDetail::where('shift_id', $employee->shift_id)->where('day_of_week', $todayDay)->first();

            if (!$shiftDetail) {
                return response()->json([
                    'message' => 'Shift hari ini tidak ditemukan'
                ], 400);
            }

            $shiftCheckin = Carbon::parse(
                $todayDate . ' ' . $shiftDetail->checkin_time,
                $timezone
            );

            $shiftCheckout = Carbon::parse(
                $todayDate . ' ' . $shiftDetail->checkout_time,
                $timezone
            );

            if ($checkInTime->gt($shiftCheckout)) {
                return response()->json([
                    'message' => 'Tidak bisa check-in setelah jam kerja berakhir'
                ], 422);
            }

            $imagePath = null;

            if ($request->hasFile('gambar_checkin')) {
                $imagePath = $imageService->storeTemporary(
                    $request->file('gambar_checkin'),
                    'att',
                    $employeeCode,
                    'attendance'
                );
            }

            $lateProofPath = null;

            if ($request->hasFile('late_proof')) {
                $lateProofPath = $imageService->storeTemporary(
                    $request->file('late_proof'),
                    'late',
                    $employeeCode,
                    'attendance'
                );
            }

            $lateMinutes = 0;

            if ($checkInTime->gt($shiftCheckin)) {
                $lateMinutes = $shiftCheckin->diffInMinutes($checkInTime);
            }

            $toleransi = $employee->shift->toleransi_late ?? 0;

            if ($lateMinutes === 0) {
                $statusUtama = 'Tepat Waktu';
            } elseif ($lateMinutes <= $toleransi) {
                $statusUtama = 'Terlambat Dengan Toleransi';
            } else {
                $statusUtama = 'Terlambat Tanpa Toleransi';
            }

            $isLateWithoutTolerance = $lateMinutes > $toleransi;
            $late_reason = $request->filled('late_reason')
                ? ucfirst($request->late_reason)
                : null;

            if ($isLateWithoutTolerance) {
                if (!$late_reason) {
                    $late_reason = 'Default alasan terlambat dari sistem';
                }
            }

            $rangeStatus = $request->location_status;
            $finalStatus = $statusUtama . ' - ' . $rangeStatus;

            $statusAprv = $isLateWithoutTolerance ? 'pending' : 'onTime';
            $attendance = Attendance::create([
                'employee_id' => $employeeId,
                'gambar_checkin' => $imagePath,

                'tanggal' => $todayDate,
                'name_shift' => $employee->shift->name_shift,
                'check_in' => $checkInTime->format('H:i:s'),

                'checkin_time' => $shiftDetail->checkin_time,
                'checkout_time' => $shiftDetail->checkout_time,
                'toleransi_late' => $toleransi,
                'late_minutes' => $lateMinutes,
                'status_checkin' => $finalStatus,

                'status' => $lateMinutes > 0 ? 'late' : 'ontime',
                'late_reason' => $late_reason,
                'late_proof' => $lateProofPath,
                'statusAprv' => $statusAprv,

                'latitude_checkin' => $request->latitude_checkin,
                'longitude_checkin' => $request->longitude_checkin,
                'distance_checkin' => $request->distance_checkin,

                'device' => $deviceLabel,
            ]);

            if ($imagePath) {
                ProcessAttendanceImage::dispatch(
                    $attendance->id,
                    'gambar_checkin',
                    $imagePath,
                    'att',
                    $employeeCode
                )->afterCommit();
            }

            if ($lateProofPath) {
                ProcessAttendanceImage::dispatch(
                    $attendance->id,
                    'late_proof',
                    $lateProofPath,
                    'late',
                    $employeeCode
                )->afterCommit();
            }

            return response()->json(['message' => 'Checkin Success'], 201);
        });
    }

    public function checkOut(
        Request $request,
        ImageUploadService $imageService
    ) {
        $employee = $request->user()->employee;
        $employeeId = $employee->id;
        $employeeCode = $employee->employee_code;

        $request->validate([
            'location_status' => 'required',

            'gambar_checkout' => 'nullable|image',

            'early_reason' => 'nullable|string',
            'checkout_at' => 'nullable|date',
            'device' => 'nullable|string',
        ]);

        if ($employee->status === 'inactive') {
            return response()->json([
                'message' => 'Employee sudah tidak aktif, tidak bisa melakukan check-out',
            ], 403);
        }

        $timezone = $employee->office?->timezone ?? 'Asia/Jakarta';

        if ($request->filled('checkout_at')) {
            $checkOutTime = Carbon::parse(
                $request->checkout_at,
                $timezone
            );
        } else {
            $checkOutTime = Carbon::now($timezone);
        }

        $attendanceDate = $checkOutTime->toDateString();

        $attendance = Attendance::where('employee_id', $employeeId)
            ->where('tanggal', $attendanceDate)
            ->first();

        if (!$attendance) {
            return response()->json([
                'message' => 'Belum checkin',
            ], 400);
        }

        if ($attendance->check_out) {
            return response()->json([
                'message' => 'Sudah checkout',
            ], 400);
        }
        $deviceLabel = $this->getDeviceLabel($request);
        return DB::transaction(function () use (
            $request,
            $imageService,
            $attendance,
            $employeeCode,
            $employee,
            $timezone,
            $checkOutTime,
            $deviceLabel
        ) {

            $imagePath = null;

            if ($request->hasFile('gambar_checkout')) {
                $imagePath = $imageService->storeTemporary(
                    $request->file('gambar_checkout'),
                    'att',
                    $employeeCode,
                    'attendance'
                );
            }

            $checkIn = Carbon::parse(
                $attendance->tanggal,
                $timezone
            )->setTimeFromTimeString(
                $attendance->check_in
            );

            $totalWaktu = $checkIn->diffInMinutes($checkOutTime);

            $hari = Carbon::parse(
                $attendance->tanggal,
                $timezone
            )->locale('id')->dayName;

            $hari = strtolower($hari);

            $shiftDetail = ShiftDetail::where(
                'shift_id',
                $employee->shift_id
            )
                ->where('day_of_week', $hari)
                ->where('is_active', true)
                ->first();

            $rangeStatus = $request->location_status;
            $finalStatus = 'Tepat Waktu - ' . $rangeStatus;
            $earlyReason = null;

            if ($shiftDetail && $shiftDetail->checkout_time) {

                $shiftCheckout = Carbon::today($timezone)
                    ->setTimeFromTimeString($shiftDetail->checkout_time);

                if ($checkOutTime->lt($shiftCheckout)) {

                    $earlyReason = $request->filled('early_reason')
                        ? ucfirst($request->early_reason)
                        : 'Default alasan pulang cepat dari sistem';

                    $finalStatus = 'Lebih Cepat - ' . $rangeStatus;
                } else {
                    $finalStatus = 'Tepat Waktu - ' . $rangeStatus;
                }
            }

            $attendance->update([
                'check_out' => $checkOutTime->format('H:i:s'),
                'gambar_checkout' => $imagePath,

                'status_checkout' => $finalStatus,
                'early_reason' => $earlyReason,
                'total_waktu' => $totalWaktu,

                'latitude_checkout' => $request->latitude_checkout,
                'longitude_checkout' => $request->longitude_checkout,
                'distance_checkout' => $request->distance_checkout,

                'device' => $deviceLabel,
            ]);

            if ($imagePath) {
                ProcessAttendanceImage::dispatch(
                    $attendance->id,
                    'gambar_checkout',
                    $imagePath,
                    'att',
                    $employeeCode
                )->afterCommit();
            }

            return response()->json([
                'message' => 'Checkout berhasil',
            ], 200);
        });
    }

    private function getDeviceLabel(Request $request): ?string
    {
        $prefix = $request->input('device');

        $version = DB::table('app_versions')
            ->where('force_update', 1)
            ->orderByDesc('id')
            ->value('version');

        if (!$version) {
            return null;
        }

        return $prefix . $version;
    }
}

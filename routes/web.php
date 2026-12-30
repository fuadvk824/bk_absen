<?php

use App\Http\Controllers\GoogleDriveController;
use App\Http\Controllers\Web\AssignBpjsController;
use App\Http\Controllers\Web\AssignLeaveController;
use App\Http\Controllers\Web\AssignShiftController;
use App\Http\Controllers\Web\AttendanceController;
use App\Http\Controllers\Web\AttendanceDeviceController;
use App\Http\Controllers\Web\AttendanceSyncLogController;
use App\Http\Controllers\Web\BusinessUnitController;
use App\Http\Controllers\Web\DepartmentController;
use App\Http\Controllers\Web\EasterEggViewController;
use App\Http\Controllers\Web\EmployeeBroadcastController;
use App\Http\Controllers\Web\EmployeeController;
use App\Http\Controllers\Web\ExportController;
use App\Http\Controllers\Web\HolidayController;
use App\Http\Controllers\Web\LeaveController;
use App\Http\Controllers\Web\LeaveSubmitController;
use App\Http\Controllers\Web\LetterController;
use App\Http\Controllers\Web\MonitoringAbsensiController;
use App\Http\Controllers\Web\MonitoringNotReadyController;
use App\Http\Controllers\Web\NotificationCampaignController;
use App\Http\Controllers\Web\OffdayRequestController;
use App\Http\Controllers\Web\OfficeController;
use App\Http\Controllers\Web\OvertimeController;
use App\Http\Controllers\Web\OvertimeRateController;
use App\Http\Controllers\Web\PayrollController;
use App\Http\Controllers\Web\PositionController;
use App\Http\Controllers\Web\ReimbursementController;
use App\Http\Controllers\Web\SalaryController;
use App\Http\Controllers\Web\ShiftController;
use App\Http\Controllers\Web\WorkScheduleController;
use Illuminate\Support\Facades\Route;
use Inertia\Inertia;
use Laravel\Fortify\Features;

Route::get('/', function () {
    return Inertia::render('welcome', [
        'canRegister' => Features::enabled(Features::registration()),
    ]);
})->name('home');

Route::get('/google/login', [GoogleDriveController::class, 'login']);
Route::get('/google/callback', [GoogleDriveController::class, 'callback']);

Route::middleware(['auth', 'verified', 'role:super-admin|admin'])->group(function () {

    Route::get('dashboard', function () {
        return Inertia::render('dashboard');
    })->name('dashboard');
    Route::prefix('employee')
        ->name('employee.')
        ->group(function () {
            Route::get('/', [EmployeeController::class, 'index'])->name('index');
            Route::get('/create', [EmployeeController::class, 'create'])->name('create');
            Route::post('/store', [EmployeeController::class, 'store'])->name('store');
            Route::get('/{employee}/edit', [EmployeeController::class, 'edit'])->name('edit');
            Route::put('/{employee}', [EmployeeController::class, 'update'])->name('update');
            Route::delete('/{employee}', [EmployeeController::class, 'destroy'])->name('destroy');

            Route::patch('/{employee}/status', [EmployeeController::class, 'updateStatus'])->name('updateStatus');
            Route::patch('/{employee}/reset-status', [EmployeeController::class, 'resetStatus'])
                ->name('resetStatus');
        });
    Route::prefix('office')
        ->name('office.')
        ->group(function () {
            Route::get('/', [OfficeController::class, 'index'])->name('index');
            Route::get('/create', [OfficeController::class, 'create'])->name('create');
            Route::post('/store', [OfficeController::class, 'store'])->name('store');
            Route::get('/{office}/edit', [OfficeController::class, 'edit'])->name('edit');
            Route::put('/{office}', [OfficeController::class, 'update'])->name('update');
            Route::delete('/{office}', [OfficeController::class, 'destroy'])->name('destroy');
        });
    Route::prefix('department')
        ->name('department.')
        ->group(function () {
            Route::get('/', [DepartmentController::class, 'index'])->name('index');
            Route::get('/create', [DepartmentController::class, 'create'])->name('create');
            Route::post('/store', [DepartmentController::class, 'store'])->name('store');
            Route::get('/{department}/edit', [DepartmentController::class, 'edit'])->name('edit');
            Route::put('/{department}', [DepartmentController::class, 'update'])->name('update');
            Route::delete('/{department}', [DepartmentController::class, 'destroy'])->name('destroy');
        });
    Route::prefix('position')
        ->name('position.')
        ->group(function () {
            Route::get('/', [PositionController::class, 'index'])->name('index');
            Route::get('/create', [PositionController::class, 'create'])->name('create');
            Route::post('/store', [PositionController::class, 'store'])->name('store');
            Route::get('/{position}/edit', [PositionController::class, 'edit'])->name('edit');
            Route::put('/{position}', [PositionController::class, 'update'])->name('update');
            Route::delete('/{position}', [PositionController::class, 'destroy'])->name('destroy');
        });

    Route::prefix('attendance')
        ->name('attendance.')
        ->group(function () {
            Route::get('/', [AttendanceController::class, 'index'])->name('index');
            Route::put('/{attendance}/approval', [AttendanceController::class, 'approval'])
                ->name('approval');
            Route::put('/{attendance}', [AttendanceController::class, 'update'])
                ->name('update');

            Route::get('/create', [AttendanceController::class, 'create'])
                ->name('create');

            Route::post('/', [AttendanceController::class, 'store'])
                ->name('store');

            Route::get('/monitoring-absensi', [MonitoringAbsensiController::class, 'index'])
                ->name('monitoring-absensi.index');
        });

    Route::prefix('overtime')
        ->name('overtime.')
        ->group(function () {
            Route::get('/', [OvertimeController::class, 'index'])->name('index');
            Route::get('/create', [OvertimeController::class, 'create'])->name('create');
            Route::patch('/{overtime}/status', [OvertimeController::class, 'updateStatus'])->name('updateStatus');
            Route::put('/{overtime}', [OvertimeController::class, 'update'])
                ->name('update');
        });

    Route::prefix('kategori-lembur')
        ->name('kategori-lembur.')
        ->group(function () {
            Route::get('/', [OvertimeRateController::class, 'index'])->name('index');
            Route::post('/store', [OvertimeRateController::class, 'store'])->name('store');
            Route::put('/{kategori-lembur}', [OvertimeRateController::class, 'update'])->name('update');
            Route::delete('/{kategori-lembur}', [OvertimeRateController::class, 'destroy'])->name('destroy');
        });
    Route::prefix('shift')
        ->name('shift.')
        ->group(function () {
            Route::get('/', [ShiftController::class, 'index'])->name('index');
            Route::get('/create', [ShiftController::class, 'create'])->name('create');
            Route::post('/store', [ShiftController::class, 'store'])->name('store');
            Route::get('/{shift}/edit', [ShiftController::class, 'edit'])->name('edit');
            Route::put('/{shift}', [ShiftController::class, 'update'])->name('update');
            Route::delete('/{shift}', [ShiftController::class, 'destroy'])->name('destroy');
        });

    Route::prefix('assign')
        ->name('assign.')
        ->group(function () {
            Route::get('/{shift}/edit', [AssignShiftController::class, 'edit'])->name('edit');
            Route::patch('/{shift}/patch', [AssignShiftController::class, 'patch'])->name('patch');
        });

    Route::prefix('workschedule')
        ->name('workschedule.')
        ->group(function () {
            Route::get('/', [WorkScheduleController::class, 'index'])->name('index');
            Route::patch('/day/{id}', [WorkScheduleController::class, 'updateDay'])->name('updateDay');
            Route::patch('/bulk-update', [WorkScheduleController::class, 'bulkUpdate'])
                ->name('bulkUpdate');
        });

    Route::prefix('leave')
        ->name('leave.')
        ->group(function () {
            Route::get('/', [LeaveController::class, 'index'])->name('index');
            Route::get('/create', [LeaveController::class, 'create'])->name('create');
            Route::post('/store', [LeaveController::class, 'store'])->name('store');
            Route::get('/{leave}/edit', [LeaveController::class, 'edit'])->name('edit');
            Route::put('/{leave}', [LeaveController::class, 'update'])->name('update');
            Route::delete('/{leave}', [LeaveController::class, 'destroy'])->name('destroy');
            Route::get('/{leave}/balances', [
                LeaveController::class,
                'balances',
            ])->name('balances');
        });

    Route::prefix('leaveassign')
        ->name('leaveassign.')
        ->group(function () {
            Route::get('/{leave}/edit', [AssignLeaveController::class, 'edit'])
                ->name('edit');
            Route::patch('/{leave}/patch', [AssignLeaveController::class, 'patch'])
                ->name('patch');
        });

    Route::prefix('leavesubmit')
        ->name('leavesubmit.')
        ->group(function () {
            Route::get('/', [LeaveSubmitController::class, 'index'])->name('index');

            Route::get('/create', [LeaveSubmitController::class, 'create'])
                ->name('create');

            Route::get('/employees/{employee}/leave-categories', [
                LeaveSubmitController::class,
                'getEmployeeLeaveCategories',
            ])->name('employee.leaveCategories');

            Route::post('/', [LeaveSubmitController::class, 'store'])
                ->name('store');

            Route::patch('/{leavesubmit}/status', [
                LeaveSubmitController::class,
                'updateStatus',
            ])->name('updateStatus');

            Route::get('/{leavesubmit}/file', [
                LeaveSubmitController::class,
                'showFile',
            ])->name('file');
        });

    Route::prefix('payroll')
        ->name('payroll.')
        ->group(function () {

            Route::get('/', [PayrollController::class,  'index',])->name('index');
            Route::post('/generate', [PayrollController::class,  'generate',])->name('generate');
            Route::get('/{payroll}', [PayrollController::class, 'show'])
                ->name('show');

            Route::get('/{payroll}/pdf', [PayrollController::class, 'pdf'])
                ->name('pdf');

            Route::patch('/{payroll}/lock', [PayrollController::class,  'lock',])->name('lock');
        });

    Route::prefix('salary')
        ->name('salary.')
        ->group(function () {
            Route::get('/', [SalaryController::class, 'index'])->name('index');

            Route::post('/store', [SalaryController::class, 'store'])->name('store');

            Route::put('/{salary}', [SalaryController::class, 'update'])->name('update');
            Route::delete('/{salary}', [SalaryController::class, 'destroy'])->name('destroy');
        });

    Route::prefix('laporan')
        ->name('laporan.')
        ->group(function () {

            Route::get('/overtime-report', [ExportController::class, 'overtimeReport'])
                ->name('overtime.report');

            Route::get('/overtime/export', [ExportController::class, 'overtimeExport'])
                ->name('overtime.export');

            Route::get('/attendance-report', [ExportController::class, 'attendanceReport'])
                ->name('attendance.report');

            Route::get('/attendance/export', [ExportController::class, 'attendanceExport'])
                ->name('attendance.export');
        });

    Route::prefix('letter')
        ->name('letter.')
        ->group(function () {
            Route::get('/', [LetterController::class, 'index'])->name('index');
            Route::post('/', [LetterController::class, 'store'])->name('store');
            Route::put('/{letter}', [LetterController::class, 'update'])->name('update');
            Route::delete('/{letter}', [LetterController::class, 'destroy'])->name('destroy');
            Route::get('/{letter}/pdf', [LetterController::class, 'pdf'])
                ->name('pdf');
            Route::get('/{letter}/pdf/download', [LetterController::class, 'downloadPdf'])
                ->name('pdf.download');
            Route::post('/{letter}/send', [LetterController::class, 'send'])
                ->name('send');
        });

    Route::prefix('offday')
        ->name('offday.')
        ->controller(OffdayRequestController::class)
        ->group(function () {
            Route::get('/', 'index')->name('index');
            Route::patch('/status-kelompok', 'updateGroupStatus')
                ->name('updateGroupStatus');
            Route::patch(
                '/bulk-status',
                [OffdayRequestController::class, 'updateBulkGroupStatus']
            )->name('updateBulkGroupStatus');
            Route::get('/monitoring-notready', [MonitoringNotReadyController::class, 'index'])
                ->name('monitoring-notready.index');
        });

    Route::prefix('assign-bpjs')
        ->name('bpjsassign.')
        ->controller(AssignBpjsController::class)
        ->group(function () {
            Route::get('/', 'edit')->name('edit');
            Route::patch('/', 'patch')->name('patch');
        });

    Route::prefix('business-unit')
        ->name('business-unit.')
        ->group(function () {
            Route::get('/', [BusinessUnitController::class, 'index'])->name('index');
            Route::get('/create', [BusinessUnitController::class, 'create'])->name('create');
            Route::post('/', [BusinessUnitController::class, 'store'])->name('store');
            Route::get('/{business_unit}/edit', [BusinessUnitController::class, 'edit'])->name('edit');
            Route::put('/{business_unit}', [BusinessUnitController::class, 'update'])->name('update');
            Route::delete('/{business_unit}', [BusinessUnitController::class, 'destroy'])->name('destroy');

            Route::get('/{business_unit}/assign-offices', [
                BusinessUnitController::class,
                'assignOffices',
            ])->name('assign-offices');

            Route::put('/{business_unit}/assign-offices', [
                BusinessUnitController::class,
                'updateOffices',
            ])->name('update-offices');
        });

    Route::prefix('notification-campaign')
        ->name('notification-campaign.')
        ->controller(NotificationCampaignController::class)
        ->group(function () {
            Route::get('/', 'index')->name('index');
            Route::get('/create', 'create')->name('create');
            Route::post('/', 'store')->name('store');
            Route::get('/{campaign}', 'show')->name('show');
        });

    Route::prefix('holiday')
        ->name('holiday.')
        ->group(function () {
            Route::get('/', [HolidayController::class, 'index'])->name('index');
            Route::post('/store', [HolidayController::class, 'store'])->name('store');
            Route::put('/{holiday}', [HolidayController::class, 'update'])->name('update');
            Route::delete('/{holiday}', [HolidayController::class, 'destroy'])->name('destroy');
        });

    Route::prefix('reimbursement')
        ->name('reimbursement.')
        ->group(function () {
            Route::get('/', [ReimbursementController::class, 'index'])
                ->name('index');

            Route::patch('/{reimbursement}/status', [
                ReimbursementController::class,
                'updateStatus'
            ])->name('updateStatus');
        });

    Route::middleware(['auth', 'role:super-admin'])
        ->group(function () {
            Route::get(
                '/easter-egg-views',
                [EasterEggViewController::class, 'index']
            )->name('easter-egg-view.index');
            Route::get(
                '/broadcast',
                [EmployeeBroadcastController::class, 'index']
            )->name('employee.broadcast.index');

            Route::post(
                '/broadcast',
                [EmployeeBroadcastController::class, 'send']
            )->name('employee.broadcast.send');
            Route::get(
                '/attendance-sync-logs',
                [AttendanceSyncLogController::class, 'index']
            )->name('attendance-sync-log.index');
            Route::get(
                '/attendance-device-logs',
                [AttendanceDeviceController::class, 'index']
            )->name('attendance-device-log.index');
        });

    Route::get('/employee/export', [EmployeeController::class, 'export'])->name('employee.export');
    Route::get('/department/export', [DepartmentController::class, 'export'])->name('department.export');
    Route::get('/office/export', [OfficeController::class, 'export'])->name('office.export');
    Route::get('/attendance/export', [AttendanceController::class, 'export'])->name('attendance.export');
    Route::get('/overtime/export', [OvertimeController::class, 'export'])->name('overtime.export');
    Route::get('/shift/export', [ShiftController::class, 'export'])->name('shift.export');

    // Route::get('/admin/attendances', [AttendanceController::class, 'index']);

    // Route::get('/change-password', function () {
    //     return inertia('Auth/ChangePassword');
    // })->name('password.change');

    // Route::post('/change-password', [PasswordController::class, 'update'])
    //     ->name('password.update');
});

require __DIR__ . '/settings.php';

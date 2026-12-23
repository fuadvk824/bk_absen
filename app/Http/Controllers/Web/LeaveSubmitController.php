<?php

namespace App\Http\Controllers\Web;

use App\Enums\NotificationCategory;
use App\Enums\NotificationPriority;
use App\Http\Controllers\Controller;
use App\Http\Resources\Web\LeaveSubmitResource;
use App\Models\BusinessUnit;
use App\Models\Employee;
use App\Models\Leave;
use App\Models\LeaveBalance;
use App\Models\LeaveCategory;
use App\Models\Office;
use App\Services\NotificationService;
use Carbon\Carbon;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Inertia\Inertia;
use Illuminate\Support\Facades\Storage;

class LeaveSubmitController extends Controller
{
    public function index(Request $request)
    {
        $perPage = $request->get('perPage', 10);
        $leaves = Leave::filter($request)->latest()->paginate($perPage)->withQueryString();

        return Inertia::render('pengajuan/cuti/index', [
            'leaves' => LeaveSubmitResource::collection($leaves)->response()->getData(true),
            'filters' => [
                'search' => $request->search,
                'status' => $request->status,
                'office_id' => $request->office_id,
                'business_unit_id' => $request->business_unit_id,
                'leave_category_id' => $request->leave_category_id,
                'perPage' => $perPage,
            ],

            'offices' => Office::select('id', 'name')->get(),
            'businessUnits' => BusinessUnit::where('status', 'active')
                ->select('id', 'name')
                ->orderBy('name')
                ->get(),
            'leaveCategories' => LeaveCategory::select('id', 'leave_name')->get(),
        ]);
    }

    public function showFile(Leave $leavesubmit)
    {
        abort_if(
            !$leavesubmit->file,
            404,
            'File pengajuan cuti tidak ditemukan.'
        );

        $path = parse_url($leavesubmit->file, PHP_URL_PATH);

        $prefix = '/storage/';

        abort_unless(
            $path && str_starts_with($path, $prefix),
            404,
            'Path file tidak valid.'
        );

        $relativePath = substr($path, strlen($prefix));

        abort_unless(
            Storage::disk('public')->exists($relativePath),
            404,
            'File tidak ditemukan di penyimpanan.'
        );

        return Inertia::render('pengajuan/cuti/file', [
            'leave' => [
                'id' => $leavesubmit->id,
                'employee_name' => $leavesubmit->employee?->name,
                'file_url' => asset('storage/' . $relativePath),
                'file_name' => basename($relativePath),
            ],
        ]);
    }

    public function create()
    {
        $currentYear = now()->year;

        return Inertia::render('pengajuan/cuti/create', [
              'currentYear' => $currentYear,
            'employees' => Employee::with([
                'leaveBalances' => function ($query) use ($currentYear) {
                    $query->where('year', $currentYear)
                        ->where('remaining_days', '>', 0)
                        ->with('leaveCategory:id,leave_name');
                },
            ])
                ->select('id', 'name')
                ->whereIn('status', ['magang', 'kontrak'])
                ->orderBy('name')
                ->get(),
        ]);
    }

    public function store(Request $request)
    {
        $validated = $request->validate([
            'employee_id' => [
                'required',
                'exists:employees,id',
            ],

            'leave_categories_id' => [
                'required',
                'exists:leave_categories,id',
            ],

            'submit' => [
                'required',
                'date',
            ],

            'start_date' => [
                'required',
                'date',
                'after_or_equal:submit',
            ],

            'end_date' => [
                'required',
                'date',
                'after_or_equal:start_date',
            ],

            'reason' => [
                'nullable',
                'string',
                'max:2000',
            ],

            'file' => [
                'nullable',
                'file',
                'mimes:pdf,jpg,jpeg,png,doc,docx',
                'max:5120',
            ],
        ]);

        $hasBalance = LeaveBalance::where('employee_id', $validated['employee_id'])
            ->where('leave_category_id', $validated['leave_categories_id'])
            ->where('year', now()->year)
            ->where('remaining_days', '>', 0)
            ->exists();

        if (!$hasBalance) {
            return back()->withErrors([
                'leave_categories_id' => 'Karyawan tidak memiliki jatah cuti tersedia untuk tahun ini.',
            ])->withInput();
        }

        $filePath = null;

        try {
            DB::transaction(function () use ($request, $validated, &$filePath) {
                $startDate = Carbon::parse($validated['start_date']);
                $endDate = Carbon::parse($validated['end_date']);

                $totalDays = $startDate->diffInDays($endDate) + 1;

                if ($request->hasFile('file')) {
                    $file = $request->file('file');

                    $fileName = time() . '_' . $file->getClientOriginalName();

                    $filePath = $file->storeAs(
                        'leave_files',
                        $fileName,
                        'public'
                    );
                }

                Leave::create([
                    'employee_id' => $validated['employee_id'],
                    'leave_categories_id' => $validated['leave_categories_id'],
                    'submit' => $validated['submit'],
                    'start_date' => $validated['start_date'],
                    'end_date' => $validated['end_date'],
                    'total_days' => $totalDays,

                    'file' => $filePath
                        ? url('storage/' . $filePath)
                        : null,

                    'reason' => $validated['reason'] !== null
                        ? ucfirst($validated['reason'])
                        : null,

                    'status' => 'pending',
                ]);
            });

            return redirect()
                ->route('leavesubmit.index')
                ->with('success', 'Pengajuan cuti berhasil ditambahkan.');
        } catch (\Throwable $e) {

            if ($filePath) {
                Storage::disk('public')->delete($filePath);
            }

            report($e);

            return back()->withErrors([
                'file' => 'Gagal menyimpan pengajuan cuti. Silakan coba kembali.',
            ])->withInput();
        }
    }

    public function updateStatus(Request $request, Leave $leavesubmit)
    {
        $request->validate([
            'status' => 'required|in:approved,rejected',
            'reason_reject' => [
                'required_if:status,rejected',
                'nullable',
                'string',
            ],
        ]);

        DB::transaction(function () use ($request, $leavesubmit) {
            $leavesubmit = Leave::whereKey($leavesubmit->id)
                ->lockForUpdate()
                ->firstOrFail();

            $oldStatus = $leavesubmit->status;
            $newStatus = $request->status;

            if ($oldStatus === $newStatus) {
                return;
            }

            $leaveYear = Carbon::parse($leavesubmit->start_date)->year;

            if ($oldStatus === 'approved' || $newStatus === 'approved') {
                $balance = LeaveBalance::where([
                    'employee_id' => $leavesubmit->employee_id,
                    'leave_category_id' => $leavesubmit->leave_categories_id,
                    'year' => $leaveYear,
                ])
                    ->lockForUpdate()
                    ->first();

                if (!$balance) {
                    throw new \Exception(
                        "Leave balance tahun {$leaveYear} tidak ditemukan."
                    );
                }

                if ($oldStatus !== 'approved' && $newStatus === 'approved') {
                    if ($leavesubmit->total_days > $balance->remaining_days) {
                        throw new \Exception('Sisa cuti tidak mencukupi.');
                    }

                    $balance->used_days += $leavesubmit->total_days;
                    $balance->remaining_days -= $leavesubmit->total_days;
                }

                if ($oldStatus === 'approved' && $newStatus !== 'approved') {
                    $balance->used_days -= $leavesubmit->total_days;
                    $balance->remaining_days += $leavesubmit->total_days;
                }

                $balance->save();
            }

            $leavesubmit->update([
                'status' => $newStatus,
                'reason_reject' => $newStatus === 'rejected'
                    ? ucfirst($request->reason_reject)
                    : null,
            ]);

            $employee = $leavesubmit->employee;

            if ($employee) {
                $approved = $newStatus === 'approved';

                NotificationService::sendToEmployee(
                    employee: $employee,
                    title: $approved
                        ? 'Pengajuan Cuti Disetujui'
                        : 'Pengajuan Cuti Ditolak',
                    message: $approved
                        ? 'Pengajuan cuti Anda telah disetujui.'
                        : ($leavesubmit->reason_reject
                            ?: 'Mohon maaf, pengajuan cuti Anda telah ditolak.'),
                    category: NotificationCategory::LEAVE,
                    priority: NotificationPriority::NORMAL,
                );
            }
        });

        return back()->with(
            'success',
            "Status pengajuan cuti berhasil di {$request->status}"
        );
    }
}

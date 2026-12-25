<?php

namespace App\Http\Controllers\Web;

use App\Enums\NotificationCategory;
use App\Enums\NotificationPriority;
use App\Http\Controllers\Controller;
use App\Http\Resources\Web\OvertimeResource;
use App\Models\BusinessUnit;
use App\Models\Department;
use App\Models\Office;
use App\Models\Overtime;
use App\Services\NotificationService;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Inertia\Inertia;

class OvertimeController extends Controller
{
    public function index(Request $request)
    {
        $perPage = $request->get('perPage', 10);
        $overtimes = Overtime::filter($request)->latest()->paginate($perPage)->withQueryString();

        return Inertia::render('pengajuan/lembur/index', [
            'overtimes' => OvertimeResource::collection($overtimes)->response()->getData(true),
            'filters' => [
                'search' => $request->search,
                'office_id' => $request->office_id,
                'business_unit_id' => $request->business_unit_id,
                'department_id' => $request->department_id,
                'start_date' => $request->start_date,
                'end_date' => $request->end_date,
                'status' => $request->status,
                'perPage' => $perPage,
            ],
            'departments' => Department::select(['id', 'name'])->get(),
            'offices' => Office::select(['id', 'name'])->get(),
            'businessUnits' => BusinessUnit::where('status', 'active')
                ->select('id', 'name')
                ->orderBy('name')
                ->get(),
        ]);
    }

    public function updateStatus(Request $request, Overtime $overtime)
    {
        $request->validate([
            'status' => 'required|in:approved,rejected',
            'reason_reject' => [
                'required_if:status,rejected',
                'nullable',
                'string',
            ],
        ]);

        DB::transaction(function () use ($request, $overtime) {
            $oldStatus = $overtime->status;
            $newStatus = $request->status;

            if ($oldStatus === $newStatus) {
                return;
            }

            $overtime->update([
                'status' => $newStatus,
                'reason_reject' => $newStatus === 'rejected'
                    ? ucfirst($request->reason_reject)
                    : null,
            ]);

            $employee = $overtime->employee;

            if ($employee) {
                $approved = $newStatus === 'approved';

                NotificationService::sendToEmployee(
                    employee: $employee,
                    title: $approved
                        ? 'Pengajuan Lembur Disetujui'
                        : 'Pengajuan Lembur Ditolak',
                    message: $approved
                        ? 'Pengajuan lembur Anda telah disetujui.'
                        : ($overtime->reason_reject ?: 'Mohon maaf, pengajuan lembur Anda telah ditolak.'),
                    category: NotificationCategory::OVERTIME,
                    priority: NotificationPriority::NORMAL,
                );
            }
        });

        return back()->with(
            'success',
            "Status overtime berhasil di {$request->status}"
        );
    }

    public function update(Request $request, Overtime $overtime)
    {
        $validated = $request->validate([
            'date' => ['required', 'date'],
            'time_from' => ['required', 'date_format:H:i'],
            'time_to' => ['required', 'date_format:H:i', 'after:time_from'],
        ], [
            'date.required' => 'Tanggal lembur wajib diisi.',
            'time_from.required' => 'Jam mulai wajib diisi.',
            'time_to.required' => 'Jam selesai wajib diisi.',
            'time_to.after' => 'Jam selesai harus setelah jam mulai.',
        ]);

        $overtime->update($validated);

        return back()->with('success', 'Pengajuan lembur berhasil diperbarui.');
    }
}

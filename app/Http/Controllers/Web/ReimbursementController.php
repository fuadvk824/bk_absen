<?php

namespace App\Http\Controllers\Web;

use App\Http\Controllers\Controller;
use App\Http\Resources\Web\ReimbursementResource;
use App\Models\Employee;
use App\Models\Reimbursement;
use Illuminate\Http\Request;
use Inertia\Inertia;

class ReimbursementController extends Controller
{
    public function index(Request $request)
    {
        $perPage = $request->get('perPage', 10);

        $reimbursements = Reimbursement::query()
            ->with('employee.office')
            ->when($request->search, function ($q) use ($request) {
                $search = $request->search;

                $q->where(function ($query) use ($search) {
                    $query->where('name', 'like', "%{$search}%")
                        ->orWhereHas('employee', function ($employee) use ($search) {
                            $employee->where('name', 'like', "%{$search}%")
                                ->orWhere('employee_code', 'like', "%{$search}%");
                        });
                });
            })
            ->when($request->status, function ($q) use ($request) {
                $q->where('status', $request->status);
            })
            ->when($request->is_paid !== null && $request->is_paid !== '', function ($q) use ($request) {
                $q->where('is_paid', $request->is_paid);
            })
            ->when($request->employee_id, function ($q) use ($request) {
                $q->where('employee_id', $request->employee_id);
            })
            ->latest('date')
            ->paginate($perPage)
            ->withQueryString();

        return Inertia::render('pengajuan/reimbursements/index', [
            'reimbursements' => ReimbursementResource::collection($reimbursements)
                ->response()
                ->getData(true),

            'employees' => Employee::query()
                ->select('id', 'employee_code', 'name', 'office_id')
                ->with('office:id,name')
                ->orderBy('name')
                ->get()
                ->map(fn($employee) => [
                    'id' => $employee->id,
                    'employee_code' => $employee->employee_code,
                    'name' => $employee->name,
                    'office_id' => $employee->office_id,
                    'office' => $employee->office?->name,
                ]),

            'filters' => [
                'search' => $request->search,
                'status' => $request->status,
                'is_paid' => $request->is_paid,
                'employee_id' => $request->employee_id,
                'perPage' => $perPage,
            ],
        ]);
    }

    public function updateStatus(Request $request, Reimbursement $reimbursement)
    {
        $validated = $request->validate([
            'status' => ['required', 'in:approved,rejected'],
        ]);

        abort_if(
            $reimbursement->status !== 'pending',
            403,
            'Reimbursement ini sudah diproses.'
        );

        $reimbursement->update([
            'status' => $validated['status'],
        ]);

        return redirect()
            ->back()
            ->with(
                'success',
                $validated['status'] === 'approved'
                    ? 'Reimbursement berhasil disetujui.'
                    : 'Reimbursement berhasil ditolak.'
            );
    }
}

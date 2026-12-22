<?php

namespace App\Http\Controllers\Web;

use App\Http\Controllers\Controller;
use App\Http\Resources\Web\ReimbursementResource;
use App\Models\Employee;
use App\Models\Reimbursement;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Storage;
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

        return Inertia::render('kategori/reimbursements/index', [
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

    public function store(Request $request)
    {
        $validated = $request->validate([
            'employee_id' => ['required', 'exists:employees,id'],
            'date' => ['required', 'date'],
            'name' => ['required', 'string', 'max:255'],
            'description' => ['nullable', 'string'],
            'amount' => ['required', 'numeric', 'min:0'],
            'file' => ['nullable', 'file', 'mimes:pdf,jpg,jpeg,png', 'max:5120'],
        ]);

        DB::transaction(function () use ($request, $validated) {
            $file = null;

            if ($request->hasFile('file')) {
                $file = $request->file('file')
                    ->store('reimbursements', 'public');
            }

            Reimbursement::create([
                'employee_id' => $validated['employee_id'],
                'date' => $validated['date'],
                'name' => $validated['name'],
                'description' => $validated['description'] ?? null,
                'amount' => $validated['amount'],
                'file' => $file,
                'status' => 'pending',
                'is_paid' => false,
            ]);
        });

        return redirect()
            ->route('reimbursement.index')
            ->with('success', 'Reimbursement berhasil ditambahkan.');
    }

    public function update(Request $request, Reimbursement $reimbursement)
    {
        $validated = $request->validate([
            'employee_id' => ['required', 'exists:employees,id'],
            'date' => ['required', 'date'],
            'name' => ['required', 'string', 'max:255'],
            'description' => ['nullable', 'string'],
            'amount' => ['required', 'numeric', 'min:0'],
            'status' => ['required', 'in:pending,approved,rejected'],
            'is_paid' => ['required', 'boolean'],
            'file' => ['nullable', 'file', 'mimes:pdf,jpg,jpeg,png', 'max:5120'],
        ]);

        DB::transaction(function () use ($request, $validated, $reimbursement) {
            $data = [
                'employee_id' => $validated['employee_id'],
                'date' => $validated['date'],
                'name' => $validated['name'],
                'description' => $validated['description'] ?? null,
                'amount' => $validated['amount'],
                'status' => $validated['status'],
                'is_paid' => $validated['is_paid'],
            ];

            if ($request->hasFile('file')) {
                if ($reimbursement->file) {
                    Storage::disk('public')->delete($reimbursement->file);
                }

                $data['file'] = $request->file('file')
                    ->store('reimbursements', 'public');
            }

            $reimbursement->update($data);
        });

        return redirect()
            ->route('reimbursement.index')
            ->with('success', 'Reimbursement berhasil diperbarui.');
    }

    public function destroy(Reimbursement $reimbursement)
    {
        if ($reimbursement->file) {
            Storage::disk('public')->delete($reimbursement->file);
        }

        $reimbursement->delete();

        return redirect()
            ->route('reimbursement.index')
            ->with('success', 'Reimbursement berhasil dihapus.');
    }
}

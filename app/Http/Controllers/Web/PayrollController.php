<?php

namespace App\Http\Controllers\Web;

use App\Http\Controllers\Controller;
use App\Http\Resources\Web\PayrollResource;
use App\Models\Attendance;
use App\Models\Employee;
use App\Models\Office;
use App\Models\Payroll;
use App\Services\GeneratePayrollService;
use Carbon\Carbon;
use Illuminate\Http\Request;
use Inertia\Inertia;

class PayrollController extends Controller
{
    public function index(Request $request)
    {
        $perPage = $request->integer('perPage', 10);

        $payrolls = Payroll::query()
            ->with([
                'employee.department',
                'employee.position',
                'employee.office',
                'items.source',
            ])

            ->when($request->filled('search'), function ($q) use ($request) {
                $search = $request->search;

                $q->whereHas('employee', function ($employee) use ($search) {
                    $employee->where('name', 'like', "%{$search}%")
                        ->orWhere('employee_code', 'like', "%{$search}%");
                });
            })

            ->when($request->filled('office_id'), function ($q) use ($request) {
                $q->whereHas('employee', function ($employee) use ($request) {
                    $employee->where('office_id', $request->office_id);
                });
            })

            ->when($request->filled('status'), function ($q) use ($request) {
                $q->where('is_locked', $request->status);
            })

            ->when($request->filled('period_start'), function ($q) use ($request) {
                $q->whereDate(
                    'period_start',
                    $request->period_start
                );
            })

            ->when($request->filled('period_end'), function ($q) use ($request) {
                $q->whereDate(
                    'period_end',
                    $request->period_end
                );
            })

            ->latest('period_end')
            ->latest('id')
            ->paginate($perPage)
            ->withQueryString();
        $offices = Office::query()
            ->select('id', 'name')
            ->orderBy('name')
            ->get();

        $employees = Employee::query()
            ->select('id', 'employee_code', 'name', 'office_id')
            ->whereIn('status', ['magang', 'kontrak'])
            ->orderBy('name')
            ->get();

        return Inertia::render('payroll/index', [
            'payrolls' => PayrollResource::collection(
                $payrolls
            )->response()->getData(true),

            'filters' => [
                'search' => $request->search,
                'period_start' => $request->period_start,
                'period_end' => $request->period_end,
                'status' => $request->status,
                'office_id' => $request->office_id,
                'perPage' => $perPage,
            ],

            'offices' => $offices,
            'employees' => $employees,
        ]);
    }


    public function generate(Request $request, GeneratePayrollService $service)
    {
        $validated = $request->validate([
            'period_start' => ['required', 'date'],
            'period_end' => [
                'required',
                'date',
                'after_or_equal:period_start',
            ],

            'scope' => ['required', 'in:all,office,employees'],

            'office_id' => [
                'required_if:scope,office',
                'nullable',
                'exists:offices,id',
            ],

            'employee_ids' => [
                'required_if:scope,employees',
                'nullable',
                'array',
                'min:1',
            ],

            'employee_ids.*' => [
                'integer',
                'distinct',
                'exists:employees,id',
            ],
        ]);

        $employeeIds = null;

        if ($validated['scope'] === 'office') {
            $employeeIds = Employee::query()
                ->where('office_id', $validated['office_id'])
                ->whereIn('status', ['magang', 'kontrak'])
                ->pluck('id')
                ->toArray();
        }

        if ($validated['scope'] === 'employees') {
            $employeeIds = Employee::query()
                ->whereIn('id', $validated['employee_ids'])
                ->whereIn('status', ['magang', 'kontrak'])
                ->pluck('id')
                ->toArray();
        }

        if ($employeeIds !== null && empty($employeeIds)) {
            return back()->with(
                'error',
                'Tidak ada karyawan yang memenuhi syarat untuk generate payroll.'
            );
        }

        $result = $service->handle(
            $validated['period_start'],
            $validated['period_end'],
            $employeeIds
        );

        return back()->with(
            'success',
            'Generate payroll selesai. Berhasil: ' .
                count($result['generated']) .
                ', dilewati: ' .
                count($result['skipped'])
        );
    }

    /**
     * Tandai payroll sudah dibayar.
     */
    public function lock(Payroll $payroll)
    {
        if ($payroll->is_locked === 'lunas') {
            return back()->with(
                'error',
                'Payroll sudah dibayarkan.'
            );
        }

        $payroll->update([
            'is_locked' => 'lunas',
        ]);

        return back()->with(
            'success',
            'Payroll berhasil ditandai sudah dibayar.'
        );
    }

    /**
     * Detail payroll.
     */
    public function show(Payroll $payroll)
    {
        $payroll->load([
            'employee.department',
            'employee.position',
            'employee.office',
            'items.source',
        ]);

        return Inertia::render('payroll/show', [
            'payroll' => new PayrollResource($payroll),
        ]);
    }

    /**
     * Slip gaji.
     */
    public function pdf(Payroll $payroll)
    {
        $payroll->load([
            'employee.department',
            'employee.position',
            'employee.office',
            'items',
        ]);

        $additions = $payroll->items
            ->where('type', 'addition')
            ->values()
            ->map(fn($item) => [
                'name' => $item->name,
                'keterangan' => $item->keterangan,
                'amount' => (float) $item->amount,
            ]);

        $deductions = $payroll->items
            ->where('type', 'deduction')
            ->values()
            ->map(fn($item) => [
                'name' => $item->name,
                'keterangan' => $item->keterangan,
                'amount' => (float) $item->amount,
            ]);

        $totalWorkDays = Attendance::query()
            ->where('employee_id', $payroll->employee_id)
            ->whereBetween('tanggal', [
                $payroll->period_start->toDateString(),
                $payroll->period_end->toDateString(),
            ])
            ->count();

        return Inertia::render('payroll/slip-gaji', [
            'payroll' => [
                'id' => $payroll->id,

                'period_start' => $payroll->period_start
                    ->translatedFormat('d F Y'),

                'period_end' => $payroll->period_end
                    ->translatedFormat('d F Y'),

                'basic_salary' => (float) $payroll->basic_salary,

                'total_additions' => (float) $payroll->total_additions,

                'total_deductions' => (float) $payroll->total_deductions,

                'net_salary' => (float) $payroll->net_salary,

                'is_locked' => $payroll->is_locked,
            ],

            'employee' => [
                'name' => $payroll->employee->name,

                'employee_code' => $payroll->employee->employee_code,

                'office' => $payroll->employee->office?->name,

                'department' => $payroll->employee->department?->name,

                'position' => $payroll->employee->position?->name,
            ],

            'additions' => $additions,

            'deductions' => $deductions,

            'totalWorkDays' => $totalWorkDays,
        ]);
    }
}

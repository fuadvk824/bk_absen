<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Employee;
use App\Models\Leave;
use App\Models\LeaveBalance;
use App\Models\LeaveCategory;
use Carbon\Carbon;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;


class LeaveController extends Controller
{
    public function index(Request $request)
    {
        $user = $request->user();
        $employee = Employee::query()->where('user_id', $user->id)->first();

        if (!$employee) {
            return response()->json(
                [
                    'message' => 'Employee not found',
                ],
                404,
            );
        }
        $leaves = Leave::with('leaveCategory')
            ->where('employee_id', $employee->id)
            ->latest()
            ->get()
            ->map(function ($leave) {
                return [
                    'id' => $leave->id,

                    'leave_name' => $leave->leaveCategory->leave_name ?? null,
                    'start_date' => $leave->start_date,
                    'end_date' => $leave->end_date,

                    'file' => $leave->file,
                    'reason' => $leave->reason,
                    'status' => $leave->status,

                    'warna' => match ($leave->status) {
                        'pending' => 0xffffc107,
                        'approved' => 0xff4caf50,
                        'rejected' => 0xfff44336,
                    },
                ];
            });

        $balances = $this->getActiveLeaveBalances($employee->id)
            ->map(function ($balance) {
                return [
                    'leave_name' => $balance->leaveCategory->leave_name ?? null,
                    'total_quota' => $balance->total_quota,
                    'used_days' => $balance->used_days,
                    'remaining_days' => $balance->remaining_days,
                ];
            });

        return response()->json([
            'success' => true,
            'data' => [
                'leaves' => $leaves,
                'balances' => $balances,
            ],
        ]);
    }

    public function categories(Request $request)
    {
        $user = $request->user();

        $employee = Employee::query()->where('user_id', $user->id)->first();

        if (!$employee) {
            return response()->json(
                [
                    'message' => 'Employee not found',
                ],
                404,
            );
        }

        $categories = $this->getActiveLeaveBalances($employee->id)
            ->map(function ($balance) {
                return [
                    'id' => $balance->leave_category_id,
                    'leave_name' => $balance->leaveCategory->leave_name ?? null,
                    'remaining_days' => $balance->remaining_days,
                ];
            })
            ->values();

        return response()->json([
            'success' => true,
            'data' => $categories,
        ]);
    }

    public function store(Request $request)
    {
        try {
            $employeeId = $request->user()->employee->id;

            $request->validate([
                'leave_categories_id' => 'required|exists:leave_categories,id',
                'start_date' => 'required|date',
                'end_date' => 'required|date',
                'reason' => 'nullable|string',
                'file' => 'nullable|file|mimes:jpg,jpeg,png,pdf,doc,docx|max:2048',
            ]);

            if (Carbon::parse($request->end_date)->lt(Carbon::parse($request->start_date))) {
                return response()->json(
                    [
                        'success' => false,
                        'message' => 'Tanggal selesai harus setelah tanggal mulai',
                    ],
                    400,
                );
            }

            $start = Carbon::parse($request->start_date);
            $end = Carbon::parse($request->end_date);

            $category = LeaveCategory::findOrFail(
                $request->leave_categories_id
            );

            // if ($category->reset === 'bulanan') {
            //     if (
            //         $start->year !== now()->year ||
            //         $start->month !== now()->month ||
            //         $end->year !== $start->year ||
            //         $end->month !== $start->month
            //     ) {
            //         return response()->json([
            //             'success' => false,
            //             'message' => 'Pengajuan cuti bulanan hanya dapat dilakukan untuk bulan berjalan.',
            //         ], 400);
            //     }
            // } elseif ($start->year !== now()->year || $end->year !== now()->year) {

            //     return response()->json([
            //         'success' => false,
            //         'message' => 'Pengajuan cuti tahunan hanya dapat dilakukan untuk tahun berjalan.',
            //     ], 400);
            // }
            $period = $this->getLeavePeriod();
            if ($category->reset === 'bulanan') {
                if (
                    $start->year !== $period['year'] ||
                    $start->month !== $period['month'] ||
                    $end->year !== $period['year'] ||
                    $end->month !== $period['month']
                ) {
                    return response()->json([
                        'success' => false,
                        'message' => 'Pengajuan cuti bulanan hanya dapat dilakukan untuk bulan berjalan.',
                    ], 400);
                }
            } elseif (
                $start->year !== $period['year'] ||
                $end->year !== $period['year']
            ) {
                return response()->json([
                    'success' => false,
                    'message' => 'Pengajuan cuti tahunan hanya dapat dilakukan untuk tahun berjalan.',
                ], 400);
            }

            return DB::transaction(function () use ($request, $employeeId) {
                $filePath = null;

                if ($request->hasFile('file')) {
                    $file = $request->file('file');
                    $fileName = time() . '_' . $file->getClientOriginalName();
                    $filePath = $file->storeAs('leave_files', $fileName, 'public');
                }

                $start = Carbon::parse($request->start_date);
                $end = Carbon::parse($request->end_date);
                $totalDays = $start->diffInDays($end) + 1;

                $balance = $this->getActiveLeaveBalances($employeeId)
                    ->firstWhere(
                        'leave_category_id',
                        $request->leave_categories_id
                    );

                if (!$balance) {
                    return response()->json(
                        [
                            'success' => false,
                            'message' => 'Jatah cuti tidak ditemukan',
                        ],
                        400,
                    );
                }

                if ($totalDays > $balance->remaining_days) {
                    return response()->json(
                        [
                            'success' => false,
                            'message' => 'Sisa cuti tidak mencukupi',
                        ],
                        400,
                    );
                }

                $leave = Leave::create([
                    'employee_id' => $employeeId,
                    'leave_categories_id' => $request->leave_categories_id,

                    'submit' => now()->toDateString(),

                    'start_date' => $request->start_date,
                    'end_date' => $request->end_date,
                    'total_days' => $totalDays,

                    'file' => $filePath ? url('storage/' . $filePath) : null,
                    'reason' => $request->reason !== null
                        ? ucfirst($request->reason)
                        : null,
                    'status' => 'pending',
                ]);

                return response()->json(
                    [
                        'success' => true,
                        'message' => 'Pengajuan cuti berhasil',
                        'data' => $leave,
                    ],
                    200,
                );
            });
        } catch (\Exception $e) {
            return response()->json(
                [
                    'message' => 'Gagal mengajukan cuti',
                    'error' => $e->getMessage(),
                ],
                500,
            );
        }
    }

    // private function getActiveLeaveBalances($employeeId)
    // {
    //     $now = now();

    //     return LeaveBalance::with('leaveCategory')
    //         ->where('employee_id', $employeeId)
    //         ->where('year', $now->year)
    //         ->where(function ($query) use ($now) {

    //             $query->where(function ($q) use ($now) {
    //                 $q->where('month', $now->month)
    //                     ->whereHas('leaveCategory', function ($category) {
    //                         $category->where('reset', 'bulanan');
    //                     });
    //             })
    //                 ->orWhere(function ($q) {
    //                     $q->where('month', 0)
    //                         ->whereHas('leaveCategory', function ($category) {
    //                             $category->where('reset', 'tahunan');
    //                         });
    //                 });
    //         })
    //         ->get();
    // }
    private function getActiveLeaveBalances($employeeId)
    {
        $period = $this->getLeavePeriod();

        return LeaveBalance::with('leaveCategory')
            ->where('employee_id', $employeeId)
            ->where('year', $period['year'])
            ->where(function ($query) use ($period) {

                $query->where(function ($q) use ($period) {
                    $q->where('month', $period['month'])
                        ->whereHas('leaveCategory', function ($category) {
                            $category->where('reset', 'bulanan');
                        });
                })
                    ->orWhere(function ($q) {
                        $q->where('month', 0)
                            ->whereHas('leaveCategory', function ($category) {
                                $category->where('reset', 'tahunan');
                            });
                    });
            })
            ->get();
    }

    private function getLeavePeriod(): array
    {
        $now = now();

        $isNextYear =
            $now->month === 12 &&
            $now->day >= 20;

        return [
            'year' => $isNextYear
                ? $now->year + 1
                : $now->year,

            'month' => $isNextYear
                ? 1
                : $now->month,
        ];
    }
}

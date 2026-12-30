<?php

namespace App\Http\Controllers\Web;

use App\Exports\Laporan\AttendanceExport;
use App\Exports\Laporan\OvertimeExport;
use App\Http\Controllers\Controller;
use App\Models\Office;
use Carbon\Carbon;
use Illuminate\Http\Request;
use Inertia\Inertia;
use Maatwebsite\Excel\Facades\Excel;

class ExportController extends Controller
{
    public function overtimeReport()
    {
        return Inertia::render(
            'laporan/overtime-report',
            [
                'offices' => Office::select('id', 'name')->get(),
            ]
        );
    }
    public function overtimeExport(Request $request)
    {
        $request->validate([
            'office_id' => 'nullable|exists:offices,id',
            'start_date' => 'nullable|date',
            'end_date' => 'nullable|date',
        ]);

        $monthYear = Carbon::parse($request->end_date ?? now())
            ->locale('id')
            ->translatedFormat('F Y');

        $office = $request->office_id
            ? Office::find($request->office_id)?->name
            : 'Semua Kantor';

        $filename = "Laporan Lembur {$monthYear} - {$office}.xlsx";

        return Excel::download(
            new OvertimeExport($request),
            $filename
        );
    }

    public function attendanceReport()
    {
        return Inertia::render(
            'laporan/attendance-report',
            [
                'offices' => Office::select('id', 'name')->get(),
            ]
        );
    }

    public function attendanceExport(Request $request)
    {
        $request->validate([
            'office_id' => 'nullable|exists:offices,id',
            'start_date' => 'nullable|date',
            'end_date' => 'nullable|date',
        ]);

        $monthYear = Carbon::parse($request->end_date ?? now())
            ->locale('id')
            ->translatedFormat('F Y');

        $office = $request->office_id
            ? Office::find($request->office_id)?->name
            : 'Semua Kantor';

        $filename = "Laporan Absensi {$monthYear} - {$office}.xlsx";

        return Excel::download(
            new AttendanceExport($request),
            $filename
        );
    }
}

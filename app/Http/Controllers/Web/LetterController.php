<?php

namespace App\Http\Controllers\Web;

use App\Enums\NotificationCategory;
use App\Enums\NotificationPriority;
use App\Http\Controllers\Controller;
use App\Http\Resources\Web\LetterResource;
use App\Models\Employee;
use App\Models\Letter;
use App\Services\NotificationService;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\File;
use Inertia\Inertia;

class LetterController extends Controller
{
    public function index(Request $request)
    {
        $perPage = $request->get('perPage', 10);

        $letters = Letter::query()
            ->with([
                'employee:id,employee_code,position_id',
                'employee.position:id,name',
            ])
            ->when($request->search, function ($q) use ($request) {
                $search = $request->search;

                $q->where(function ($query) use ($search) {
                    $query->where('name', 'like', '%' . $search . '%')
                        ->orWhere('nomor_surat', 'like', '%' . $search . '%');
                });
            })
            ->when($request->jenis_surat, function ($q) use ($request) {
                $q->where('jenis_surat', $request->jenis_surat);
            })
            ->latest('tanggal_surat')
            ->paginate($perPage)
            ->withQueryString();

        $employees = Employee::query()
            ->where('status', '!=', 'inactive')
            ->orderBy('name', 'asc')
            ->get([
                'id',
                'employee_code',
                'name',
            ]);

        return Inertia::render('data-karyawan/letter/index', [
            'letters' => LetterResource::collection($letters)
                ->response()
                ->getData(true),

            'employees' => $employees,

            'filters' => [
                'search' => $request->search,
                'jenis_surat' => $request->jenis_surat,
                'perPage' => $perPage,
            ],
        ]);
    }

    public function store(Request $request)
    {
        $validated = $request->validate([
            'employee_id' => ['required', 'exists:employees,id'],
            'nomor_surat' => ['required', 'string', 'max:255', 'unique:letters,nomor_surat'],
            'jenis_surat' => [
                'required',
                'in:SP1,SP2,SP3,probation,paklaring',
            ],
            'tanggal_surat' => ['required', 'date'],
            'alasan_surat' => ['required', 'string'],
        ]);

        DB::transaction(function () use ($validated) {
            $employee = Employee::with('office:id,name')->findOrFail($validated['employee_id']);

            Letter::create([
                'employee_id' => $employee->id,
                'name' => $employee->name,
                'name_office' => $employee->office?->name ?? '-',
                'nomor_surat' => $validated['nomor_surat'],
                'jenis_surat' => $validated['jenis_surat'],
                'tanggal_surat' => $validated['tanggal_surat'],
                'alasan_surat' => $validated['alasan_surat'],
            ]);
        });

        return redirect()
            ->route('letter.index')
            ->with('success', 'Data surat berhasil ditambahkan.');
    }

    public function update(Request $request, Letter $letter)
    {
        $validated = $request->validate([
            'employee_id' => ['required', 'exists:employees,id'],
            'nomor_surat' => [
                'required',
                'string',
                'max:255',
                'unique:letters,nomor_surat,' . $letter->id,
            ],
            'jenis_surat' => [
                'required',
                'in:SP1,SP2,SP3,probation,paklaring',
            ],
            'tanggal_surat' => ['required', 'date'],
            'alasan_surat' => ['required', 'string'],
        ]);

        DB::transaction(function () use ($validated, $letter) {
            $employee = Employee::with('office:id,name')->findOrFail(
                $validated['employee_id']
            );

            $this->deletePdf($letter->pdf_path);
            $this->deletePdf($letter->pdf_read_path);

            $letter->update([
                'employee_id' => $employee->id,
                'name' => $employee->name,
                'name_office' => $employee->office?->name ?? '-',
                'nomor_surat' => $validated['nomor_surat'],
                'jenis_surat' => $validated['jenis_surat'],
                'tanggal_surat' => $validated['tanggal_surat'],
                'alasan_surat' => $validated['alasan_surat'],

                'pdf_path' => null,
                'pdf_read_path' => null,
                'sent_at' => null,
                'read_at' => null,
            ]);
        });

        return redirect()
            ->route('letter.index')
            ->with(
                'success',
                'Data surat berhasil diperbarui.'
            );
    }

    public function destroy(Letter $letter)
    {
        $this->deletePdf($letter->pdf_path);
        $this->deletePdf($letter->pdf_read_path);

        $letter->delete();

        return redirect()
            ->route('letter.index')
            ->with(
                'success',
                'Data surat berhasil dihapus.'
            );
    }

    public function send(Request $request, Letter $letter)
    {
        $request->validate([
            'pdf' => ['required', 'file', 'mimes:pdf', 'max:10240'],
            'pdf_read' => ['required', 'file', 'mimes:pdf', 'max:10240'],
        ]);

        $directory = public_path('surat');
        File::ensureDirectoryExists($directory);

        $oldPdfPath = $letter->pdf_path;
        $oldPdfReadPath = $letter->pdf_read_path;

        $newFiles = [];

        try {
            $pdfName = 'surat_' . $letter->id . '_' . uniqid() . '.pdf';
            $pdfReadName = 'surat_read_' . $letter->id . '_' . uniqid() . '.pdf';

            $request->file('pdf')->move($directory, $pdfName);
            $newFiles[] = $directory . DIRECTORY_SEPARATOR . $pdfName;

            $request->file('pdf_read')->move($directory, $pdfReadName);
            $newFiles[] = $directory . DIRECTORY_SEPARATOR . $pdfReadName;

            DB::transaction(function () use ($letter, $pdfName, $pdfReadName) {
                $letter->update([
                    'pdf_path' => 'surat/' . $pdfName,
                    'pdf_read_path' => 'surat/' . $pdfReadName,
                    'sent_at' => now(),
                    'read_at' => null,
                ]);
                $employee = $letter->employee;

                $namaSurat = match ($letter->jenis_surat) {
                    'SP1' => 'Surat Peringatan 1',
                    'SP2' => 'Surat Peringatan 2',
                    'SP3' => 'Surat Peringatan 3',
                    default => $letter->jenis_surat,
                };
             
                if ($employee) {
                    NotificationService::sendToEmployee(
                        employee: $employee,
                        title: 'Surat Peringatan',
                        message: 'Anda telah menerima ' . $namaSurat . '. Silakan buka menu surat untuk membaca detailnya.',
                        category: NotificationCategory::SP,
                        priority: NotificationPriority::HIGH,
                    );
                }
            });

            foreach ([$oldPdfPath, $oldPdfReadPath] as $oldPath) {
                if (!$oldPath) {
                    continue;
                }

                $oldFile = public_path($oldPath);

                if (
                    File::exists($oldFile) &&
                    !in_array($oldFile, $newFiles, true)
                ) {
                    File::delete($oldFile);
                }
            }

            return back()->with('success', 'PDF surat berhasil diperbarui.');
        } catch (\Throwable $e) {
            foreach ($newFiles as $newFile) {
                if (File::exists($newFile)) {
                    File::delete($newFile);
                }
            }

            return back()->withErrors([
                'pdf' => 'Gagal menyimpan PDF. Silakan periksa log Laravel.',
            ]);
        }
    }

    public function pdf(Letter $letter)
    {
        return Inertia::render('data-karyawan/letter/pdf', [
            'letter' => [
                'id' => $letter->id,
                'name' => $letter->name,
                'nomor_surat' => $letter->nomor_surat,
                'pdf_url' => $letter->pdf_path
                    ? asset($letter->pdf_path)
                    : null,
            ],
        ]);
    }

    private function deletePdf(?string $path): void
    {
        if (! $path) {
            return;
        }

        $fullPath = public_path($path);

        if (File::exists($fullPath)) {
            File::delete($fullPath);
        }
    }
}

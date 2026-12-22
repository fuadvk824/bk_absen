<?php

namespace App\Http\Controllers\Web;

use App\Http\Controllers\Controller;
use App\Http\Resources\Web\HolidayResource;
use App\Models\Holiday;
use App\Models\Office;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Inertia\Inertia;

class HolidayController extends Controller
{
    public function index(Request $request)
    {
        $perPage = $request->get('perPage', 10);

        $holidays = Holiday::query()
            ->with('offices:id,name')
            ->when($request->search, function ($q) use ($request) {
                $q->where('name', 'like', '%' . $request->search . '%');
            })
            ->when($request->type, function ($q) use ($request) {
                $q->where('type', $request->type);
            })
            ->when($request->scope === 'global', function ($q) {
                $q->where('is_global', true);
            })
            ->when($request->scope === 'office', function ($q) {
                $q->where('is_global', false);
            })
            ->latest('date')
            ->paginate($perPage)
            ->withQueryString();

        return Inertia::render('kategori/holiday/index', [
            'holidays' => HolidayResource::collection($holidays)
                ->response()
                ->getData(true),

            'offices' => Office::select('id', 'name')
                ->orderBy('name')
                ->get(),

            'filters' => [
                'search' => $request->search,
                'type' => $request->type,
                'scope' => $request->scope,
                'perPage' => $perPage,
            ],
        ]);
    }

    public function store(Request $request)
    {
        $validated = $request->validate([
            'name' => ['required', 'string', 'max:255'],
            'date' => ['required', 'date'],
            'type' => ['required', 'in:50,100'],
            'is_global' => ['required', 'boolean'],
            'description' => ['nullable', 'string'],
            'office_ids' => ['nullable', 'array'],
            'office_ids.*' => ['integer', 'exists:offices,id'],
        ]);

        if (!$validated['is_global'] && empty($validated['office_ids'])) {
            return back()->withErrors([
                'office_ids' => 'Pilih minimal satu kantor.',
            ]);
        }

        DB::transaction(function () use ($validated) {
            $holiday = Holiday::create([
                'name' => $validated['name'],
                'date' => $validated['date'],
                'type' => $validated['type'],
                'is_global' => $validated['is_global'],
                'description' => $validated['description'] ?? null,
            ]);

            $holiday->offices()->sync(
                $validated['is_global']
                    ? []
                    : ($validated['office_ids'] ?? [])
            );
        });

        return redirect()
            ->route('holiday.index')
            ->with('success', 'Hari libur berhasil ditambahkan.');
    }

    public function update(Request $request, Holiday $holiday)
    {
        $validated = $request->validate([
            'name' => ['required', 'string', 'max:255'],
            'date' => ['required', 'date'],
            'type' => ['required', 'in:50,100'],
            'is_global' => ['required', 'boolean'],
            'description' => ['nullable', 'string'],
            'office_ids' => ['nullable', 'array'],
            'office_ids.*' => ['integer', 'exists:offices,id'],
        ]);

        if (!$validated['is_global'] && empty($validated['office_ids'])) {
            return back()->withErrors([
                'office_ids' => 'Pilih minimal satu kantor.',
            ]);
        }

        DB::transaction(function () use ($validated, $holiday) {
            $holiday->update([
                'name' => $validated['name'],
                'date' => $validated['date'],
                'type' => $validated['type'],
                'is_global' => $validated['is_global'],
                'description' => $validated['description'] ?? null,
            ]);

            $holiday->offices()->sync(
                $validated['is_global']
                    ? []
                    : ($validated['office_ids'] ?? [])
            );
        });

        return redirect()
            ->route('holiday.index')
            ->with('success', 'Hari libur berhasil diperbarui.');
    }

    public function destroy(Holiday $holiday)
    {
        $holiday->delete();

        return redirect()
            ->route('holiday.index')
            ->with('success', 'Hari libur berhasil dihapus.');
    }
}
<?php

namespace App\Http\Controllers\Web;

use App\Http\Controllers\Controller;
use App\Http\Requests\Web\BusinessUnitRequest;
use App\Http\Resources\Web\BusinessUnitResource;
use App\Models\BusinessUnit;
use App\Models\Office;
use App\Services\CodeGeneratorService;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Inertia\Inertia;

class BusinessUnitController extends Controller
{
    public function index(Request $request)
    {
        $perPage = $request->get('perPage', 10);

        $businessUnits = BusinessUnit::withCount('offices')
            ->filter($request)
            ->paginate($perPage)
            ->withQueryString();

        return Inertia::render('kantor/unit-bisnis/index', [
            'businessUnits' => BusinessUnitResource::collection($businessUnits)
                ->response()
                ->getData(true),

            'filters' => [
                'search' => $request->search,
                'status' => $request->status,
                'perPage' => $perPage,
            ],
        ]);
    }

    public function assignOffices(BusinessUnit $business_unit)
    {
        $offices = Office::select(
            'id',
            'office_code',
            'name',
            'city',
            'business_unit_id'
        )
            ->with('businessUnit:id,code,name')
            ->orderBy('name')
            ->get();

        return Inertia::render('kantor/unit-bisnis/assign-offices', [
            'businessUnit' => $business_unit,
            'offices' => $offices,
            'selectedOfficeIds' => $business_unit->offices()
                ->pluck('offices.id')
                ->map(fn($id) => (int) $id)
                ->values(),
        ]);
    }

    public function updateOffices(Request $request, BusinessUnit $business_unit)
    {
        $validated = $request->validate([
            'office_ids' => ['nullable', 'array'],
            'office_ids.*' => ['integer', 'distinct', 'exists:offices,id'],
        ]);

        $officeIds = $validated['office_ids'] ?? [];

        DB::transaction(function () use ($business_unit, $officeIds) {

            Office::where('business_unit_id', $business_unit->id)
                ->whereNotIn('id', $officeIds)
                ->update([
                    'business_unit_id' => null,
                ]);

            Office::whereIn('id', $officeIds)
                ->update([
                    'business_unit_id' => $business_unit->id,
                ]);
        });

        return redirect()
            ->route('business-unit.index')
            ->with('success', 'Office berhasil dikaitkan ke Unit Bisnis.');
    }

    public function create()
    {
        return Inertia::render('kantor/unit-bisnis/create');
    }

    public function store(
        BusinessUnitRequest $request,
        CodeGeneratorService $codeService
    ) {
        $validated = $request->validated();

        DB::transaction(function () use ($validated, $codeService) {
            $code = $codeService->generate(
                BusinessUnit::class,
                'code',
                'UB',
                3
            );

            BusinessUnit::create([
                'code' => $code,
                'name' => $validated['name'],
                'description' => $validated['description'] ?? null,
                'status' => $validated['status'],
            ]);
        });

        return redirect()
            ->route('business-unit.index')
            ->with('success', 'Unit bisnis berhasil ditambahkan.');
    }

    public function edit(BusinessUnit $business_unit)
    {
        return Inertia::render('kantor/unit-bisnis/edit', [
            'businessUnit' => (new BusinessUnitResource(
                $business_unit->loadCount('offices')
            ))->resolve(),
        ]);
    }

    public function update(
        BusinessUnitRequest $request,
        BusinessUnit $business_unit
    ) {
        $validated = $request->validated();

        DB::transaction(function () use ($validated, $business_unit) {
            $business_unit->update([
                'name' => $validated['name'],
                'description' => $validated['description'] ?? null,
                'status' => $validated['status'],
            ]);
        });

        return redirect()
            ->route('business-unit.index')
            ->with('success', 'Unit bisnis berhasil diperbarui.');
    }

    public function destroy(BusinessUnit $business_unit)
    {
        $business_unit->delete();

        return redirect()
            ->route('business-unit.index')
            ->with('success', 'Unit bisnis berhasil dihapus.');
    }
}

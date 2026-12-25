<?php

namespace App\Http\Controllers\Web;

use App\Enums\NotificationCategory;
use App\Enums\NotificationPriority;
use App\Enums\NotificationStatus;
use App\Enums\NotificationTargetType;
use App\Http\Controllers\Controller;
use App\Http\Resources\Web\NotificationCampaignResource;
use App\Http\Resources\Web\NotificationResource;
use App\Models\Employee;
use App\Models\Notification;
use App\Models\NotificationCampaign;
use App\Models\Office;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\Rule;
use Illuminate\Validation\ValidationException;
use Inertia\Inertia;
use Inertia\Response;

class NotificationCampaignController extends Controller
{
    public function index(Request $request): Response
    {
        return Inertia::render(
            'notifikasi/index',
            $this->pageData($request)
        );
    }

    private function pageData(Request $request): array
    {
        $perPage = (int) $request->input('perPage', 10);

        $campaigns = NotificationCampaign::query()
            ->with('creator:id,employee_code,name')
            ->withCount([
                'recipients',
                'readRecipients',
                'unreadRecipients',
            ])
            ->when($request->filled('search'), function ($query) use ($request) {
                $query->where('title', 'like', '%' . $request->search . '%');
            })
            ->latest()
            ->paginate($perPage)
            ->withQueryString();

        return [
            'campaigns' => NotificationCampaignResource::collection($campaigns)
                ->response()
                ->getData(true),

            'filters' => [
                'search' => $request->search,
                'perPage' => $perPage,
            ],
        ];
    }

    public function create(): Response
    {
        return Inertia::render('notifikasi/create', [
            'offices' => Office::query()
                ->select(['id', 'name'])
                ->orderBy('name', 'asc')
                ->get(),

            'employees' => Employee::query()
                ->whereIn('status', ['magang', 'kontrak'])
                ->whereHas('user')
                ->with('office:id,name')
                ->orderBy('name')
                ->get([
                    'id',
                    'employee_code',
                    'name',
                    'status',
                    'office_id',
                ])
                ->map(fn($employee) => [
                    'id' => $employee->id,
                    'employee_code' => $employee->employee_code,
                    'name' => $employee->name,
                    'status' => $employee->status,
                    'office_id' => $employee->office_id,
                    'office_name' => $employee->office?->name,
                ]),
        ]);
    }

    public function store(Request $request)
    {
        $validated = $request->validate([
            'title' => ['required', 'string', 'max:255'],
            'message' => ['required', 'string'],

            'category' => ['required', Rule::enum(NotificationCategory::class)],
            'priority' => ['required', Rule::enum(NotificationPriority::class)],
            'target_type' => ['required', Rule::enum(NotificationTargetType::class)],

            'target_data' => ['nullable', 'array'],

            'target_data.office_ids' => [
                'exclude_unless:target_type,office',
                'required',
                'array',
                'min:1',
            ],

            'target_data.office_ids.*' => [
                'required',
                'integer',
                'distinct',
                'exists:offices,id',
            ],

            'target_data.employee_ids' => [
                'exclude_unless:target_type,employee',
                'required',
                'array',
                'min:1',
            ],

            'target_data.employee_ids.*' => [
                'required',
                'integer',
                'distinct',
                'exists:employees,id',
            ],
        ]);

        $validated['title'] = ucfirst($validated['title']);
        $validated['message'] = ucfirst($validated['message']);

        $creator = Employee::query()
            ->where('user_id', $request->user()->id)
            ->firstOrFail();

        $recipients = $this->resolveRecipients(
            $validated['target_type'],
            $validated['target_data'] ?? []
        );

        if ($recipients->isEmpty()) {
            throw ValidationException::withMessages([
                'target_data' => 'Tidak ditemukan karyawan yang memenuhi syarat sebagai penerima notifikasi.',
            ]);
        }

        if (
            $validated['target_type'] === NotificationTargetType::EMPLOYEE->value
            && $recipients->count() !== count($validated['target_data']['employee_ids'])
        ) {
            throw ValidationException::withMessages([
                'target_data.employee_ids' => 'Karyawan yang dipilih harus berstatus magang atau kontrak dan memiliki akun login.',
            ]);
        }

        DB::transaction(function () use (
            $validated,
            $creator,
            $recipients
        ) {
            $targetData = match ($validated['target_type']) {
                NotificationTargetType::ALL->value => null,

                NotificationTargetType::OFFICE->value => [
                    'office_ids' => $validated['target_data']['office_ids'],
                ],

                NotificationTargetType::EMPLOYEE->value => [
                    'employee_ids' => $validated['target_data']['employee_ids'],
                ],
            };

            $campaign = NotificationCampaign::create([
                'title' => $validated['title'],
                'message' => $validated['message'],
                'category' => $validated['category'],
                'priority' => $validated['priority'],
                'target_type' => $validated['target_type'],
                'target_data' => $targetData,
                'created_by' => $creator->id,
                'status' => NotificationStatus::SENT,
                'sent_at' => now(),
            ]);

            $now = now();

            $notificationRows = $recipients->map(fn($employee) => [
                'campaign_id' => $campaign->id,
                'employee_id' => $employee->id,
                'read_at' => null,
                'created_at' => $now,
                'updated_at' => $now,
            ])->all();

            Notification::insert($notificationRows);
        });

        return redirect()
            ->route('notification-campaign.index')
            ->with('success', 'Notifikasi berhasil dikirim.');
    }

    private function resolveRecipients(
        string $targetType,
        array $targetData
    ) {
        $query = Employee::query()
            ->whereIn('status', ['magang', 'kontrak'])
            ->whereHas('user');

        return match ($targetType) {
            NotificationTargetType::ALL->value => $query
                ->get(),

            NotificationTargetType::OFFICE->value => $query
                ->whereIn('office_id', $targetData['office_ids'] ?? [])
                ->get(),

            NotificationTargetType::EMPLOYEE->value => $query
                ->whereIn('id', $targetData['employee_ids'] ?? [])
                ->get(),

            default => collect(),
        };
    }

    public function show(
        Request $request,
        NotificationCampaign $campaign
    ): Response {
        $validated = $request->validate([
            'per_page' => ['nullable', 'integer'],
        ]);

        $perPage = (int) ($validated['per_page'] ?? 10);

        $campaign->load('creator:id,employee_code,name');

        $campaign->loadCount([
            'recipients',
            'readRecipients',
            'unreadRecipients',
        ]);

        $notifications = $campaign->recipients()
            ->with('employee.office')
            ->latest()
            ->paginate($perPage)
            ->withQueryString();

        return Inertia::render('notifikasi/detail', [
            'campaign' => (new NotificationCampaignResource($campaign))
                ->resolve(),

            'notifications' => NotificationResource::collection($notifications)
                ->response()
                ->getData(true),

            'perPage' => $perPage,
        ]);
    }
}

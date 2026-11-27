<?php

namespace App\Models;

use App\Enums\NotificationCategory;
use App\Enums\NotificationPriority;
use App\Enums\NotificationStatus;
use App\Enums\NotificationTargetType;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;

class NotificationCampaign extends Model
{
    protected $fillable = [
        'title',
        'message',
        'category',
        'priority',
        'target_type',
        'target_data',
        'created_by',
        'status',
        'sent_at',
    ];

    protected function casts(): array
    {
        return [
            'category' => NotificationCategory::class,
            'priority' => NotificationPriority::class,
            'target_type' => NotificationTargetType::class,
            'status' => NotificationStatus::class,
            'target_data' => 'array',
            'sent_at' => 'datetime',
        ];
    }

    public function creator(): BelongsTo
    {
        return $this->belongsTo(Employee::class, 'created_by');
    }

    public function recipients(): HasMany
    {
        return $this->hasMany(Notification::class, 'campaign_id');
    }

    public function readRecipients(): HasMany
    {
        return $this->recipients()->whereNotNull('read_at');
    }

    public function unreadRecipients(): HasMany
    {
        return $this->recipients()->whereNull('read_at');
    }

    public function scopeSent(Builder $query): Builder
    {
        return $query->where('status', NotificationStatus::SENT);
    }

    public function scopeDraft(Builder $query): Builder
    {
        return $query->where('status', NotificationStatus::DRAFT);
    }
}

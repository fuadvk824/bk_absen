<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class Holiday extends Model
{
    protected $fillable = [
        'name',
        'date',
        'type',
        'is_global',
        'description',
    ];

    protected $casts = [
        'date' => 'date',
        'is_global' => 'boolean',
    ];

    public function offices()
    {
        return $this->belongsToMany(
            Office::class,
            'holiday_offices'
        )->withTimestamps();
    }
}

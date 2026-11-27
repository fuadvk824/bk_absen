<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Http\Request;

class BusinessUnit extends Model
{
    protected $fillable = [
        'code',
        'name',
        'description',
        'status',
    ];

    public function offices()
    {
        return $this->hasMany(Office::class);
    }

    public function scopeFilter(
        Builder $query,
        Request $request
    ): Builder {
        return $query
            ->when($request->search, function ($q) use ($request) {
                $q->where(function ($subQuery) use ($request) {
                    $subQuery
                        ->where('name', 'like', '%' . $request->search . '%')
                        ->orWhere('code', 'like', '%' . $request->search . '%');
                });
            })
            ->when($request->status && $request->status !== 'all', function ($q) use ($request) {
                $q->where('status', $request->status);
            });
    }
}

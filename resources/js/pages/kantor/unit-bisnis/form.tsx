import type React from 'react';
import { route } from 'ziggy-js';

import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';

import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { BusinessUnitForm } from '@/types/type-table/business-unit';


type Props = {
    data: BusinessUnitForm;
    code?: string;
    setData: <K extends keyof BusinessUnitForm>(key: K, value: BusinessUnitForm[K]) => void;
    errors: Partial<Record<keyof BusinessUnitForm, string>>;
    processing: boolean;
    onSubmit: (e: React.FormEvent<HTMLFormElement>) => void;
    submitLabel?: string;
};

export default function BusinessUnitFormComponent({
    data,
    code,
    setData,
    errors,
    processing,
    onSubmit,
    submitLabel,
}: Props) {
    const isValid = data.name.trim() !== '';

    return (
        <form onSubmit={onSubmit} className="w-full space-y-4 rounded p-6 pb-20 shadow">
            <h1 className="text-xl font-semibold">{submitLabel} Unit Bisnis</h1>

            <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                <div className="space-y-1">
                    <Label>Kode Unit Bisnis</Label>

                    <Input value={code ?? 'Generate otomatis'} disabled className="bg-muted" />

                    <p className="text-xs text-muted-foreground">Kode dibuat otomatis oleh sistem.</p>
                </div>

                <div className="space-y-1">
                    <Label>Nama Unit Bisnis *</Label>

                    <Input
                        placeholder="Masukkan nama unit bisnis"
                        value={data.name}
                        onChange={(e) => setData('name', e.target.value)}
                    />

                    {errors.name && <p className="text-sm text-red-500">{errors.name}</p>}
                </div>

                <div className="space-y-1 md:col-span-2">
                    <Label>Deskripsi</Label>

                    <Textarea
                        placeholder="Masukkan deskripsi unit bisnis..."
                        value={data.description}
                        onChange={(e) => setData('description', e.target.value)}
                        rows={4}
                    />

                    {errors.description && <p className="text-sm text-red-500">{errors.description}</p>}
                </div>

                <div className="space-y-1">
                    <Label>Status *</Label>

                    <Select value={data.status} onValueChange={(value) => setData('status', value as 'active' | 'inactive')}>
                        <SelectTrigger>
                            <SelectValue placeholder="Pilih Status" />
                        </SelectTrigger>

                        <SelectContent>
                            <SelectItem value="active">Active</SelectItem>

                            <SelectItem value="inactive">Inactive</SelectItem>
                        </SelectContent>
                    </Select>

                    {errors.status && <p className="text-sm text-red-500">{errors.status}</p>}
                </div>

                <div className="flex items-end justify-end gap-2">
                    <Button type="submit" disabled={processing || !isValid}>
                        {submitLabel}
                    </Button>

                    <Button
                        type="button"
                        variant="outline"
                        onClick={() => window.location.assign(route('business-unit.index'))}
                    >
                        Batal
                    </Button>
                </div>
            </div>
        </form>
    );
}

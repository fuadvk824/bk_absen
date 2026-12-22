import { useForm } from '@inertiajs/react';
import { route } from 'ziggy-js';
import { toast } from 'sonner';

import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Checkbox } from '@/components/ui/checkbox';
import { DialogFooter } from '@/components/ui/dialog';
import { HolidayFormData, HolidayOfficeOption } from '@/types/kategori/holiday';


interface Props {
    close: () => void;
    offices: HolidayOfficeOption[];
    initialData?: HolidayFormData;
}

export default function Form({ close, offices, initialData }: Props) {
    const isEdit = !!initialData;

    const { data, setData, post, put, processing, errors, reset } = useForm({
        name: initialData?.name ?? '',
        date: initialData?.date ?? '',
        type: initialData?.type ?? ('100' as '50' | '100'),
        is_global: initialData?.is_global ?? true,
        description: initialData?.description ?? '',
        office_ids: initialData?.office_ids ?? ([] as number[]),
    });

    const submit = (e: React.FormEvent) => {
        e.preventDefault();

        const options = {
            forceFormData: true,
            onSuccess: (page: any) => {
                const flash = page.props.flash;

                if (flash?.success) toast.success(flash.success);
                if (flash?.error) toast.error(flash.error);

                close();
                reset();
            },
        };

        if (isEdit) {
            put(route('holiday.update', initialData?.id), options);
        } else {
            post(route('holiday.store'), options);
        }
    };

    const toggleOffice = (id: number, checked: boolean) => {
        setData('office_ids', checked ? [...data.office_ids, id] : data.office_ids.filter((officeId) => officeId !== id));
    };

    const isValid = data.name.trim() !== '' && data.date !== '' && (data.is_global || data.office_ids.length > 0);

    return (
        <form onSubmit={submit} className="mt-4 space-y-4">
            <div className="grid grid-cols-3 items-center gap-3">
                <Label>Nama Hari Libur*</Label>

                <div className="col-span-2">
                    <Input
                        value={data.name}
                        onChange={(e) => setData('name', e.target.value)}
                        placeholder="Contoh: Hari Raya Idul Fitri"
                    />
                    {errors.name && <p className="text-xs text-red-500">{errors.name}</p>}
                </div>
            </div>

            <div className="grid grid-cols-3 items-center gap-3">
                <Label>Tanggal*</Label>

                <div className="col-span-2">
                    <Input type="date" value={data.date} onChange={(e) => setData('date', e.target.value)} />
                    {errors.date && <p className="text-xs text-red-500">{errors.date}</p>}
                </div>
            </div>

            <div className="grid grid-cols-3 items-center gap-3">
                <Label>Tipe Libur*</Label>

                <div className="col-span-2">
                    <select
                        value={data.type}
                        onChange={(e) => setData('type', e.target.value as '50' | '100')}
                        className="h-9 w-full rounded-md border bg-background px-3 text-sm"
                    >
                        <option value="50">50%</option>
                        <option value="100">100%</option>
                    </select>
                    {errors.type && <p className="text-xs text-red-500">{errors.type}</p>}
                </div>
            </div>

            <div className="flex items-center gap-3">
                <Checkbox
                    id="is_global"
                    checked={data.is_global}
                    onCheckedChange={(checked) => {
                        setData({
                            ...data,
                            is_global: checked === true,
                            office_ids: [],
                        });
                    }}
                />
                <Label htmlFor="is_global" className="cursor-pointer">
                    Berlaku untuk semua kantor (Global)
                </Label>
            </div>

            {!data.is_global && (
                <div className="space-y-2 rounded-lg border p-3">
                    <Label>Pilih Kantor*</Label>

                    <div className="grid max-h-40 grid-cols-2 gap-3 overflow-y-auto">
                        {offices.map((office) => (
                            <div key={office.id} className="flex items-center gap-2">
                                <Checkbox
                                    id={`office-${office.id}`}
                                    checked={data.office_ids.includes(office.id)}
                                    onCheckedChange={(checked) => toggleOffice(office.id, checked === true)}
                                />
                                <Label htmlFor={`office-${office.id}`} className="cursor-pointer text-sm">
                                    {office.name}
                                </Label>
                            </div>
                        ))}
                    </div>

                    {errors.office_ids && <p className="text-xs text-red-500">{errors.office_ids}</p>}
                </div>
            )}

            <div className="grid grid-cols-3 items-start gap-3">
                <Label>Keterangan</Label>

                <div className="col-span-2">
                    <Textarea
                        value={data.description}
                        onChange={(e) => setData('description', e.target.value)}
                        placeholder="Keterangan tambahan..."
                    />
                </div>
            </div>

            <DialogFooter>
                <Button type="button" variant="outline" onClick={close}>
                    Batal
                </Button>

                <Button type="submit" disabled={processing || !isValid}>
                    Simpan
                </Button>
            </DialogFooter>
        </form>
    );
}

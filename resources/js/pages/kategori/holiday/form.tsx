import { useForm } from '@inertiajs/react';
import { route } from 'ziggy-js';
import { toast } from 'sonner';

import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Checkbox } from '@/components/ui/checkbox';

import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';

import { Separator } from '@/components/ui/separator';
import { DialogFooter } from '@/components/ui/dialog';

import { HolidayFormData, HolidayOfficeOption } from '@/types/kategori/holiday';
import { Calendar } from '@/components/ui/calendar';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';

import { CalendarIcon } from 'lucide-react';
import { format, parseISO } from 'date-fns';
import { id } from 'date-fns/locale';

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

                if (flash?.success) {
                    toast.success(flash.success);
                }

                if (flash?.error) {
                    toast.error(flash.error);
                }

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
        <form onSubmit={submit} className="flex min-h-0 flex-1 flex-col overflow-hidden">
            <div className="min-h-0 flex-1 space-y-5 overflow-y-auto px-6 py-5">
                <div className="space-y-4">
                    <div className="space-y-1">
                        <Label htmlFor="name">
                            Nama Hari Libur <span className="text-destructive">*</span>
                        </Label>

                        <Input
                            id="name"
                            name="holiday_name"
                            autoComplete="off"
                            value={data.name}
                            onChange={(e) => setData('name', e.target.value)}
                            placeholder="Contoh: Hari Raya Idul Fitri"
                            aria-invalid={!!errors.name}
                        />

                        {errors.name && <p className="text-xs text-destructive">{errors.name}</p>}
                    </div>

                    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                        <div className="space-y-1">
                            <Label>
                                Tanggal <span className="text-destructive">*</span>
                            </Label>

                            <Popover>
                                <PopoverTrigger asChild>
                                    <Button
                                        type="button"
                                        variant="outline"
                                        className="w-full justify-start text-left font-normal"
                                        aria-invalid={!!errors.date}
                                    >
                                        <CalendarIcon className="mr-2 h-4 w-4" />

                                        {data.date ? (
                                            format(parseISO(data.date), 'dd MMMM yyyy', {
                                                locale: id,
                                            })
                                        ) : (
                                            <span className="text-muted-foreground">Pilih tanggal</span>
                                        )}
                                    </Button>
                                </PopoverTrigger>

                                <PopoverContent className="w-auto p-0" align="start">
                                    <Calendar
                                        mode="single"
                                        selected={data.date ? parseISO(data.date) : undefined}
                                        onSelect={(date) => {
                                            if (date) {
                                                setData('date', format(date, 'yyyy-MM-dd'));
                                            }
                                        }}
                                        locale={id}
                                        initialFocus
                                    />
                                </PopoverContent>
                            </Popover>

                            {errors.date && <p className="text-xs text-destructive">{errors.date}</p>}
                        </div>

                        <div className="space-y-1">
                            <Label>
                                Tipe Libur <span className="text-destructive">*</span>
                            </Label>

                            <Select value={data.type} onValueChange={(value) => setData('type', value as '50' | '100')}>
                                <SelectTrigger className="w-full">
                                    <SelectValue placeholder="Pilih tipe libur" />
                                </SelectTrigger>

                                <SelectContent>
                                    <SelectItem value="50">50%</SelectItem>

                                    <SelectItem value="100">100%</SelectItem>
                                </SelectContent>
                            </Select>

                            {errors.type && <p className="text-xs text-destructive">{errors.type}</p>}
                        </div>
                    </div>

                    <div className="space-y-1">
                        <Label htmlFor="description">Keterangan</Label>

                        <Textarea
                            id="description"
                            value={data.description}
                            onChange={(e) => setData('description', e.target.value)}
                            placeholder="Tambahkan keterangan jika diperlukan..."
                            rows={3}
                            className="resize-none"
                        />
                    </div>
                </div>

                <Separator />

                <div className="space-y-3">
                    <div className="space-y-1">
                        <Label>Cakupan Hari Libur</Label>

                        <p className="text-xs text-muted-foreground">Tentukan kantor yang mendapatkan hari libur ini.</p>
                    </div>

                    <div className="space-y-3 rounded-lg border p-4">
                        <div className="grid grid-cols-[16px_1fr] items-start gap-3">
                            <Checkbox
                                id="is_global"
                                checked={data.is_global}
                                className="my-2 self-start"
                                onCheckedChange={(checked) => {
                                    setData({
                                        ...data,
                                        is_global: checked === true,
                                        office_ids: [],
                                    });
                                }}
                            />

                            <div className="space-y-1">
                                <Label htmlFor="is_global" className="cursor-pointer text-xs leading-4 font-medium">
                                    Semua Kantor (Global)
                                </Label>

                                <p className="text-xs leading-4 text-muted-foreground">
                                    Hari libur berlaku untuk seluruh kantor.
                                </p>
                            </div>
                        </div>

                        {!data.is_global && (
                            <>
                                <Separator />

                                <div className="space-y-3">
                                    <div className="flex items-center justify-between">
                                        <Label>
                                            Pilih Kantor
                                            <span className="text-destructive"> *</span>
                                        </Label>

                                        <span className="text-xs text-muted-foreground">
                                            {data.office_ids.length} dipilih
                                        </span>
                                    </div>

                                    <div className="grid max-h-44 grid-cols-1 gap-3 overflow-y-auto sm:grid-cols-2">
                                        {offices.map((office) => (
                                            <div key={office.id} className="flex items-center gap-2">
                                                <Checkbox
                                                    id={`office-${office.id}`}
                                                    checked={data.office_ids.includes(office.id)}
                                                    onCheckedChange={(checked) => toggleOffice(office.id, checked === true)}
                                                />

                                                <Label
                                                    htmlFor={`office-${office.id}`}
                                                    className="cursor-pointer text-xs font-normal"
                                                >
                                                    {office.name}
                                                </Label>
                                            </div>
                                        ))}
                                    </div>

                                    {offices.length === 0 && (
                                        <p className="text-sm text-muted-foreground">Belum ada data kantor tersedia.</p>
                                    )}

                                    {errors.office_ids && <p className="text-xs text-destructive">{errors.office_ids}</p>}
                                </div>
                            </>
                        )}
                    </div>
                </div>
            </div>

            <DialogFooter className="shrink-0 gap-2 border-t px-6 py-4">
                <Button type="button" variant="outline" onClick={close} disabled={processing}>
                    Batal
                </Button>

                <Button type="submit" disabled={processing || !isValid}>
                    {processing ? 'Menyimpan...' : 'Simpan'}
                </Button>
            </DialogFooter>
        </form>
    );
}

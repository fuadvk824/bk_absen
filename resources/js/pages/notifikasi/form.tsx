import { useState, type FormEvent } from 'react';
import { router, useForm } from '@inertiajs/react';
import { route } from 'ziggy-js';
import { toast } from 'sonner';

import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';

import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';

import { Command, CommandEmpty, CommandGroup, CommandInput, CommandItem, CommandList } from '@/components/ui/command';

import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';

import { Check, ChevronsUpDown, X } from 'lucide-react';

import { DialogFooter } from '@/components/ui/dialog';

import type {
    NotificationCategory,
    NotificationPriority,
    NotificationTargetType,
    NotificationEmployeeOption,
    NotificationOfficeOption,
} from '@/types/type-table/notification';
import { Badge } from '@/components/ui/badge';

interface Props {
    close: () => void;
    offices?: NotificationOfficeOption[];
    employees?: NotificationEmployeeOption[];
}

interface NotificationFormData {
    title: string;
    message: string;
    category: NotificationCategory;
    priority: NotificationPriority;
    target_type: NotificationTargetType;
    target_data: {
        office_ids: number[];
        employee_ids: number[];
    };
}

const categoryOptions: {
    value: NotificationCategory;
    label: string;
}[] = [
    { value: 'leave', label: 'Cuti' },
    { value: 'overtime', label: 'Lembur' },
    { value: 'offday', label: 'Libur' },
    { value: 'sp', label: 'SP' },
    { value: 'payroll', label: 'Payroll' },
    { value: 'announcement', label: 'Announcement' },
];

export default function Form({ close, offices, employees }: Props) {
    const [loadingOptions, setLoadingOptions] = useState(false);

    const { data, setData, post, processing, errors, reset } = useForm<NotificationFormData>({
        title: '',
        message: '',
        category: 'announcement',
        priority: 'normal',
        target_type: 'all',
        target_data: {
            office_ids: [],
            employee_ids: [],
        },
    });

    const [officeOpen, setOfficeOpen] = useState(false);
    const [employeeOpen, setEmployeeOpen] = useState(false);

    const handleToast = (page: any) => {
        const flash = page.props.flash as {
            success?: string;
            error?: string;
        };

        if (flash?.success) toast.success(flash.success);
        if (flash?.error) toast.error(flash.error);
    };

    const loadOptions = (targetType: NotificationTargetType) => {
        if (loadingOptions) return;

        if (targetType === 'office' && offices !== undefined) return;
        if (targetType === 'employee' && employees !== undefined) return;
        if (targetType === 'all') return;

        const prop = targetType === 'office' ? 'offices' : 'employees';

        router.reload({
            only: [prop],

            onStart: () => setLoadingOptions(true),

            onError: () => {
                toast.error('Gagal memuat data pilihan penerima.');
            },

            onFinish: () => setLoadingOptions(false),
        });
    };

    const submit = (e: FormEvent) => {
        e.preventDefault();

        post(route('notification-campaign.store'), {
            preserveScroll: true,

            onSuccess: (page) => {
                handleToast(page);
                close();
                reset();
            },

            onError: (validationErrors) => {
                const firstError = Object.values(validationErrors)[0];

                toast.error(firstError || 'Terjadi kesalahan saat mengirim notifikasi.');

                console.error('Notification validation errors:', validationErrors);
            },
        });
    };

    const updateTargetType = (value: NotificationTargetType) => {
        setData('target_type', value);

        setData('target_data', {
            office_ids: [],
            employee_ids: [],
        });

        loadOptions(value);
    };

    const toggleOffice = (officeId: number) => {
        const current = data.target_data.office_ids;

        const updated = current.includes(officeId) ? current.filter((id) => id !== officeId) : [...current, officeId];

        setData('target_data', {
            ...data.target_data,
            office_ids: updated,
        });
    };

    const toggleEmployee = (employeeId: number) => {
        const current = data.target_data.employee_ids;

        const updated = current.includes(employeeId) ? current.filter((id) => id !== employeeId) : [...current, employeeId];

        setData('target_data', {
            ...data.target_data,
            employee_ids: updated,
        });
    };

    const isValid =
        data.title.trim() !== '' &&
        data.message.trim() !== '' &&
        (data.target_type === 'all' ||
            (data.target_type === 'office' && data.target_data.office_ids.length > 0 && offices !== undefined) ||
            (data.target_type === 'employee' && data.target_data.employee_ids.length > 0 && employees !== undefined));

    return (
        <form onSubmit={submit} className="mt-4 space-y-5">
            <div className="space-y-1">
                <Label htmlFor="title">Judul Notifikasi</Label>

                <Input
                    id="title"
                    value={data.title}
                    onChange={(e) => setData('title', e.target.value)}
                    placeholder="Masukkan judul notifikasi"
                    maxLength={255}
                />

                {errors.title && <p className="text-sm text-destructive">{errors.title}</p>}
            </div>

            <div className="space-y-1">
                <Label htmlFor="message">Pesan Notifikasi</Label>

                <Textarea
                    id="message"
                    value={data.message}
                    onChange={(e) => setData('message', e.target.value)}
                    placeholder="Tulis pesan notifikasi..."
                    rows={4}
                />

                {errors.message && <p className="text-sm text-destructive">{errors.message}</p>}
            </div>

            <div className="grid grid-cols-2 gap-4">
                <div className="min-w-0 space-y-1">
                    <Label>Kategori</Label>

                    <Select
                        value={data.category}
                        onValueChange={(value) => setData('category', value as NotificationCategory)}
                    >
                        <SelectTrigger className="w-full">
                            <SelectValue placeholder="Pilih kategori" />
                        </SelectTrigger>

                        <SelectContent>
                            {categoryOptions.map((category) => (
                                <SelectItem key={category.value} value={category.value}>
                                    {category.label}
                                </SelectItem>
                            ))}
                        </SelectContent>
                    </Select>

                    {errors.category && <p className="text-xs text-destructive">{errors.category}</p>}
                </div>

                <div className="min-w-0 space-y-1">
                    <Label>Prioritas</Label>

                    <Select
                        value={data.priority}
                        onValueChange={(value) => setData('priority', value as NotificationPriority)}
                    >
                        <SelectTrigger className="w-full">
                            <SelectValue placeholder="Pilih prioritas" />
                        </SelectTrigger>

                        <SelectContent>
                            <SelectItem value="low">Rendah</SelectItem>
                            <SelectItem value="normal">Normal</SelectItem>
                            <SelectItem value="high">Tinggi</SelectItem>
                            <SelectItem value="urgent">Mendesak</SelectItem>
                        </SelectContent>
                    </Select>

                    {errors.priority && <p className="text-xs text-destructive">{errors.priority}</p>}
                </div>
            </div>

            <div className="space-y-1">
                <Label>Target Penerima</Label>

                <Select
                    value={data.target_type}
                    onValueChange={(value) => updateTargetType(value as NotificationTargetType)}
                    disabled={loadingOptions}
                >
                    <SelectTrigger className="w-full">
                        <SelectValue placeholder="Pilih target penerima" />
                    </SelectTrigger>

                    <SelectContent>
                        <SelectItem value="all">Semua Karyawan</SelectItem>

                        <SelectItem value="office">Berdasarkan Kantor</SelectItem>

                        <SelectItem value="employee">Karyawan Tertentu</SelectItem>
                    </SelectContent>
                </Select>

                {errors.target_type && <p className="text-sm text-destructive">{errors.target_type}</p>}
            </div>

            {data.target_type === 'office' && (
                <div className="space-y-3">
                    <div>
                        <Label>Pilih Kantor</Label>
                        <p className="text-xs text-muted-foreground">Cari dan pilih satu atau lebih kantor.</p>
                    </div>

                    <Popover open={officeOpen} onOpenChange={setOfficeOpen}>
                        <PopoverTrigger asChild>
                            <Button
                                type="button"
                                variant="outline"
                                role="combobox"
                                aria-expanded={officeOpen}
                                disabled={loadingOptions || !offices?.length}
                                className="w-full justify-between font-normal"
                            >
                                <span className="truncate">
                                    {data.target_data.office_ids.length > 0
                                        ? `${data.target_data.office_ids.length} kantor dipilih`
                                        : 'Cari dan pilih kantor...'}
                                </span>

                                <ChevronsUpDown className="ml-2 size-4 shrink-0 opacity-50" />
                            </Button>
                        </PopoverTrigger>

                        <PopoverContent className="w-(--radix-popover-trigger-width) p-0" align="start">
                            <Command>
                                <CommandInput placeholder="Cari nama kantor..." />

                                <CommandList>
                                    <CommandEmpty>Kantor tidak ditemukan.</CommandEmpty>

                                    <CommandGroup>
                                        {offices?.map((office) => {
                                            const selected = data.target_data.office_ids.includes(office.id);

                                            return (
                                                <CommandItem
                                                    key={office.id}
                                                    value={office.name}
                                                    onSelect={() => toggleOffice(office.id)}
                                                    className="cursor-pointer"
                                                >
                                                    <Check
                                                        className={
                                                            selected ? 'mr-2 size-4 opacity-100' : 'mr-2 size-4 opacity-0'
                                                        }
                                                    />

                                                    {office.name}
                                                </CommandItem>
                                            );
                                        })}
                                    </CommandGroup>
                                </CommandList>
                            </Command>
                        </PopoverContent>
                    </Popover>

                    {loadingOptions && <p className="text-xs text-muted-foreground">Memuat data kantor...</p>}

                    {data.target_data.office_ids.length > 0 && (
                        <p className="text-xs text-muted-foreground">
                            {data.target_data.office_ids.length} kantor telah dipilih.
                        </p>
                    )}

                    {errors['target_data.office_ids'] && (
                        <p className="text-sm text-destructive">{errors['target_data.office_ids']}</p>
                    )}
                </div>
            )}
            {data.target_data.office_ids.length > 0 && (
                <div className="space-y-1">
                    <div className="flex items-center justify-between">
                        <Label className="text-xs text-muted-foreground">Kantor Terpilih</Label>

                        <Button
                            type="button"
                            variant="ghost"
                            size="sm"
                            className="h-7 text-xs text-destructive"
                            onClick={() =>
                                setData('target_data', {
                                    ...data.target_data,
                                    office_ids: [],
                                })
                            }
                        >
                            Hapus Semua
                        </Button>
                    </div>

                    <div className="flex flex-wrap gap-2">
                        {offices
                            ?.filter((office) => data.target_data.office_ids.includes(office.id))
                            .map((office) => (
                                <Badge key={office.id} variant="secondary" className="gap-1 py-1 pl-2">
                                    {office.name}

                                    <button
                                        type="button"
                                        onClick={() => toggleOffice(office.id)}
                                        className="ml-1 rounded-full hover:text-destructive"
                                        aria-label={`Hapus ${office.name}`}
                                    >
                                        <X className="size-3" />
                                    </button>
                                </Badge>
                            ))}
                    </div>
                </div>
            )}

            {data.target_type === 'employee' && (
                <div className="space-y-3">
                    <div>
                        <Label>Pilih Karyawan</Label>
                        <p className="text-xs text-muted-foreground">
                            Cari berdasarkan nama, NIK/kode karyawan, status, atau kantor.
                        </p>
                    </div>

                    <Popover open={employeeOpen} onOpenChange={setEmployeeOpen}>
                        <PopoverTrigger asChild>
                            <Button
                                type="button"
                                variant="outline"
                                role="combobox"
                                aria-expanded={employeeOpen}
                                disabled={loadingOptions || !employees?.length}
                                className="w-full justify-between font-normal"
                            >
                                <span className="truncate">
                                    {data.target_data.employee_ids.length > 0
                                        ? `${data.target_data.employee_ids.length} karyawan dipilih`
                                        : 'Cari dan pilih karyawan...'}
                                </span>

                                <ChevronsUpDown className="ml-2 size-4 shrink-0 opacity-50" />
                            </Button>
                        </PopoverTrigger>

                        <PopoverContent className="w-(--radix-popover-trigger-width) p-0" align="start">
                            <Command>
                                <CommandInput placeholder="Cari nama atau kode karyawan..." />

                                <CommandList className="max-h-64">
                                    <CommandEmpty>Karyawan tidak ditemukan.</CommandEmpty>

                                    <CommandGroup>
                                        {employees?.map((employee) => {
                                            const selected = data.target_data.employee_ids.includes(employee.id);

                                            return (
                                                <CommandItem
                                                    key={employee.id}
                                                    value={`${employee.name} ${employee.employee_code} ${employee.status} ${employee.office_name ?? ''} ${employee.id}`}
                                                    onSelect={() => toggleEmployee(employee.id)}
                                                    className="cursor-pointer"
                                                >
                                                    <Check
                                                        className={
                                                            selected ? 'mr-2 size-4 opacity-100' : 'mr-2 size-4 opacity-0'
                                                        }
                                                    />

                                                    <div className="min-w-0 flex-1">
                                                        <p className="truncate font-medium">{employee.name}</p>

                                                        <p className="truncate text-xs text-muted-foreground">
                                                            {employee.employee_code}
                                                            {' · '}
                                                            {employee.status}
                                                            {' · '}
                                                            {employee.office_name ?? 'Tanpa kantor'}
                                                        </p>
                                                    </div>
                                                </CommandItem>
                                            );
                                        })}
                                    </CommandGroup>
                                </CommandList>
                            </Command>
                        </PopoverContent>
                    </Popover>

                    {loadingOptions && <p className="text-xs text-muted-foreground">Memuat data karyawan...</p>}

                    {data.target_data.employee_ids.length > 0 && (
                        <p className="text-xs text-muted-foreground">
                            {data.target_data.employee_ids.length} karyawan telah dipilih.
                        </p>
                    )}

                    {errors['target_data.employee_ids'] && (
                        <p className="text-sm text-destructive">{errors['target_data.employee_ids']}</p>
                    )}
                </div>
            )}

            {data.target_data.employee_ids.length > 0 && (
                <div className="space-y-1">
                    <div className="flex items-center justify-between">
                        <Label className="text-xs text-muted-foreground">Karyawan Terpilih</Label>

                        <Button
                            type="button"
                            variant="ghost"
                            size="sm"
                            className="h-7 text-xs text-destructive"
                            onClick={() =>
                                setData('target_data', {
                                    ...data.target_data,
                                    employee_ids: [],
                                })
                            }
                        >
                            Hapus Semua
                        </Button>
                    </div>

                    <div className="flex flex-wrap gap-2">
                        {employees
                            ?.filter((employee) => data.target_data.employee_ids.includes(employee.id))
                            .map((employee) => (
                                <Badge key={employee.id} variant="secondary" className="gap-1 py-1 pl-2">
                                    {employee.name}

                                    <button
                                        type="button"
                                        onClick={() => toggleEmployee(employee.id)}
                                        className="ml-1 rounded-full hover:text-destructive"
                                        aria-label={`Hapus ${employee.name}`}
                                    >
                                        <X className="size-3" />
                                    </button>
                                </Badge>
                            ))}
                    </div>
                </div>
            )}

            {data.target_type === 'all' && (
                <div className="rounded-md border bg-muted/50 p-3">
                    <p className="text-sm text-muted-foreground">
                        Notifikasi akan dikirim kepada seluruh karyawan berstatus magang dan kontrak yang memiliki akun
                        login.
                    </p>
                </div>
            )}

            <DialogFooter>
                <Button type="button" variant="outline" onClick={close} disabled={processing}>
                    Batal
                </Button>

                <Button type="submit" disabled={processing || loadingOptions || !isValid}>
                    {processing ? 'Mengirim...' : 'Kirim Notifikasi'}
                </Button>
            </DialogFooter>
        </form>
    );
}

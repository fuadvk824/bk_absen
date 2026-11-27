import { useState, type FormEvent } from 'react';
import { router, useForm } from '@inertiajs/react';

import { route } from 'ziggy-js';
import { toast } from 'sonner';

import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { DialogFooter } from '@/components/ui/dialog';

import type {
    NotificationCategory,
    NotificationPriority,
    NotificationTargetType,
    NotificationEmployeeOption,
    NotificationOfficeOption,
} from '@/types/type-table/notification';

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

            onStart: () => {
                setLoadingOptions(true);
            },

            onError: () => {
                toast.error('Gagal memuat data pilihan penerima.');
            },

            onFinish: () => {
                setLoadingOptions(false);
            },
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

            onError: (errors) => {
                const firstError = Object.values(errors)[0];

                toast.error(firstError || 'Terjadi kesalahan saat mengirim notifikasi.');

                console.error('Notification validation errors:', errors);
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
        <form onSubmit={submit} className="mt-4 space-y-4">
            <div className="grid grid-cols-3 items-start gap-3">
                <div className="flex flex-col gap-1">
                    <Label>Judul</Label>
                    <Label className="text-xs text-muted-foreground">(notifikasi)</Label>
                </div>

                <div className="col-span-2 space-y-1">
                    <Input
                        value={data.title}
                        onChange={(e) => setData('title', e.target.value)}
                        placeholder="Masukkan judul notifikasi"
                        maxLength={255}
                    />

                    {errors.title && <p className="text-sm text-red-500">{errors.title}</p>}
                </div>
            </div>

            <div className="grid grid-cols-3 items-start gap-3">
                <div className="flex flex-col gap-1">
                    <Label>Pesan</Label>
                    <Label className="text-xs text-muted-foreground">(isi notifikasi)</Label>
                </div>

                <div className="col-span-2 space-y-1">
                    <Textarea
                        value={data.message}
                        onChange={(e) => setData('message', e.target.value)}
                        placeholder="Tulis pesan notifikasi..."
                        rows={4}
                    />

                    {errors.message && <p className="text-sm text-red-500">{errors.message}</p>}
                </div>
            </div>

            <div className="grid grid-cols-3 items-center gap-3">
                <Label>Kategori</Label>

                <div className="col-span-2">
                    <select
                        value={data.category}
                        onChange={(e) => setData('category', e.target.value as NotificationCategory)}
                        className="h-9 w-full rounded-md border bg-background px-3 text-sm"
                    >
                        <option value="announcement">Pengumuman</option>
                        <option value="warning">Peringatan</option>
                        <option value="system">Sistem</option>
                        <option value="reminder">Pengingat</option>
                    </select>

                    {errors.category && <p className="text-sm text-red-500">{errors.category}</p>}
                </div>
            </div>

            <div className="grid grid-cols-3 items-center gap-3">
                <Label>Prioritas</Label>

                <div className="col-span-2">
                    <select
                        value={data.priority}
                        onChange={(e) => setData('priority', e.target.value as NotificationPriority)}
                        className="h-9 w-full rounded-md border bg-background px-3 text-sm"
                    >
                        <option value="low">Rendah</option>
                        <option value="normal">Normal</option>
                        <option value="high">Tinggi</option>
                        <option value="urgent">Mendesak</option>
                    </select>

                    {errors.priority && <p className="text-sm text-red-500">{errors.priority}</p>}
                </div>
            </div>

            <div className="grid grid-cols-3 items-center gap-3">
                <Label>Target Penerima</Label>

                <div className="col-span-2">
                    <select
                        value={data.target_type}
                        onChange={(e) => updateTargetType(e.target.value as NotificationTargetType)}
                        disabled={loadingOptions}
                        className="h-9 w-full rounded-md border bg-background px-3 text-sm"
                    >
                        <option value="all">Semua Karyawan</option>
                        <option value="office">Berdasarkan Kantor</option>
                        <option value="employee">Karyawan Tertentu</option>
                    </select>

                    {errors.target_type && <p className="text-sm text-red-500">{errors.target_type}</p>}
                </div>
            </div>

            {data.target_type === 'office' && (
                <div className="grid grid-cols-3 items-start gap-3">
                    <div>
                        <Label>Pilih Kantor</Label>
                        <p className="text-xs text-muted-foreground">(bisa lebih dari satu)</p>
                    </div>

                    <div className="col-span-2 max-h-40 space-y-2 overflow-y-auto rounded-md border p-3">
                        {loadingOptions ? (
                            <p className="text-sm text-muted-foreground">Memuat data kantor...</p>
                        ) : offices === undefined ? (
                            <p className="text-sm text-muted-foreground">Data kantor belum tersedia.</p>
                        ) : offices.length === 0 ? (
                            <p className="text-sm text-muted-foreground">Belum ada data kantor.</p>
                        ) : (
                            offices.map((office) => (
                                <label key={office.id} className="flex cursor-pointer items-center gap-2 text-sm">
                                    <input
                                        type="checkbox"
                                        checked={data.target_data.office_ids.includes(office.id)}
                                        onChange={() => toggleOffice(office.id)}
                                        className="h-4 w-4"
                                    />
                                    {office.name}
                                </label>
                            ))
                        )}

                        {errors['target_data.office_ids'] && (
                            <p className="text-sm text-red-500">{errors['target_data.office_ids']}</p>
                        )}
                    </div>
                </div>
            )}

            {data.target_type === 'employee' && (
                <div className="grid grid-cols-3 items-start gap-3">
                    <div>
                        <Label>Pilih Karyawan</Label>
                        <p className="text-xs text-muted-foreground">(magang dan kontrak)</p>
                    </div>

                    <div className="col-span-2 max-h-48 space-y-2 overflow-y-auto rounded-md border p-3">
                        {loadingOptions ? (
                            <p className="text-sm text-muted-foreground">Memuat data karyawan...</p>
                        ) : employees === undefined ? (
                            <p className="text-sm text-muted-foreground">Data karyawan belum tersedia.</p>
                        ) : employees.length === 0 ? (
                            <p className="text-sm text-muted-foreground">Belum ada karyawan yang memenuhi syarat.</p>
                        ) : (
                            employees.map((employee) => (
                                <label key={employee.id} className="flex cursor-pointer items-start gap-2 text-sm">
                                    <input
                                        type="checkbox"
                                        checked={data.target_data.employee_ids.includes(employee.id)}
                                        onChange={() => toggleEmployee(employee.id)}
                                        className="mt-0.5 h-4 w-4"
                                    />

                                    <span>
                                        <span className="block font-medium">{employee.name}</span>

                                        <span className="block text-xs text-muted-foreground">
                                            {employee.employee_code}
                                            {' · '}
                                            {employee.status}
                                            {' · '}
                                            {employee.office_name ?? 'Tanpa kantor'}
                                        </span>
                                    </span>
                                </label>
                            ))
                        )}

                        {errors['target_data.employee_ids'] && (
                            <p className="text-sm text-red-500">{errors['target_data.employee_ids']}</p>
                        )}
                    </div>
                </div>
            )}

            {data.target_type === 'all' && (
                <div className="rounded-md bg-muted p-3 text-xs text-muted-foreground">
                    Notifikasi akan dikirim kepada seluruh karyawan berstatus magang dan kontrak yang memiliki akun login.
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

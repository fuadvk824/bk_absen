import { Head, Link, useForm } from '@inertiajs/react';
import { route } from 'ziggy-js';
import { useMemo, useState } from 'react';
import { format, differenceInCalendarDays, parseISO } from 'date-fns';
import { ArrowLeft, CalendarDays, FileUp, UserRound, FileText, CalendarRange } from 'lucide-react';

import AppLayout from '@/layouts/app-layout';

import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Label } from '@/components/ui/label';
import { Separator } from '@/components/ui/separator';
import { Badge } from '@/components/ui/badge';

import { Check, ChevronsUpDown } from 'lucide-react';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { Command, CommandEmpty, CommandGroup, CommandInput, CommandItem, CommandList } from '@/components/ui/command';
import { cn } from '@/lib/utils';
import { toast } from 'sonner';

interface LeaveBalanceOption {
    id: number;
    leave_category_id: number;
    year: number;
    total_quota: number;
    used_days: number;
    remaining_days: number;
    leave_category: {
        id: number;
        leave_name: string;
    } | null;
}

interface EmployeeOption {
    id: number;
    name: string;
    leave_balances: LeaveBalanceOption[];
}

interface Props {
    currentYear: number;
    employees: EmployeeOption[];
}

export default function CreateLeave({ currentYear, employees }: Props) {
    const [employeeSearch, setEmployeeSearch] = useState('');
    const [employeeOpen, setEmployeeOpen] = useState(false);

    const { data, setData, post, processing, errors } = useForm({
        employee_id: '',
        leave_categories_id: '',
        submit: format(new Date(), 'yyyy-MM-dd'),
        start_date: '',
        end_date: '',
        reason: '',
        file: null as File | null,
    });

    const filteredEmployees = useMemo(() => {
        return employees.filter((employee) => employee.name.toLowerCase().includes(employeeSearch.toLowerCase()));
    }, [employees, employeeSearch]);

    const totalDays =
        data.start_date && data.end_date
            ? differenceInCalendarDays(parseISO(data.end_date), parseISO(data.start_date)) + 1
            : 0;

    const selectedEmployee = useMemo(() => {
        return employees.find((employee) => String(employee.id) === data.employee_id);
    }, [employees, data.employee_id]);

    const availableLeaveCategories = useMemo(() => {
        if (!selectedEmployee) return [];

        return selectedEmployee.leave_balances
            .filter((balance) => balance.remaining_days > 0)
            .map((balance) => ({
                id: balance.leave_category_id,
                leave_name: balance.leave_category?.leave_name ?? '',
                total_quota: balance.total_quota,
                used_days: balance.used_days,
                remaining_days: balance.remaining_days,
                year: balance.year,
            }))
            .filter((category) => category.leave_name !== '');
    }, [selectedEmployee]);
    const handleSubmit = (e: React.FormEvent) => {
        e.preventDefault();

        post(route('leavesubmit.store'), {
            forceFormData: true,
            onSuccess: () => {
                toast.success('Pengajuan cuti berhasil ditambahkan.');
            },
        });
    };
    return (
        <AppLayout
            breadcrumbs={[
                {
                    title: 'Pengajuan Cuti',
                    href: route('leavesubmit.index'),
                },
                {
                    title: 'Buat Pengajuan',
                    href: route('leavesubmit.create'),
                },
            ]}
        >
            <Head title={`Pengajuan Cuti Tahun ${currentYear}`} />

            <div className="flex flex-col gap-6 p-4 md:p-6">
                <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                    <div className="space-y-1">
                        <h1 className="text-xl font-semibold tracking-tight">Buat Pengajuan Cuti {currentYear}</h1>
                        <p className="text-sm text-muted-foreground">
                            Lengkapi informasi karyawan dan periode pengajuan cuti.
                        </p>
                    </div>

                    <Button variant="outline" asChild>
                        <Link href={route('leavesubmit.index')}>
                            <ArrowLeft className="mr-2 h-4 w-4" />
                            Kembali
                        </Link>
                    </Button>
                </div>

                <form onSubmit={handleSubmit} className="space-y-6">
                    <Card>
                        <CardHeader>
                            <div className="flex items-center gap-2">
                                <UserRound className="h-5 w-5 text-muted-foreground" />
                                <CardTitle className="text-base">Informasi Pengajuan</CardTitle>
                            </div>
                            <CardDescription>Tentukan karyawan dan jenis cuti yang akan diajukan.</CardDescription>
                        </CardHeader>

                        <CardContent>
                            <div className="grid gap-5 md:grid-cols-2">
                                <div className="space-y-1">
                                    <Label>Karyawan</Label>

                                    <Popover
                                        open={employeeOpen}
                                        onOpenChange={(open) => {
                                            setEmployeeOpen(open);

                                            if (!open) {
                                                setEmployeeSearch('');
                                            }
                                        }}
                                    >
                                        <PopoverTrigger asChild>
                                            <Button
                                                type="button"
                                                variant="outline"
                                                role="combobox"
                                                aria-expanded={employeeOpen}
                                                className={cn(
                                                    'w-full justify-between font-normal',
                                                    !data.employee_id && 'text-muted-foreground',
                                                )}
                                            >
                                                {data.employee_id
                                                    ? employees.find((employee) => String(employee.id) === data.employee_id)
                                                          ?.name
                                                    : 'Pilih karyawan...'}

                                                <ChevronsUpDown className="ml-2 h-4 w-4 shrink-0 opacity-50" />
                                            </Button>
                                        </PopoverTrigger>

                                        <PopoverContent className="w-[--radix-popover-trigger-width] p-0" align="start">
                                            <Command shouldFilter={false}>
                                                <CommandInput
                                                    placeholder="Cari nama karyawan..."
                                                    value={employeeSearch}
                                                    onValueChange={setEmployeeSearch}
                                                />

                                                <CommandList>
                                                    <CommandEmpty>Karyawan tidak ditemukan.</CommandEmpty>

                                                    <CommandGroup>
                                                        {filteredEmployees.map((employee) => (
                                                            <CommandItem
                                                                key={employee.id}
                                                                value={String(employee.id)}
                                                                onSelect={() => {
                                                                    setData((previous) => ({
                                                                        ...previous,
                                                                        employee_id: String(employee.id),
                                                                        leave_categories_id: '',
                                                                    }));

                                                                    setEmployeeOpen(false);
                                                                    setEmployeeSearch('');
                                                                }}
                                                            >
                                                                <Check
                                                                    className={cn(
                                                                        'mr-2 h-4 w-4',
                                                                        data.employee_id === String(employee.id)
                                                                            ? 'opacity-100'
                                                                            : 'opacity-0',
                                                                    )}
                                                                />

                                                                {employee.name}
                                                            </CommandItem>
                                                        ))}
                                                    </CommandGroup>
                                                </CommandList>
                                            </Command>
                                        </PopoverContent>
                                    </Popover>

                                    {errors.employee_id && <p className="text-sm text-destructive">{errors.employee_id}</p>}
                                </div>
                                <div className="space-y-1">
                                    <Label>Kategori Cuti</Label>

                                    <Select
                                        value={data.leave_categories_id}
                                        onValueChange={(value) => setData('leave_categories_id', value)}
                                        disabled={!data.employee_id || availableLeaveCategories.length === 0}
                                    >
                                        <SelectTrigger>
                                            <SelectValue
                                                placeholder={
                                                    !data.employee_id
                                                        ? 'Pilih karyawan terlebih dahulu'
                                                        : availableLeaveCategories.length === 0
                                                          ? 'Tidak ada jatah cuti tersedia'
                                                          : 'Pilih kategori cuti'
                                                }
                                            />
                                        </SelectTrigger>

                                        <SelectContent>
                                            {availableLeaveCategories.map((category) => (
                                                <SelectItem key={category.id} value={String(category.id)}>
                                                    <div className="flex gap-1 text-start">
                                                        <span>{category.leave_name}</span>

                                                        <span className="text-xs text-muted-foreground">
                                                            ( Sisa: {category.remaining_days} hari / Total:{' '}
                                                            {category.total_quota} hari )
                                                        </span>
                                                    </div>
                                                </SelectItem>
                                            ))}
                                        </SelectContent>
                                    </Select>

                                    {data.employee_id && availableLeaveCategories.length === 0 && (
                                        <p className="text-xs text-destructive">
                                            Karyawan ini belum memiliki jatah cuti yang tersedia.
                                        </p>
                                    )}

                                    {errors.leave_categories_id && (
                                        <p className="text-sm text-destructive">{errors.leave_categories_id}</p>
                                    )}
                                </div>

                                <div className="space-y-1">
                                    <Label htmlFor="submit">Tanggal Pengajuan</Label>
                                    <div className="relative">
                                        <CalendarDays className="absolute top-2.5 left-3 h-4 w-4 text-muted-foreground" />
                                        <Input
                                            id="submit"
                                            type="date"
                                            className="pl-9"
                                            value={data.submit}
                                            onChange={(e) => setData('submit', e.target.value)}
                                        />
                                    </div>
                                    {errors.submit && <p className="text-sm text-destructive">{errors.submit}</p>}
                                </div>
                            </div>
                        </CardContent>
                    </Card>

                    <Card>
                        <CardHeader>
                            <div className="flex items-center gap-2">
                                <CalendarRange className="h-5 w-5 text-muted-foreground" />
                                <CardTitle className="text-base">Periode Cuti</CardTitle>
                            </div>
                            <CardDescription>Tentukan tanggal mulai dan berakhirnya cuti.</CardDescription>
                        </CardHeader>

                        <CardContent className="space-y-5">
                            <div className="grid gap-5 md:grid-cols-2">
                                <div className="space-y-1">
                                    <Label htmlFor="start_date">Tanggal Mulai</Label>
                                    <Input
                                        id="start_date"
                                        type="date"
                                        value={data.start_date}
                                        onChange={(e) => {
                                            const value = e.target.value;
                                            setData('start_date', value);

                                            if (data.end_date && data.end_date < value) {
                                                setData('end_date', '');
                                            }
                                        }}
                                    />
                                    {errors.start_date && <p className="text-sm text-destructive">{errors.start_date}</p>}
                                </div>

                                <div className="space-y-1">
                                    <Label htmlFor="end_date">Tanggal Selesai</Label>
                                    <Input
                                        id="end_date"
                                        type="date"
                                        min={data.start_date || undefined}
                                        value={data.end_date}
                                        onChange={(e) => setData('end_date', e.target.value)}
                                    />
                                    {errors.end_date && <p className="text-sm text-destructive">{errors.end_date}</p>}
                                </div>
                            </div>

                            <Separator />

                            <div className="flex flex-col gap-2 rounded-lg border bg-muted/30 p-4 sm:flex-row sm:items-center sm:justify-between">
                                <div>
                                    <p className="text-sm font-medium">Total Durasi Cuti</p>
                                    <p className="text-xs text-muted-foreground">Dihitung berdasarkan hari kalender.</p>
                                </div>

                                <div className="flex items-center gap-2">
                                    <CalendarDays className="h-5 w-5 text-muted-foreground" />
                                    <span className="text-2xl font-bold tabular-nums">{totalDays}</span>
                                    <Badge variant="secondary">Hari</Badge>
                                </div>
                            </div>
                        </CardContent>
                    </Card>

                    <Card>
                        <CardHeader>
                            <div className="flex items-center gap-2">
                                <FileText className="h-5 w-5 text-muted-foreground" />
                                <CardTitle className="text-base">Keterangan dan Lampiran</CardTitle>
                            </div>
                            <CardDescription>
                                Tambahkan alasan pengajuan dan dokumen pendukung jika diperlukan.
                            </CardDescription>
                        </CardHeader>

                        <CardContent>
                            <div className="grid gap-5 md:grid-cols-2">
                                <div className="space-y-1">
                                    <Label htmlFor="reason">Alasan Cuti</Label>
                                    <Textarea
                                        id="reason"
                                        placeholder="Tuliskan alasan pengajuan cuti..."
                                        className="min-h-32 resize-y"
                                        value={data.reason}
                                        onChange={(e) => setData('reason', e.target.value)}
                                    />
                                    {errors.reason && <p className="text-sm text-destructive">{errors.reason}</p>}
                                </div>

                                <div className="space-y-1">
                                    <Label htmlFor="file">Lampiran Dokumen</Label>

                                    <label
                                        htmlFor="file"
                                        className="flex min-h-32 cursor-pointer flex-col items-center justify-center gap-2 rounded-lg border border-dashed bg-muted/20 p-4 text-center transition-colors hover:bg-muted/50"
                                    >
                                        <FileUp className="h-8 w-8 text-muted-foreground" />
                                        <span className="text-sm font-medium">
                                            {data.file ? data.file.name : 'Pilih dokumen lampiran'}
                                        </span>
                                        <span className="text-xs text-muted-foreground">PDF, JPG, JPEG, PNG</span>
                                        <Input
                                            id="file"
                                            type="file"
                                            accept=".pdf,.jpg,.jpeg,.png"
                                            className="hidden"
                                            onChange={(e) => setData('file', e.target.files?.[0] ?? null)}
                                        />
                                    </label>

                                    {errors.file && <p className="text-sm text-destructive">{errors.file}</p>}
                                </div>
                            </div>
                        </CardContent>
                    </Card>

                    <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
                        <Button type="button" variant="outline" asChild>
                            <Link href={route('leavesubmit.index')}>Batal</Link>
                        </Button>

                        <Button type="submit" disabled={processing}>
                            {processing ? 'Menyimpan...' : 'Simpan Pengajuan'}
                        </Button>
                    </div>
                </form>
            </div>
        </AppLayout>
    );
}

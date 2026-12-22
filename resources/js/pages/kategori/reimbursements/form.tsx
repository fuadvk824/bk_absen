import { useForm } from '@inertiajs/react';
import { route } from 'ziggy-js';
import { toast } from 'sonner';

import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { DialogFooter } from '@/components/ui/dialog';
import { Reimbursement, ReimbursementEmployeeOption } from '@/types/kategori/reimbursement';


interface Props {
    close: () => void;
    employees: ReimbursementEmployeeOption[];
    initialData?: Reimbursement;
}

export default function Form({ close, employees, initialData }: Props) {
    const isEdit = !!initialData;

    const { data, setData, post, put, processing, errors, reset } = useForm({
        employee_id: initialData?.employee_id?.toString() ?? '',
        date: initialData?.date ?? '',
        name: initialData?.name ?? '',
        description: initialData?.description ?? '',
        amount: initialData?.amount ?? '',
        file: null as File | null,
        status: initialData?.status ?? 'pending',
        is_paid: initialData?.is_paid ?? false,
    });

    const submit = (e: React.FormEvent) => {
        e.preventDefault();

        const options = {
            forceFormData: true,
            onSuccess: (page: any) => {
                if (page.props.flash?.success) {
                    toast.success(page.props.flash.success);
                }

                if (page.props.flash?.error) {
                    toast.error(page.props.flash.error);
                }

                close();
                reset();
            },
        };

        if (isEdit) {
            put(route('reimbursement.update', initialData.id), options);
        } else {
            post(route('reimbursement.store'), options);
        }
    };

    const isValid =
        data.employee_id !== '' &&
        data.date !== '' &&
        data.name.trim() !== '' &&
        data.amount !== '' &&
        Number(data.amount) >= 0;

    return (
        <form onSubmit={submit} className="mt-4 space-y-4">
            <div className="grid grid-cols-3 items-center gap-3">
                <Label>Karyawan*</Label>

                <div className="col-span-2">
                    <select
                        value={data.employee_id}
                        onChange={(e) => setData('employee_id', e.target.value)}
                        className="h-9 w-full rounded-md border bg-background px-3 text-sm"
                    >
                        <option value="">Pilih Karyawan</option>

                        {employees.map((employee) => (
                            <option key={employee.id} value={employee.id}>
                                {employee.employee_code} - {employee.name}
                                {employee.office ? ` (${employee.office})` : ''}
                            </option>
                        ))}
                    </select>

                    {errors.employee_id && <p className="text-xs text-red-500">{errors.employee_id}</p>}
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
                <Label>Nama Pengeluaran*</Label>

                <div className="col-span-2">
                    <Input
                        value={data.name}
                        onChange={(e) => setData('name', e.target.value)}
                        placeholder="Contoh: Pembelian obat"
                    />
                    {errors.name && <p className="text-xs text-red-500">{errors.name}</p>}
                </div>
            </div>

            <div className="grid grid-cols-3 items-center gap-3">
                <Label>Nominal*</Label>

                <div className="col-span-2">
                    <Input
                        type="number"
                        min="0"
                        step="0.01"
                        value={data.amount}
                        onChange={(e) => setData('amount', e.target.value)}
                        placeholder="Masukkan nominal"
                    />
                    {errors.amount && <p className="text-xs text-red-500">{errors.amount}</p>}
                </div>
            </div>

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

            <div className="grid grid-cols-3 items-start gap-3">
                <Label>Bukti File</Label>

                <div className="col-span-2 space-y-2">
                    {initialData?.file && (
                        <a
                            href={initialData.file}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="block text-xs text-blue-600 underline"
                        >
                            Lihat file sebelumnya
                        </a>
                    )}

                    <Input
                        type="file"
                        accept=".pdf,.jpg,.jpeg,.png"
                        onChange={(e) => setData('file', e.target.files?.[0] ?? null)}
                    />

                    <p className="text-[11px] text-muted-foreground">PDF, JPG, JPEG, PNG. Maksimal 5 MB.</p>

                    {errors.file && <p className="text-xs text-red-500">{errors.file}</p>}
                </div>
            </div>

            {isEdit && (
                <>
                    <div className="grid grid-cols-3 items-center gap-3">
                        <Label>Status*</Label>

                        <div className="col-span-2">
                            <select
                                value={data.status}
                                onChange={(e) => setData('status', e.target.value as 'pending' | 'approved' | 'rejected')}
                                className="h-9 w-full rounded-md border bg-background px-3 text-sm"
                            >
                                <option value="pending">Pending</option>
                                <option value="approved">Approved</option>
                                <option value="rejected">Rejected</option>
                            </select>
                        </div>
                    </div>

                    <div className="flex items-center gap-2">
                        <input
                            type="checkbox"
                            id="is_paid"
                            checked={data.is_paid}
                            onChange={(e) => setData('is_paid', e.target.checked)}
                            className="h-4 w-4"
                        />

                        <Label htmlFor="is_paid" className="cursor-pointer">
                            Sudah Dibayarkan
                        </Label>
                    </div>
                </>
            )}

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

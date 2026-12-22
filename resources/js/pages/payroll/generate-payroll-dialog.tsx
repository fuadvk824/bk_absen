import { useMemo, useState } from 'react';
import { useForm } from '@inertiajs/react';
import { route } from 'ziggy-js';

import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';

import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog';

interface OfficeOption {
    id: number;
    name: string;
}

interface EmployeeOption {
    id: number;
    employee_code: string;
    name: string;
    office_id: number | null;
}

interface Props {
    open: boolean;
    onOpenChange: (open: boolean) => void;
    offices: OfficeOption[];
    employees: EmployeeOption[];
}

type GenerateScope = 'all' | 'office' | 'employees';

export default function GeneratePayrollDialog({ open, onOpenChange, offices, employees }: Props) {
    const [employeeSearch, setEmployeeSearch] = useState('');

    const form = useForm({
        period_start: '',
        period_end: '',
        scope: 'all' as GenerateScope,
        office_id: '',
        employee_ids: [] as number[],
    });

    const filteredEmployees = useMemo(() => {
        const keyword = employeeSearch.toLowerCase().trim();

        if (!keyword) return employees;

        return employees.filter(
            (employee) =>
                employee.name.toLowerCase().includes(keyword) || employee.employee_code.toLowerCase().includes(keyword),
        );
    }, [employees, employeeSearch]);

    const toggleEmployee = (employeeId: number) => {
        const selected = form.data.employee_ids;

        form.setData(
            'employee_ids',
            selected.includes(employeeId) ? selected.filter((id) => id !== employeeId) : [...selected, employeeId],
        );
    };

    const handleSubmit = (e: React.FormEvent) => {
        e.preventDefault();

        form.post(route('payroll.generate'), {
            preserveScroll: true,
            onSuccess: () => {
                onOpenChange(false);
                form.reset();
                setEmployeeSearch('');
            },
        });
    };

    const handleClose = (value: boolean) => {
        if (!value && form.processing) return;

        onOpenChange(value);

        if (!value) {
            form.reset();
            setEmployeeSearch('');
        }
    };

    return (
        <Dialog open={open} onOpenChange={handleClose}>
            <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-xl">
                <DialogHeader>
                    <DialogTitle>Generate Payroll</DialogTitle>

                    <DialogDescription>Tentukan periode dan karyawan yang akan diproses.</DialogDescription>
                </DialogHeader>

                <form onSubmit={handleSubmit} className="space-y-4">
                    {/* Periode */}
                    <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                        <div className="space-y-1">
                            <Label htmlFor="period_start">Periode Mulai</Label>

                            <Input
                                id="period_start"
                                type="date"
                                value={form.data.period_start}
                                onChange={(e) => form.setData('period_start', e.target.value)}
                                required
                            />

                            {form.errors.period_start && <p className="text-xs text-red-500">{form.errors.period_start}</p>}
                        </div>

                        <div className="space-y-1">
                            <Label htmlFor="period_end">Periode Akhir</Label>

                            <Input
                                id="period_end"
                                type="date"
                                value={form.data.period_end}
                                onChange={(e) => form.setData('period_end', e.target.value)}
                                required
                            />

                            {form.errors.period_end && <p className="text-xs text-red-500">{form.errors.period_end}</p>}
                        </div>
                    </div>

                    {/* Target Generate */}
                    <div className="space-y-2">
                        <Label htmlFor="scope">Generate Untuk</Label>

                        <select
                            id="scope"
                            value={form.data.scope}
                            onChange={(e) => {
                                form.setData('scope', e.target.value as GenerateScope);
                                form.setData('office_id', '');
                                form.setData('employee_ids', []);
                            }}
                            className="h-9 w-full rounded-md border border-input bg-background px-3 text-sm"
                        >
                            <option value="all">Semua Karyawan</option>
                            <option value="office">Per Kantor</option>
                            <option value="employees">Karyawan Tertentu</option>
                        </select>
                    </div>

                    {/* Pilih Office */}
                    {form.data.scope === 'office' && (
                        <div className="space-y-1">
                            <Label htmlFor="office_id">Pilih Kantor</Label>

                            <select
                                id="office_id"
                                value={form.data.office_id}
                                onChange={(e) => form.setData('office_id', e.target.value)}
                                required
                                className="h-9 w-full rounded-md border border-input bg-background px-3 text-sm"
                            >
                                <option value="">Pilih kantor</option>

                                {offices.map((office) => (
                                    <option key={office.id} value={office.id}>
                                        {office.name}
                                    </option>
                                ))}
                            </select>

                            {form.errors.office_id && <p className="text-xs text-red-500">{form.errors.office_id}</p>}
                        </div>
                    )}

                    {/* Pilih Karyawan */}
                    {form.data.scope === 'employees' && (
                        <div className="space-y-2">
                            <div className="flex items-center justify-between">
                                <Label>Pilih Karyawan</Label>

                                <span className="text-xs text-muted-foreground">
                                    {form.data.employee_ids.length} dipilih
                                </span>
                            </div>

                            <Input
                                placeholder="Cari nama atau kode karyawan..."
                                value={employeeSearch}
                                onChange={(e) => setEmployeeSearch(e.target.value)}
                            />

                            <div className="max-h-56 space-y-1 overflow-y-auto rounded-md border p-2">
                                {filteredEmployees.length > 0 ? (
                                    filteredEmployees.map((employee) => (
                                        <label
                                            key={employee.id}
                                            className="flex cursor-pointer items-center gap-2 rounded-md p-2 text-sm hover:bg-muted"
                                        >
                                            <input
                                                type="checkbox"
                                                checked={form.data.employee_ids.includes(employee.id)}
                                                onChange={() => toggleEmployee(employee.id)}
                                                className="h-4 w-4"
                                            />

                                            <div className="min-w-0">
                                                <p className="truncate font-medium">{employee.name}</p>

                                                <p className="text-xs text-muted-foreground">{employee.employee_code}</p>
                                            </div>
                                        </label>
                                    ))
                                ) : (
                                    <p className="p-3 text-center text-xs text-muted-foreground">
                                        Karyawan tidak ditemukan.
                                    </p>
                                )}
                            </div>

                            {form.errors.employee_ids && <p className="text-xs text-red-500">{form.errors.employee_ids}</p>}

                            {form.errors['employee_ids.0'] && (
                                <p className="text-xs text-red-500">{form.errors['employee_ids.0']}</p>
                            )}
                        </div>
                    )}

                    <div className="flex justify-end gap-2 border-t pt-4">
                        <Button
                            type="button"
                            variant="outline"
                            onClick={() => handleClose(false)}
                            disabled={form.processing}
                        >
                            Batal
                        </Button>

                        <Button
                            type="submit"
                            disabled={
                                form.processing ||
                                (form.data.scope === 'office' && !form.data.office_id) ||
                                (form.data.scope === 'employees' && form.data.employee_ids.length === 0)
                            }
                        >
                            {form.processing ? 'Memproses...' : 'Generate Payroll'}
                        </Button>
                    </div>
                </form>
            </DialogContent>
        </Dialog>
    );
}

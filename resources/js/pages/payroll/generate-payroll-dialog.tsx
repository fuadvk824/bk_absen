import { useMemo, useState } from 'react';
import { useForm } from '@inertiajs/react';
import { route } from 'ziggy-js';

import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';

import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Checkbox } from '@/components/ui/checkbox';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { DatePicker } from '@/components/date-picker';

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
                    <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                        <div className="space-y-1">
                            <Label htmlFor="period_start">Periode Mulai</Label>

                            <DatePicker
                                value={form.data.period_start}
                                onChange={(value) => form.setData('period_start', value)}
                                placeholder="Pilih periode mulai"
                            />

                            {form.errors.period_start && <p className="text-xs text-red-500">{form.errors.period_start}</p>}
                        </div>

                        <div className="space-y-1">
                            <Label htmlFor="period_end">Periode Akhir</Label>

                            <DatePicker
                                value={form.data.period_end}
                                onChange={(value) => form.setData('period_end', value)}
                                placeholder="Pilih periode akhir"
                            />

                            {form.errors.period_end && <p className="text-xs text-red-500">{form.errors.period_end}</p>}
                        </div>
                    </div>

                    <div className="space-y-2">
                        <Label htmlFor="scope">Generate Untuk</Label>

                        <Select
                            value={form.data.scope}
                            onValueChange={(value) => {
                                form.setData('scope', value as GenerateScope);
                                form.setData('office_id', '');
                                form.setData('employee_ids', []);
                            }}
                        >
                            <SelectTrigger className="w-full">
                                <SelectValue placeholder="Pilih target generate" />
                            </SelectTrigger>

                            <SelectContent>
                                <SelectItem value="all">Semua Karyawan</SelectItem>
                                <SelectItem value="office">Per Kantor</SelectItem>
                                <SelectItem value="employees">Karyawan Tertentu</SelectItem>
                            </SelectContent>
                        </Select>
                    </div>

                    {form.data.scope === 'office' && (
                        <div className="space-y-1">
                            <Label htmlFor="office_id">Pilih Kantor</Label>

                            <Select value={form.data.office_id} onValueChange={(value) => form.setData('office_id', value)}>
                                <SelectTrigger className="w-full">
                                    <SelectValue placeholder="Pilih kantor" />
                                </SelectTrigger>

                                <SelectContent>
                                    {offices.map((office) => (
                                        <SelectItem key={office.id} value={String(office.id)}>
                                            {office.name}
                                        </SelectItem>
                                    ))}
                                </SelectContent>
                            </Select>

                            {form.errors.office_id && <p className="text-xs text-red-500">{form.errors.office_id}</p>}
                        </div>
                    )}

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
                                            <Checkbox
                                                checked={form.data.employee_ids.includes(employee.id)}
                                                onCheckedChange={() => toggleEmployee(employee.id)}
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

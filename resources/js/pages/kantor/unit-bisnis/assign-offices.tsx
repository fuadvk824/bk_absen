import { Head, Link, useForm } from '@inertiajs/react';
import { route } from 'ziggy-js';
import { toast } from 'sonner';

import AppLayout from '@/layouts/app-layout';

import { Button } from '@/components/ui/button';
import { Checkbox } from '@/components/ui/checkbox';
import { Label } from '@/components/ui/label';

interface BusinessUnit {
    id: number;
    code: string;
    name: string;
}

interface Office {
    id: number;
    office_code: string;
    name: string;
    city: string | null;
    business_unit_id: number | null;
    business_unit?: {
        id: number;
        code: string;
        name: string;
    } | null;
}
interface Props {
    businessUnit: BusinessUnit;
    offices: Office[];
    selectedOfficeIds: number[];
}

export default function AssignOffices({ businessUnit, offices, selectedOfficeIds }: Props) {
    const { data, setData, put, processing } = useForm<{
        office_ids: number[];
    }>({
        office_ids: selectedOfficeIds,
    });

    const handleCheckedChange = (officeId: number, checked: boolean) => {
        setData('office_ids', checked ? [...data.office_ids, officeId] : data.office_ids.filter((id) => id !== officeId));
    };

    const handleSelectAll = (checked: boolean) => {
        setData('office_ids', checked ? offices.map((office) => office.id) : []);
    };

    const isAllSelected = offices.length > 0 && data.office_ids.length === offices.length;

    const submit = (e: React.FormEvent<HTMLFormElement>) => {
        e.preventDefault();

        put(
            route('business-unit.update-offices', {
                business_unit: businessUnit.id,
            }),
            {
                onSuccess: () => {
                    toast.success('Office berhasil dikaitkan ke Unit Bisnis');
                },
                onError: () => {
                    toast.error('Gagal mengaitkan Office');
                },
            },
        );
    };

    return (
        <AppLayout
            breadcrumbs={[
                {
                    title: 'Unit Bisnis',
                    href: route('business-unit.index'),
                },
                {
                    title: 'Assign Office',
                    href: route('business-unit.assign-offices', {
                        business_unit: businessUnit.id,
                    }),
                },
            ]}
        >
            <Head title={`Assign Office - ${businessUnit.name}`} />

            <form onSubmit={submit} className="space-y-4 p-5">
                <div className="flex flex-wrap items-center justify-between gap-3">
                    <div>
                        <h1 className="text-xl font-semibold">Assign Office</h1>

                        <p className="text-sm text-muted-foreground">
                            Pilih Office untuk Unit Bisnis{' '}
                            <span className="font-semibold text-foreground">{businessUnit.name}</span> ({businessUnit.code})
                        </p>
                    </div>

                    <div className="flex gap-2">
                        <Link href={route('business-unit.index')}>
                            <Button type="button" variant="outline">
                                Batal
                            </Button>
                        </Link>

                        <Button type="submit" disabled={processing}>
                            {processing ? 'Menyimpan...' : 'Simpan'}
                        </Button>
                    </div>
                </div>

                <div className="rounded-xl border">
                    <div className="flex items-center justify-between border-b p-4">
                        <div className="flex items-center gap-3">
                            <Checkbox
                                id="select-all"
                                checked={isAllSelected}
                                onCheckedChange={(checked) => handleSelectAll(checked === true)}
                            />

                            <Label htmlFor="select-all" className="cursor-pointer font-semibold">
                                Pilih Semua Office
                            </Label>
                        </div>

                        <span className="text-sm text-muted-foreground">
                            {data.office_ids.length} dari {offices.length} Office dipilih
                        </span>
                    </div>

                    {offices.length === 0 ? (
                        <div className="p-8 text-center text-sm text-muted-foreground">Belum ada data Office.</div>
                    ) : (
                        <div className="divide-y">
                            {offices.map((office) => (
                                <div key={office.id} className="flex items-center gap-3 p-4 hover:bg-muted/50">
                                    <Checkbox
                                        id={`office-${office.id}`}
                                        checked={data.office_ids.includes(office.id)}
                                        onCheckedChange={(checked) => handleCheckedChange(office.id, checked === true)}
                                    />

                                    <Label
                                        htmlFor={`office-${office.id}`}
                                        className="flex flex-1 cursor-pointer flex-col gap-1"
                                    >
                                        <span className="font-medium">{office.name}</span>

                                        <span className="text-xs text-muted-foreground">
                                            {office.office_code}
                                            {office.city ? ` • ${office.city}` : ''}
                                        </span>
                                    </Label>

                                    {office.business_unit_id && office.business_unit_id !== businessUnit.id && (
                                        <span className="text-xs text-amber-600">
                                            Terhubung ke Unit Bisnis: {office.business_unit?.name ?? 'Tidak diketahui'}
                                        </span>
                                    )}
                                </div>
                            ))}
                        </div>
                    )}
                </div>
            </form>
        </AppLayout>
    );
}

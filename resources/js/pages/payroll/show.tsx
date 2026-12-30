import { Head, Link } from '@inertiajs/react';
import { route } from 'ziggy-js';
import { ArrowLeft, Wallet, TrendingUp, TrendingDown, Banknote, CheckCircle2, Clock } from 'lucide-react';

import AppLayout from '@/layouts/app-layout';
import { Button } from '@/components/ui/button';

import type { PayrollDetail, PayrollItem } from '@/types/payroll/payrollDetail';

interface Props {
    payroll: PayrollDetail;
}

const formatRupiah = (value: number) =>
    new Intl.NumberFormat('id-ID', {
        style: 'currency',
        currency: 'IDR',
        maximumFractionDigits: 0,
    }).format(Number(value ?? 0));

const formatDate = (date: string | null) => {
    if (!date) return '-';

    return new Date(`${date}T00:00:00`).toLocaleDateString('id-ID', {
        day: '2-digit',
        month: 'long',
        year: 'numeric',
    });
};

function SummaryCard({
    title,
    value,
    icon: Icon,
    color,
}: {
    title: string;
    value: number;
    icon: React.ElementType;
    color: string;
}) {
    return (
        <div className="rounded-xl border bg-card p-4">
            <div className="flex items-center justify-between">
                <p className="text-xs text-muted-foreground">{title}</p>
                <div className={`rounded-lg p-2 ${color}`}>
                    <Icon className="h-4 w-4" />
                </div>
            </div>

            <p className="mt-3 text-lg font-bold">{formatRupiah(value)}</p>
        </div>
    );
}

function ItemTable({ title, items, type }: { title: string; items: PayrollItem[]; type: 'addition' | 'deduction' }) {
    const isAddition = type === 'addition';

    const total = items.reduce((sum, item) => sum + Number(item.amount), 0);

    return (
        <div className="overflow-hidden rounded-xl border">
            <div className="flex items-center justify-between border-b p-4">
                <div className="flex items-center gap-2">
                    {isAddition ? (
                        <TrendingUp className="h-4 w-4 text-green-600" />
                    ) : (
                        <TrendingDown className="h-4 w-4 text-red-600" />
                    )}

                    <h3 className="text-sm font-semibold">{title}</h3>
                </div>

                <span className={`text-sm font-semibold ${isAddition ? 'text-green-600' : 'text-red-600'}`}>
                    {formatRupiah(total)}
                </span>
            </div>

            {items.length > 0 ? (
                <div className="divide-y">
                    {items.map((item) => (
                        <div key={item.id} className="flex items-start justify-between gap-4 p-4">
                            <div className="min-w-0">
                                <p className="text-sm font-medium">{item.name}</p>

                                <p className="mt-1 text-xs text-muted-foreground">{item.keterangan || '-'}</p>
                            </div>

                            <p className={`shrink-0 text-sm font-medium ${isAddition ? 'text-green-600' : 'text-red-600'}`}>
                                {formatRupiah(item.amount)}
                            </p>
                        </div>
                    ))}
                </div>
            ) : (
                <div className="p-6 text-center text-sm text-muted-foreground">Tidak ada rincian {title.toLowerCase()}.</div>
            )}
        </div>
    );
}

export default function Show({ payroll }: Props) {
    const items = Array.isArray(payroll.items) ? payroll.items : [];
    const additions = items.filter((item) => item.type === 'addition');
    const deductions = items.filter((item) => item.type === 'deduction');

    const isPaid = payroll.is_locked === 'lunas';

    return (
        <AppLayout
            breadcrumbs={[
                {
                    title: 'Payroll',
                    href: route('payroll.index'),
                },
                {
                    title: 'Detail Payroll',
                    href: route('payroll.show', {
                        payroll: payroll.id,
                    }),
                },
            ]}
        >
            <Head title={`Detail Payroll - ${payroll.employee.name}`} />

            <div className="space-y-5 p-5 pb-20">
                <div className="flex flex-wrap items-center justify-between gap-3">
                    <div className="flex items-center gap-3">
                        <Button variant="outline" size="icon" asChild>
                            <Link href={route('payroll.index')}>
                                <ArrowLeft className="h-4 w-4" />
                            </Link>
                        </Button>

                        <div>
                            <h1 className="text-xl font-semibold">Detail Payroll</h1>
                            <p className="text-xs text-muted-foreground">Rincian penggajian karyawan</p>
                        </div>
                    </div>

                    <div
                        className={`flex items-center gap-2 rounded-lg px-3 py-2 text-xs font-medium ${
                            isPaid ? 'bg-green-100 text-green-700' : 'bg-yellow-100 text-yellow-700'
                        }`}
                    >
                        {isPaid ? <CheckCircle2 className="h-4 w-4" /> : <Clock className="h-4 w-4" />}

                        {isPaid ? 'Lunas' : 'Belum Lunas'}
                    </div>
                </div>

                <div className="rounded-xl border bg-card p-5">
                    <div className="mb-4 flex items-center gap-2">
                        <Wallet className="h-4 w-4 text-muted-foreground" />
                        <h2 className="text-sm font-semibold">Informasi Karyawan</h2>
                    </div>

                    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
                        <div>
                            <p className="text-xs text-muted-foreground">Nama Karyawan</p>
                            <p className="mt-1 text-sm font-semibold">{payroll.employee.name}</p>
                        </div>

                        <div>
                            <p className="text-xs text-muted-foreground">Kode Karyawan</p>
                            <p className="mt-1 text-sm font-medium">{payroll.employee.employee_code}</p>
                        </div>

                        <div>
                            <p className="text-xs text-muted-foreground">Kantor</p>
                            <p className="mt-1 text-sm">{payroll.employee.office ?? '-'}</p>
                        </div>

                        <div>
                            <p className="text-xs text-muted-foreground">Periode Payroll</p>
                            <p className="mt-1 text-sm">
                                {formatDate(payroll.period_start)} - {formatDate(payroll.period_end)}
                            </p>
                        </div>
                    </div>
                </div>

                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-4">
                    <SummaryCard
                        title="Gaji Pokok"
                        value={payroll.basic_salary}
                        icon={Banknote}
                        color="bg-blue-100 text-blue-600"
                    />

                    <SummaryCard
                        title="Total Tambahan"
                        value={payroll.total_additions}
                        icon={TrendingUp}
                        color="bg-green-100 text-green-600"
                    />

                    <SummaryCard
                        title="Total Potongan"
                        value={payroll.total_deductions}
                        icon={TrendingDown}
                        color="bg-red-100 text-red-600"
                    />

                    <div className="rounded-xl border border-primary/30 bg-primary/5 p-4">
                        <p className="text-xs text-muted-foreground">Gaji Bersih</p>

                        <p className="mt-3 text-lg font-bold text-primary">{formatRupiah(payroll.net_salary)}</p>
                    </div>
                </div>

                <div className="grid grid-cols-1 gap-4 xl:grid-cols-2">
                    <ItemTable title="Rincian Tambahan" items={additions} type="addition" />

                    <ItemTable title="Rincian Potongan" items={deductions} type="deduction" />
                </div>

                <div className="rounded-xl border bg-card p-5">
                    <h2 className="mb-4 text-sm font-semibold">Ringkasan Perhitungan</h2>

                    <div className="space-y-3 text-sm">
                        <div className="flex justify-between">
                            <span className="text-muted-foreground">Gaji Pokok</span>
                            <span>{formatRupiah(payroll.basic_salary)}</span>
                        </div>

                        <div className="flex justify-between text-green-600">
                            <span>Total Tambahan (+)</span>
                            <span>{formatRupiah(payroll.total_additions)}</span>
                        </div>

                        <div className="flex justify-between text-red-600">
                            <span>Total Potongan (-)</span>
                            <span>{formatRupiah(payroll.total_deductions)}</span>
                        </div>

                        <div className="border-t pt-3">
                            <div className="flex justify-between text-base font-bold">
                                <span>Gaji Bersih</span>
                                <span className="text-primary">{formatRupiah(payroll.net_salary)}</span>
                            </div>
                        </div>
                    </div>
                </div>
            </div>
        </AppLayout>
    );
}


import { Head } from '@inertiajs/react';
import {
    PDFDownloadLink,
    PDFViewer,
} from '@react-pdf/renderer';

import { route } from 'ziggy-js';
import { ArrowLeft, Download } from 'lucide-react';

import AppLayout from '@/layouts/app-layout';
import { Button } from '@/components/ui/button';
import PayrollDocument from './payroll-document';


interface PayrollItem {
    id: number;
    name: string;
    keterangan?: string;
    amount: number;
}

interface Employee {
    id: number;
    name: string;
    employee_code: string;
}

interface Payroll {
    id: number;
    period_start: string;
    period_end: string;
    basic_salary: number;
    total_additions: number;
    total_deductions: number;
    net_salary: number;
    is_locked: 'bayar' | 'lunas';
}

interface Props {
    payroll: Payroll;
    employee: Employee;
    additions: PayrollItem[];
    deductions: PayrollItem[];
    totalWorkDays: number | null;
}

export default function SlipGaji({
    payroll,
    employee,
    additions,
    deductions,
    totalWorkDays,
}: Props) {
    const document = (
        <PayrollDocument
            payroll={payroll}
            employee={employee}
            additions={additions}
            deductions={deductions}
            totalWorkDays={totalWorkDays}
        />
    );

    const fileName = `Slip-Gaji-${employee.employee_code}-${payroll.period_start}.pdf`;

    return (
        <AppLayout
            breadcrumbs={[
                {
                    title: 'Payroll',
                    href: route('payroll.index'),
                },
                {
                    title: 'Preview Slip Gaji',
                    href: route('payroll.pdf', {
                        payroll: payroll.id,
                    }),
                },
            ]}
        >
            <Head title={`Slip Gaji - ${employee.name}`} />

            <div className="space-y-4 p-5">
                <div className="flex items-center justify-between gap-3">
                    <div className="min-w-0">
                        <h1 className="text-xl font-semibold">
                            Preview Slip Gaji
                        </h1>

                        <p className="truncate text-sm text-muted-foreground">
                            {employee.name} — {employee.employee_code}
                        </p>
                    </div>

                    <div className="flex shrink-0 gap-2">
                        <Button
                            variant="outline"
                            onClick={() => window.history.back()}
                            className="cursor-pointer"
                        >
                            <ArrowLeft className="mr-2 h-4 w-4" />
                            <span className="hidden sm:inline">
                                Kembali
                            </span>
                        </Button>

                        <PDFDownloadLink
                            document={document}
                            fileName={fileName}
                        >
                            {({ loading }) => (
                                <Button
                                    disabled={loading}
                                    className="cursor-pointer"
                                >
                                    <Download className="mr-2 h-4 w-4" />

                                    {loading
                                        ? 'Mempersiapkan...'
                                        : 'Download PDF'}
                                </Button>
                            )}
                        </PDFDownloadLink>
                    </div>
                </div>

                <div className="overflow-hidden rounded-xl border bg-muted">
                    <PDFViewer
                        width="100%"
                        height="800"
                        showToolbar={false}
                    >
                        {document}
                    </PDFViewer>
                </div>
            </div>
        </AppLayout>
    );
}

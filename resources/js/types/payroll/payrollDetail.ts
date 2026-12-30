export interface PayrollItem {
    id: number;
    name: string;
    keterangan: string;
    type: 'addition' | 'deduction';
    amount: number;
    source?: {
        id: number;
    } | null;
}

export interface PayrollDetail {
    id: number;
    period_start: string | null;
    period_end: string | null;

    basic_salary: number;
    total_additions: number;
    total_deductions: number;
    net_salary: number;

    is_locked: 'bayar' | 'lunas';

    employee: {
        id: number;
        employee_code: string;
        name: string;
        office: string | null;
        department: string | null;
        position: string | null;
    };

    items: PayrollItem[];
}
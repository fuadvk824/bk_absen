
export interface Payroll {
    id: number;
    employee_id: number;
    period_start: string;
    period_end: string;
    basic_salary: number;
    total_additions: number;
    total_deductions: number;
    net_salary: number;
    is_locked: 'bayar' | 'lunas';

    employee: {
        id: number;
        employee_code: string;
        name: string;
        office?: {
            id: number;
            name: string;
        } | null;
        department?: {
            id: number;
            name: string;
        } | null;
        position?: {
            id: number;
            name: string;
        } | null;
    };
}

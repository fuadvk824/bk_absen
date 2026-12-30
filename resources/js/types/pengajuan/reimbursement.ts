export type ReimbursementEmployee = {
    id: number;
    employee_code: string;
    name: string;
    office: string | null;
};

export type Reimbursement = {
    id: number;
    employee_id: number;
    employee: ReimbursementEmployee;
    date: string;
    name: string;
    description: string | null;
    amount: string;
    file: string | null;
    status: 'pending' | 'approved' | 'rejected';
    is_paid: boolean;
    created_at: string;
};

export type ReimbursementEmployeeOption = {
    id: number;
    employee_code: string;
    name: string;
    office_id: number | null;
    office: string | null;
};

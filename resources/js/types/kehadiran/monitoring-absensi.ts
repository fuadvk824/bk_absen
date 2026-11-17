
export type MonitoringAbsensi = {
    id: number;
    employee_code: string;
    name: string;

    office_name: string | null;
    department_name: string | null;
    position_name: string | null;

    shift_id: number | null;
    name_shift: string | null;

    status: 'new' | 'magang' | 'kontrak' | 'inactive';
};

export type MonitoringNotReady = {
    id: number;
    employee_id: number;
    employee_code: string;
    name: string;
    office_name: string | null;
    start_date: string;
    end_date: string;
    is_ready: boolean;
};

export type AttendanceDevice = {
    id: number;
    employee_name: string;
    office_name: string;
    device: string;
    platform: string;
    version: string;
    tanggal: string | null;
};

export type BusinessUnitOption = {
    id: number;
    name: string;
};

export type OfficeOption = {
    id: number;
    name: string;
    business_unit_id: number | null;
};

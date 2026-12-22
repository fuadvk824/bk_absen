export type HolidayOffice = {
    id: number;
    name: string;
};

export type Holiday = {
    id: number;
    name: string;
    date: string;
    type: '50' | '100';
    is_global: boolean;
    description: string | null;
    offices: HolidayOffice[];
    created_at: string;
};

export type HolidayFormData = {
    id?: number;
    name: string;
    date: string;
    type: '50' | '100';
    is_global: boolean;
    description: string;
    office_ids: number[];
};

export type HolidayOfficeOption = {
    id: number;
    name: string;
};

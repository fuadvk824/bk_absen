export interface BusinessUnit {
    id: number;
    code: string;
    name: string;
    description: string | null;
    status: 'active' | 'inactive';
    offices_count?: number;
    created_at?: string;
    updated_at?: string;
}

export interface BusinessUnitList extends BusinessUnit {}

export interface BusinessUnitForm {
    name: string;
    description: string;
    status: 'active' | 'inactive';
}

import type { ColumnDef } from '@tanstack/react-table';
import React from 'react';

import { Checkbox } from '@/components/ui/checkbox';
import { Badge } from '@/components/ui/badge';

// export interface Employee {
//     id: number;
//     name: string;

//     office: {
//         name: string;
//     };
//     eligible: boolean;
//     masa_kerja: number;
//     already_assigned: boolean;
// }
export interface Employee {
    id: number;
    name: string;
    tanggal_awal_kerja: string;

    office: {
        name: string;
    };

    masa_kerja: string;
    eligible: boolean;
    quota: number;
    quota_type: 'prorata' | 'full' | null;
    eligible_date: string | null;
    already_assigned: boolean;
}

const formatDate = (value?: string | null) => {
    if (!value) return '-';
    return new Date(value).toLocaleDateString('id-ID', {
        day: '2-digit',
        month: 'short',
        year: 'numeric',
    });
};

export const columnAssignLeave = (
    employees: Employee[],
    selectedIds: number[],
    setSelectedIds: React.Dispatch<React.SetStateAction<number[]>>,
): ColumnDef<Employee>[] => [
    // {
    //     id: 'select',

    //     header: () => {
    //         const selectableEmployees = employees.filter((emp) => !emp.already_assigned);
    //         const selectableIds = selectableEmployees.map((e) => e.id);
    //         const allSelected = selectableIds.length > 0 && selectableIds.every((id) => selectedIds.includes(id));
    //         const someSelected = selectableIds.some((id) => selectedIds.includes(id)) && !allSelected;

    //         return (
    //             <Checkbox
    //                 checked={allSelected ? true : someSelected ? 'indeterminate' : false}
    //                 onCheckedChange={() => {
    //                     if (allSelected) {
    //                         setSelectedIds([]);
    //                     } else {
    //                         setSelectedIds(selectableIds);
    //                     }
    //                 }}
    //             />
    //         );
    //     },

    //     cell: ({ row }) => {
    //         const employee = row.original;

    //         return (
    //             <Checkbox
    //                 disabled={employee.already_assigned || !employee.eligible}
    //                 checked={employee.already_assigned ? true : selectedIds.includes(employee.id)}
    //                 onCheckedChange={() => {
    //                     setSelectedIds((prev) =>
    //                         prev.includes(employee.id) ? prev.filter((id) => id !== employee.id) : [...prev, employee.id],
    //                     );
    //                 }}
    //             />
    //         );
    //     },
    // },
    {
        id: 'select',

        header: () => {
            // Hanya karyawan yang memenuhi syarat dan belum pernah di-assign
            const selectableEmployees = employees.filter((emp) => emp.eligible && !emp.already_assigned);

            const selectableIds = selectableEmployees.map((e) => e.id);

            const allSelected = selectableIds.length > 0 && selectableIds.every((id) => selectedIds.includes(id));

            const someSelected = selectableIds.some((id) => selectedIds.includes(id)) && !allSelected;

            return (
                <Checkbox
                    checked={allSelected ? true : someSelected ? 'indeterminate' : false}
                    onCheckedChange={() => {
                        if (allSelected) {
                            setSelectedIds((prev) => prev.filter((id) => !selectableIds.includes(id)));
                        } else {
                            setSelectedIds((prev) => [...new Set([...prev, ...selectableIds])]);
                        }
                    }}
                />
            );
        },

        cell: ({ row }) => {
            const employee = row.original;

            return (
                <Checkbox
                    disabled={!employee.eligible || employee.already_assigned}
                    checked={employee.already_assigned || selectedIds.includes(employee.id)}
                    onCheckedChange={() => {
                        setSelectedIds((prev) =>
                            prev.includes(employee.id) ? prev.filter((id) => id !== employee.id) : [...prev, employee.id],
                        );
                    }}
                />
            );
        },
    },
    {
        accessorKey: 'name',
        header: 'Nama Karyawan',
    },

    {
        accessorFn: (row) => row.office.name,
        id: 'office',
        header: 'Office',
    },
    {
        accessorKey: 'quota',
        header: 'Kuota Cuti',
        cell: ({ row }) => {
            const employee = row.original;

            if (!employee.eligible) {
                return '-';
            }

            return (
                <div>
                    <span className="font-medium">{employee.quota} hari</span>

                    <span className="ml-1 text-xs text-muted-foreground">
                        ({employee.quota_type === 'prorata' ? 'Prorata' : 'Full'})
                    </span>
                </div>
            );
        },
    },
    {
        accessorKey: 'tanggal_awal_kerja',
        header: 'Mulai Kerja',
        cell: ({ row }) => formatDate(row.getValue('tanggal_awal_kerja')) ?? '-',
    },
    {
        accessorKey: 'masa_kerja',
        header: 'Masa Kerja',
        cell: ({ row }) => <span>{row.original.masa_kerja}</span>,
    },

    {
        accessorKey: 'status',
        header: 'Status',
        cell: ({ row }) => {
            const employee = row.original;

            if (employee.already_assigned) {
                return <Badge className="bg-green-100 text-green-700 hover:bg-green-100">Sudah Assign</Badge>;
            }

            if (!employee.eligible) {
                return <Badge className="bg-red-100 text-red-700 hover:bg-red-100">Belum Memenuhi Masa Bakti</Badge>;
            }

            return <Badge className="bg-orange-100 text-orange-700 hover:bg-orange-100">Bisa Assign</Badge>;
        },
    },
];

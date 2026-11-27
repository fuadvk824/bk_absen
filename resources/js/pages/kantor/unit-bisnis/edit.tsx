import { Head, useForm } from '@inertiajs/react';
import type React from 'react';
import { route } from 'ziggy-js';

import AppLayout from '@/layouts/app-layout';
import BusinessUnitFormComponent from './form';


import { toast } from 'sonner';
import { BusinessUnit, BusinessUnitForm } from '@/types/type-table/business-unit';

interface Props {
    businessUnit: BusinessUnit;
}

const handleToast = (page: any) => {
    const flash = page.props.flash as {
        success?: string;
        error?: string;
    };

    if (flash?.success) toast.success(flash.success);
    if (flash?.error) toast.error(flash.error);
};

export default function Edit({ businessUnit }: Props) {
    const { data, setData, put, processing, errors } = useForm<BusinessUnitForm>({
        name: businessUnit.name ?? '',
        description: businessUnit.description ?? '',
        status: businessUnit.status ?? 'active',
    });

    const submit = (e: React.FormEvent<HTMLFormElement>) => {
        e.preventDefault();

        put(
            route('business-unit.update', {
                business_unit: businessUnit.id,
            }),
            {
                onSuccess: handleToast,
                onError: () => {
                    toast.error('Gagal mengubah unit bisnis');
                },
            },
        );
    };

    return (
        <AppLayout
            breadcrumbs={[
                {
                    title: 'Unit Bisnis',
                    href: route('business-unit.index'),
                },
                {
                    title: 'Edit',
                    href: route('business-unit.edit', {
                        business_unit: businessUnit.id,
                    }),
                },
            ]}
        >
            <Head title="Edit Unit Bisnis" />

            <BusinessUnitFormComponent
                data={data}
                code={businessUnit.code}
                setData={setData}
                errors={errors}
                processing={processing}
                onSubmit={submit}
                submitLabel="Ubah"
            />
        </AppLayout>
    );
}

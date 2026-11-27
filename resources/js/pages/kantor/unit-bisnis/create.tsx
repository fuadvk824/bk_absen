import { Head, useForm } from '@inertiajs/react';
import type React from 'react';
import { route } from 'ziggy-js';
import AppLayout from '@/layouts/app-layout';

import BusinessUnitFormComponent from './form';

import { toast } from 'sonner';
import { BusinessUnitForm } from '@/types/type-table/business-unit';

const handleToast = (page: any) => {
    const flash = page.props.flash as {
        success?: string;
        error?: string;
    };

    if (flash?.success) toast.success(flash.success);
    if (flash?.error) toast.error(flash.error);
};

export default function Create() {
    const { data, setData, post, processing, errors } = useForm<BusinessUnitForm>({
        name: '',
        description: '',
        status: 'active',
    });

    const submit = (e: React.FormEvent<HTMLFormElement>) => {
        e.preventDefault();

        post(route('business-unit.store'), {
            onSuccess: handleToast,
            onError: () => {
                toast.error('Gagal menambahkan unit bisnis');
            },
        });
    };

    return (
        <AppLayout
            breadcrumbs={[
                {
                    title: 'Unit Bisnis',
                    href: route('business-unit.index'),
                },
                {
                    title: 'Tambah',
                    href: route('business-unit.create'),
                },
            ]}
        >
            <Head title="Tambah Unit Bisnis" />

            <BusinessUnitFormComponent
                data={data}
                setData={setData}
                errors={errors}
                processing={processing}
                onSubmit={submit}
                submitLabel="Tambah"
            />
        </AppLayout>
    );
}

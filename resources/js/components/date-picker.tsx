import { format, parseISO, isValid } from 'date-fns';
import { id } from 'date-fns/locale';
import { CalendarIcon } from 'lucide-react';

import { cn } from '@/lib/utils';
import { Button } from '@/components/ui/button';
import { Calendar } from '@/components/ui/calendar';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';

interface DatePickerProps {
    value?: string;
    onChange: (value: string) => void;
    placeholder?: string;
    disabled?: boolean;
    className?: string;
}

export function DatePicker({
    value,
    onChange,
    placeholder = 'Pilih tanggal',
    disabled = false,
    className,
}: DatePickerProps) {
    const selectedDate = value ? parseISO(value) : undefined;

    return (
        <Popover>
            <PopoverTrigger asChild>
                <Button
                    type="button"
                    variant="outline"
                    disabled={disabled}
                    className={cn(
                        'h-7 p-4 w-full justify-start text-left font-normal',
                        !value && 'text-muted-foreground',
                        className,
                    )}
                >
                    <CalendarIcon className="mr-2 h-4 w-4" />

                    {selectedDate && isValid(selectedDate)
                        ? format(selectedDate, 'dd MMMM yyyy', { locale: id })
                        : placeholder}
                </Button>
            </PopoverTrigger>

            <PopoverContent className="w-auto p-0" align="start">
                <Calendar
                    mode="single"
                    selected={selectedDate && isValid(selectedDate) ? selectedDate : undefined}
                    onSelect={(date) => onChange(date ? format(date, 'yyyy-MM-dd') : '')}
                    locale={id}
                    initialFocus
                />
            </PopoverContent>
        </Popover>
    );
}

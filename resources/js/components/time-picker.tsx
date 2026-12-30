import { Clock } from 'lucide-react';

import { Button } from '@/components/ui/button';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { cn } from '@/lib/utils';

interface TimePickerProps {
    value?: string;
    onChange: (value: string) => void;
    placeholder?: string;
    disabled?: boolean;
    className?: string;
}

export function TimePicker({ value, onChange, placeholder = 'Pilih waktu', disabled = false, className }: TimePickerProps) {
    const [hours, minutes] = value?.split(':') ?? [];
    const hourOptions = Array.from({ length: 24 }, (_, i) => String(i).padStart(2, '0'));
    const minuteOptions = Array.from({ length: 60 }, (_, i) => String(i).padStart(2, '0'));

    const handleChange = (hour: string, minute: string) => {
        if (hour && minute) {
            onChange(`${hour}:${minute}`);
        }
    };

    return (
        <Popover>
            <PopoverTrigger asChild>
                <Button
                    type="button"
                    variant="outline"
                    disabled={disabled}
                    className={cn(
                        'w-full justify-start text-left font-normal',
                        !value && 'text-muted-foreground',
                        className,
                    )}
                >
                    <Clock className="mr-2 h-4 w-4" />
                    {value || placeholder}
                </Button>
            </PopoverTrigger>

            <PopoverContent className="w-64 p-4" align="start">
                <div className="space-y-3">
                    <p className="text-sm font-medium">Pilih waktu</p>

                    <div className="flex items-center gap-2">
                        <Select value={hours ?? ''} onValueChange={(hour) => handleChange(hour, minutes || '00')}>
                            <SelectTrigger className="flex-1">
                                <SelectValue placeholder="Jam" />
                            </SelectTrigger>

                            <SelectContent className="max-h-60">
                                {hourOptions.map((hour) => (
                                    <SelectItem key={hour} value={hour}>
                                        {hour}
                                    </SelectItem>
                                ))}
                            </SelectContent>
                        </Select>

                        <span className="font-semibold">:</span>

                        <Select value={minutes ?? ''} onValueChange={(minute) => handleChange(hours || '00', minute)}>
                            <SelectTrigger className="flex-1">
                                <SelectValue placeholder="Menit" />
                            </SelectTrigger>

                            <SelectContent className="max-h-60">
                                {minuteOptions.map((minute) => (
                                    <SelectItem key={minute} value={minute}>
                                        {minute}
                                    </SelectItem>
                                ))}
                            </SelectContent>
                        </Select>
                    </div>

                    <div className="text-center text-xs text-muted-foreground">Format 24 jam</div>
                </div>
            </PopoverContent>
        </Popover>
    );
}

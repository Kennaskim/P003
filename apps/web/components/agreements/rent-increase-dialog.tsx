'use client';

import { useState, useEffect } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import * as z from 'zod';
import { format, addDays } from 'date-fns';
import { TrendingUp, Loader2 } from 'lucide-react';
import {
    Dialog,
    DialogContent,
    DialogDescription,
    DialogHeader,
    DialogTitle,
    DialogTrigger,
} from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import {
    Form,
    FormControl,
    FormDescription,
    FormField,
    FormItem,
    FormLabel,
    FormMessage,
} from '@/components/ui/form';
import { Input } from '@/components/ui/input';
import { api } from '@/lib/axios';
import { toast } from 'sonner';
import { useQueryClient } from '@tanstack/react-query';

// Minimum 30-day notice required by PRD
const minEffectiveDate = addDays(new Date(), 30);

const formSchema = z.object({
    newRentAmount: z.number().min(1, 'Amount must be greater than 0'),
    effectiveDate: z.string().min(1, 'Effective date is required'),
    notifyRenter: z.boolean(),
});

type FormValues = z.infer<typeof formSchema>;

export function RentIncreaseDialog({ agreementId, currentRent }: { agreementId: string; currentRent: number }) {
    const [open, setOpen] = useState(false);
    const [isLoading, setIsLoading] = useState(false);
    const queryClient = useQueryClient();

    const form = useForm<FormValues>({
        resolver: zodResolver(formSchema),
        defaultValues: {
            newRentAmount: currentRent || 0,
            effectiveDate: format(minEffectiveDate, 'yyyy-MM-dd'),
            notifyRenter: true,
        },
    });

    useEffect(() => {
        if (open) {
            form.reset({
                newRentAmount: currentRent || 0,
                effectiveDate: format(minEffectiveDate, 'yyyy-MM-dd'),
                notifyRenter: true,
            });
        }
    }, [open, currentRent, form]);

    async function onSubmit(values: FormValues) {
        setIsLoading(true);
        try {
            await api.patch(`/rental-agreements/${agreementId}`, {
                rentAmount: values.newRentAmount,
            });
            toast.success('Rent increase scheduled successfully');
            queryClient.invalidateQueries({ queryKey: ['agreement', agreementId] });
            queryClient.invalidateQueries({ queryKey: ['agreements'] });
            setOpen(false);
        } catch (error: any) {
            toast.error(error?.response?.data?.message || 'Failed to schedule rent increase');
        } finally {
            setIsLoading(false);
        }
    }

    return (
        <Dialog open={open} onOpenChange={setOpen}>
            <DialogTrigger asChild>
                <Button variant="outline" size="sm">
                    <TrendingUp className="mr-2 h-4 w-4" />
                    Increase Rent
                </Button>
            </DialogTrigger>
            <DialogContent className="sm:max-w-[425px]">
                <DialogHeader>
                    <DialogTitle>Schedule Rent Increase</DialogTitle>
                    <DialogDescription>
                        Issue a 30-day notice for a rent increase. The tenant will be notified via SMS.
                    </DialogDescription>
                </DialogHeader>
                <Form {...form}>
                    <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
                        <FormField
                            control={form.control}
                            name="newRentAmount"
                            render={({ field }) => (
                                <FormItem>
                                    <FormLabel>New Monthly Rent (KES)</FormLabel>
                                    <FormControl>
                                        <Input
                                            type="number"
                                            {...field}
                                            onChange={(e) => field.onChange(parseFloat(e.target.value) || 0)}
                                        />
                                    </FormControl>
                                    <FormMessage />
                                </FormItem>
                            )}
                        />
                        <FormField
                            control={form.control}
                            name="effectiveDate"
                            render={({ field }) => (
                                <FormItem>
                                    <FormLabel>Effective Date</FormLabel>
                                    <FormControl>
                                        <Input type="date" min={format(minEffectiveDate, 'yyyy-MM-dd')} {...field} />
                                    </FormControl>
                                    <FormDescription>Must be at least 30 days from today.</FormDescription>
                                    <FormMessage />
                                </FormItem>
                            )}
                        />
                        <FormField
                            control={form.control}
                            name="notifyRenter"
                            render={({ field }) => (
                                <FormItem className="flex flex-row items-center space-x-2 space-y-0 pt-1">
                                    <FormControl>
                                        <input
                                            type="checkbox"
                                            id="notifyRenter"
                                            checked={field.value}
                                            onChange={(e) => field.onChange(e.target.checked)}
                                            className="h-4 w-4 rounded border-gray-300 text-primary focus:ring-primary"
                                        />
                                    </FormControl>
                                    <FormLabel htmlFor="notifyRenter" className="text-sm font-normal text-muted-foreground cursor-pointer">
                                        Notify renter via SMS (Africa's Talking)
                                    </FormLabel>
                                </FormItem>
                            )}
                        />
                        <Button type="submit" className="w-full" disabled={isLoading}>
                            {isLoading ? (
                                <>
                                    <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                                    Scheduling...
                                </>
                            ) : (
                                'Schedule Increase'
                            )}
                        </Button>
                    </form>
                </Form>
            </DialogContent>
        </Dialog>
    );
}
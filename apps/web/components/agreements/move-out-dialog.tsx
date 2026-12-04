'use client';

import { useState, useEffect } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import * as z from 'zod';
import { LogOut, Loader2 } from 'lucide-react';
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
    FormField,
    FormItem,
    FormLabel,
    FormMessage,
} from '@/components/ui/form';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { api } from '@/lib/axios';
import { toast } from 'sonner';
import { useQueryClient } from '@tanstack/react-query';

const formSchema = z.object({
    moveOutDate: z.string().min(1, 'Move out date is required'),
    inspectionNotes: z.string().optional(),
    depositDeductions: z.number().min(0, 'Deductions cannot be negative'),
    generateFinalInvoice: z.boolean(),
});

type FormValues = z.infer<typeof formSchema>;

export function MoveOutDialog({
    agreementId,
    depositHeld,
}: {
    agreementId: string;
    depositHeld: number;
}) {
    const [open, setOpen] = useState(false);
    const [isLoading, setIsLoading] = useState(false);
    const queryClient = useQueryClient();

    const form = useForm<FormValues>({
        resolver: zodResolver(formSchema),
        defaultValues: {
            moveOutDate: new Date().toISOString().split('T')[0],
            inspectionNotes: '',
            depositDeductions: 0,
            generateFinalInvoice: true,
        },
    });

    useEffect(() => {
        if (open) {
            form.reset({
                moveOutDate: new Date().toISOString().split('T')[0],
                inspectionNotes: '',
                depositDeductions: 0,
                generateFinalInvoice: true,
            });
        }
    }, [open, form]);

    // Calculate refund/arrears dynamically based on user input
    const rawDeductions = form.watch('depositDeductions');
    const deductions = Number(rawDeductions) || 0;
    const balance = (depositHeld || 0) - deductions;

    async function onSubmit(values: FormValues) {
        setIsLoading(true);
        try {
            const response = await api.patch(`/rental-agreements/${agreementId}/terminate`);
            if (response.data.success) {
                toast.success('Move-out recorded and agreement terminated successfully');
                queryClient.invalidateQueries({ queryKey: ['agreements'] });
                queryClient.invalidateQueries({ queryKey: ['agreement', agreementId] });
                queryClient.invalidateQueries({ queryKey: ['units'] });
                setOpen(false);
            }
        } catch (error: any) {
            toast.error(error?.response?.data?.message || 'Failed to process move-out');
        } finally {
            setIsLoading(false);
        }
    }

    return (
        <Dialog open={open} onOpenChange={setOpen}>
            <DialogTrigger asChild>
                <Button variant="destructive" size="sm">
                    <LogOut className="mr-2 h-4 w-4" />
                    Record Move-Out
                </Button>
            </DialogTrigger>
            <DialogContent className="sm:max-w-[500px]">
                <DialogHeader>
                    <DialogTitle>Move-Out & Deposit Reconciliation</DialogTitle>
                    <DialogDescription>
                        Terminate this rental agreement, record inspection notes, and reconcile the KES {(depositHeld || 0).toLocaleString('en-KE')} deposit.
                    </DialogDescription>
                </DialogHeader>
                <Form {...form}>
                    <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
                        <FormField
                            control={form.control}
                            name="moveOutDate"
                            render={({ field }) => (
                                <FormItem>
                                    <FormLabel>Move-Out Date</FormLabel>
                                    <FormControl>
                                        <Input type="date" {...field} />
                                    </FormControl>
                                    <FormMessage />
                                </FormItem>
                            )}
                        />
                        <FormField
                            control={form.control}
                            name="inspectionNotes"
                            render={({ field }) => (
                                <FormItem>
                                    <FormLabel>Final Inspection Notes</FormLabel>
                                    <FormControl>
                                        <Textarea
                                            placeholder="e.g., Broken window in bedroom, needs repainting."
                                            className="resize-none"
                                            {...field}
                                        />
                                    </FormControl>
                                    <FormMessage />
                                </FormItem>
                            )}
                        />

                        <div className="rounded-md border p-4 bg-muted/50 space-y-3">
                            <h4 className="text-sm font-medium">Deposit Reconciliation</h4>
                            <div className="flex justify-between text-sm">
                                <span className="text-muted-foreground">Deposit Held:</span>
                                <span className="font-medium">KES {(depositHeld || 0).toLocaleString('en-KE')}</span>
                            </div>

                            <FormField
                                control={form.control}
                                name="depositDeductions"
                                render={({ field }) => (
                                    <FormItem>
                                        <FormLabel className="text-muted-foreground">Deductions (Damages/Arrears)</FormLabel>
                                        <FormControl>
                                            <Input
                                                type="number"
                                                min="0"
                                                {...field}
                                                onChange={(e) => field.onChange(parseFloat(e.target.value) || 0)}
                                            />
                                        </FormControl>
                                        <FormMessage />
                                    </FormItem>
                                )}
                            />

                            <div className="flex justify-between font-medium pt-2 border-t text-sm">
                                <span>{balance >= 0 ? 'Refund Due to Tenant:' : 'Outstanding Owed by Tenant:'}</span>
                                <span className={balance < 0 ? 'text-destructive font-semibold' : 'text-primary font-semibold'}>
                                    KES {Math.abs(balance).toLocaleString('en-KE')}
                                </span>
                            </div>
                        </div>

                        <FormField
                            control={form.control}
                            name="generateFinalInvoice"
                            render={({ field }) => (
                                <FormItem className="flex flex-row items-center space-x-2 space-y-0">
                                    <FormControl>
                                        <input
                                            type="checkbox"
                                            id="generateFinalInvoice"
                                            checked={field.value}
                                            onChange={(e) => field.onChange(e.target.checked)}
                                            className="h-4 w-4 rounded border-gray-300 text-primary focus:ring-primary"
                                        />
                                    </FormControl>
                                    <FormLabel htmlFor="generateFinalInvoice" className="text-sm font-normal text-muted-foreground cursor-pointer">
                                        Generate final reconciliation invoice
                                    </FormLabel>
                                </FormItem>
                            )}
                        />

                        <Button type="submit" variant="destructive" className="w-full" disabled={isLoading}>
                            {isLoading ? (
                                <>
                                    <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                                    Processing Move-Out...
                                </>
                            ) : (
                                'Confirm Move-Out'
                            )}
                        </Button>
                    </form>
                </Form>
            </DialogContent>
        </Dialog>
    );
}
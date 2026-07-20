"use client";
import { useState, useEffect } from 'react';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { toast } from 'sonner';
import { unitsApi } from '@/lib/api/units';

export function EditUnitDialog({ unit, open, onOpenChange }: { unit: any, open: boolean, onOpenChange: (open: boolean) => void }) {
    const queryClient = useQueryClient();
    const [name, setName] = useState('');
    const [rentAmount, setRentAmount] = useState('');
    const [status, setStatus] = useState('VACANT');

    useEffect(() => {
        if (unit) {
            setName(unit.name);
            setRentAmount(unit.rentAmount?.toString() || '');
            setStatus(unit.status || 'VACANT');
        }
    }, [unit]);

    const updateMutation = useMutation({
        mutationFn: (data: any) => unitsApi.update(unit.id, data),
        onSuccess: () => {
            toast.success("Unit updated successfully");
            queryClient.invalidateQueries({ queryKey: ['units'] });
            // Also invalidate property-specific unit lists if needed
            queryClient.invalidateQueries({ queryKey: ['property', unit.propertyId] }); 
            onOpenChange(false);
        },
        onError: () => toast.error("Failed to update unit")
    });

    const handleSubmit = (e: React.FormEvent) => {
        e.preventDefault();
        updateMutation.mutate({ 
            name, 
            rentAmount: Number(rentAmount), 
            status 
        });
    };

    return (
        <Dialog open={open} onOpenChange={onOpenChange}>
            <DialogContent>
                <DialogHeader>
                    <DialogTitle>Edit Unit</DialogTitle>
                </DialogHeader>
                <form onSubmit={handleSubmit} className="space-y-4">
                    <div className="space-y-2">
                        <Label>Unit Number / Name</Label>
                        <Input required value={name} onChange={e => setName(e.target.value)} />
                    </div>
                    <div className="space-y-2">
                        <Label>Rent Amount (KES)</Label>
                        <Input 
                            type="number" 
                            required 
                            min="0"
                            value={rentAmount} 
                            onChange={e => setRentAmount(e.target.value)} 
                        />
                    </div>
                    <div className="space-y-2">
                        <Label>Status</Label>
                        <Select value={status} onValueChange={setStatus}>
                            <SelectTrigger>
                                <SelectValue placeholder="Select status" />
                            </SelectTrigger>
                            <SelectContent>
                                <SelectItem value="VACANT">Vacant</SelectItem>
                                <SelectItem value="OCCUPIED">Occupied</SelectItem>
                                <SelectItem value="MAINTENANCE">Maintenance</SelectItem>
                            </SelectContent>
                        </Select>
                    </div>
                    <DialogFooter>
                        <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>Cancel</Button>
                        <Button type="submit" disabled={updateMutation.isPending}>
                            {updateMutation.isPending ? 'Saving...' : 'Save Changes'}
                        </Button>
                    </DialogFooter>
                </form>
            </DialogContent>
        </Dialog>
    );
}
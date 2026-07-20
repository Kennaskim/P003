"use client";
import { useState, useEffect } from 'react';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { toast } from 'sonner';
import { propertiesApi } from '@/lib/api/properties';

export function EditPropertyDialog({ property, open, onOpenChange }: { property: any, open: boolean, onOpenChange: (open: boolean) => void }) {
    const queryClient = useQueryClient();
    const [name, setName] = useState('');
    const [address, setAddress] = useState('');

    useEffect(() => {
        if (property) {
            setName(property.name);
            setAddress(property.address || '');
        }
    }, [property]);

    const updateMutation = useMutation({
        mutationFn: (data: any) => propertiesApi.update(property.id, data),
        onSuccess: () => {
            toast.success("Property updated successfully");
            queryClient.invalidateQueries({ queryKey: ['properties'] });
            onOpenChange(false);
        },
        onError: () => toast.error("Failed to update property")
    });

    const handleSubmit = (e: React.FormEvent) => {
        e.preventDefault();
        updateMutation.mutate({ name, address });
    };

    return (
        <Dialog open={open} onOpenChange={onOpenChange}>
            <DialogContent>
                <DialogHeader>
                    <DialogTitle>Edit Property</DialogTitle>
                </DialogHeader>
                <form onSubmit={handleSubmit} className="space-y-4">
                    <div className="space-y-2">
                        <Label>Property Name</Label>
                        <Input required value={name} onChange={e => setName(e.target.value)} />
                    </div>
                    <div className="space-y-2">
                        <Label>Address</Label>
                        <Input value={address} onChange={e => setAddress(e.target.value)} />
                    </div>
                    <DialogFooter>
                        <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>Cancel</Button>
                        <Button type="submit" disabled={updateMutation.isPending}>Save Changes</Button>
                    </DialogFooter>
                </form>
            </DialogContent>
        </Dialog>
    );
}
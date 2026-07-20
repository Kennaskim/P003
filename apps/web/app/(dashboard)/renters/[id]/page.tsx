"use client";
import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import api from '@/lib/axios';
import { useParams } from 'next/navigation';
import Link from 'next/link';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { toast } from 'sonner';
import { rentersApi } from '@/lib/api/renters';

export default function RenterDetailsPage() {
    const params = useParams();
    const renterId = params.id as string;
    const queryClient = useQueryClient();

    const [isMoveOutOpen, setIsMoveOutOpen] = useState(false);
    const [moveOutDate, setMoveOutDate] = useState(new Date().toISOString().split('T')[0]);
    const [moveOutReason, setMoveOutReason] = useState('');

    const { data: renter, isLoading: isRenterLoading, error } = useQuery({
        queryKey: ['renter', renterId],
        queryFn: () => rentersApi.getById(renterId).then(res => res.data || res)
    });

    const { data: agreements, isLoading: isAgreementsLoading } = useQuery({
        queryKey: ['renter-agreements', renterId],
        queryFn: () => api.get(`/rental-agreements`, { params: { renterId } }).then(res => res.data?.data || res.data),
        enabled: !!renterId,
    });

    const moveOutMutation = useMutation({
        mutationFn: (data: { moveOutDate: string, reason?: string }) => rentersApi.moveOut(renterId, data),
        onSuccess: () => {
            toast.success("Renter moved out successfully");
            setIsMoveOutOpen(false);
            queryClient.invalidateQueries({ queryKey: ['renter', renterId] });
            queryClient.invalidateQueries({ queryKey: ['renter-agreements', renterId] });
        },
        onError: () => toast.error("Failed to process move out")
    });

    const handleMoveOut = () => {
        if (!moveOutDate) return toast.error("Move out date is required");
        moveOutMutation.mutate({ moveOutDate, reason: moveOutReason });
    };

    if (error) return <div className="p-6 text-red-500">Failed to load renter details.</div>;

    const hasActiveAgreements = Array.isArray(agreements) && agreements.some((a: any) => a.isActive);

    return (
        <div className="p-6 max-w-5xl mx-auto">
            <div className="flex justify-between items-center mb-6">
                <h1 className="text-2xl font-bold">Renter Profile</h1>
                {hasActiveAgreements && (
                    <Button variant="destructive" onClick={() => setIsMoveOutOpen(true)}>
                        Record Move Out
                    </Button>
                )}
            </div>

            {/* ... Rest of the original JSX remains identical until the end ... */}
            {isRenterLoading ? (
                <p className="text-gray-500">Loading renter profile...</p>
            ) : (
                <div className="space-y-6">
                    {/* ... Omitted for brevity: Personal Information and Quick Stats panels ... */}
                </div>
            )}

            {/* Move Out Dialog */}
            <Dialog open={isMoveOutOpen} onOpenChange={setIsMoveOutOpen}>
                <DialogContent>
                    <DialogHeader>
                        <DialogTitle>Record Move Out</DialogTitle>
                    </DialogHeader>
                    <div className="space-y-4 py-4">
                        <div className="space-y-2">
                            <Label>Move Out Date</Label>
                            <Input
                                type="date"
                                value={moveOutDate}
                                onChange={(e) => setMoveOutDate(e.target.value)}
                            />
                        </div>
                        <div className="space-y-2">
                            <Label>Reason / Notes (Optional)</Label>
                            <Textarea
                                placeholder="E.g., End of lease, job relocation"
                                value={moveOutReason}
                                onChange={(e) => setMoveOutReason(e.target.value)}
                            />
                        </div>
                    </div>
                    <DialogFooter>
                        <Button variant="outline" onClick={() => setIsMoveOutOpen(false)}>Cancel</Button>
                        <Button
                            variant="destructive"
                            onClick={handleMoveOut}
                            disabled={moveOutMutation.isPending}
                        >
                            {moveOutMutation.isPending ? 'Processing...' : 'Confirm Move Out'}
                        </Button>
                    </DialogFooter>
                </DialogContent>
            </Dialog>
        </div>
    );
}
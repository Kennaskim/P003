"use client";
import { use } from 'react';
import { useQuery } from '@tanstack/react-query';
import { propertiesApi } from '@/lib/api/properties';
import { Card, CardHeader, CardTitle, CardContent } from '@/components/ui/card';

export default function PropertyDetailPage({ params }: { params: Promise<{ id: string }> }) {
    // Unwrap the params using React.use() for Next.js 15
    const resolvedParams = use(params);
    const id = resolvedParams.id;

    const { data: property, isLoading, error } = useQuery({
        queryKey: ['property', id],
        queryFn: () => propertiesApi.getById(id).then(res => res.data || res)
    });

    if (isLoading) return <div className="p-6">Loading property details...</div>;
    if (error || !property) return <div className="p-6 text-red-500">Property not found.</div>;

    return (
        <div className="space-y-6 max-w-5xl mx-auto p-6">
            <div>
                <h2 className="text-2xl font-bold tracking-tight">{property.name}</h2>
                <p className="text-muted-foreground">{property.address}</p>
            </div>

            <Card>
                <CardHeader>
                    <CardTitle>Property Details</CardTitle>
                </CardHeader>
                <CardContent className="space-y-2">
                    <p><strong>Type:</strong> {property.type}</p>
                    <p><strong>Total Units:</strong> {property.units?.length || 0}</p>
                </CardContent>
            </Card>
        </div>
    );
}
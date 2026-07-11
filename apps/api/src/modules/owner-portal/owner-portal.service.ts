import { Injectable } from '@nestjs/common';
import { PrismaService } from '../../../prisma/prisma.service.js';

@Injectable()
export class OwnerPortalService {
    constructor(private prisma: PrismaService) { }

    async getDashboardData(userId: string) {
        const owner = await this.prisma.client.owner.findUnique({
            where: { userId }
        });

        if (!owner) {
            return { totalProperties: 0, activeTenants: 0, monthlyRevenue: 0, pendingMaintenance: 0 };
        }

        const properties = await this.prisma.client.property.findMany({
            where: { tenantId: owner.tenantId, ownerId: owner.id, deletedAt: null },
            include: {
                units: {
                    select: { rentAmount: true, status: true, id: true }
                }
            }
        });

        const totalProperties = properties.length;
        const activeTenants = properties.reduce((acc, prop) =>
            acc + prop.units.filter(u => u.status === 'OCCUPIED').length, 0);
        const monthlyRevenue = properties.reduce((acc, prop) =>
            acc + prop.units.reduce((sum, u) => sum + (u.status === 'OCCUPIED' ? u.rentAmount : 0), 0), 0);
            
        // Count maintenance requests for units owned by this owner
        const pendingMaintenance = await this.prisma.client.maintenanceRequest.count({
            where: {
                unit: {
                    propertyId: { in: properties.map(p => p.id) }
                },
                status: 'SUBMITTED'
            }
        });

        return {
            totalProperties,
            activeTenants,
            monthlyRevenue,
            pendingMaintenance
        };
    }
}
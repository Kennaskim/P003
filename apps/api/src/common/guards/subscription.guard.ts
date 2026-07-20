import {
  Injectable,
  CanActivate,
  ExecutionContext,
  ForbiddenException,
  Inject,
} from '@nestjs/common';
import { PrismaService } from '../../../prisma/prisma.service.js';
import { CACHE_MANAGER } from '@nestjs/cache-manager';
import type { Cache } from 'cache-manager';

@Injectable()
export class SubscriptionGuard implements CanActivate {
  constructor(
    private prisma: PrismaService,
    @Inject(CACHE_MANAGER) private cacheManager: Cache,
  ) {}

  async canActivate(ctx: ExecutionContext) {
    const req = ctx.switchToHttp().getRequest();
    if (!req.user || !req.user.tenantId) return true;

    const cacheKey = `subscription:${req.user.tenantId}`;
    const cachedStatus = await this.cacheManager.get<string>(cacheKey);

    if (cachedStatus) {
      if (cachedStatus === 'active') return true;
      throw new ForbiddenException('SUBSCRIPTION_EXPIRED');
    }

    const tenant = await this.prisma.client.tenant.findUnique({
      where: { id: req.user.tenantId },
      select: {
        subscriptionStatus: true,
        subscriptionExpiresAt: true,
        createdAt: true,
      },
    });

    if (!tenant) throw new ForbiddenException('TENANT_NOT_FOUND');

    const trialEnd = new Date(tenant.createdAt.getTime() + 14 * 86400000);
    const expiryDate = tenant.subscriptionExpiresAt
      ? new Date(tenant.subscriptionExpiresAt)
      : new Date(0);

    const active =
      tenant.subscriptionStatus === 'ACTIVE' && new Date() < expiryDate;
    const trial =
      tenant.subscriptionStatus === 'TRIAL' && new Date() < trialEnd;
    const isValid = active || trial;

    // Cache the result for 5 minutes (300000 ms or 300s depending on cache-manager version setup)
    await this.cacheManager.set(
      cacheKey,
      isValid ? 'active' : 'expired',
      300000,
    );

    if (!isValid) {
      throw new ForbiddenException('SUBSCRIPTION_EXPIRED');
    }

    return true;
  }
}

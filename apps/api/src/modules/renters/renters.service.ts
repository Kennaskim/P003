import {
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { PrismaService } from '../../../prisma/prisma.service.js';
import { CreateRenterDto, UpdateRenterDto } from './dto/renter.dto.js';

@Injectable()
export class RentersService {
  constructor(private prisma: PrismaService) {}

  private normalizePhone(phone: string): string {
    const cleanPhone = phone.replace(/\s+/g, '');
    if (cleanPhone.startsWith('0')) {
      return '+254' + cleanPhone.substring(1);
    } else if (cleanPhone.startsWith('254')) {
      return '+' + cleanPhone;
    } else if (!cleanPhone.startsWith('+')) {
      return '+254' + cleanPhone;
    }
    return cleanPhone;
  }

  async create(dto: CreateRenterDto) {
    const normalizedPhone = this.normalizePhone(dto.phone);
    const normalizedEmergency = dto.emergencyContact
      ? this.normalizePhone(dto.emergencyContact)
      : undefined;

    const existingRenter = await this.prisma.tenantClient.renter.findFirst({
      where: { phone: normalizedPhone, deletedAt: null },
    });

    if (existingRenter) {
      throw new ConflictException('RENTER_PHONE_ALREADY_EXISTS');
    }

    return this.prisma.tenantClient.renter.create({
      data: {
        ...dto,
        phone: normalizedPhone,
        emergencyContact: normalizedEmergency,
      },
    });
  }

  async findAll() {
    return this.prisma.tenantClient.renter.findMany({
      where: { deletedAt: null },
      orderBy: { createdAt: 'desc' },
    });
  }

  async findOne(id: string) {
    const renter = await this.prisma.tenantClient.renter.findFirst({
      where: { id, deletedAt: null },
      include: {
        rentalAgreements: {
          include: { unit: { include: { property: true } } },
        },
      },
    });

    if (!renter) throw new NotFoundException('RENTER_NOT_FOUND');
    return renter;
  }

  async update(id: string, dto: UpdateRenterDto) {
    await this.findOne(id);

    const dataToUpdate: any = { ...dto };

    if (dto.phone) {
      dataToUpdate.phone = this.normalizePhone(dto.phone);
      const existing = await this.prisma.tenantClient.renter.findFirst({
        where: { phone: dataToUpdate.phone, id: { not: id }, deletedAt: null },
      });
      if (existing) throw new ConflictException('RENTER_PHONE_ALREADY_EXISTS');
    }

    if (dto.emergencyContact) {
      dataToUpdate.emergencyContact = this.normalizePhone(dto.emergencyContact);
    }

    return this.prisma.tenantClient.renter.update({
      where: { id },
      data: dataToUpdate,
    });
  }

  async remove(id: string) {
    await this.findOne(id);

    return this.prisma.tenantClient.renter.update({
      where: { id },
      data: { deletedAt: new Date() },
    });
  }

  async moveOut(id: string, dto: { moveOutDate: string; reason?: string }) {
    await this.findOne(id);

    return this.prisma.client.$transaction(async (tx) => {
      const activeAgreements = await tx.rentalAgreement.findMany({
        where: { renterId: id, isActive: true },
      });

      await tx.rentalAgreement.updateMany({
        where: { renterId: id, isActive: true },
        data: { isActive: false, endDate: new Date(dto.moveOutDate) },
      });

      const unitIds = activeAgreements.map((a) => a.unitId);
      if (unitIds.length > 0) {
        await tx.unit.updateMany({
          where: { id: { in: unitIds } },
          data: { status: 'VACANT' },
        });
      }

      return tx.renter.update({
        where: { id },
        data: { status: 'PAST' },
      });
    });
  }
}

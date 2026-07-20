import {
  Injectable,
  NotFoundException,
  ConflictException,
} from '@nestjs/common';
import { PrismaService } from '../../../prisma/prisma.service';
import { CreateUnitDto, UpdateUnitDto } from './dto/unit.dto';

@Injectable()
export class UnitsService {
  constructor(private readonly prisma: PrismaService) {}

  async create(dto: CreateUnitDto) {
    // Ensure property exists
    const property = await this.prisma.tenantClient.property.findFirst({
      where: { id: dto.propertyId, deletedAt: null },
    });

    if (!property) throw new NotFoundException('PROPERTY_NOT_FOUND');

    // Check for duplicate unit names in the same property
    const existing = await this.prisma.tenantClient.unit.findFirst({
      where: { propertyId: dto.propertyId, name: dto.name, deletedAt: null },
    });

    if (existing)
      throw new ConflictException('UNIT_NAME_ALREADY_EXISTS_IN_PROPERTY');

    return this.prisma.tenantClient.unit.create({
      data: dto,
    });
  }

  async findAll() {
    return this.prisma.tenantClient.unit.findMany({
      where: { deletedAt: null },
      include: { property: { select: { name: true } } },
      orderBy: { createdAt: 'desc' },
    });
  }

  // THIS IS THE METHOD THAT FETCHES THE INDIVIDUAL UNIT DETAILS
  async findOne(id: string) {
    const unit = await this.prisma.tenantClient.unit.findFirst({
      where: { id, deletedAt: null },
      include: { property: true },
    });

    if (!unit) throw new NotFoundException('UNIT_NOT_FOUND');
    return unit;
  }

  async update(id: string, dto: UpdateUnitDto) {
    await this.findOne(id); // Check existence
    return this.prisma.tenantClient.unit.update({
      where: { id },
      data: dto,
    });
  }

  async remove(id: string) {
    await this.findOne(id); // Check existence
    return this.prisma.tenantClient.unit.update({
      where: { id },
      data: { deletedAt: new Date() },
    });
  }
}

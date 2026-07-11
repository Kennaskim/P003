import { Controller, Get, Post, Body, Param, Put, UseGuards, UseInterceptors, Query } from '@nestjs/common';
import { ApiTags, ApiOperation, ApiBearerAuth, ApiQuery } from '@nestjs/swagger';
import { RentInvoicesService } from './rent-invoices.service';
import { CreateRentInvoiceDto, UpdateRentInvoiceDto } from './dto/rent-invoice.dto';
import { JwtAuthGuard } from '../../common/guards/jwt-auth.guard';
import { RolesGuard } from '../../common/guards/roles.guard';
import { TenantInterceptor } from '../../common/interceptors/tenant.interceptor';
import { Roles } from '../../common/decorators/roles.decorator';
import { UserRole } from '@prisma/client';

@ApiTags('Billing & Invoices')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard, RolesGuard)
@UseInterceptors(TenantInterceptor)
@Roles(UserRole.SUPER_ADMIN, UserRole.PROPERTY_MANAGER, UserRole.LANDLORD, UserRole.ACCOUNTANT)
@Controller('rent-invoices')
export class RentInvoicesController {
    constructor(private readonly rentInvoicesService: RentInvoicesService) { }

    @ApiOperation({ summary: 'Manually generate a rent invoice' })
    @Post()
    async create(@Body() createDto: CreateRentInvoiceDto) {
        const data = await this.rentInvoicesService.create(createDto);
        return { success: true, data, message: 'Invoice generated successfully' };
    }

    @ApiOperation({ summary: 'Get all invoices across all tenants' })
    @ApiQuery({ name: 'rentalAgreementId', required: false, type: String })
    @Get()
    async findAll(@Query('rentalAgreementId') rentalAgreementId?: string) {
        const data = await this.rentInvoicesService.findAll(rentalAgreementId);
        return { success: true, data };
    }

    @ApiOperation({ summary: 'Get a specific rent invoice by ID' })
    @Get(':id')
    async findOne(@Param('id') id: string) {
        const data = await this.rentInvoicesService.findOne(id);
        return { success: true, data };
    }

    @ApiOperation({ summary: 'Update a specific rent invoice (e.g., mark as paid)' })
    @Put(':id')
    async update(@Param('id') id: string, @Body() updateDto: UpdateRentInvoiceDto) {
        const data = await this.rentInvoicesService.update(id, updateDto);
        return { success: true, data };
    }
    @ApiOperation({ summary: 'Record a manual payment (Cash, Bank, M-Pesa)' })
    @Post(':id/record-payment')
    async recordPayment(
        @Param('id') id: string,
        @Body() dto: { amount: number; method: string; reference?: string }
    ) {
        const data = await this.rentInvoicesService.recordPayment(id, dto);
        return { success: true, data, message: 'Payment recorded successfully' };
    }
}

import {
  Controller,
  Get,
  Post,
  Body,
  Param,
  Patch,
  Delete,
  UseGuards,
  UseInterceptors,
} from '@nestjs/common';
import { ApiTags, ApiOperation, ApiBearerAuth } from '@nestjs/swagger';
import { UnitsService } from './units.service';
import { CreateUnitDto, UpdateUnitDto } from './dto/unit.dto';
import { JwtAuthGuard } from '../../common/guards/jwt-auth.guard';
import { RolesGuard } from '../../common/guards/roles.guard';
import { TenantInterceptor } from '../../common/interceptors/tenant.interceptor';
import { Roles } from '../../common/decorators/roles.decorator';
import { UserRole } from '@prisma/client';
import { Audit } from '../../common/decorators/audit.decorator.js';

@ApiTags('Units')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard, RolesGuard)
@UseInterceptors(TenantInterceptor)
@Roles(UserRole.SUPER_ADMIN, UserRole.PROPERTY_MANAGER, UserRole.LANDLORD)
@Controller('units')
export class UnitsController {
  constructor(private readonly unitsService: UnitsService) {}

  @ApiOperation({ summary: 'Create a new unit' })
  @Post()
  @Audit('CREATE_UNIT', 'UNIT')
  async create(@Body() createUnitDto: CreateUnitDto) {
    const data = await this.unitsService.create(createUnitDto);
    return { success: true, data, message: 'Unit created successfully' };
  }

  @ApiOperation({ summary: 'Get all units for the current tenant' })
  @Get()
  async findAll() {
    const data = await this.unitsService.findAll();
    return { success: true, data };
  }

  // THIS IS THE NEW ENDPOINT FIXING YOUR 404 ERROR
  @ApiOperation({ summary: 'Get a specific unit by ID' })
  @Get(':id')
  async findOne(@Param('id') id: string) {
    const data = await this.unitsService.findOne(id);
    return { success: true, data };
  }

  @ApiOperation({ summary: 'Update a unit by ID' })
  @Patch(':id')
  @Audit('UPDATE_UNIT', 'UNIT')
  async update(@Param('id') id: string, @Body() updateUnitDto: UpdateUnitDto) {
    const data = await this.unitsService.update(id, updateUnitDto);
    return { success: true, data, message: 'Unit updated successfully' };
  }

  @ApiOperation({ summary: 'Delete a unit by ID' })
  @Delete(':id')
  @Audit('DELETE_UNIT', 'UNIT')
  async remove(@Param('id') id: string) {
    await this.unitsService.remove(id);
    return { success: true, message: 'Unit deleted successfully' };
  }
}

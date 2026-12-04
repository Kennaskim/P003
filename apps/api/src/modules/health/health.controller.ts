import { Controller, Get } from '@nestjs/common';
import { Public } from '../../common/decorators/public.decorator';

@Controller('health')
export class HealthController {
    @Public() // Bypasses JWT Auth Guard
    @Get()
    check() {
        return {
            success: true,
            data: {
                status: 'operational',
                timestamp: new Date().toISOString(),
                environment: process.env.NODE_ENV || 'development',
            },
            message: 'System is healthy',
        };
    }
}
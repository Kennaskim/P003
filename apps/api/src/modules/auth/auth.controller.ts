import { Controller, UnauthorizedException, Post, Body, Res, Req, UseGuards } from '@nestjs/common';
import { ApiTags, ApiOperation, ApiResponse, ApiBearerAuth } from '@nestjs/swagger';
import { Throttle } from '@nestjs/throttler';
import express from 'express';
import { AuthService } from './auth.service.js';
import { RegisterDto, LoginDto } from './dto/auth.dto.js';
import { JwtAuthGuard } from '../../common/guards/jwt-auth.guard.js';
import { Public } from '../../common/decorators/public.decorator.js';

@ApiTags('Auth')
@Controller('auth')
export class AuthController {
    constructor(private readonly authService: AuthService) { }

    @ApiOperation({ summary: 'Register a new property management agency' })
    @ApiResponse({ status: 201, description: 'Tenant created successfully.' })
    @ApiResponse({ status: 400, description: 'Bad Request - Validation failed.' })
    // Enforce strict rate limit: 5 attempts per 60 seconds
    @Throttle({ default: { limit: 5, ttl: 60000 } })
    @Public()
    @Post('register')
    async register(@Body() dto: RegisterDto, @Req() req: express.Request, @Res({ passthrough: true }) res: express.Response) {
        const ip = req.ip || req.socket.remoteAddress;
        const { accessToken, refreshToken, user } = await this.authService.register(dto, ip);

        this.setRefreshCookie(res, refreshToken);

        return {
            success: true,
            data: { accessToken, user },
            message: 'Registration successful',
        };
    }

    @ApiOperation({ summary: 'Log in to an existing tenant account' })
    @ApiResponse({ status: 200, description: 'Successfully logged in and JWT generated.' })
    @ApiResponse({ status: 401, description: 'Invalid credentials.' })
    // Enforce strict rate limit: 5 attempts per 60 seconds
    @Throttle({ default: { limit: 5, ttl: 60000 } })
    @Public()
    @Post('login')
    async login(@Body() dto: LoginDto, @Req() req: express.Request, @Res({ passthrough: true }) res: express.Response) {
        const ip = req.ip || req.socket.remoteAddress;
        const { accessToken, refreshToken, user } = await this.authService.login(dto, ip);

        this.setRefreshCookie(res, refreshToken);

        return {
            success: true,
            data: { accessToken, user },
        };
    }

    @ApiOperation({ summary: 'Log out and clear refresh token cookie' })
    @ApiResponse({ status: 200, description: 'Logged out successfully.' })
    @ApiBearerAuth()
    @UseGuards(JwtAuthGuard) // Protect this route so we know who is logging out
    @Post('logout')
    async logout(@Req() req: any, @Res({ passthrough: true }) res: express.Response) {
        const ip = req.ip || req.socket.remoteAddress;

        // Extract user data from the JWT payload attached by the guard
        const userId = req.user?.sub || req.user?.id;
        const tenantId = req.user?.tenantId;

        // Log the logout event
        if (userId && tenantId) {
            await this.authService.logAuthEvent(tenantId, userId, 'LOGOUT', ip);
        }

        res.clearCookie('refresh_token');
        return { success: true, message: 'Logged out successfully' };
    }

    private setRefreshCookie(res: express.Response, token: string) {
        res.cookie('refresh_token', token, {
            httpOnly: true,
            secure: process.env.NODE_ENV === 'production',
            sameSite: 'lax',
            maxAge: 7 * 24 * 60 * 60 * 1000, // 7 days
        });
    }
    @ApiOperation({ summary: 'Rotate refresh token' })
    @ApiResponse({ status: 200, description: 'New access token generated.' })
    @Public()
    @Post('refresh')
    async refresh(@Req() req: express.Request, @Res({ passthrough: true }) res: express.Response) {
        const refreshToken = req.cookies?.['refresh_token'];

        if (!refreshToken) {
            throw new UnauthorizedException('No refresh token found');
        }

        const { accessToken, refreshToken: newRefreshToken, user } = await this.authService.refresh(refreshToken);

        // Set the new rotated refresh token
        this.setRefreshCookie(res, newRefreshToken);

        return {
            success: true,
            data: { accessToken, user },
            message: 'Token refreshed successfully',
        };
    }
    @ApiOperation({ summary: 'Request password reset email' })
    @Public()
    @Post('forgot-password')
    async forgotPassword(@Body('email') email: string) {
        await this.authService.requestPasswordReset(email);
        // Always return success to prevent email enumeration attacks
        return { success: true, message: 'If that email exists, a reset link has been sent.' };
    }

    @ApiOperation({ summary: 'Reset password using token' })
    @Public()
    @Post('reset-password')
    async resetPassword(@Body() body: any) {
        const { token, newPassword } = body;
        await this.authService.resetPassword(token, newPassword);
        return { success: true, message: 'Password has been successfully reset.' };
    }
}

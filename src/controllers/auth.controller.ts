import { Body, Controller, Post, Req, Res, UnauthorizedException } from "@nestjs/common";
import type { Response, Request } from "express";

import { SignupDto } from "../dto/signup.dto.js";
import { AuthService } from "../services/auth.service.js";
import { LoginDto } from "../dto/login.dto.js";
import { VerifyEmailDto } from "../dto/verify-email.dto.js";
import { ResendOtpDto } from "../dto/resend-otp.dto.js";
import { MILLISECONDS_FOR_30_DAYS } from "../utils/constants.js";
import { ForgotPasswordDto } from "../dto/forgot-password.dto.js";
import { ResetPasswordDto } from "../dto/reset-password.dto.js";

@Controller('auth')
export class AuthController {

    constructor(
        private readonly authService: AuthService,
    ) { }

    @Post('signup')
    async signup(@Body() body: SignupDto) { //TODO: validate response and response type
        const { email, password } = body;
        return await this.authService.signup(email, password);
    }

    @Post('verify-email')
    async verifyEmail(@Body() body: VerifyEmailDto) {
        const { email, otp } = body;
        return await this.authService.verifyEmail(email, otp);
    }

    @Post('resend-otp')
    async resendOtp(@Body() body: ResendOtpDto) {
        const { email } = body;
        return await this.authService.resendOtp(email);
    }

    @Post('login')
    async login(
        @Body() body: LoginDto,
        @Res({ passthrough: true }) res: Response,
        @Req() req: Request,
    ) {
        const { email, password } = body;
        const { accessToken, refreshToken } = await this.authService.login(email, password, req.headers['user-agent'] || '');

        res.cookie('refreshToken', refreshToken, {
            httpOnly: true,
            secure: true,
            sameSite: 'strict',
            maxAge: MILLISECONDS_FOR_30_DAYS,
            path: '/auth',
        })
        return { accessToken };
    }

    @Post('refresh')
    async refresh(
        @Res({ passthrough: true }) res: Response,
        @Req() req: Request,
    ) {
        try {
            const refreshToken = req.cookies.refreshToken;

            if (!refreshToken) {
                throw new UnauthorizedException('Refresh token not found');
            }

            const { accessToken, refreshToken: newRefreshToken } = await this.authService.refresh(refreshToken);

            res.cookie('refreshToken', newRefreshToken, {
                httpOnly: true,
                secure: true,
                sameSite: 'strict',
                maxAge: MILLISECONDS_FOR_30_DAYS,
                path: '/auth',
            })

            return { accessToken };
        }
        catch (error) {
            res.clearCookie('refreshToken', {
                path: '/auth',
            });

            throw error;
        }
    }

    @Post('logout')
    async logout(
        @Res({ passthrough: true }) res: Response,
        @Req() req: Request,) {
        const refreshToken = req.cookies.refreshToken;

        if (refreshToken) {
            await this.authService.logout(refreshToken);
        }

        res.clearCookie('refreshToken', {
            path: '/auth',
        });

        return { message: 'Logged out successfully' };
    }

    @Post('forgot-password')
    async forgotPassword(@Body() body: ForgotPasswordDto) {
        const { email } = body;
        return await this.authService.forgotPassword(email);
    }

    @Post('reset-password')
    async resetPassword(
        @Body() body: ResetPasswordDto,
        @Res({ passthrough: true }) res: Response
    ) {
        const { email, otp, newPassword } = body;
        const response = await this.authService.resetPassword(email, otp, newPassword);

        res.clearCookie('refreshToken', {
            path: '/auth',
        });

        return response;
    }
}
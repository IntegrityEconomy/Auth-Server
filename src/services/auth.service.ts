import { Injectable, ConflictException, UnauthorizedException, ForbiddenException, NotFoundException, BadRequestException } from "@nestjs/common";
import { InjectRepository } from "@nestjs/typeorm";
import { Repository } from "typeorm";

import { User } from "../entities/user.entity.js";
import { JwtTokenService } from "./jwt.service.js";
import { RefreshToken } from "../entities/refresh-token.entity.js";
import { CryptoService } from "./crypto.service.js";
import { OtpService } from "./otp.service.js";
import { EmailOtpPurpose, MILLISECONDS_FOR_90_DAYS } from "../utils/constants.js";
import { EmailService } from "./email.service.js";

@Injectable()
export class AuthService {
    constructor(
        @InjectRepository(User)
        private readonly userRepository: Repository<User>,
        @InjectRepository(RefreshToken)
        private readonly refreshTokenRepository: Repository<RefreshToken>,
        private readonly jwtTokenService: JwtTokenService,
        private readonly otpService: OtpService,
        private readonly cryptoService: CryptoService,
        private readonly emailService: EmailService
    ) { }

    async signup(email: string, password: string) {
        //TODO: handle concurrancy race conditions where 2 clicks happen to signup and one leads to duplicate or if unique constarint -> error
        const existingUser = await this.userRepository.findOne({ where: { email } });

        if (existingUser) {
            throw new ConflictException('Email already Registered');
        }

        const hashedPassword = await this.cryptoService.hashData(password);

        const user = this.userRepository.create({ email, password: hashedPassword });

        const savedUser = await this.userRepository.save(user);

        const otp = await this.otpService.generateOtp(savedUser.id, EmailOtpPurpose.VERIFY_EMAIL);

        try {
            await this.emailService.sendOtpEmail(email, otp);
        } catch (error) {
            throw new Error('failed to send email. Please try resending.');
        }

        return {
            message: 'User created successfully',
            email: email,
        }

    }

    async verifyEmail(email: string, otp: string) {
        const user = await this.userRepository.findOne({ where: { email } });
        if (!user) {
            throw new NotFoundException('User not found');
        }
        if (user.emailVerified) {
            throw new BadRequestException('Email already verified');
        }
        await this.otpService.verifyOtp(user.id, EmailOtpPurpose.VERIFY_EMAIL, otp);
        user.emailVerified = true;
        await this.userRepository.save(user);
        return {
            message: 'Email verified successfully',
        }
    }

    async resendOtp(email: string) {
        const user = await this.userRepository.findOne({ where: { email } });

        if (!user) {
            throw new NotFoundException('Email not registered');
        }
        if (user.emailVerified) {
            throw new BadRequestException('Email already verified');
        }

        //TODO: can add server side rate limiting by using LastSentAt column and 30sec timeout
        const otp = await this.otpService.generateOtp(user.id, EmailOtpPurpose.VERIFY_EMAIL);

        try {
            await this.emailService.sendOtpEmail(email, otp);
        } catch (error) {
            throw new Error('failed to send email. Please try resending.');
        }

        return {
            message: 'OTP sent successfully',
            email: email,
        }
    }

    async login(email: string, password: string, deviceInfo: string) {
        const user = await this.userRepository.findOne({ where: { email } });

        if (!user) {
            throw new UnauthorizedException('Invalid credentials');
        }

        const isMacthed = await this.cryptoService.verifyData(user.password, password);

        if (!isMacthed) {
            throw new UnauthorizedException('Invalid credentials');
        }

        if (!user.emailVerified) {
            throw new ForbiddenException('Email not verified');
        }

        const accessToken = await this.jwtTokenService.getAccessToken(user.id);

        const refreshSessionId = this.cryptoService.generateRandomSesssionId();
        const refreshToken = await this.jwtTokenService.getRefreshToken(user.id, refreshSessionId);

        const hashedRefreshToken = await this.cryptoService.hashData(refreshToken);

        const refreshTokenEntity = this.refreshTokenRepository.create({
            userId: user.id,
            sessionId: refreshSessionId,
            hashedToken: hashedRefreshToken,
            expriesAt: new Date(Date.now() + MILLISECONDS_FOR_90_DAYS),
            isRevoked: false,
            deviceInfo: deviceInfo,
        })

        await this.refreshTokenRepository.save(refreshTokenEntity);

        return {
            accessToken,
            refreshToken,
        }
    }

    async refresh(refreshToken: string) {
        //TODO write interfaces
        let decoded: any;
        try {
            decoded = await this.jwtTokenService.verifyRefreshToken(refreshToken);
        } catch (error) {
            throw new UnauthorizedException('Invalid refresh token');
        }

        const { userId, sessionId } = decoded;

        const sessionRecord = await this.refreshTokenRepository.findOne({ where: { sessionId, userId } });
        if (!sessionRecord || sessionRecord.isRevoked) {
            throw new UnauthorizedException('Invalid refresh token');
        }

        if (sessionRecord.expriesAt < new Date()) {
            throw new UnauthorizedException('Refresh token has expired');
        }

        const isTokenValid = await this.cryptoService.verifyData(sessionRecord.hashedToken, refreshToken);
        if (!isTokenValid) {
            await this.revokeAllUserSessions(userId);
            throw new ForbiddenException('Security violation detected. Please login again.');
        }

        const newRefreshToken = await this.jwtTokenService.getRefreshToken(userId, sessionId);
        const newHashesRefreshToken = await this.cryptoService.hashData(newRefreshToken);

        sessionRecord.hashedToken = newHashesRefreshToken;
        sessionRecord.lastUsedAt = new Date();

        await this.refreshTokenRepository.save(sessionRecord);

        const accessToken = await this.jwtTokenService.getAccessToken(userId);

        return {
            accessToken,
            refreshToken: newRefreshToken,
        }
    }

    async logout(refreshToken: string) {

        try {
            const { userId, sessionId } = await this.jwtTokenService.verifyRefreshToken(refreshToken);

            const sessionRecord = await this.refreshTokenRepository.findOne({ where: { sessionId, userId } });

            if (sessionRecord) {
                sessionRecord.isRevoked = true;
                await this.refreshTokenRepository.save(sessionRecord);
            }
        }
        catch {
            // swallow errors intentionally:
            // - token could be expired, invalid, missing, etc.
            // - user still wants to be "logged out"
        }
        return {
            message: 'Logged out successfully',
        }
    }


    private async revokeAllUserSessions(userId: string) {
        await this.refreshTokenRepository.update({ userId }, { isRevoked: true });
    }

    async forgotPassword(email: string) {
        const user = await this.userRepository.findOne({ where: { email } });
        if (user) {
            const otp = await this.otpService.generateOtp(user.id, EmailOtpPurpose.RESET_PASSWORD);

            try {
                await this.emailService.sendOtpEmail(email, otp);
            } catch (error) {
                throw new Error('failed to send email. Please try resending.');
            }
        }
        // Don't reveal if email exists or not (security best practice)
        // Return success message even if user doesn't exist
        return {
            message: 'If an account with that email exists, a password reset code has been sent.',
        };
    }

    async resetPassword(email: string, otp: string, newPassword: string) {
        const user = await this.userRepository.findOne({ where: { email } });
        if (!user){
            throw new NotFoundException('User not found');
        }

        await this.otpService.verifyOtp(user.id, EmailOtpPurpose.RESET_PASSWORD, otp);
        
        user.password= await this.cryptoService.hashData(newPassword);

        await this.userRepository.save(user);

        await this.revokeAllUserSessions(user.id);

        return {
            message: 'Password reset successfully. Please login with your new password.',
        }
    }
}
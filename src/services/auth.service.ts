import { Injectable, ConflictException, UnauthorizedException, ForbiddenException, NotFoundException, BadRequestException } from "@nestjs/common";
import { InjectRepository } from "@nestjs/typeorm";
import { Repository } from "typeorm";

import { User } from "../entities/user.entity.js";
import { JwtTokenService } from "./jwt.service.js";
import { RefreshToken } from "../entities/refresh-token.entity.js";
import { CryptoService } from "./crypto.service.js";
import { OtpService } from "./otp.service.js";

@Injectable()
export class AuthService {
    constructor(
        @InjectRepository(User)
        private readonly userRepository: Repository<User>,
        @InjectRepository(RefreshToken)
        private readonly refreshTokenRepository: Repository<RefreshToken>,
        private readonly jwtTokenService: JwtTokenService,
        private readonly otpService: OtpService,
        private readonly cryptoService: CryptoService
    ) { }

    async signup(email: string, password: string) {
        const existingUser = await this.userRepository.findOne({ where: { email } });

        if (existingUser) {
            throw new ConflictException('Email already Registered');
        }

        const hashedPassword = await this.cryptoService.hashData(password);

        const user = this.userRepository.create({ email, password: hashedPassword });

        const savedUser = await this.userRepository.save(user);

        const otp = await this.otpService.generateOtp(savedUser.id, savedUser.email);

        //TODO: send email with otp and remove this

        //TODO: what is approtiate response
        return {
            message: 'User created successfully',
            userId: savedUser.id,
            email: savedUser.email,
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
        await this.otpService.verifyOtp(user.id, otp);
        user.emailVerified = true;
        await this.userRepository.save(user);
        return {
            message: 'Email verified successfully',
        }
    }

    async resendOtp(email:string){
        const user = await this.userRepository.findOne({ where: { email } });

        if (!user) {
            throw new NotFoundException('Email not registered');
        }
        if (user.emailVerified) {
            throw new BadRequestException('Email already verified');
        }
        const otp = await this.otpService.generateOtp(user.id, user.email);
        //TODO: send email with otp and remove this
        return {
            message : 'OTP sent successfully',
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
            expriesAt: new Date(Date.now() + 1000 * 60 * 60 * 24 * 90), // 90 days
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
        let decoded:any;
        try {
            decoded = await this.jwtTokenService.verifyRefreshToken(refreshToken);
        } catch (error) {
            throw new UnauthorizedException('Invalid refresh token');
        }

        const { userId, sessionId } = decoded;

        const sessionRecord = await this.refreshTokenRepository.findOne({ where: { sessionId, userId } });
        //TODO: what to do relogin for all errors?
        if (!sessionRecord || sessionRecord.isRevoked) {
            throw new UnauthorizedException('Invalid refresh token');
        }

        if (sessionRecord.expriesAt < new Date()) {
            throw new UnauthorizedException('Refresh token has expired');
        }

        const isTokenValid = await this.cryptoService.verifyData(sessionRecord.hashedToken,refreshToken);
        if (!isTokenValid) {
            await this.revokeAllUserSessions(userId);
            throw new ForbiddenException('Security violation detected. Please login again.');
        }

        // TODO: when is revoked? if expire replace? refresh implies replce or revoke old and create new?
        const newRefreshSessionId = this.cryptoService.generateRandomSesssionId();
        const newRefreshToken = await this.jwtTokenService.getRefreshToken(userId, newRefreshSessionId);
        const newHashesRefreshToken = await this.cryptoService.hashData(newRefreshToken);

        sessionRecord.sessionId = newRefreshSessionId;
        sessionRecord.hashedToken = newHashesRefreshToken;
        
        await this.refreshTokenRepository.save(sessionRecord);

        const accessToken = await this.jwtTokenService.getAccessToken(userId);

        return{
            accessToken,
            refreshToken: newRefreshToken,
        }
    }

    async logout(refreshToken:string){

        //TODO: no need of validation checks as refresh?
        const { userId, sessionId } = await this.jwtTokenService.verifyRefreshToken(refreshToken);

        const sessionRecord = await this.refreshTokenRepository.findOne({ where: { sessionId, userId } });

        if (sessionRecord) {
            sessionRecord.isRevoked = true;
            await this.refreshTokenRepository.save(sessionRecord);
        }

        return {
            message: 'Logged out successfully',
        }
    }


    private async revokeAllUserSessions(userId:string){
        await this.refreshTokenRepository.update({userId}, {isRevoked: true});
    }


}
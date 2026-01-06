import { BadRequestException, Injectable, NotFoundException } from "@nestjs/common";
import { InjectRepository } from "@nestjs/typeorm";
import { Repository } from "typeorm";

import { EmailOtp } from "../entities/email-otp.entity.js";
import { CryptoService } from "./crypto.service.js";
import { EmailOtpPurpose, MAX_EMAIL_OTP_ATTEMPTS, MILLISECONDS_FOR_5_MINUTES } from "../utils/constants.js";

@Injectable()
export class OtpService {
    constructor(
        @InjectRepository(EmailOtp)
        private readonly emailOtpRepository: Repository<EmailOtp>,
        private readonly cryptoService: CryptoService
    ) { }

    async generateOtp(userId: string, purpose: EmailOtpPurpose): Promise<string> {
        //TODO : might need to handle race conditions here, for 2 same otp generation results in duplicate records or email order is not maintained 
        const otp = this.cryptoService.generateEmailOtp();
        const otpHash = await this.cryptoService.hashData(otp);

        await this.emailOtpRepository.upsert({
            userId,
            purpose,
            otpHash,
            expiresAt: new Date(Date.now() + MILLISECONDS_FOR_5_MINUTES),
            attempts: 0,
            maxAttempts: MAX_EMAIL_OTP_ATTEMPTS,
            usedAt: null,
        },
            ['userId', 'purpose'],
        );

        return otp;
    }

    async verifyOtp(userId: string, purpose: EmailOtpPurpose, otp: string): Promise<boolean> {
        //TODO : might need to handle race conditions here, for 2 wrong otp attempts result only 1 attempt 
        const otpRecord = await this.emailOtpRepository.findOne({ where: { userId, purpose } });
        if (!otpRecord || otpRecord.usedAt) {
            throw new BadRequestException('Invalid OTP');
        }

        if (otpRecord.expiresAt < new Date()) {
            throw new BadRequestException('OTP has expired');
        }

        if (otpRecord.attempts >= otpRecord.maxAttempts) {
            throw new BadRequestException('Too many attempts. Please request a new OTP.');
        }

        const isOtpValid = await this.cryptoService.verifyData(otpRecord.otpHash, otp);

        if (!isOtpValid) {
            await this.emailOtpRepository.increment({userId,purpose}, 'attempts', 1);
            throw new BadRequestException('Invalid OTP');
        }
        otpRecord.usedAt = new Date();
        await this.emailOtpRepository.save(otpRecord);

        return true;
    }
}
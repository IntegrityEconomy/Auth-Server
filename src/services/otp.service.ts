import { BadRequestException, Injectable, NotFoundException } from "@nestjs/common";
import { InjectRepository } from "@nestjs/typeorm";
import { Repository } from "typeorm";

import { EmailOtp } from "../entities/email-otp.entity.js";
import { CryptoService } from "./crypto.service.js";

@Injectable()
export class OtpService {
    constructor(
        @InjectRepository(EmailOtp)
        private readonly emailOtpRepository: Repository<EmailOtp>,
        private readonly cryptoService: CryptoService
    ) { }

    async generateOtp(userId: string, email: string): Promise<string> {
        await this.emailOtpRepository.delete({ userId });

        const otp = this.cryptoService.generateEmailOtp();
        const otpHash = await this.cryptoService.hashData(otp);

        const otpRecord = this.emailOtpRepository.create({
            userId,
            otphash: otpHash,
            expriesAt: new Date(Date.now() + 1000 * 60 * 5), // 5 minutes
        })
        await this.emailOtpRepository.save(otpRecord);

        return otp;
    }

    async verifyOtp(userId: string, otp: string): Promise<boolean> {
        const otpRecord = await this.emailOtpRepository.findOne({ where: { userId } });
        if (!otpRecord) {
            throw new NotFoundException('OTP not found');
        }

        if (otpRecord.expriesAt < new Date()) {
            throw new BadRequestException('OTP has expired');
        }

        if (otpRecord.attempts >= otpRecord.maxAttempts) {
            throw new BadRequestException('Too many attempts. Please request a new OTP.');
        }

        const isOtpValid = await this.cryptoService.verifyData(otpRecord.otphash, otp);
        if (!isOtpValid) {
            otpRecord.attempts++;
            await this.emailOtpRepository.save(otpRecord);
            throw new BadRequestException('Invalid OTP');
        }

        return true;
    }
}
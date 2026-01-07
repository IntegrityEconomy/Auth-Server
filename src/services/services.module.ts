import { Module } from "@nestjs/common";
import { TypeOrmModule } from "@nestjs/typeorm";
import { ConfigModule } from "@nestjs/config";
import { JwtModule } from "@nestjs/jwt";

import { AuthService } from "./auth.service.js";
import { User } from "../entities/user.entity.js";
import { JwtTokenService } from "./jwt.service.js";
import { CryptoService } from "./crypto.service.js";
import { RefreshToken } from "../entities/refresh-token.entity.js";
import { EmailOtp } from "../entities/email-otp.entity.js";
import { OtpService } from "./otp.service.js";
import { EmailService } from "./email.service.js";

@Module({
  imports: [TypeOrmModule.forFeature([User,RefreshToken,EmailOtp]),ConfigModule,JwtModule],
  providers: [AuthService, JwtTokenService,CryptoService,OtpService,EmailService],
  exports: [AuthService,JwtTokenService],
})
export class ServicesModule {}
import { Module } from "@nestjs/common";
import { TypeOrmModule } from "@nestjs/typeorm";
import { User } from "./user.entity.js";
import { RefreshToken } from "./refresh-token.entity.js";
import { EmailOtp } from "./email-otp.entity.js";

@Module({
  imports: [TypeOrmModule.forFeature([User, RefreshToken, EmailOtp])],
  exports: [TypeOrmModule],
})
export class EntitiesModule {}
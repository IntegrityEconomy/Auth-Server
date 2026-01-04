import { Module } from "@nestjs/common";
import { TypeOrmModule } from "@nestjs/typeorm";
import { ConfigModule } from "@nestjs/config";
import { JwtModule } from "@nestjs/jwt";

import { AuthService } from "./auth.service.js";
import { User } from "../entities/user.js";
import { JwtTokenService } from "./jwt.service.js";
import { CryptoService } from "./crypto.service.js";
import { RefreshToken } from "../entities/refresh-token.entity.js";

@Module({
  imports: [TypeOrmModule.forFeature([User,RefreshToken]),ConfigModule,JwtModule],
  providers: [AuthService, JwtTokenService,CryptoService],
  exports: [AuthService,JwtTokenService],
})
export class ServicesModule {}
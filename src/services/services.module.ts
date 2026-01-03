import { Module } from "@nestjs/common";
import { TypeOrmModule } from "@nestjs/typeorm";
import { ConfigModule } from "@nestjs/config";
import { JwtModule } from "@nestjs/jwt";

import { PasswordService } from "./password.service.js";
import { AuthService } from "./auth.service.js";
import { User } from "../entities/user.js";
import { JwtTokenService } from "./jwt.service.js";

@Module({
  imports: [TypeOrmModule.forFeature([User]),ConfigModule,JwtModule],
  providers: [PasswordService,AuthService, JwtTokenService],
  exports: [PasswordService,AuthService,JwtTokenService],
})
export class ServicesModule {}
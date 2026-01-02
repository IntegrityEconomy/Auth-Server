import { Module } from "@nestjs/common";
import { TypeOrmModule } from "@nestjs/typeorm";

import { PasswordService } from "./password.service.js";
import { AuthService } from "./auth.service.js";
import { User } from "../entities/user.js";

@Module({
  imports: [TypeOrmModule.forFeature([User])],
  providers: [PasswordService,AuthService],
  exports: [PasswordService,AuthService],
})
export class ServicesModule {}
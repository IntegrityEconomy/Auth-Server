import { Body, Controller, Post } from "@nestjs/common";

import { SignupDto } from "../dto/signup.dto.js";
import { AuthService } from "../services/auth.service.js";

@Controller('auth')
export class AuthController{

    constructor(
        private readonly authService: AuthService,
    ){}

    @Post('signup')
    async signup(@Body() body: SignupDto) {
      const { email, password } = body;
      return await this.authService.signup(email, password);
    }
}
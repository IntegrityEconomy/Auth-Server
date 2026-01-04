import { Body, Controller, Post, Req, Res, UnauthorizedException } from "@nestjs/common";
import type { Response, Request } from "express";

import { SignupDto } from "../dto/signup.dto.js";
import { AuthService } from "../services/auth.service.js";
import type { LoginDto } from "../dto/login.dto.js";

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

    @Post('login')
    async login(
        @Body() body: LoginDto,
        @Res({ passthrough: true }) res: Response,
        @Req() req: Request,
    ) {
      const { email, password } = body;
      const { accessToken, refreshToken } = await this.authService.login(email, password, req.headers['user-agent'] || '');

      //TODO: what is maxage when jwt already has? and what is path?
      res.cookie('refreshToken', refreshToken , {
        httpOnly: true,
        secure: true,
        sameSite: 'strict',
      })
      return {accessToken};
    }

    @Post('refresh')
    async refresh(
        @Res({ passthrough: true }) res: Response,
        @Req() req: Request,
    ){
        const refreshToken =req.cookies.refreshToken;

        if(!refreshToken){
            throw new UnauthorizedException('Refresh token not found');
        }

        const { accessToken, refreshToken: newRefreshToken } = await this.authService.refresh(refreshToken);

        res.cookie('refreshToken', newRefreshToken, {
            httpOnly: true,
            secure: true,
            sameSite: 'strict',
        })

        return { accessToken};
    }

    @Post('logout')
    async logout(        
        @Res({ passthrough: true }) res: Response,
    @Req() req: Request,){
        const refreshToken =req.cookies.refreshToken;

        if(refreshToken){
            await this.authService.logout(refreshToken);
        }

        //TODO: why does clear also need options?
        res.clearCookie('refreshToken',{
            httpOnly: true,
            secure: true,
            sameSite: 'strict',
        });

        return { message:'Logged out successfully'};
    }
}
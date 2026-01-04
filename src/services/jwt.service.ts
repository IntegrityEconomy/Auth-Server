import { Injectable } from "@nestjs/common";
import { ConfigService } from "@nestjs/config";
import { JwtService, JwtSignOptions, JwtVerifyOptions } from "@nestjs/jwt";
import { readFileSync } from "fs";

@Injectable()
export class JwtTokenService {
    private readonly accessTokenPrivateKey: Buffer;
    private readonly refreshTokenPrivateKey: Buffer;
    private readonly refreshTokenPublicKey: Buffer;
    
    constructor(
        private readonly configService: ConfigService,
        private readonly jwtService: JwtService
    ){
        this.accessTokenPrivateKey = readFileSync(this.configService.get('JWT_ACCESS_TOKEN_PRIVATE_KEY_PATH', './keys/access_token/private.pem'));
        this.refreshTokenPrivateKey = readFileSync(this.configService.get('JWT_REFRESH_TOKEN_PRIVATE_KEY_PATH', './keys/refresh_token/private.pem'));
        this.refreshTokenPublicKey = readFileSync(this.configService.get('JWT_REFRESH_TOKEN_PUBLIC_KEY_PATH', './keys/refresh_token/public.pem'));
    }

    async getAccessToken(userId: string): Promise<string>{
        const payload = {
            userId,
            iat: Math.floor(Date.now() / 1000)
        }

        const options:JwtSignOptions = {
            algorithm: 'RS256',
            issuer: this.configService.get('JWT_ISSUER', 'https://auth.zentrais.com'),
            audience: this.configService.get('JWT_AUDIENCE','zentrais-services'),
            expiresIn: this.configService.get('JWT_ACCESS_TOKEN_EXPIRIES_IN','10m'),
            keyid: this.configService.get('JWT_ACCESS_TOKEN_KEY_ID', '1'),
            privateKey: this.accessTokenPrivateKey,
        }

        return this.jwtService.sign(payload, options);
    }

    async getRefreshToken(userId: string, sessionId: string): Promise<string>{
        const payload = {
            userId,
            sessionId,
            iat: Math.floor(Date.now() / 1000)
        }

        const options:JwtSignOptions = {
            algorithm: 'RS256',
            issuer: this.configService.get('JWT_ISSUER', 'https://auth.zentrais.com'),
            audience: this.configService.get('JWT_AUDIENCE','zentrais-services'),
            expiresIn: this.configService.get('JWT_REFRESH_TOKEN_EXPIRIES_IN','30d'),
            keyid: this.configService.get('JWT_REFRESH_TOKEN_KEY_ID', '1'),
            privateKey: this.refreshTokenPrivateKey,
        }

        return this.jwtService.sign(payload, options);
    }

    async verifyRefreshToken(refreshToken:string): Promise<{userId:string, sessionId:string}>{
        const options:JwtVerifyOptions = {
            algorithms: ['RS256'],
            issuer: this.configService.get('JWT_ISSUER', 'https://auth.zentrais.com'),
            audience: this.configService.get('JWT_AUDIENCE','zentrais-services'),
            publicKey: this.refreshTokenPublicKey,
        }
        const decoded = this.jwtService.verify(refreshToken,options)

        return {
            userId: decoded.userId,
            sessionId: decoded.sessionId,
        }

    }
   
}   
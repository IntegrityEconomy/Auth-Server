import { Injectable } from "@nestjs/common";
import { ConfigService } from "@nestjs/config";
import { JwtService, JwtSignOptions } from "@nestjs/jwt";
import { readFileSync } from "fs";

@Injectable()
export class JwtTokenService {
    private readonly privateKey: Buffer;
    constructor(
        private readonly configService: ConfigService,
        private readonly jwtService: JwtService
    ){
        this.privateKey = readFileSync(this.configService.get('JWT_PRIVATE_KEY_PATH', './keys/private.pem'));
    }

    async signToken(userId: number): Promise<string>{
        const payload = {
            userId,
            iat: Math.floor(Date.now() / 1000)
        }

        const options:JwtSignOptions = {
            algorithm: 'RS256',
            issuer: this.configService.get('JWT_ISSUER', 'https://auth.zentrais.com'),
            audience: this.configService.get('JWT_AUDIENCE','zentrais-services'),
            expiresIn: this.configService.get('JWT_EXPIRES_IN','10m'),
            keyid: this.configService.get('JWT_KEYID', '1'),
            privateKey: this.privateKey,
        }

        const token = this.jwtService.sign(payload, options);
        return token;
    }

   
}   
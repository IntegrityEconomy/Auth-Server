import { Injectable } from "@nestjs/common";
import argon2 from "argon2";
import { randomUUID } from "crypto";

@Injectable()
export class CryptoService{
    generateRandomSesssionId(): string {
        return randomUUID();
      }
    //TODO : add error handling
    async hashData(data:string): Promise<string>{
        const options = {
            type:  argon2.argon2id,
        }
        return await argon2.hash(data, options);
    }

    async verifyData(hashedData:string, enteredData:string): Promise<boolean>{
        return await argon2.verify(hashedData, enteredData);
    }

    generateEmailOtp(length: number = 6): string{
        const digits = '0123456789';
        let otp='';
        for(let i=0;i<length;i++){
            otp += digits[Math.floor(Math.random() * 10)];
        }
        return otp;
    }


}
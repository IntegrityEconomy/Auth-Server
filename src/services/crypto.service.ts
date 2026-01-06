import { Injectable } from "@nestjs/common";
import argon2 from "argon2";
import { randomInt, randomUUID } from "crypto";

@Injectable()
export class CryptoService{
    generateRandomSesssionId(): string {
        return randomUUID();
      }
    async hashData(data:string): Promise<string>{
        const options = {
            type:  argon2.argon2id,
        }
        //TODO: change to better perf hashing for tokens(SHA256)
        return await argon2.hash(data, options);
    }

    async verifyData(hashedData:string, enteredData:string): Promise<boolean>{
        return await argon2.verify(hashedData, enteredData);
    }

    generateEmailOtp(length: number = 6): string{
        let otp='';
        //TODO: change to alphanumaric otp
        for(let i=0;i<length;i++){
            otp += randomInt(0, 10).toString();
        }
        return otp;
    }


}
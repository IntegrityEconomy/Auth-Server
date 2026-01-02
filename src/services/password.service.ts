import { Injectable } from "@nestjs/common"
import argon2 from "argon2"

@Injectable()
export class PasswordService {
    private readonly options = {
        type:  argon2.argon2id,
    }
    async hashPassword(password:string): Promise<string>{
        const hashedPassword = await argon2.hash(password, this.options);
        return hashedPassword;
    }

    async verifyPassword(hashedPassword:string, enteredPassword:string): Promise<boolean>{
        const isMatched = await argon2.verify(hashedPassword, enteredPassword);
        return isMatched;
    }
}
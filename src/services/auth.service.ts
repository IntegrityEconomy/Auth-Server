import { Injectable,ConflictException } from "@nestjs/common";
import { InjectRepository } from "@nestjs/typeorm";
import { Repository } from "typeorm";

import { User } from "../entities/user.js";
import { PasswordService } from "./password.service.js";

@Injectable()
export class AuthService {
    constructor(
        @InjectRepository(User)
        private readonly userRepository: Repository<User>,
        private readonly passwordService: PasswordService,
    ){}

    async signup(email:string,password:string){
        const existingUser = await this.userRepository.findOne({where:{email}});

        if(existingUser){
            throw new ConflictException('Email already Registered');
        }

        const hashedPassword = await this.passwordService.hashPassword(password);

        const user = this.userRepository.create({email,password: hashedPassword});

        const savedUser = await this.userRepository.save(user);

        //TODO: what is approtiate response
        return {
            message: 'User created successfully',
            userId: savedUser.id,
            email: savedUser.email,
        }

    }
}
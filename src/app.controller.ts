import { Body, Controller, Get, Post } from '@nestjs/common';
import { AppService } from './app.service.js';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { User } from './entities/user.js';
import { PasswordService } from './services/password.service.js';

@Controller()
export class AppController {
  constructor(
    private readonly appService: AppService,
    private readonly passwordService: PasswordService,
    @InjectRepository(User)
    private readonly userRepository: Repository<User>,
  ) {}

  @Get()
  getHello(): string {
    return this.appService.getHello();
  }

  @Get('test-db')
  async testDb() {
    try{
      const count = await this.userRepository.count();
      return {
        message: 'Database connection successful',
        userCount :count
      }
    } catch (error) {
      return {
        message: 'Database connection failed',
        error: error.message
      }
    }
  }

  @Post('test-password')
  async testPassword(@Body() body:{ password:string}) {
    try{
      const hashedPassword = await this.passwordService.hashPassword(body.password); /// get from db later
      const isMatched = await this.passwordService.verifyPassword(hashedPassword, body.password);

      return {
        passwordMatched: isMatched
      }
    } catch (error) {
      return {
        message: 'Password verification failed',
        error: error.message
      }
    }
    
  }
}

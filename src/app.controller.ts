import { Controller, Get } from '@nestjs/common';
import { AppService } from './app.service.js';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { User } from './entities/user.js';

@Controller()
export class AppController {
  constructor(private readonly appService: AppService,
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
}

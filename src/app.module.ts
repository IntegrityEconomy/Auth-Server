import { Module } from '@nestjs/common';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { TypeOrmModule } from '@nestjs/typeorm';
import { APP_FILTER } from '@nestjs/core';

import { EntitiesModule } from './entities/entities.module.js';
import { ServicesModule } from './services/services.module.js';
import { AuthController } from './controllers/auth.controller.js';
import { AllExceptionsFilter } from './utils/exception-handler.js';
import { AppController } from './app.controller.js';

@Module({
  imports: [
    ConfigModule.forRoot({
      isGlobal: true,
    }),
    TypeOrmModule.forRootAsync({
      imports: [ConfigModule],
      inject: [ConfigService],
      useFactory: (configService: ConfigService) => ({
        type: 'postgres',
        url: configService.get('DATABASE_URL'),
        autoLoadEntities: true,
        synchronize: false,
        logging: configService.get('NODE_ENV', 'production') !== 'production',
        retryAttempts: configService.get('DB_RETRY_ATTEMPTS', 3),
        retryDelay: configService.get('DB_RETRY_DELAY', 2000),
      }),
    }),
    EntitiesModule,
    ServicesModule,
  ],
  controllers: [AuthController, AppController],
  providers: [
    {
      provide: APP_FILTER,
      useClass: AllExceptionsFilter
    }],
})
export class AppModule { }

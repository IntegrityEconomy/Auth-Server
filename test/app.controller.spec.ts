import { Test, TestingModule } from '@nestjs/testing';
import { AppController } from '../src/app.controller.js';

describe('AppController', () => {
  let appController: AppController;

  beforeEach(async () => {
    const app: TestingModule = await Test.createTestingModule({
      controllers: [AppController],
      providers: [],
    }).compile();

    appController = app.get<AppController>(AppController);
  });

  //TODO: write tests for all files
  describe('root', () => {
    it('should return "Hello World!"', () => {
      expect(appController.healthCheck()).toEqual({
        status: 'ok',
        service: 'auth-service',
        timestamp: expect.any(String),
      });
    });
  });
});

import { Test, type TestingModule } from '@nestjs/testing';
import { AppController } from './app.controller.js';
import { AppService } from './app.service.js';

describe('AppController', () => {
  let controller: AppController;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      controllers: [AppController],
      providers: [AppService],
    }).compile();

    controller = module.get<AppController>(AppController);
  });

  it('returns API metadata', () => {
    expect(controller.getInfo()).toMatchObject({
      name: 'Pardeh OTT API',
      status: 'ok',
      docs: '/api/v1/docs',
    });
  });
});

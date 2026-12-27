import { Controller, Get } from '@nestjs/common';
import { Can } from '@nestjs/authorization';
import { Public } from './common/decorators.js';
import { AppService } from './app.service.js';

@Controller()
@Can.Anyone()
export class AppController {
  constructor(private readonly appService: AppService) {}

  @Public()
  @Get()
  getInfo() {
    return this.appService.getInfo();
  }
}

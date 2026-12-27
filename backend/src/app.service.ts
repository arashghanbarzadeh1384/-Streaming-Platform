import { Injectable } from '@nestjs/common';

@Injectable()
export class AppService {
  getInfo() {
    return {
      name: 'Pardeh OTT API',
      version: '1.0.0',
      status: 'ok',
      docs: '/api/v1/docs',
      health: '/api/v1/health',
    };
  }
}

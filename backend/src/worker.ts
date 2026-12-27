import { NestFactory } from '@nestjs/core';
import { WorkerModule } from './workers/worker.module.js';

async function bootstrap() {
  const app = await NestFactory.createApplicationContext(WorkerModule);
  app.enableShutdownHooks();
  process.on('SIGTERM', () => void app.close());
  process.on('SIGINT', () => void app.close());
}

await bootstrap();

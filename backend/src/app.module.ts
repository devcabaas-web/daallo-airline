import { Controller, Get, Module } from '@nestjs/common';

@Controller()
class HealthController {
  @Get('health')
  health() {
    return {
      service: 'daallo-airline-backend',
      status: 'ok',
      version: '0.1.0',
      timestamp: new Date().toISOString(),
      database: 'not-configured',
    };
  }
}

@Module({ controllers: [HealthController] })
export class AppModule {}

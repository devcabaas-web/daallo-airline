import { Controller, Get, Module } from '@nestjs/common';
import { APP_GUARD } from '@nestjs/core';
import { JwtModule } from '@nestjs/jwt';
import { AccessGuard } from './access.guard';
import { AdminController } from './admin.controller';
import { AuthController } from './auth.controller';
import { AuthService } from './auth.service';
import { DatabaseService } from './database.service';
import { JwtAuthGuard } from './jwt-auth.guard';
import { Public } from './auth-public.decorator';

@Controller()
class HealthController {
  constructor(private readonly db: DatabaseService) {}

  @Public()
  @Get('health')
  health() {
    return {
      service: 'daallo-airline-backend',
      status: 'ok',
      version: '0.1.0',
      timestamp: new Date().toISOString(),
      database: this.db.isConfigured() ? 'configured' : 'not-configured',
      authentication: 'database-backed',
      authorization: 'server-enforced',
    };
  }
}

@Module({
  imports: [
    JwtModule.register({
      secret: process.env.JWT_SECRET ?? 'local-development-secret-change-me',
      signOptions: { expiresIn: '15m' },
    }),
  ],
  controllers: [HealthController, AuthController, AdminController],
  providers: [
    DatabaseService,
    AuthService,
    { provide: APP_GUARD, useClass: JwtAuthGuard },
    { provide: APP_GUARD, useClass: AccessGuard },
  ],
})
export class AppModule {}

import { Controller, Get } from '@nestjs/common';
import { Roles } from './auth-access.decorator';

@Controller('admin')
@Roles('super_admin', 'airline_admin')
export class AdminController {
  @Get('authorization-check')
  check() {
    return { authorized: true, scope: 'airline-administration' };
  }
}

import { Body, Controller, Get, Post, Req } from '@nestjs/common';
import { Request } from 'express';
import { AuthService, AuthUser } from './auth.service';
import { LoginDto, LogoutDto, RefreshDto, RegisterDto } from './auth.dto';
import { Public } from './auth-public.decorator';

type AuthenticatedRequest = Request & { user: AuthUser };

@Controller('auth')
export class AuthController {
  constructor(private readonly auth: AuthService) {}

  @Public()
  @Post('register')
  register(@Body() dto: RegisterDto) { return this.auth.register(dto); }

  @Public()
  @Post('login')
  login(@Body() dto: LoginDto) { return this.auth.login(dto); }

  @Public()
  @Post('refresh')
  refresh(@Body() dto: RefreshDto) { return this.auth.refresh(dto); }

  @Public()
  @Post('logout')
  logout(@Body() dto: LogoutDto) { return this.auth.logout(dto); }

  @Get('me')
  me(@Req() request: AuthenticatedRequest) { return request.user; }
}

import { CanActivate, ExecutionContext, ForbiddenException, Injectable } from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { Request } from 'express';
import { AuthUser } from './auth.service';
import { REQUIRED_PERMISSIONS_KEY, REQUIRED_ROLES_KEY } from './auth-access.decorator';

type AuthenticatedRequest = Request & { user?: AuthUser };

@Injectable()
export class AccessGuard implements CanActivate {
  constructor(private readonly reflector: Reflector) {}

  canActivate(context: ExecutionContext): boolean {
    const requiredRoles = this.reflector.getAllAndOverride<string[]>(REQUIRED_ROLES_KEY, [context.getHandler(), context.getClass()]) ?? [];
    const requiredPermissions = this.reflector.getAllAndOverride<string[]>(REQUIRED_PERMISSIONS_KEY, [context.getHandler(), context.getClass()]) ?? [];
    if (!requiredRoles.length && !requiredPermissions.length) return true;
    const user = context.switchToHttp().getRequest<AuthenticatedRequest>().user;
    if (!user) throw new ForbiddenException('Authenticated user context is missing');
    const roleAllowed = !requiredRoles.length || requiredRoles.some((role) => user.roles.includes(role));
    const permissionAllowed = !requiredPermissions.length || requiredPermissions.every((permission) => user.permissions.includes(permission));
    if (!roleAllowed || !permissionAllowed) throw new ForbiddenException('Insufficient role or permission');
    return true;
  }
}

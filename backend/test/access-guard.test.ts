import assert from 'node:assert/strict';
import test from 'node:test';
import { ForbiddenException } from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { AccessGuard } from '../src/access.guard';
import { Permissions, Roles } from '../src/auth-access.decorator';

class AdminRoute {
  @Roles('airline_admin')
  check() { return true; }
}

class FlightRoute {
  @Permissions('flights:manage')
  check() { return true; }
}

function context(controller: object, method: string, user: unknown) {
  return {
    getHandler: () => (controller as Record<string, unknown>)[method],
    getClass: () => controller.constructor,
    switchToHttp: () => ({ getRequest: () => ({ user }) }),
  } as never;
}

test('denies passenger access to an admin role route', () => {
  const guard = new AccessGuard(new Reflector());
  assert.throws(
    () => guard.canActivate(context(new AdminRoute(), 'check', { roles: ['passenger'], permissions: [] })),
    (error: unknown) => error instanceof ForbiddenException,
  );
});

test('allows an airline administrator on an admin role route', () => {
  const guard = new AccessGuard(new Reflector());
  assert.equal(guard.canActivate(context(new AdminRoute(), 'check', { roles: ['airline_admin'], permissions: [] })), true);
});

test('requires the declared permission on a flight route', () => {
  const guard = new AccessGuard(new Reflector());
  assert.throws(
    () => guard.canActivate(context(new FlightRoute(), 'check', { roles: ['passenger'], permissions: ['flights:read'] })),
    (error: unknown) => error instanceof ForbiddenException,
  );
  assert.equal(guard.canActivate(context(new FlightRoute(), 'check', { roles: ['flight_manager'], permissions: ['flights:manage'] })), true);
});

import { BadRequestException, Injectable, ServiceUnavailableException, UnauthorizedException } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import * as bcrypt from 'bcryptjs';
import { createHash, randomBytes } from 'node:crypto';
import { DatabaseService } from './database.service';
import { LoginDto, LogoutDto, RefreshDto, RegisterDto } from './auth.dto';

export type AuthUser = {
  id: string;
  email: string;
  displayName: string;
  roles: string[];
  permissions: string[];
};

type TokenPair = { accessToken: string; refreshToken: string; expiresIn: number; user: AuthUser };

@Injectable()
export class AuthService {
  private readonly accessTtlSeconds = 15 * 60;
  private readonly refreshTtlDays = 30;

  constructor(private readonly db: DatabaseService, private readonly jwt: JwtService) {}

  private requireDatabase(): void {
    if (!this.db.isConfigured()) {
      throw new ServiceUnavailableException('Authentication database is not configured. Set DATABASE_URL and run database migrations.');
    }
  }

  async register(dto: RegisterDto): Promise<TokenPair> {
    this.requireDatabase();
    const email = dto.email.trim().toLowerCase();
    const passwordHash = await bcrypt.hash(dto.password, 12);
    try {
      const result = await this.db.query<{ id: string; email: string; display_name: string }>(
        'INSERT INTO users (email, password_hash, display_name) VALUES ($1, $2, $3) RETURNING id, email, display_name',
        [email, passwordHash, dto.displayName.trim()],
      );
      const user = result.rows[0];
      await this.db.query(
        `INSERT INTO user_roles (user_id, role_id) SELECT $1, id FROM roles WHERE code = 'passenger' ON CONFLICT DO NOTHING`,
        [user.id],
      );
      return this.issueTokens(await this.loadUser(user.id));
    } catch (error) {
      if ((error as { code?: string }).code === '23505') throw new BadRequestException('An account with this email already exists');
      throw error;
    }
  }

  async login(dto: LoginDto): Promise<TokenPair> {
    this.requireDatabase();
    const result = await this.db.query<{ id: string; email: string; display_name: string; password_hash: string; is_active: boolean }>(
      'SELECT id, email, display_name, password_hash, is_active FROM users WHERE email = $1',
      [dto.email.trim().toLowerCase()],
    );
    const user = result.rows[0];
    if (!user || !user.password_hash || !user.is_active || !(await bcrypt.compare(dto.password, user.password_hash))) {
      throw new UnauthorizedException('Invalid email or password');
    }
    return this.issueTokens(await this.loadUser(user.id));
  }

  async refresh(dto: RefreshDto): Promise<TokenPair> {
    this.requireDatabase();
    const tokenHash = this.hashToken(dto.refreshToken);
    const result = await this.db.query<{ session_id: string; user_id: string }>(
      `SELECT s.id AS session_id, s.user_id FROM user_sessions s JOIN users u ON u.id = s.user_id
       WHERE s.refresh_token_hash = $1 AND s.revoked_at IS NULL AND s.expires_at > now() AND u.is_active = TRUE`,
      [tokenHash],
    );
    const session = result.rows[0];
    if (!session) throw new UnauthorizedException('Refresh token is invalid or expired');
    await this.db.query('UPDATE user_sessions SET revoked_at = now(), last_used_at = now() WHERE id = $1', [session.session_id]);
    return this.issueTokens(await this.loadUser(session.user_id));
  }

  async logout(dto: LogoutDto): Promise<{ revoked: boolean }> {
    this.requireDatabase();
    if (!dto.refreshToken) return { revoked: false };
    const result = await this.db.query('UPDATE user_sessions SET revoked_at = now(), last_used_at = now() WHERE refresh_token_hash = $1 AND revoked_at IS NULL', [this.hashToken(dto.refreshToken)]);
    return { revoked: result.rowCount === 1 };
  }

  async loadUser(userId: string): Promise<AuthUser> {
    this.requireDatabase();
    const result = await this.db.query<{ id: string; email: string; display_name: string; role_code: string | null; permission_code: string | null }>(
      `SELECT u.id, u.email, u.display_name, r.code AS role_code, p.code AS permission_code
       FROM users u LEFT JOIN user_roles ur ON ur.user_id = u.id LEFT JOIN roles r ON r.id = ur.role_id
       LEFT JOIN role_permissions rp ON rp.role_id = r.id LEFT JOIN permissions p ON p.id = rp.permission_id
       WHERE u.id = $1 AND u.is_active = TRUE`,
      [userId],
    );
    if (!result.rows.length) throw new UnauthorizedException('User account is inactive or missing');
    const first = result.rows[0];
    return {
      id: first.id,
      email: first.email,
      displayName: first.display_name,
      roles: [...new Set(result.rows.map((row) => row.role_code).filter((value): value is string => Boolean(value)))],
      permissions: [...new Set(result.rows.map((row) => row.permission_code).filter((value): value is string => Boolean(value)))],
    };
  }

  async validateAccessToken(payload: { sub?: string }): Promise<AuthUser> {
    if (!payload.sub) throw new UnauthorizedException('Token subject is missing');
    return this.loadUser(payload.sub);
  }

  private async issueTokens(user: AuthUser): Promise<TokenPair> {
    const refreshToken = randomBytes(48).toString('base64url');
    const accessToken = await this.jwt.signAsync({ sub: user.id, email: user.email, roles: user.roles, permissions: user.permissions });
    await this.db.query(
      'INSERT INTO user_sessions (user_id, refresh_token_hash, expires_at) VALUES ($1, $2, now() + ($3 || \' days\')::interval)',
      [user.id, this.hashToken(refreshToken), String(this.refreshTtlDays)],
    );
    return { accessToken, refreshToken, expiresIn: this.accessTtlSeconds, user };
  }

  private hashToken(token: string): string {
    return createHash('sha256').update(token).digest('hex');
  }
}

CREATE TABLE IF NOT EXISTS user_sessions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  refresh_token_hash TEXT NOT NULL UNIQUE,
  expires_at TIMESTAMPTZ NOT NULL,
  revoked_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  last_used_at TIMESTAMPTZ
);

CREATE INDEX IF NOT EXISTS idx_user_sessions_user ON user_sessions(user_id, expires_at);

INSERT INTO roles (code, name) VALUES
  ('passenger', 'Passenger'),
  ('super_admin', 'Super Administrator'),
  ('airline_admin', 'Airline Administrator'),
  ('operations_manager', 'Operations Manager'),
  ('flight_manager', 'Flight Manager'),
  ('reservation_agent', 'Reservation Agent'),
  ('checkin_agent', 'Check-in Agent'),
  ('finance_manager', 'Finance Manager'),
  ('customer_support', 'Customer Support Agent'),
  ('auditor', 'Auditor')
ON CONFLICT (code) DO NOTHING;

INSERT INTO permissions (code, description) VALUES
  ('profile:read', 'Read own profile'),
  ('profile:write', 'Update own profile'),
  ('flights:read', 'Read verified flight availability'),
  ('flights:manage', 'Create and manage flights'),
  ('aircraft:manage', 'Manage aircraft and seat inventory'),
  ('reservations:read', 'Read authorized reservations'),
  ('reservations:write', 'Create and update authorized reservations'),
  ('payments:manage', 'Manage payment records and reconciliation'),
  ('staff:manage', 'Manage staff accounts and roles'),
  ('audit:read', 'Read audit records')
ON CONFLICT (code) DO NOTHING;

INSERT INTO role_permissions (role_id, permission_id)
SELECT r.id, p.id FROM roles r CROSS JOIN permissions p
WHERE r.code = 'passenger' AND p.code IN ('profile:read', 'profile:write', 'flights:read', 'reservations:read', 'reservations:write');

INSERT INTO role_permissions (role_id, permission_id)
SELECT r.id, p.id FROM roles r CROSS JOIN permissions p
WHERE r.code = 'airline_admin';

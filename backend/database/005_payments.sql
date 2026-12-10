CREATE TABLE IF NOT EXISTS payment_events (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  provider TEXT NOT NULL,
  event_id TEXT NOT NULL,
  payload JSONB NOT NULL,
  received_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (provider, event_id)
);

CREATE INDEX IF NOT EXISTS idx_payment_events_received ON payment_events(received_at DESC);
CREATE UNIQUE INDEX IF NOT EXISTS uq_tickets_reservation ON tickets(reservation_id);

INSERT INTO permissions (code, description) VALUES
  ('tickets:read', 'Read issued tickets for authorized reservations'),
  ('tickets:issue', 'Issue tickets after captured payment')
ON CONFLICT (code) DO NOTHING;

INSERT INTO role_permissions (role_id, permission_id)
SELECT r.id, p.id FROM roles r CROSS JOIN permissions p
WHERE r.code IN ('super_admin', 'airline_admin', 'finance_manager', 'reservation_agent')
  AND p.code IN ('tickets:read', 'tickets:issue')
ON CONFLICT DO NOTHING;

INSERT INTO role_permissions (role_id, permission_id)
SELECT r.id, p.id FROM roles r CROSS JOIN permissions p
WHERE r.code = 'passenger' AND p.code = 'tickets:read'
ON CONFLICT DO NOTHING;

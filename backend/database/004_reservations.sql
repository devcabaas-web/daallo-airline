CREATE TABLE IF NOT EXISTS aircraft_seats (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  aircraft_id UUID NOT NULL REFERENCES aircraft(id) ON DELETE CASCADE,
  seat_number TEXT NOT NULL,
  cabin_class TEXT NOT NULL CHECK (cabin_class IN ('economy', 'premium_economy', 'business', 'first')),
  is_active BOOLEAN NOT NULL DEFAULT TRUE,
  UNIQUE (aircraft_id, seat_number)
);

CREATE TABLE IF NOT EXISTS flight_fares (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  flight_id UUID NOT NULL REFERENCES flights(id) ON DELETE CASCADE,
  cabin_class TEXT NOT NULL CHECK (cabin_class IN ('economy', 'premium_economy', 'business', 'first')),
  amount NUMERIC(12, 2) NOT NULL CHECK (amount > 0),
  currency CHAR(3) NOT NULL,
  is_active BOOLEAN NOT NULL DEFAULT TRUE,
  UNIQUE (flight_id, cabin_class)
);

CREATE INDEX IF NOT EXISTS idx_aircraft_seats_aircraft ON aircraft_seats(aircraft_id, seat_number);
CREATE INDEX IF NOT EXISTS idx_flight_fares_flight ON flight_fares(flight_id, cabin_class) WHERE is_active = TRUE;

INSERT INTO role_permissions (role_id, permission_id)
SELECT r.id, p.id FROM roles r CROSS JOIN permissions p
WHERE r.code = 'reservation_agent' AND p.code IN ('flights:read', 'reservations:read', 'reservations:write')
ON CONFLICT DO NOTHING;

INSERT INTO role_permissions (role_id, permission_id)
SELECT r.id, p.id FROM roles r CROSS JOIN permissions p
WHERE r.code = 'customer_support' AND p.code IN ('flights:read', 'reservations:read')
ON CONFLICT DO NOTHING;

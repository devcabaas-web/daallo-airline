INSERT INTO role_permissions (role_id, permission_id)
SELECT r.id, p.id FROM roles r CROSS JOIN permissions p
WHERE r.code IN ('operations_manager', 'flight_manager')
  AND p.code IN ('flights:read', 'flights:manage')
ON CONFLICT DO NOTHING;

INSERT INTO role_permissions (role_id, permission_id)
SELECT r.id, p.id FROM roles r CROSS JOIN permissions p
WHERE r.code = 'operations_manager' AND p.code = 'aircraft:manage'
ON CONFLICT DO NOTHING;

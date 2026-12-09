-- Active role for accounts that can switch between delegator/collaborator.
ALTER TABLE identity.users
  ADD COLUMN IF NOT EXISTS active_role varchar(20);

ALTER TABLE identity.users
  DROP CONSTRAINT IF EXISTS users_active_role_valid;
ALTER TABLE identity.users
  ADD CONSTRAINT users_active_role_valid
  CHECK (active_role IS NULL OR active_role IN ('delegator', 'collaborator'));

UPDATE identity.users u
SET active_role = ur.role
FROM (
  SELECT DISTINCT ON (user_id) user_id, role
  FROM identity.user_roles
  WHERE role IN ('delegator', 'collaborator')
  ORDER BY user_id, role
) ur
WHERE u.id = ur.user_id
  AND u.active_role IS NULL;

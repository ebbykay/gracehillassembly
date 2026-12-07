\set ON_ERROR_STOP on
-- Run only as migration owner against the isolated staging database after migrations.
-- Refuse to modify an existing runtime login; rotate separately if it already exists.
BEGIN;
CREATE ROLE gracehill_app LOGIN NOSUPERUSER NOCREATEDB NOCREATEROLE NOREPLICATION NOBYPASSRLS;
GRANT gracehill_runtime TO gracehill_app;
\password gracehill_app
COMMIT;

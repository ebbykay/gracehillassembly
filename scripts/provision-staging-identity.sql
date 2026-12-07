\set ON_ERROR_STOP on
-- Run as migration owner, never as the application runtime role.
-- Supply the exact subject from the approved identity provider. No password is stored here.
\prompt 'Approved OIDC issuer (exact URL): ' issuer
\prompt 'Approved OIDC subject (exact provider user ID): ' subject
\prompt 'Approved initial role (e.g. membership, editor, enquiry_manager): ' role
BEGIN;
WITH inserted AS (
 INSERT INTO gracehill.identities(issuer,subject,enabled) VALUES (:'issuer',:'subject',true) RETURNING id
)
INSERT INTO gracehill.identity_roles(identity_id,role) SELECT id,:'role' FROM inserted;
COMMIT;

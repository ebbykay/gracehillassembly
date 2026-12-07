BEGIN;
ALTER TABLE gracehill.identity_roles DROP CONSTRAINT identity_roles_role_check;
ALTER TABLE gracehill.identity_roles ADD CHECK(role IN ('editor','publisher','membership','finance','finance_approver','ministry','pastoral','auditor','administrator','communications','communications_approver','enquiry_officer','enquiry_manager'));
CREATE TABLE gracehill.enquiries (
 id uuid PRIMARY KEY,
 visitor_name text NOT NULL CHECK(length(btrim(visitor_name)) BETWEEN 1 AND 100),
 visitor_email text NOT NULL CHECK(length(visitor_email) BETWEEN 3 AND 254),
 message text NOT NULL CHECK(length(btrim(message)) BETWEEN 1 AND 1500),
 consent_at timestamptz NOT NULL DEFAULT now(),
 assigned_to uuid REFERENCES gracehill.identities(id),
 status text NOT NULL DEFAULT 'new' CHECK(status IN ('new','assigned','in_progress','resolved')),
 revision integer NOT NULL DEFAULT 1 CHECK(revision>0),
 created_at timestamptz NOT NULL DEFAULT now(),
 updated_at timestamptz NOT NULL DEFAULT now(),
 CHECK ((status='new' AND assigned_to IS NULL) OR (status<>'new' AND assigned_to IS NOT NULL))
);
CREATE INDEX enquiries_queue_idx ON gracehill.enquiries(status,created_at DESC);
CREATE INDEX enquiries_officer_idx ON gracehill.enquiries(assigned_to,created_at DESC);
CREATE TABLE gracehill.enquiry_history (
 id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
 enquiry_id uuid NOT NULL REFERENCES gracehill.enquiries(id) ON DELETE RESTRICT,
 actor_id uuid REFERENCES gracehill.identities(id) ON DELETE RESTRICT,
 action text NOT NULL CHECK(action IN ('received','assigned','response_recorded','resolved','reopened')),
 detail text NOT NULL DEFAULT '' CHECK(length(detail)<=4000),
 occurred_at timestamptz NOT NULL DEFAULT now(),
 request_id uuid NOT NULL
);
CREATE INDEX enquiry_history_idx ON gracehill.enquiry_history(enquiry_id,occurred_at);
REVOKE ALL ON gracehill.enquiries,gracehill.enquiry_history FROM PUBLIC;
GRANT SELECT,INSERT ON gracehill.enquiries,gracehill.enquiry_history TO gracehill_runtime;
GRANT UPDATE(assigned_to,status,revision,updated_at) ON gracehill.enquiries TO gracehill_runtime;
COMMIT;

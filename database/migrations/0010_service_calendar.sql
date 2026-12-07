BEGIN;
CREATE TABLE gracehill.all_night_overrides (
 service_month date PRIMARY KEY CHECK(EXTRACT(DAY FROM service_month)=1),
 proposed_date date,
 proposed_cancelled boolean NOT NULL DEFAULT false,
 published_date date,
 published_cancelled boolean NOT NULL DEFAULT false,
 published boolean NOT NULL DEFAULT false,
 revision integer NOT NULL DEFAULT 1 CHECK(revision>0),
 draft_by uuid NOT NULL REFERENCES gracehill.identities(id),
 published_by uuid REFERENCES gracehill.identities(id),
 updated_at timestamptz NOT NULL DEFAULT now(),
 CHECK(proposed_date IS NULL OR NOT proposed_cancelled),
 CHECK(published_date IS NULL OR NOT published_cancelled)
);
REVOKE ALL ON gracehill.all_night_overrides FROM PUBLIC;
GRANT SELECT,INSERT ON gracehill.all_night_overrides TO gracehill_runtime;
GRANT UPDATE(proposed_date,proposed_cancelled,published_date,published_cancelled,published,revision,draft_by,published_by,updated_at) ON gracehill.all_night_overrides TO gracehill_runtime;
COMMIT;

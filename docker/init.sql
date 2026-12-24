-- Runs once, the first time the postgres container creates its data volume.
-- The database and the user are already created by the postgres image
-- (POSTGRES_DB / POSTGRES_USER / POSTGRES_PASSWORD). Here we only make sure
-- the schema is owned by the app user and add a couple of helpful extensions.

\connect medismart

ALTER SCHEMA public OWNER TO medismart;
GRANT ALL ON SCHEMA public TO medismart;

CREATE EXTENSION IF NOT EXISTS "uuid-ossp";
CREATE EXTENSION IF NOT EXISTS pg_trgm;

-- Hibernate (spring.jpa.hibernate.ddl-auto=update) creates the tables on first
-- start: patients, doctors, appointments, reports, bills, medicine_reminders.
-- Verify with:  \dt

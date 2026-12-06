-- Ruoli e database per lo sviluppo locale (tools/db/pg-locale.sh e compose.yaml). Password «sviluppo»: SOLO in locale.
-- In produzione i ruoli si creano come spiega docs/piattaforma/06-ambienti-e-rilascio.md (password vere, generate).
DO $$ BEGIN
  IF NOT EXISTS (SELECT FROM pg_roles WHERE rolname = 'tavolata_owner') THEN CREATE ROLE tavolata_owner LOGIN CREATEROLE PASSWORD 'sviluppo'; END IF;
  IF NOT EXISTS (SELECT FROM pg_roles WHERE rolname = 'tavolata_app') THEN CREATE ROLE tavolata_app NOLOGIN; END IF;
  IF NOT EXISTS (SELECT FROM pg_roles WHERE rolname = 'tavolata_app_login') THEN CREATE ROLE tavolata_app_login LOGIN PASSWORD 'sviluppo' IN ROLE tavolata_app; END IF;
END $$;
SELECT 'CREATE DATABASE tavolata OWNER tavolata_owner' WHERE NOT EXISTS (SELECT FROM pg_database WHERE datname = 'tavolata')\gexec

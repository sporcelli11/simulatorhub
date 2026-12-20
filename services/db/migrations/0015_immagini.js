// Migrazione 0015 · libreria delle immagini della console (backoffice, fase 8; docs/backoffice/09-contenuti.md).
// Poche immagini piccole (annunci, copertine): stanno nel database, servite da /api/media/:id con una cache lunga.
// L'id è l'inizio dell'impronta SHA-256 del contenuto: la stessa immagine caricata due volte è una riga sola, e un id
// non cambia mai contenuto (per questo la cache può durare un anno).
import { sql } from 'kysely';
import { RUOLO_APP } from './0001_schema_iniziale.js';

const su = [
  `CREATE TABLE media (
     id         text PRIMARY KEY CHECK (id ~ '^[0-9a-f]{24}$'),
     name       text NOT NULL CHECK (char_length(name) BETWEEN 1 AND 80 AND name !~ '[<>]'),
     alt        text NOT NULL DEFAULT '' CHECK (char_length(alt) <= 150 AND alt !~ '[<>]'),
     mime       text NOT NULL CHECK (mime IN ('image/webp', 'image/png', 'image/jpeg')),
     width      integer NOT NULL CHECK (width BETWEEN 1 AND 4000),
     height     integer NOT NULL CHECK (height BETWEEN 1 AND 4000),
     bytes      integer NOT NULL CHECK (bytes BETWEEN 1 AND 600000),
     data       bytea NOT NULL,
     created_at timestamptz NOT NULL DEFAULT now()
   )`,
  `COMMENT ON TABLE media IS 'Immagini caricate dalla console (annunci, copertine). Niente foto di persone, niente dati personali.'`,
  `GRANT SELECT, INSERT, UPDATE, DELETE ON media TO ${RUOLO_APP}`,
];

export async function up(db){
  for (const s of su) await sql.raw(s).execute(db);
}

export async function down(db){
  await sql.raw('DROP TABLE IF EXISTS media').execute(db);
}

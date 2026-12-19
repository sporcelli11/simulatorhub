// Migrazione 0010 · impostazioni dei giochi dalla console (backoffice, fase 3; docs/backoffice/04-giochi.md).
// games/catalog.js resta il valore di partenza: qui c'è solo ciò che l'amministratore ha cambiato. Una colonna vuota
// vuol dire «come nel codice».
//   state      acceso (come sempre) · nascosto (fuori dal catalogo, i tavoli aperti e i link continuano) · pausa (fuori
//              dal catalogo e niente partite nuove; quelle in corso finiscono)
//   name       nome mostrato (al massimo 40 caratteri)
//   tagline    frase del catalogo (al massimo 200)
//   sort_order posto nello scaffale
//   badge      etichetta sulla scheda: nuovo · consigliato · stagione
import { sql } from 'kysely';
import { RUOLO_APP } from './0001_schema_iniziale.js';

const su = [
  `CREATE TABLE game_settings (
     game_id    text PRIMARY KEY REFERENCES games (id) ON UPDATE CASCADE ON DELETE CASCADE,
     state      text NOT NULL DEFAULT 'acceso' CHECK (state IN ('acceso', 'nascosto', 'pausa')),
     name       text CHECK (name IS NULL OR (char_length(name) BETWEEN 1 AND 40 AND name !~ '[\\x01-\\x1f\\x7f<>]')),
     tagline    text CHECK (tagline IS NULL OR (char_length(tagline) BETWEEN 1 AND 200 AND tagline !~ '[\\x01-\\x1f\\x7f<>]')),
     sort_order smallint CHECK (sort_order IS NULL OR sort_order BETWEEN 1 AND 999),
     badge      text CHECK (badge IS NULL OR badge IN ('nuovo', 'consigliato', 'stagione')),
     updated_at timestamptz NOT NULL DEFAULT now()
   )`,
  `COMMENT ON TABLE game_settings IS 'Cambi del catalogo fatti dalla console: stato (acceso, nascosto, pausa), nome, frase, ordine, etichetta. Vuoto = come in games/catalog.js.'`,
  `GRANT SELECT, INSERT, UPDATE, DELETE ON game_settings TO ${RUOLO_APP}`,
];

export async function up(db){
  for (const s of su) await sql.raw(s).execute(db);
}

export async function down(db){
  await sql.raw('DROP TABLE IF EXISTS game_settings').execute(db);
}

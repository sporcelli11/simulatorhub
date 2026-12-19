// Il salvataggio a fine lavoro (tools/agenti/salva.mjs, hook «Stop»): mai sul ramo che pubblica né su main, mai i
// file che sembrano segreti, i video e i file grandi; e un giro vero in un repository di prova con un remoto locale.
import test from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { mkdtempSync, writeFileSync, rmSync, readFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { motivoEsclusione, motivoRamo, RAMI_PROTETTI } from '../../tools/agenti/salva.mjs';

const SCRIPT = fileURLToPath(new URL('../../tools/agenti/salva.mjs', import.meta.url));

test('salvataggio: rami protetti e file lasciati fuori', () => {
  for (const r of ['main', 'claude/vibrant-cerf-nvguw5']) assert.ok(RAMI_PROTETTI.includes(r) && motivoRamo(r), r);
  assert.equal(motivoRamo('claude/zealous-cannon-z8icw1'), '');
  assert.ok(motivoRamo('HEAD') && motivoRamo('') && motivoRamo('feature/x'));
  for (const f of ['.env', '.env.produzione', '.dev.vars', 'x/chiave.pem', 'tools/segreti.json', 'a/password.txt', 'film.mp4', 'voce.wav'])
    assert.ok(motivoEsclusione(f), f);
  for (const f of ['services/api/src/password.js', 'apps/hub/src/conto.js', '.dev.vars.example', 'docs/agenti/messaggi/x.md'])
    assert.equal(motivoEsclusione(f), '', f);
  assert.ok(motivoEsclusione('grande.json', 6 * 1024 * 1024));
});

test('salvataggio: commit e push sul ramo di sviluppo, niente sul ramo che pubblica', () => {
  const dir = mkdtempSync(join(tmpdir(), 'salva-'));
  const remoto = join(dir, 'remoto.git'), lavoro = join(dir, 'lavoro');
  const g = (cwd, ...a) => execFileSync('git', a, { cwd, encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] }).trim();
  const salva = (cwd) => execFileSync('node', [SCRIPT], { cwd, encoding: 'utf8', env: { ...process.env, CLAUDE_PROJECT_DIR: cwd, CLAUDE_CODE_REMOTE_SESSION_ID: '' } });
  try {
    g(dir, 'init', '-q', '--bare', remoto);
    g(dir, 'init', '-q', '-b', 'claude/prova', lavoro);
    g(lavoro, 'config', 'user.email', 'prova@esempio.it'); g(lavoro, 'config', 'user.name', 'Prova');
    g(lavoro, 'remote', 'add', 'origin', remoto);
    writeFileSync(join(lavoro, 'a.txt'), 'uno\n'); g(lavoro, 'add', '.'); g(lavoro, 'commit', '-qm', 'inizio'); g(lavoro, 'push', '-q', '-u', 'origin', 'claude/prova');
    assert.equal(salva(lavoro), '', 'niente da salvare: nessun messaggio');
    writeFileSync(join(lavoro, 'a.txt'), 'due\n'); writeFileSync(join(lavoro, '.env'), 'X=1\n'); writeFileSync(join(lavoro, 'b.md'), 'nuovo\n');
    const r = JSON.parse(salva(lavoro));
    assert.match(r.systemMessage, /^Salvataggio fatto: 2 file su claude\/prova/);
    assert.match(r.systemMessage, /\.env \(sembra un segreto\)/);
    assert.equal(g(remoto, 'log', '-1', '--format=%s', 'claude/prova').startsWith('Salvataggio: 2 file'), true);
    assert.equal(g(remoto, 'show', 'claude/prova:a.txt'), 'due');
    assert.match(g(lavoro, 'status', '--porcelain'), /\?\? \.env/, 'il segreto resta fuori');
    // sul ramo che pubblica non si salva
    g(lavoro, 'checkout', '-q', '-b', 'claude/vibrant-cerf-nvguw5');
    writeFileSync(join(lavoro, 'c.md'), 'pubblica\n');
    assert.match(JSON.parse(salva(lavoro)).systemMessage, /^Salvataggio non fatto: il ramo claude\/vibrant-cerf-nvguw5/);
    assert.equal(g(lavoro, 'log', '-1', '--format=%s').startsWith('Salvataggio'), true, 'nessun commit nuovo');
    assert.throws(() => g(remoto, 'rev-parse', '--verify', 'claude/vibrant-cerf-nvguw5'), 'niente sul remoto');
    assert.equal(readFileSync(join(lavoro, 'c.md'), 'utf8'), 'pubblica\n');
  } finally { rmSync(dir, { recursive: true, force: true }); }
});

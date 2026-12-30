/**
 * Ensures sqlite3's native binding (node_sqlite3.node) is compatible with the host OS.
 *
 * Modes:
 *   --verify-only    Load sqlite3 and run an in-memory CREATE/INSERT/SELECT check.
 *   --force-rebuild  Delete any cached sqlite3 build/, check build tools, run node-gyp rebuild, then verify.
 *   --auto           Default postinstall mode: verifies sqlite3; on Render Linux (RENDER=true),
 *                    automatically deletes any incompatible prebuild (e.g. GLIBC_2.38 mismatch)
 *                    and compiles sqlite3 from bundled source via node-gyp, then verifies.
 */

const fs = require('fs');
const path = require('path');
const { spawnSync, execFileSync } = require('child_process');

const serverDir = path.resolve(__dirname, '..');
const sqlitePkgDir = path.join(serverDir, 'node_modules', 'sqlite3');
const sqliteBuildDir = path.join(sqlitePkgDir, 'build');
const sqliteBinaryPath = path.join(sqliteBuildDir, 'Release', 'node_sqlite3.node');

function verifySqliteLoad() {
  if (!fs.existsSync(sqliteBinaryPath)) {
    return { ok: false, error: `Missing compiled binary at ${sqliteBinaryPath}` };
  }
  try {
    const script = [
      "const sqlite3 = require('sqlite3');",
      "const db = new sqlite3.Database(':memory:');",
      'db.serialize(() => {',
      "  db.run('CREATE TABLE _verify (id INTEGER PRIMARY KEY, label TEXT)', (e) => { if (e) throw e; });",
      "  db.run('INSERT INTO _verify (label) VALUES (?)', ['ok'], (e) => { if (e) throw e; });",
      "  db.get('SELECT label FROM _verify LIMIT 1', (e, row) => {",
      '    if (e) throw e;',
      "    if (!row || row.label !== 'ok') throw new Error('Unexpected SQLite query output');",
      "    db.close((ce) => { if (ce) throw ce; console.log('SQLITE_NATIVE_VERIFY_OK'); });",
      '  });',
      '});',
    ].join(' ');
    const out = execFileSync(process.execPath, ['-e', script], {
      cwd: serverDir,
      encoding: 'utf8',
      stdio: ['ignore', 'pipe', 'pipe'],
    });
    if (!out.includes('SQLITE_NATIVE_VERIFY_OK')) {
      return { ok: false, error: 'SQLite runtime verification did not emit success marker.' };
    }
    return { ok: true };
  } catch (err) {
    const stderr = err.stderr ? String(err.stderr).trim() : '';
    return { ok: false, error: stderr || err.message || String(err) };
  }
}

function checkToolchain() {
  const tools = process.platform === 'win32' ? ['python', 'node'] : ['python3', 'make', 'g++'];
  const missing = [];
  console.log('[Render SQLite] Checking native build toolchain...');
  for (const tool of tools) {
    const probe = process.platform === 'win32'
      ? spawnSync('where.exe', [tool], { encoding: 'utf8' })
      : spawnSync('which', [tool], { encoding: 'utf8' });
    if (probe.status !== 0) {
      missing.push(tool);
      console.error(`[Render SQLite] Missing tool: ${tool}`);
    } else {
      console.log(`[Render SQLite] Found ${tool}: ${String(probe.stdout || '').trim().split(/\r?\n/)[0]}`);
    }
  }
  if (missing.length > 0) {
    throw new Error(`Missing required native compilation tools: ${missing.join(', ')}`);
  }
}

function rebuildFromSource() {
  if (!fs.existsSync(sqlitePkgDir)) {
    throw new Error(`sqlite3 package not found at ${sqlitePkgDir}`);
  }
  checkToolchain();

  console.log('[Render SQLite] Removing previous sqlite3 build artifacts:', sqliteBuildDir);
  fs.rmSync(sqliteBuildDir, { recursive: true, force: true });

  const nodeGypBin = require.resolve('node-gyp/bin/node-gyp.js', { paths: [serverDir, sqlitePkgDir] });
  console.log('[Render SQLite] Compiling sqlite3 from source using:', nodeGypBin);
  const res = spawnSync(process.execPath, [nodeGypBin, 'rebuild'], {
    cwd: sqlitePkgDir,
    stdio: 'inherit',
    env: process.env,
  });
  if (res.status !== 0) {
    throw new Error(`node-gyp rebuild exited with status ${res.status}`);
  }
}

function main() {
  const mode = process.argv[2] || '--auto';

  if (mode === '--verify-only') {
    const check = verifySqliteLoad();
    if (!check.ok) {
      console.error('[Render SQLite Verify FAILED]:', check.error);
      process.exit(1);
    }
    console.log('[Render SQLite] Native module loaded and in-memory SQLite query succeeded.');
    return;
  }

  if (mode === '--force-rebuild') {
    rebuildFromSource();
    const check = verifySqliteLoad();
    if (!check.ok) {
      console.error('[Render SQLite Post-Rebuild Verify FAILED]:', check.error);
      process.exit(1);
    }
    console.log('[Render SQLite] Source rebuild and verification completed successfully.');
    return;
  }

  // --auto (postinstall)
  const markerPath = path.join(sqliteBuildDir, '.compiled-from-source');
  const isRenderLinux = process.env.RENDER === 'true' && process.platform === 'linux';
  const builtFromSourceFlag = process.env.npm_config_build_from_source === 'true' || process.env.FORCE_SQLITE_SOURCE_BUILD === 'true';

  if (isRenderLinux && !builtFromSourceFlag && !fs.existsSync(markerPath)) {
    console.warn('[Render SQLite] Render Linux detected without explicit build-from-source; rebuilding sqlite3 from source to prevent GLIBC prebuild mismatch...');
    rebuildFromSource();
    fs.writeFileSync(markerPath, new Date().toISOString() + '\n');
  }

  const check = verifySqliteLoad();
  if (!check.ok) {
    if (isRenderLinux || process.env.FORCE_SQLITE_SOURCE_BUILD === 'true') {
      console.warn('[Render SQLite] sqlite3 load failed; compiling from source:', check.error);
      rebuildFromSource();
      fs.writeFileSync(markerPath, new Date().toISOString() + '\n');
      const after = verifySqliteLoad();
      if (!after.ok) {
        console.error('[Render SQLite] Verification still failed after source rebuild:', after.error);
        process.exit(1);
      }
      console.log('[Render SQLite] Source-built sqlite3 verified successfully.');
      return;
    }
    console.error('[Render SQLite] sqlite3 verification failed:', check.error);
    process.exit(1);
  }

  if (isRenderLinux && builtFromSourceFlag && fs.existsSync(sqliteBuildDir)) {
    try { fs.writeFileSync(markerPath, new Date().toISOString() + '\n'); } catch {}
  }
  console.log('[Render SQLite] Native sqlite3 binary verified.');
}

try {
  main();
} catch (err) {
  console.error('[Render SQLite Error]:', err.message || err);
  process.exit(1);
}

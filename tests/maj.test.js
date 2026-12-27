import test from 'node:test'; import assert from 'node:assert/strict'; import fs from 'node:fs'; import os from 'node:os'; import path from 'node:path'; import { createHash } from 'node:crypto';
import maj from '../pc/maj.js';
const B = 'https://github.com/Fram-sudo/planner/releases/download/v9.0.0/', neuf = Buffer.alloc(300000, 'planner neuf '), sha = b => 'sha256:' + createHash('sha256').update(b).digest('hex');
const faux = ({ tag = 'v9.0.0', digest = sha(neuf), base = B, donne = neuf } = {}) => async u => new Response(u.includes('api.github.com') ? JSON.stringify({ tag_name: tag, assets: ['Planner-linux.AppImage', 'Planner-linux.pkg.tar.xz'].map(name => ({ name, digest, size: neuf.length, browser_download_url: base + name })) }) : donne);
const tmp = () => fs.mkdtempSync(path.join(os.tmpdir(), 'maj-')), rate = (o, code) => assert.rejects(maj.telecharge({ fetch: faux(o), version: '1.1.0', genre: 'appimage', dossier: tmp(), suis() {} }), e => e.code === code);
test('compare les versions', () => { assert.ok(maj.plusRecente('v1.10.0', '1.9.9')); assert.ok(!maj.plusRecente('v1.1.0', '1.1.0')); assert.ok(!maj.plusRecente('v1.0.9', '1.1.0')); assert.ok(!maj.plusRecente('nimporte', '1.1.0')); });
test('reconnaît le système', () => { assert.equal(maj.genre({}, 'win32'), 'windows'); assert.equal(maj.genre({ APPIMAGE: '/x' }, 'linux'), 'appimage'); assert.equal(maj.genre({}, 'linux', f => f.endsWith('pacman')), 'pacman'); assert.equal(maj.genre({}, 'linux', f => f.endsWith('dpkg')), 'deb'); });
test('refuse ce qui ne va pas', async () => { await rate({ tag: 'v1.1.0' }, 'ajour'); await rate({ donne: Buffer.from('autre chose') }, 'empreinte'); await rate({ digest: null }, 'fichier'); await rate({ base: 'https://ailleurs.example/' }, 'fichier'); });
test("remplace l'AppImage d'un coup", { skip: process.platform === 'win32' }, async () => {
  const d = tmp(), a = path.join(d, 'Planner.AppImage'), vu = []; fs.writeFileSync(a, 'vieux'); process.env.APPIMAGE = a; let r; try { await maj.installe({ fetch: faux(), version: '1.1.0', suis: (e, v) => vu.push(e + (v ?? '')), relance: c => r = c }); } finally { delete process.env.APPIMAGE; }
  assert.equal(r, a); assert.ok(fs.readFileSync(a).equals(neuf)); assert.ok(fs.statSync(a).mode & 0o100); assert.deepEqual(fs.readdirSync(d), ['Planner.AppImage']); assert.ok(vu.includes('telecharge100') && vu.at(-1) === 'installe');
});

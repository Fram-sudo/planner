import test from 'node:test'; import assert from 'node:assert/strict'; import fs from 'node:fs'; import os from 'node:os'; import path from 'node:path';
import dossier from '../pc/dossier.js';
test('le dossier synchronisé', async () => {
  const d = fs.mkdtempSync(path.join(os.tmpdir(), 'pl-')); fs.writeFileSync(path.join(d, 'photo.jpg'), 'x'); let vu = 0; const arrete = dossier.surveiller(d, () => vu++);
  await dossier.ecrire(d, 'planner-a.json.gz', Buffer.from('un')); await dossier.ecrire(d, 'planner-a.json.gz', Buffer.from('deux')); const l = await dossier.lister(d);
  assert.deepEqual(l.map(f => f.nom), ['planner-a.json.gz']); assert.equal(String(await dossier.lire(d, 'planner-a.json.gz')), 'deux'); assert.deepEqual(fs.readdirSync(d).sort(), ['photo.jpg', 'planner-a.json.gz']);
  await new Promise(r => setTimeout(r, 100)); arrete(); assert.ok(vu > 0);
  for (const n of ['../planner-x.json', 'planner-../../x.json', 'photo.jpg', 'planner-a.exe', 7]) await assert.rejects(async () => dossier.ecrire(d, n, Buffer.from('x')));
  assert.equal(await dossier.lister(path.join(d, 'absent')), null);
});

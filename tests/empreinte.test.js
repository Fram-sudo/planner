import test from 'node:test';
import assert from 'node:assert/strict';
globalThis.self = globalThis; await import('../app/nuages.js');
// les valeurs attendues viennent des tests du SDK de MEGA (tests/unit/FileFingerprint_test.cpp)
const suite = n => Uint8Array.from({ length: n }, (_, i) => i % 256), lit = s => { const b = Buffer.from(s, 'base64url'); return [[0, 4, 8, 12].map(i => b.readInt32LE(i)), [...b.subarray(16)]]; };
test('empreinte MEGA : minuscule, petit et gros fichier', () => {
  assert.deepEqual(lit(NUAGES.empreinte(Uint8Array.of(3, 4, 5, 6), 1)), [[100992003, 0, 0, 0], [1, 1]]);
  assert.deepEqual(lit(NUAGES.empreinte(suite(100), 1))[0], [215253208, 661795201, 937191950, 562141813]);
  assert.deepEqual(lit(NUAGES.empreinte(suite(20000), 1))[0], [-1424885571, 1204627086, 1194313128, -177560448]);
});
test('la date, octet de poids faible en premier', () => assert.deepEqual(lit(NUAGES.empreinte(suite(100), 0x65432112))[1], [4, 0x12, 0x21, 0x43, 0x65]));

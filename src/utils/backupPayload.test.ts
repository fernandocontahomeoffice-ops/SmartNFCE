import test from 'node:test';
import assert from 'node:assert/strict';
import { buildBackupPayload, parseBackupPayload } from './backupPayload';
import { criarDadosExemplo } from '../data/seedData';

test('buildBackupPayload and parseBackupPayload round-trip full SmartNFC state', () => {
  const compras = criarDadosExemplo();
  const payload = buildBackupPayload({
    compras,
    listaCompras: [{ id: 1, nome: 'Café', concluido: false }],
    categoriasManuais: { 'item x': 'Padaria' },
    comprasDespensa: { [compras[0].id]: { incluir: true, itensExcluidos: [0] } },
    listaSuperfluos: ['Refrigerante'],
    datasPrevistas: { 'Café Pilão': '2026-12-20' },
    limiares: { emFalta: 1.3, quaseAcabando: 1.0, proximo: 0.7 },
  });

  const parsed = parseBackupPayload(JSON.parse(JSON.stringify(payload)));
  assert.equal(parsed.version, 2);
  assert.equal(parsed.compras.length, compras.length);
  assert.equal(parsed.listaCompras?.length, 1);
  assert.equal(parsed.categoriasManuais?.['item x'], 'Padaria');
  assert.deepEqual(parsed.listaSuperfluos, ['Refrigerante']);
  assert.equal(parsed.limiares?.emFalta, 1.3);
});

test('parseBackupPayload supports legacy array and { compras } formats and rejects invalid input', () => {
  const compras = criarDadosExemplo().slice(0, 2);
  const fromArray = parseBackupPayload(compras);
  assert.equal(fromArray.compras.length, 2);

  const fromLegacyObj = parseBackupPayload({ compras });
  assert.equal(fromLegacyObj.compras.length, 2);

  assert.throws(() => parseBackupPayload(null));
  assert.throws(() => parseBackupPayload({ foo: 'bar' }));
});

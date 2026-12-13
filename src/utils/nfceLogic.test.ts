import test from 'node:test';
import assert from 'node:assert/strict';
import {
  buscarHistoricoProduto,
  calcularAlertasPreco,
  calcularCategoriasMes,
  calcularItensDespensa,
  calcularResumoMes,
  calcularSugestoesLista,
  calcularTotal,
  calcularTributosPorEsfera,
  categorizarProduto,
  extrairCNPJDaChave,
  extrairMesAno,
  filtrarCompras,
  formatarDataExtensoBR,
  gerarCSV,
  gerarLinkNfce,
  normalizarNome,
  parseBookmarkletJSON,
  parseBRNumber,
  resolverCnpjEndereco,
} from './nfceLogic';
import {
  criarDadosExemplo,
  EXEMPLO_JSON_BOOKMARKLET,
  SEFAZ_BOOKMARKLET,
} from '../data/seedData';

test('parseBRNumber handles Brazilian and standard decimal formats', () => {
  assert.equal(parseBRNumber('1.234,56'), 1234.56);
  assert.equal(parseBRNumber('28,90'), 28.9);
  assert.equal(parseBRNumber('R$ 41,28'), 41.28);
  assert.equal(parseBRNumber('45.06'), 45.06);
  assert.equal(parseBRNumber(''), 0);
});

test('calcularTotal multiplies quantity and unit price accurately', () => {
  const total = calcularTotal([
    { nome: 'Arroz', quantidade: '2', valor: '25,50' },
    { nome: 'Banana', quantidade: '1,5', valor: '8,00' },
  ]);
  assert.equal(total, '63.00');
});

test('extrairCNPJDaChave extracts and formats 14-digit CNPJ from 44-digit NFC-e key', () => {
  const chave = '52261201616929000102650030004829101982736451';
  assert.equal(extrairCNPJDaChave(chave), '01.616.929/0001-02');
  assert.equal(extrairCNPJDaChave('123'), null);
});

test('categorizarProduto classifies items using dictionary, synonyms, and manual overrides', () => {
  assert.equal(categorizarProduto('ARROZ CRISTAL T.1 5KG'), 'Mercearia');
  assert.equal(categorizarProduto('BISC.BAUDUCCO WAFFER CHOC'), 'Biscoitos / Wafer');
  assert.equal(categorizarProduto('LEITE UHT PIRACANJUBA 1L'), 'Laticínios');
  assert.equal(categorizarProduto('ITEM DESCONHECIDO XYZ', { 'item desconhecido xyz': 'Padaria' }), 'Padaria');
});

test('normalizarNome standardizes common Brazilian market descriptions', () => {
  assert.equal(normalizarNome('CAFE PILAO EXTRA FORTE 500G'), 'Café Pilão');
  assert.equal(normalizarNome('REF.COCA-COLA ZERO 2L'), 'Coca-Cola Zero');
});

test('parseBookmarkletJSON validates and builds a full Compra object', () => {
  const compra = parseBookmarkletJSON(EXEMPLO_JSON_BOOKMARKLET, 'mercado');
  assert.equal(compra.mercado, 'Empório Prime — Jardim Goiás');
  assert.equal(compra.segmento, 'mercado');
  assert.equal(compra.itens.length, 2);
  assert.equal(compra.total, '45.06');
  assert.equal(compra.itens[0].categoria, 'Mercearia');
  assert.equal(compra.itens[1].categoria, 'Laticínios');

  assert.throws(() => parseBookmarkletJSON('not-json', 'mercado'));
  assert.throws(() => parseBookmarkletJSON('{"itens":[]}', 'mercado'));
});

test('resolverCnpjEndereco repairs swapped CNPJ and address fields', () => {
  const [sample] = criarDadosExemplo();
  const swapped = { ...sample, chave: '', cnpj: 'Av. T-4, 1478 — Setor Bueno', endereco: '' };
  const resolved = resolverCnpjEndereco(swapped);
  assert.equal(resolved.cnpj, '');
  assert.equal(resolved.endereco, 'Av. T-4, 1478 — Setor Bueno');
});

test('calcularResumoMes and calcularCategoriasMes aggregate monthly totals properly', () => {
  const compras = criarDadosExemplo();
  const firstDate = extrairMesAno(compras[0].dataHora);
  assert.ok(firstDate);
  const resumo = calcularResumoMes(compras, firstDate.mes, firstDate.ano);
  assert.equal(resumo.qtdNotas, 4);
  assert.ok(resumo.total > 500);

  const segBars = calcularCategoriasMes(compras, firstDate.mes, firstDate.ano, 'todos');
  assert.ok(segBars.length >= 3);
  assert.equal(segBars[0].isSegmento, true);

  const mercadoOnly = compras.filter((c) => c.segmento === 'mercado');
  const catBars = calcularCategoriasMes(mercadoOnly, firstDate.mes, firstDate.ano, 'mercado');
  assert.ok(catBars.length > 0);
  assert.equal(catBars[0].isSegmento, false);
});

test('filtrarCompras searches by merchant or product and sorts by value', () => {
  const compras = criarDadosExemplo();
  const bySearch = filtrarCompras(compras, {
    busca: 'dipirona',
    periodo: 'todos',
    ordenacao: 'data-desc',
  });
  assert.equal(bySearch.length, 1);
  assert.equal(bySearch[0].segmento, 'farmacia');

  const byValue = filtrarCompras(compras, {
    busca: '',
    periodo: 'todos',
    ordenacao: 'valor-desc',
  });
  assert.ok(parseBRNumber(byValue[0].total) >= parseBRNumber(byValue[1].total));
});

test('calcularAlertasPreco flags items whose latest price rose significantly above average', () => {
  const compras = criarDadosExemplo();
  const alertas = calcularAlertasPreco(compras);
  // Café Pilão went 18.90 -> 19.90 -> 24.90 (~+17.3% above average)
  assert.ok(alertas.some((a) => a.nome === 'Café Pilão'));
});

test('calcularSugestoesLista and calcularItensDespensa compute replenishment and pantry items', () => {
  const compras = criarDadosExemplo();
  const despensaMap = {
    [compras[0].id]: { incluir: true, itensExcluidos: [0] },
  };
  const itensDesp = calcularItensDespensa(compras, despensaMap, [], 3);
  // First item (Arroz Cristal) was excluded
  assert.ok(!itensDesp.some((i) => i.nome === 'Arroz Cristal'));
  assert.ok(itensDesp.some((i) => i.nome === 'Café Pilão'));

  const futureDate = new Date();
  futureDate.setDate(futureDate.getDate() + 45);
  const sugestoes = calcularSugestoesLista(
    compras,
    new Set(),
    { emFalta: 1.2, quaseAcabando: 1.0, proximo: 0.8 },
    futureDate
  );
  assert.ok(sugestoes.length > 0);
});

test('calcularTributosPorEsfera and gerarCSV produce valid breakdowns', () => {
  const compras = criarDadosExemplo();
  const esferas = calcularTributosPorEsfera(compras);
  assert.ok(esferas.estadual > 0);
  assert.ok(esferas.federal > 0);
  assert.equal(esferas.notasDetalhadas, compras.length);

  const csv = gerarCSV([compras[0]]);
  assert.ok(csv.includes('Supermercado Bretas'));
  assert.ok(csv.includes('ARROZ CRISTAL'));
});

test('buscarHistoricoProduto matches accent-insensitively and computes price stats per market', () => {
  const compras = criarDadosExemplo();
  const res = buscarHistoricoProduto(compras, 'cafe');
  assert.ok(res.ocorrencias.length >= 2);
  assert.ok(res.menorPreco <= res.precoMedio);
  assert.ok(res.precoMedio <= res.maiorPreco);
  assert.ok(res.porMercado.length >= 1);
  if (res.porMercado.length > 1) {
    assert.ok(res.porMercado[0].value <= res.porMercado[1].value);
  }
  assert.equal(res.evolucao.length, res.ocorrencias.length);
  for (const oc of res.ocorrencias) {
    assert.ok(oc.dataExtenso.includes(' de '), 'expected Brazilian long date format');
    assert.ok(oc.valorPago >= oc.valor, 'expected valorPago >= unit price');
  }

  // Verify exact long date formatting (July 6, 2026 is a Monday)
  assert.equal(formatarDataExtensoBR('06/07/2026 14:30'), 'Segunda-feira, 6 de julho de 2026');

  // Verify fractional quantity valorPago calculation (Banana Prata 1,5 x 7,90 = 11.85)
  const banana = buscarHistoricoProduto(compras, 'banana');
  assert.ok(banana.ocorrencias.length >= 1);
  assert.equal(Number(banana.ocorrencias[0].valorPago.toFixed(2)), 11.85);

  const empty = buscarHistoricoProduto(compras, '   ');
  assert.equal(empty.ocorrencias.length, 0);
});

test('gerarLinkNfce builds SEFAZ-GO render/NFCe?chNFe= URL and rejects unsafe/legacy URLs', () => {
  const chave = '52261206057223034319650030003666081030772131';
  const expected = `https://nfeweb.sefaz.go.gov.br/nfeweb/sites/nfce/render/NFCe?chNFe=${chave}`;

  assert.equal(gerarLinkNfce(chave), expected);
  assert.equal(gerarLinkNfce(chave, 'https://nfeweb.sefaz.go.gov.br/nfeweb/sites/nfce/danfeNFCe?p=123'), expected);
  assert.equal(gerarLinkNfce(chave, 'javascript:alert(1)'), expected);
  assert.equal(gerarLinkNfce('', expected), expected);
  assert.equal(gerarLinkNfce('12345'), '#');

  const parsed = parseBookmarkletJSON(EXEMPLO_JSON_BOOKMARKLET, 'mercado');
  assert.equal(
    parsed.urlNFCe,
    'https://nfeweb.sefaz.go.gov.br/nfeweb/sites/nfce/render/NFCe?chNFe=52261214558209000163650010005091221928374651'
  );
});

test('SEFAZ_BOOKMARKLET is syntactically valid JS and builds render/NFCe?chNFe= URL', () => {
  assert.ok(SEFAZ_BOOKMARKLET.startsWith('javascript:'));
  const jsBody = SEFAZ_BOOKMARKLET.replace(/^javascript:/, '');
  assert.doesNotThrow(() => new Function(jsBody));
  assert.ok(jsBody.includes('nfeweb.sefaz.go.gov.br/nfeweb/sites/nfce/render/NFCe?chNFe='));
  assert.ok(jsBody.includes('meta.urlNFCe'));
});



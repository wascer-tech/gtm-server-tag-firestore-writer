// node test/run.js
const assert = require('assert');
const { run, execute, createSandbox, readSection } = require('./sandbox');

const rows = (o) => Object.entries(o).map(([name, value]) => ({ name, value }));
const written = (data, event) => run(Object.assign({ collection: 'pedidos' }, data), event).writes[0];

const tests = {
  'sem ID do documento grava na coleção e com ID grava no documento': () => {
    assert.strictEqual(written({}).address, 'pedidos');
    assert.strictEqual(written({ documentId: 123 }).address, 'pedidos/123');
  },
  'junta com o documento só quando a opção está ligada': () => {
    assert.deepStrictEqual([written({}).options, written({ firebaseMerge: true }).options], [{ merge: false }, { merge: true }]);
  },
  'a tabela ganha do evento e o horário entra quando pedido': () => {
    const w = written({ addEventData: true, addTimestamp: true, customDataList: rows({ value: 2 }) }, { value: 1, event_name: 'purchase' });
    assert.deepStrictEqual(w.fields, { value: 2, event_name: 'purchase', timestamp: 1750000000000 });
    assert.deepStrictEqual(written({}, { value: 1 }).fields, {});
  },
  'ponto no nome grava dentro do objeto e mantém o que já existe': () => {
    const w = written({ addEventData: true, customDataList: rows({ 'user.address.city': 'SP', 'items.0.cor': 'azul', 'value.novo': 1 }) },
      { user: { id: 7 }, items: [{ id: 'a' }], value: 10 });
    assert.deepStrictEqual(w.fields, { user: { id: 7, address: { city: 'SP' } }, items: [{ id: 'a', cor: 'azul' }], value: { novo: 1 } });
  },
  'campo vazio só fica de fora com a opção ligada': () => {
    const list = rows({ a: undefined, b: null, c: 0, d: '' });
    assert.deepStrictEqual(written({ skipNilValues: true, customDataList: list }).fields, { c: 0, d: '' });
    assert.deepStrictEqual(Object.keys(written({ customDataList: list }).fields), ['a', 'b', 'c', 'd']);
  },
  'recusa do Firestore marca falha e deixa o motivo no log': () => {
    const r = run({ collection: 'x' }, {}, { answer: 'fail', preview: true });
    assert.deepStrictEqual([r.success, r.failure, JSON.parse(r.logs[0][0]).Reason], [0, 1, 'denied']);
  },
  'log segue a opção escolhida': () => {
    const lines = (logType, preview) => run({ collection: 'x', logType }, {}, { preview }).logs.length;
    assert.deepStrictEqual([lines('debug', false), lines('debug', true), lines('always', false), lines('no', true)], [0, 1, 1, 0]);
  }
};

// Roda também os cenários do bloco ___TESTS___, os mesmos do editor do GTM.
const [scenarios, setup] = readSection('TESTS').split(/^setup: \|-$/m);
const dedent = (text) => text.replace(/^ {2,4}/gm, '');
scenarios.split(/^- name: /m).slice(1).forEach((block) => {
  tests['GTM: ' + block.split('\n')[0]] = () => {
    const { api, out } = createSandbox();
    const calls = {};
    const mock = (key, value) => { api[key] = typeof value === 'function' ? value : () => value; };
    const mockObject = (key, value) => { api[key] = value; };
    const spied = () => Object.fromEntries(Object.entries(api).map(([key, fn]) => [key,
      typeof fn === 'function' ? (...a) => { calls[key] = (calls[key] || 0) + 1; return fn(...a); } : fn]));
    const times = (key) => ({ gtmOnSuccess: out.success, gtmOnFailure: out.failure }[key] ?? calls[key] ?? 0);
    const assertThat = (v) => ({ isEqualTo: (x) => assert.deepStrictEqual(v, x), isUndefined: () => assert.strictEqual(v, undefined) });
    const assertApi = (key) => ({ wasCalled: () => assert(times(key), key + ' não foi chamado'), wasNotCalled: () => assert(!times(key), key + ' foi chamado') });
    const runCode = (data) => execute(spied(), Object.assign({ gtmOnSuccess: () => { out.success += 1; }, gtmOnFailure: () => { out.failure += 1; } }, data));
    new Function('mock', 'mockObject', 'runCode', 'assertThat', 'assertApi', 'require', dedent(setup) + '\n' + dedent(block.split('code: |-')[1]))(
      mock, mockObject, runCode, assertThat, assertApi, (key) => api[key]);
  };
});

let failed = 0;
for (const [name, test] of Object.entries(tests)) {
  try { test(); console.log('ok    ' + name); } catch (e) { failed += 1; console.log('FALHA ' + name + '\n      ' + e.message); }
}
console.log(`${Object.keys(tests).length - failed} de ${Object.keys(tests).length}`);
process.exit(failed ? 1 : 0);

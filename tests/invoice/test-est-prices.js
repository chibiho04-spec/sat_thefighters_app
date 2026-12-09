// tests/invoice/test-est-prices.js — ワークシートから作る見積書に料金を入れる（2026-12-09）
const { html, grabFunction, grabConst, makeOk } = require('../kurosawa/_extract');
const ok = makeOk();
const src = html();
global._WS_CREW_DEFS_EST = grabConst(src, '_WS_CREW_DEFS_EST');
['_estPriceBook', '_buildEstimateLinesFromWS'].forEach(n => (0, eval)(grabFunction(src, n)));

global.wsData = {};
global.CAT_ORDER = ['📷 カメラ', '🎙 音声'];
global.loadEquipMaster = () => [
  { id: 'em001', cat: '📷 カメラ', name: 'SONY PXW-NX5R ①', code: 'Z020', qty: 1, price: 30000 },
  { id: 'em002', cat: '📷 カメラ', name: '三脚', code: 'Z030', qty: 1, price: 0 },          // 機材リストは 0、商品リストに単価あり
  { id: 'em003', cat: '🎙 音声', name: 'ワイヤレスマイク', code: '', qty: 1 },              // どこにも料金なし
  { id: 'em004', cat: '🎙 音声', name: 'ミキサー', code: 'Z050', qty: 1, price: 8000 },      // チェックしていない
];
global._loadProductRows = () => [
  { '商品名': 'カメラマン', '商品コード': 'S001', '単価': '50,000', '単位': '人' },
  { '商品名': '三脚（レンタル）', '商品コード': 'Z030', '単価': '¥3,000', '単位': '日' },
  { '商品名': '音声', '商品コード': 'S003', '単価': '', '単位': '人' },                  // 単価なし
];
global.loadWS = () => ({
  crew_c: '城間', crew_a: '上地', crew_a2: '玻座真', crew_sound: '新崎',
  crew_extra: '山田（ヘアメイク）',
  equip: { em001: { checked: true, qty: 2, memo: '' }, em002: { checked: true, qty: 3 }, em003: { checked: true }, em004: { checked: false } },
});
const L = _buildEstimateLinesFromWS('T26210');
const by = n => L.find(l => l.name === n) || {};
console.log(L.map(l => l.name + ' ×' + l.qty + ' @' + l.price + (l.unit ? '/' + l.unit : '')).join('\n'));

ok(by('カメラマン').price === 50000 && by('カメラマン').unit === '人' && by('カメラマン').qty === 1, 'クルー：商品リストに同じ名前で単価があれば入れる（単位も）');
ok(by('カメラアシスタント').qty === 2 && by('カメラアシスタント').price === 0, 'クルー：料金設定が無ければ空欄（同じ役割は数量にまとめる）');
ok(by('音声').price === 0, '商品リストにあっても単価が空なら空欄');
ok(by('山田（ヘアメイク）').price === 0, '追加スタッフ（自由記入）は空欄');
ok(by('SONY PXW-NX5R ①').price === 30000 && by('SONY PXW-NX5R ①').qty === 2 && by('SONY PXW-NX5R ①').code === 'Z020', '機材：機材リストの単価を入れる（数量はワークシートの数）');
ok(by('三脚').price === 3000 && by('三脚').unit === '日', '機材リストが 0 なら商品コードが同じ商品リストの単価');
ok(by('ワイヤレスマイク').price === 0, 'どこにも料金が無い機材は空欄');
ok(!L.some(l => l.name === 'ミキサー'), 'チェックしていない機材は入れない');
ok(L.every(l => l.taxable === true && l.spacer === false), '課税・通常の行');
global._loadProductRows = () => { throw new Error('壊れた'); };
ok(_buildEstimateLinesFromWS('T26210').find(l => l.name === 'SONY PXW-NX5R ①').price === 30000, '商品リストが読めなくても機材の単価は入る');
ok.done();

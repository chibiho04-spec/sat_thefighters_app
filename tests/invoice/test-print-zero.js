// tests/invoice/test-print-zero.js — 印刷：単価が 0／空の行は単価・金額を空欄（2026-11-30）
const { html, grabFunction, makeOk } = require('../kurosawa/_extract');
const ok = makeOk();
const src = html();
const f = grabFunction(src, 'buildDocHTML');
ok(/const priceNum = Number\(String\(rawPrice\)\.replace\(\/\[\^\\d\.\\-\]\/g, ''\)\) \|\| 0;/.test(f), '単価を数として読む');
ok(/const price = priceNum \? priceNum\.toLocaleString\(\) : '';/.test(f), '単価 0／空は空欄（¥0 を出さない）');
ok(/const amt   = priceNum \? \(amtEl\?\.textContent\?\.trim\(\) \|\| ''\) : '';/.test(f), '金額も空欄');
ok(/\$\{price \? '¥'\+price : ''\}/.test(f), '単価のマスは値があるときだけ ¥ を付ける');
// 計算のふるまい（同じ式で確かめる）
const calc = raw => { const n = Number(String(raw).replace(/[^\d.\-]/g, '')) || 0; return n ? '¥' + n.toLocaleString() : ''; };
ok(calc('0') === '' && calc('') === '' && calc('¥0') === '', '0・空・¥0 は空欄');
ok(calc('160000') === '¥160,000' && calc('-20000') === '¥-20,000', '金額のある行・値引き（マイナス）は今までどおり');
ok.done();

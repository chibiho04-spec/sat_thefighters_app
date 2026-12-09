// tests/invoice/test-est-to-new-inv.js — 見積書の「請求書」：既に請求書があるとき「見積書から新しい請求書を作る」も選べる（2026-12-09）
const { html, grabFunction, makeOk } = require('../kurosawa/_extract');
const ok = makeOk();
const src = html();
(0, eval)(grabFunction(src, '_openParentInvoiceFromEstimate'));
let calls = [], dlg = null, nativeConfirm = 0;
global._collectInvEditorContent = () => ({ title: '見積の中身', lines: [{ name: '撮影費', qty: 1, price: 100000 }] });
global._docDisplayNum = n => (n === 'EST-26040' ? 'T26223-A' : n);
global._markClean = () => calls.push('clean');
global._openBlankInvFromWS = (n, m) => calls.push('open:' + n + ':' + m);
global._openNewInvoiceFromEstimate = n => calls.push('new:' + n);
global._fillInvEditorFrom = () => calls.push('fill');
global._updateInvEstimateHint = () => {};
global.showToast = () => {};
global.showConfirm = (msg, onOk, opts) => { dlg = { msg, onOk, opts }; };
global.confirm = () => { nativeConfirm++; return true; };

console.log('=== 請求書が既にある ===');
global.loadInvStatus = n => (n === 'T26223' ? { lines: [{ name: '既存', qty: 1, price: 1 }] } : {});
_openParentInvoiceFromEstimate('EST-26040', 'T26223');
ok(dlg && nativeConfirm === 0 && calls.length === 0, '3択のダイアログを出す（まだ何も開かない）');
ok(/T26223 の請求書は既に作られています/.test(dlg.msg) && /T26223-A はそのまま残ります/.test(dlg.msg) && !/EST-/.test(dlg.msg), '文言は見せる番号（EST- を出さない）');
ok(/請求書を開く/.test(dlg.opts.okText) && /見積書から新しい請求書を作る/.test(dlg.opts.middleText) && dlg.opts.cancelText === 'キャンセル', 'ボタンは「開く」「見積書から新しい請求書」「キャンセル」');
dlg.onOk();
ok(calls.join(',') === 'clean,open:T26223:invoice', '「開く」：今ある請求書を開く（中身は入れ替えない）');
calls = [];
dlg.opts.onMiddle();
ok(calls.join(',') === 'new:EST-26040', '「新しい請求書」：見積書の内容で新しい受注番号の請求書（未保存）を作る');

console.log('\n=== 請求書がまだ無い（今までどおり） ===');
calls = []; dlg = null;
global.loadInvStatus = () => ({});
_openParentInvoiceFromEstimate('EST-26040', 'T26224');
ok(!dlg && nativeConfirm === 1 && calls.join(',') === 'clean,open:T26224:invoice,fill', '案件の請求書に見積書の内容を入れて開く');

console.log('\n=== 配線 ===');
ok(/showToast\('🧾 見積書 ' \+ _docDisplayNum\(estNum\) \+ ' から請求書を作ります/.test(grabFunction(src, '_openNewInvoiceFromEstimate')), 'お知らせも見せる番号');
const save = grabFunction(src, 'saveInvDoc');
ok(/if \(!String\(es\.parentNum \|\| ''\)\.trim\(\)\) \{ es\.parentNum = num;/.test(save), '保存しても、案件のある見積書は元の案件のまま（付け替えない）');
ok.done();

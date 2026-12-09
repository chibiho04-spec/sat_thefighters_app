// tests/invoice/test-delete-doc.js — 書類の削除は「今開いている1枚だけ」（2026-12-09）
const { html, grabFunction, makeOk } = require('../kurosawa/_extract');
const ok = makeOk();
const src = html();
function storage(init) {
  const s = Object.assign({}, init || {});
  const hide = (k, v) => Object.defineProperty(s, k, { value: v, enumerable: false, configurable: true });
  hide('getItem', k => (Object.prototype.propertyIsEnumerable.call(s, k) ? s[k] : null));
  hide('setItem', (k, v) => { s[k] = String(v); });
  hide('removeItem', k => { delete s[k]; });
  return s;
}
['loadInvStatus', '_unmarkInvDeleted', '_docKindName', 'deleteInvDoc', '_readTrash', 'generateNewInvNum'].forEach(n => (0, eval)(grabFunction(src, n)));
const J = o => JSON.stringify(o);
let dlg, closed, pushed, toast;
const el = { 'inv-detail-num': { textContent: '' } };
global.document = { getElementById: id => el[id] || null };
global.showConfirm = (msg, onOk, opts) => { dlg = { msg, onOk, opts }; };
global.closeInv = () => { closed = true; };
global.showToast = m => { toast = m; };
global._gasUrlOne = () => true;
global.pushKind = (k, recs) => { pushed.push(recs[0]); return Promise.resolve({}); };
global._docMode = 'estimate';
global.invData = {};
global._docDisplayNum = (n, st) => (st && st.parentNum && st.estLetter ? st.parentNum + '-' + st.estLetter : n);
function reset(store, num) { global.localStorage = storage(store); el['inv-detail-num'].textContent = num; dlg = null; closed = false; pushed = []; toast = ''; }

console.log('=== 見積書を消す ===');
reset({
  'ws_T26223': '{}', 'inv_T26223': J({ lines: [{ name: 'a' }] }),
  'inv_EST-26040': J({ parentNum: 'T26223', estLetter: 'A', docMode: 'estimate', title: '民謡' }),
  'inv_EST-26041': J({ parentNum: 'T26223', estLetter: 'B', docMode: 'estimate' }),
}, 'EST-26040');
deleteInvDoc();
ok(/見積書: T26223-A/.test(dlg.msg) && !/EST-/.test(dlg.msg), '確認文は「見積書: T26223-A」（EST- を出さない）');
ok(/見積書1枚だけを削除/.test(dlg.msg) && /ワークシートは消えません/.test(dlg.msg) && !/売上表/.test(dlg.msg), '1枚だけ・ワークシートは残る、と書く（見積書なので売上の話はしない）');
dlg.onOk();
ok(localStorage.getItem('inv_EST-26040') === null && localStorage.getItem('inv_EST-26041') && localStorage.getItem('inv_T26223') && localStorage.getItem('ws_T26223'), '消えるのは開いている見積書だけ（B・請求書・ワークシートは残る）');
ok(JSON.parse(localStorage.getItem('trash_EST-26040')).inv && J(JSON.parse(localStorage.getItem('deleted_inv'))) === J(['EST-26040']), 'ゴミ箱に入る');
ok(closed && pushed[0]['受注No'] === 'EST-26040' && pushed[0]._deleted === true && /T26223-A/.test(toast), 'シートにも削除を伝え、お知らせも見せる番号');

console.log('\n=== 請求書を消す ===');
reset({ 'ws_T26223': '{}', 'inv_T26223': J({ lines: [{ name: 'a' }], docMode: 'invoice', company: 'A社' }) }, 'T26223');
global._docMode = 'invoice';
deleteInvDoc();
ok(/請求書: T26223/.test(dlg.msg) && /請求書1枚だけ/.test(dlg.msg) && /売上表では「請求書の無い案件」に戻ります/.test(dlg.msg), '請求書は売上表への影響も書く');
dlg.onOk();
ok(localStorage.getItem('ws_T26223') === '{}' && localStorage.getItem('inv_T26223') === null, 'ワークシートは残る');

console.log('\n=== まだ保存していない書類 ===');
reset({ 'inv_T26223': '{}' }, 'T26230');
deleteInvDoc();
ok(/まだ保存していません/.test(dlg.msg), '「保存していない」と言う');
dlg.onOk();
ok(closed && localStorage.getItem('deleted_inv') === null && pushed.length === 0, '閉じるだけ（削除済みの印も付けない・シートにも送らない）');

console.log('\n=== 同じ番号で作り直す ===');
reset({ 'deleted_inv': J(['T26223', 'EST-26040']) }, '');
_unmarkInvDeleted('T26223');
ok(J(JSON.parse(localStorage.getItem('deleted_inv'))) === J(['EST-26040']), '保存し直したら削除済みの印を外す（一覧に出る）');
const save = grabFunction(src, 'saveInvDoc');
ok(/_unmarkInvDeleted\(num\);[^\n]*\n\s*saveInvStatus\(num, status/.test(save) && /_unmarkInvDeleted\(num\);/.test(grabFunction(src, '_issueInvoiceExec')), '保存・発行の両方で外す');
const YY = String(new Date().getFullYear()).slice(-2);
reset({ ['inv_EST-' + YY + '039']: '{}', ['trash_EST-' + YY + '040']: '{}', 'deleted_inv': J(['EST-' + YY + '040']) }, '');
global.sessionStorage = storage({});
ok(generateNewInvNum('estimate') === 'EST-' + YY + '041', '削除した見積書の番号は使い回さない（ゴミ箱の番号の次）');
reset({ ['inv_EST-' + YY + '005']: '{}' }, '');
global.sessionStorage = storage({});
ok(generateNewInvNum('estimate') === 'EST-' + YY + '006' && /^DLV-/.test(generateNewInvNum('delivery')), '今までどおりの採番');

console.log('\n=== 画面 ===');
ok(!/>\s*🗑 この案件を会計室から削除/.test(src) && /id="invd-delete-btn"/.test(src), 'ボタンは「この案件を…」をやめ、書類の名前で出す');
ok(/delBtn\.textContent = '🗑 この' \+ _docKindName\(_docMode\) \+ 'を削除'/.test(src), '見積書なら「この見積書を削除」');
const restore = grabFunction(src, 'restoreCaseFromTrash');
ok(/同じ番号で作り直されています/.test(restore), 'ゴミ箱から戻すとき、作り直した書類を黙って上書きしない');
ok.done();

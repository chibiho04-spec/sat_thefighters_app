// tests/invoice/test-paper-import.js — 紙の請求書の取り込み（2026-12-21）
const { html, grabFunction, makeOk } = require('../kurosawa/_extract');
const ok = makeOk();
const src = html();
['_paperInvTotals', '_checkPaperInvoice', '_buildPaperImport'].forEach(n => (0, eval)(grabFunction(src, n)));
const none = () => false;

// 紙の例（T26011 と同じ形：税込の立替は不課税）
const r = {
  num: 'T26011', company: '琉球朝日放送株式会社', title: '首里城特番 ドローン撮影', workDate: '2026/04/14', staff: '川野 健治',
  lines: [
    { code: 'T116', name: 'ドローン空撮パイロット', qty: 1, unit: '日', price: 35000 },
    { code: 'T120', name: '打合せ', qty: 1, unit: '日', price: 71500 },
    { code: 'T122', name: '駐車場代(税込)', qty: 1, unit: '式', price: 1400, taxable: false, taxKind: 'fuka' },
    { code: 'T123', name: '燃料代(税込)', qty: 1, unit: '式', price: 371, taxable: false, taxKind: 'fuka' }
  ],
  tax: 10650, total: 118921,
  outsource: [{ name: 'PB（正樹）', cost: 18000, taxable: true }, { name: '空', cost: 0 }]
};

console.log('=== 金額の確かめ ===');
const t = _paperInvTotals(r.lines);
ok(t.subtotal === 108271 && t.tax === 10650 && t.total === 118921, '課税の明細だけに10%（紙と同じ 108,271＋10,650＝118,921）');
ok(_checkPaperInvoice(r, none).length === 0, '紙と合っていれば登録できる');
ok(_checkPaperInvoice(Object.assign({}, r, { total: 118920 }), none).some(e => /合わない/.test(e)), '合計が1円でも違えば止める（読み間違いを登録しない）');
ok(_checkPaperInvoice(Object.assign({}, r, { tax: 10651 }), none).some(e => /消費税/.test(e)), '消費税が違っても止める');
ok(_checkPaperInvoice(r, n => n === 'T26011').some(e => /もう使われている/.test(e)), 'アプリで使われている番号は止める（今あるデータを書き換えない）');
ok(_checkPaperInvoice(Object.assign({}, r, { num: '' }), none).some(e => /番号が読めない/.test(e)) &&
   _checkPaperInvoice(Object.assign({}, r, { num: 'T2601' }), none).some(e => /番号が読めない/.test(e)), '番号が読めないものは止める');
ok(_checkPaperInvoice(Object.assign({}, r, { num: 'T26050-1' }), none).length === 0, '枝番（追加請求）は登録できる');
ok(_checkPaperInvoice({ num: 'T26099', lines: [] }, none).length >= 3, '取引先・作業日・明細が無いものは止める');

console.log('\n=== 作るデータ ===');
const b = _buildPaperImport(r, '2026-12-21T00:00:00.000Z');
ok(b.num === 'T26011' && b.project.company === '琉球朝日放送株式会社' && b.project.date === '2026/04/14' && b.project.importedFrom === 'paper', '案件：取引先・件名・日程・取り込みの印');
ok(b.inv.billed === true && b.inv.docMode === 'invoice' && b.inv.workDate === '2026/04/14' && b.inv.lines.length === 4, '請求書：請求済み・作業日（売上表の月はこれで決まる）・明細');
ok(b.inv.lines[2].taxable === false && b.inv.lines[2].taxKind === 'fuka' && b.inv.lines[0].taxable === true, '税込の立替は不課税のまま');
ok(b.ws.outsource_list.length === 1 && b.ws.outsource_list[0].cost === '18000' && b.ws.outsource_list[0].taxable === true && b.ws['wsd-outsource-cost'] === 18000, 'ワークシート：外注費（0円の行は入れない・税抜で課税）');
ok(b.ws['wsd-order-amount'] === '108271' && /紙の請求書から取り込み/.test(b.ws['wsd-memo']), 'ワークシート：受注金額（税別）とメモ');

console.log('\n=== 配線 ===');
const run = grabFunction(src, 'runPaperImport');
ok(/pullKind\('order'\)[\s\S]*pullKind\('invoice'\)[\s\S]*_checkPaperInvoice\(r, n => _orderNumExists\(n\)\)/.test(run), '登録の直前にシートの最新を取り込んでから、番号をもう一度確かめる');
ok(/saveInvStatus\(b\.num, b\.inv\)/.test(run) && /_pushOne\('order', b\.num\)/.test(run) && /_pushOne\('child', b\.num\)/.test(run), '案件・ワークシート・請求書を他の端末へ送る');
ok(/_paperImportBusy/.test(run), '二重押しで二重に登録しない');
ok(/_orderNumExists\(n\) \|\| !!seen\[n\]/.test(grabFunction(src, '_renderPaperImportPreview')), '同じファイルの中で番号が重なっていたら、確認画面でも2件目を止めて見せる');
ok(/id="paper-import-input"/.test(src) && /importPaperInvoicesFile\(this\.files/.test(src), 'データ管理の画面から選べる');
ok.done();

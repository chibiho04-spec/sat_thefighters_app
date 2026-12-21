// tests/invoice/test-paper-import.js — 紙の請求書の取り込み（2026-12-21）
const { html, grabFunction, makeOk } = require('../kurosawa/_extract');
const ok = makeOk();
const src = html();
['_lastWorkDateForSales', '_paperNormCompany', '_paperSameKey', '_findSamePaperContent', '_paperInvTotals', '_checkPaperInvoice', '_paperAttachCheck', '_paperPlan', '_buildPaperAttach', '_buildPaperImport'].forEach(n => (0, eval)(grabFunction(src, n)));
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

console.log('\n=== 内容が同じものは、番号が違っても登録しない ===');
// アプリにある請求書（売上表と同じ形）。番号は違うが、取引先・作業日・合計が同じ
const have = [{ num: 'T26900', client: '琉球朝日放送 株式会社', date: '2026/04/14', total: 118921, title: '首里城ドローン' }];
ok(_checkPaperInvoice(r, none, have).some(e => /内容が同じ請求書がもうある（T26900/.test(e)), '取引先・作業日・合計が同じ請求書が別の番号であれば止めて、その番号を見せる');
ok(_findSamePaperContent(r, [{ num: 'T26900', client: '琉球朝日放送㈱', date: '4/14', total: 118921 }].map(x => Object.assign(x, { date: '2026/04/14' }))) !== null, '取引先の書き方の違い（空白・㈱）は同じ会社として見る');
ok(_findSamePaperContent(r, [{ num: 'T26900', client: '琉球朝日放送株式会社', date: '2026/04/14', total: 118920 }]) === null, '合計が1円でも違えば別の請求書');
ok(_findSamePaperContent(r, [{ num: 'T26900', client: '琉球朝日放送株式会社', date: '2026/04/15', total: 118921 }]) === null, '作業日が違えば別の請求書');
ok(_findSamePaperContent(r, [{ num: 'T26900', client: '株式会社RBCビジョン', date: '2026/04/14', total: 118921 }]) === null, '取引先が違えば別の請求書');
ok(_findSamePaperContent(Object.assign({}, r, { workDate: '2026/04/09・2026/04/14' }), have) !== null, '複数日の作業日は最終日でくらべる（売上表の月の決め方と同じ）');
ok(_findSamePaperContent(r, [{ num: 'T26011', client: '琉球朝日放送株式会社', date: '2026/04/14', total: 118921 }]) === null, '同じ番号は「番号が使われている」のほうで止める（二重に言わない）');
ok(_checkPaperInvoice(Object.assign({}, r, { sameContentOk: true }), none, have).length === 0, '本当に別の請求書なら、ファイルに sameContentOk を付ければ登録できる');
ok(_checkPaperInvoice(r, none).length === 0 && _checkPaperInvoice(r, none, []).length === 0, '重なりが無ければ今までどおり登録できる');
ok(_findSamePaperContent(r, [{ num: 'T26900', client: '琉球朝日放送株式会社', date: '', total: 118921 }, { num: 'T26901', client: '', date: '2026/04/14', total: 0 }]) === null, '日付や金額が空の案件とは重なり扱いにしない');

console.log('\n=== 番号がもう使われている：今ある案件に請求書だけ足す ===');
// アプリにある案件（請求書なし・受注金額は紙の税抜と同じ）
const info = { hasCase: true, deleted: false, company: '琉球朝日放送 株式会社', title: '首里城ドローン（アプリの件名）', orderAmount: 108271, invLines: 0, status: { paid: true, memo: '元のメモ' } };
ok(_paperAttachCheck(r, info) === '', '請求書が無く、取引先と受注金額が紙と同じ案件には足せる');
ok(/もう請求書がある/.test(_paperAttachCheck(r, Object.assign({}, info, { invLines: 3 }))), '請求書（明細）がもうある案件には足さない＝今ある請求書を書き換えない');
ok(/取引先が違う/.test(_paperAttachCheck(r, Object.assign({}, info, { company: '株式会社RBCビジョン' }))), '取引先が違えば足さない（番号を使い回した別の仕事）');
ok(/受注金額 ¥108,270 が紙の税抜 ¥108,271 と違う/.test(_paperAttachCheck(r, Object.assign({}, info, { orderAmount: 108270 }))), '受注金額が1円でも違えば足さない');
ok(/受注金額が入っていない/.test(_paperAttachCheck(r, Object.assign({}, info, { orderAmount: 0 }))), '受注金額が空の案件には足さない（同じ仕事か確かめられない）');
ok(/案件が無い/.test(_paperAttachCheck(r, { hasCase: false })) && /削除した案件/.test(_paperAttachCheck(r, Object.assign({}, info, { deleted: true }))), '案件が無い番号・削除した案件には足さない');
ok(_paperPlan(r, false, [], null).mode === 'new', '番号が空いていれば新しく登録');
ok(_paperPlan(r, true, [], info).mode === 'attach', '番号が使われていて条件が合えば「請求書を足す」');
const pl = _paperPlan(r, true, [], Object.assign({}, info, { invLines: 2 }));
ok(pl.mode === 'skip' && /この番号はもう使われている（もう請求書がある）/.test(pl.errs[0]), '条件が合わなければ登録せず、理由を見せる');
ok(_paperPlan(Object.assign({}, r, { total: 1 }), true, [], info).mode === 'skip', '金額が紙と合わないものは、番号が使われていても足さない');
ok(_paperPlan(r, true, [{ num: 'T26900', client: '琉球朝日放送株式会社', date: '2026/04/14', total: 118921 }], info).mode === 'skip', '同じ内容の請求書が別の番号でもうあれば足さない');
const at = _buildPaperAttach(r, info, '2026-12-21T00:00:00.000Z');
ok(at.inv.billed === true && at.inv.lines.length === 4 && at.inv.workDate === '2026/04/14' && at.inv.importedFrom === 'paper', '足す請求書：明細・作業日・請求済み・取り込みの印');
ok(at.inv.paid === true && at.inv.memo === '元のメモ', '今ある印（入金済み・メモ）は残す');
ok(at.inv.title === '首里城ドローン（アプリの件名）' && at.inv.company === '琉球朝日放送 株式会社', '件名・取引先は案件の書き方に合わせる（取引先が2つに分かれない）');
ok(!('project' in at) && !('ws' in at), '案件・ワークシートのデータは作らない');

console.log('\n=== 配線 ===');
const run = grabFunction(src, 'runPaperImport');
ok(/pullKind\('order'\)[\s\S]*pullKind\('invoice'\)[\s\S]*_paperPlan\(r, _orderNumExists\(k\), existing, info\)/.test(run), '登録の直前にシートの最新を取り込んでから、番号をもう一度確かめる');
ok(/saveInvStatus\(b\.num, b\.inv\)/.test(run) && /_pushOne\('order', b\.num\)/.test(run) && /_pushOne\('child', b\.num\)/.test(run), '案件・ワークシート・請求書を他の端末へ送る');
ok(/_paperImportBusy/.test(run), '二重押しで二重に登録しない');
const attBlock = (run.match(/if \(plan\.mode === 'attach'\) \{[\s\S]*?return;\s*\}/) || [''])[0];
ok(/saveInvStatus\(a\.num, a\.inv\)/.test(attBlock) && !/projects_saved|'ws_'|_pushOne/.test(attBlock), '足すときは請求書だけ保存して送る（案件・ワークシートには触らない）');
ok(/const existing = _paperExistingItems\(\)/.test(run) && /existing\.push\(\{ num: b\.num/.test(run), '登録のたびに一覧へ足して、同じファイルの中の同じ内容も2件目で止める');
ok(/seen\[k\]\) \? \{ mode: 'skip', errs: \['同じファイルの中に同じ番号がある'\] \}/.test(grabFunction(src, '_renderPaperImportPreview')), '同じファイルの中で番号が重なっていたら、確認画面でも2件目を止めて見せる');
ok(/id="paper-import-input"/.test(src) && /importPaperInvoicesFile\(this\.files/.test(src), 'データ管理の画面から選べる');
ok.done();

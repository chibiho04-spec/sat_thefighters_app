// tests/sales/test-outsource-page.js — 売上表PDFの最後のページに「外注費のまとめ」を出す（2026-12-24）
const { html, grabFunction, makeOk } = require('../kurosawa/_extract');
const ok = makeOk();
const src = html();
['escapeHtml', '_salesOutsourceList', '_salesOutsourcePageHTML'].forEach(n => (0, eval)(grabFunction(src, n)));

const items = [
  { num: 'T26001', client: '(株)あ', title: 'CM撮影', outsourceCost: 33000, outsourcePaid: true,
    outsourceItems: [{ name: '川野（ドローン）', cost: 30000 }, { name: '消費税', cost: 3000, isTax: true }] },
  { num: 'T26002', client: 'い', title: '外注なし', outsourceCost: 0, outsourceItems: [] },
  { num: 'E26003', client: 'う', title: '非課税の外注', outsourceCost: 5000, outsourcePaid: false,
    outsourceItems: [{ name: '平岡', cost: 5000 }] },
  { num: 'P26004', client: 'え', title: '明細と合計が合わない', outsourceCost: 11000,
    outsourceItems: [{ name: 'だれか', cost: 10000 }] },
  { num: 'T26005', client: 'お', title: '明細なしで合計だけ', outsourceCost: 22000, outsourceItems: [] },
  { num: 'T26006', client: 'か<b>', title: '外注2件', outsourceCost: 38500,
    outsourceItems: [{ name: 'A社', cost: 20000 }, { name: 'B&C', cost: 15000 }, { name: '消費税', cost: 3500, isTax: true }] },
];

console.log('=== 集める（外注費のある案件だけ・金額は売上表と同じ） ===');
const list = _salesOutsourceList(items);
ok(list.cases.map(c => c.num).join(',') === 'T26001,E26003,P26004,T26005,T26006', '外注費のある案件だけを、渡した順のまま: ' + list.cases.map(c => c.num).join(','));
ok(list.total === items.reduce((s, it) => s + (it.outsourceCost || 0), 0) && list.total === 109500, '合計は売上表の外注費の合計と同じ: ' + list.total);
ok(list.cases[0].rows.length === 2 && list.cases[0].rows[1].isTax === true && list.cases[0].cost === 33000, '外注先の行＋消費税の行（売上表と同じ並び）');
ok(list.cases[2].rows.length === 1 && list.cases[2].rows[0].name === '外注費' && list.cases[2].rows[0].cost === 11000, '明細の合計が外注費と合わないときは「外注費」1行にまとめる（金額をずらさない）');
ok(list.cases[3].rows.length === 1 && list.cases[3].rows[0].cost === 22000, '明細が無くても合計は出す');
ok(list.cases.every(c => c.rows.reduce((s, r) => s + r.cost, 0) === c.cost), 'どの案件も、行の合計＝案件の外注費');
ok(list.paidTotal === 33000 && list.unpaidTotal === 76500 && list.paidTotal + list.unpaidTotal === list.total, '支払済と支払待ちに分けた金額');
ok(list.cases[0].paid === true && list.cases[1].paid === false, '支払済の印は売上表のチェックと同じ');
const none = _salesOutsourceList([items[1]]);
ok(none.cases.length === 0 && none.total === 0 && _salesOutsourceList(null).cases.length === 0 && _salesOutsourceList([]).total === 0, '外注費が無い・空');

console.log('\n=== ページを作る ===');
const page = _salesOutsourcePageHTML(list, n => ({ T26001: '4/10', T26006: '4/20〜22' }[n] || ''), '2026-04');
ok(/class="os-page"/.test(page) && /外注費のまとめ/.test(page), '改ページ用の枠と見出し');
ok(['T26001', 'E26003', 'P26004', 'T26005', 'T26006'].every(n => page.includes('>' + n + '<')) && !page.includes('T26002'), '外注費のある案件だけが載る');
ok(/<td class="b" rowspan="2">T26001<\/td>/.test(page) && /<td class="b" rowspan="3">T26006<\/td>/.test(page) && /<td class="b">E26003<\/td>/.test(page), '外注先が複数の案件は、案件の列を縦にまとめる');
ok(page.includes('川野（ドローン）') && page.includes('¥30,000') && page.includes('¥3,000') && page.includes('¥33,000'), '外注先・金額・案件の計');
ok(page.includes('4/10') && page.includes('4/20〜22'), '作業日');
ok(page.includes('か&lt;b&gt;') && page.includes('B&amp;C') && !page.includes('か<b>'), '文字は無害化してから入れる');
ok(page.includes('¥109,500') && /5件/.test(page), '合計と件数');
ok(page.includes('支払済 ¥33,000') && page.includes('支払待ち ¥76,500'), '支払済・支払待ちの内訳');
ok((page.match(/>済</g) || []).length === 1, '支払済の案件にだけ「済」');
ok(page.includes('2026-04'), 'どの期間の表か');
ok(_salesOutsourcePageHTML(none, () => '', '2026-04') === '' && _salesOutsourcePageHTML(null, () => '', 'x') === '', '外注費が無い月はページを足さない');
// 列の数が行ごとにそろっている（縦にまとめた列を数に入れる）
{ const body = page.slice(page.indexOf('<tbody>'));
  const heads = (page.slice(page.indexOf('<thead>'), page.indexOf('</thead>')).match(/<th /g) || []).length;
  const first = body.match(/<tr>(.*?)<\/tr>/)[1];
  ok(heads === 8 && (first.match(/<td/g) || []).length === 8, '見出し8列・案件の先頭行も8列'); }

console.log('\n=== 配線 ===');
const doc = grabFunction(src, '_buildSalesPrintDoc');
ok(/_salesOutsourcePageHTML\(_salesOutsourceList\(filtered\)/.test(doc), '売上表PDFの中身を作るところで外注費のページを足す');
ok(doc.indexOf('${tableHTML}') > 0 && doc.indexOf('${osHTML}') > doc.indexOf('${tableHTML}'), '売上表のあと（最後）に置く');
ok(/\.os-page\s*\{[^}]*break-before:\s*page/.test(doc) && /\.os-page\s*\{[^}]*page-break-before:\s*always/.test(doc), '新しいページから始める');
const open = grabFunction(src, '_openSalesPrint');
ok(/_buildSalesPrintDoc\(filtered, fileLabel\)/.test(open) && /win\.print\(\)/.test(open), '印刷の窓は今までどおり');
ok(/_openSalesPrint\(filtered, monthKey\)/.test(grabFunction(src, 'exportSalesPDFForMonth')) && /_openSalesPrint\(filtered, label\)/.test(grabFunction(src, 'exportSalesPDF')), '月ごとのPDF・上のPDFボタンの両方に出る');
ok.done();

// tests/sales/test-outsource-page.js — 売上表PDFの最後のページに「外注費のまとめ」を出す（2026-12-24）
// 形は事務の月計の表に合わせる：外注先ごとに1行（外注先／金額）… 消費税 … 計 … 粗利
const { html, grabFunction, makeOk } = require('../kurosawa/_extract');
const ok = makeOk();
const src = html();
['escapeHtml', '_salesOutsourceList', '_osVendorLabel', '_salesOutsourceByVendor', '_salesOutsourcePageHTML'].forEach(n => (0, eval)(grabFunction(src, n)));

const items = [
  { num: 'T26004', total: 55000, outsourceCost: 5000, outsourceItems: [{ name: '平岡風馬（指名手当）', cost: 5000 }] },
  { num: 'T26010', total: 307450, outsourceCost: 95700,
    outsourceItems: [{ name: 'ポイントブランク（正樹）2日', cost: 36000 }, { name: '棚原克次（1日）', cost: 18000 }, { name: '下村雄祐（2日）', cost: 33000 }, { name: '消費税', cost: 8700, isTax: true }] },
  { num: 'T26011', total: 22000, outsourceCost: 0, outsourceItems: [] },
  { num: 'T26016', total: 55000, outsourceCost: 5000, outsourceItems: [{ name: '平岡風馬（指名手当）', cost: 5000 }] },
  { num: 'T26019', total: 159500, outsourceCost: 83600,
    outsourceItems: [{ name: '下村雄祐（3日）', cost: 36000 }, { name: '棚原克次(1日)', cost: 20000 }, { name: 'ﾎﾟｲﾝﾄﾌﾞﾗﾝｸ(正樹)', cost: 20000 }, { name: '消費税', cost: 7600, isTax: true }] },
  { num: 'T26030', total: 66000, outsourceCost: 27500,
    outsourceItems: [{ name: '川野（ドローン）', cost: 25000 }, { name: '消費税', cost: 2500, isTax: true }] },
  { num: 'P26040', total: 110000, outsourceCost: 11000, outsourceItems: [{ name: 'だれか', cost: 10000 }] }, // 明細と合計が合わない
  { num: 'E26041', total: 33000, outsourceCost: 3300, outsourceItems: [{ name: 'A<b>&C', cost: 3000 }, { name: '消費税', cost: 300, isTax: true }] },
];
const sumOs = items.reduce((s, it) => s + (it.outsourceCost || 0), 0);
const sumTotal = items.reduce((s, it) => s + (it.total || 0), 0);

console.log('=== 案件ごとに集める（もとになる行） ===');
const list = _salesOutsourceList(items);
ok(list.cases.map(c => c.num).join(',') === 'T26004,T26010,T26016,T26019,T26030,P26040,E26041', '外注費のある案件だけ・渡した順');
ok(list.total === sumOs && list.cases.every(c => c.rows.reduce((s, r) => s + r.cost, 0) === c.cost), '合計は売上表の外注費と同じ・行の合計＝案件の外注費');
ok(list.cases[5].rows.length === 1 && list.cases[5].rows[0].name === '外注費' && list.cases[5].rows[0].cost === 11000, '明細の合計が合わないときは「外注費」1行（金額をずらさない）');
ok(_salesOutsourceList(null).cases.length === 0 && _salesOutsourceList([items[2]]).total === 0, '外注費が無い・空');

console.log('\n=== 外注先の名前をそろえる ===');
ok(_osVendorLabel('棚原克次（1日）') === '棚原克次' && _osVendorLabel('棚原克次(1日)') === '棚原克次' && _osVendorLabel('下村雄祐（2.5日）') === '下村雄祐' && _osVendorLabel('新城（半日）') === '新城', '名前のうしろの日数は外す');
ok(_osVendorLabel('ポイントブランク（正樹）2日') === 'ポイントブランク（正樹）' && _osVendorLabel('ポイントブランク（正樹） 3日間') === 'ポイントブランク（正樹）', '末尾の「2日」も外す');
ok(_osVendorLabel('ﾎﾟｲﾝﾄﾌﾞﾗﾝｸ(正樹)') === 'ポイントブランク（正樹）' && _osVendorLabel('ＣＭＣ（緑生）') === 'CMC（緑生）', '半角カナ・全角英字・かっこのゆれをならす');
ok(_osVendorLabel('平岡風馬（指名手当）') === '平岡風馬（指名手当）' && _osVendorLabel('川野（ドローン）') === '川野（ドローン）' && _osVendorLabel('上原章悟（燃料代、高速代）') === '上原章悟（燃料代、高速代）', '但し書きは残す（別の行になる）');
ok(_osVendorLabel('1日目の撮影') === '1日目の撮影' && _osVendorLabel('G.Grip(カメラ台)') === 'G.Grip（カメラ台）', '日数でない文字は消さない');
ok(_osVendorLabel('') === '外注' && _osVendorLabel(null) === '外注' && _osVendorLabel('（1日）') === '外注', '名前が空なら「外注」');

console.log('\n=== 外注先ごとにまとめる ===');
const v = _salesOutsourceByVendor(items);
ok(v.rows.map(r => r.name).join('|') === '平岡風馬（指名手当）|ポイントブランク（正樹）|棚原克次|下村雄祐|川野（ドローン）|外注費|A<b>&C', '同じ外注先は1行・売上表に出てくる順: ' + v.rows.map(r => r.name).join('|'));
const cost = n => (v.rows.find(r => r.name === n) || {}).cost;
ok(cost('平岡風馬（指名手当）') === 10000 && cost('ポイントブランク（正樹）') === 56000 && cost('棚原克次') === 38000 && cost('下村雄祐') === 69000, '外注先ごとの合計（日数や半角のちがいをまたいで足す）');
ok(v.tax === 8700 + 7600 + 2500 + 300, '消費税は案件ごとの消費税を足した1行: ' + v.tax);
ok(v.total === sumOs && v.rows.reduce((s, r) => s + r.cost, 0) + v.tax === v.total, '外注先の合計＋消費税＝計＝売上表の外注費の合計: ' + v.total);
const none = _salesOutsourceByVendor([items[2]]);
ok(none.rows.length === 0 && none.total === 0 && _salesOutsourceByVendor(null).rows.length === 0, '外注費が無い・空');

console.log('\n=== ページを作る ===');
const page = _salesOutsourcePageHTML(v, '2026-04', sumTotal);
ok(/class="os-page"/.test(page) && /外注費のまとめ/.test(page) && page.includes('2026-04') && page.includes('外注先 7件'), '改ページ用の枠・見出し・期間・外注先の数');
ok(/<th>外注先<\/th><th[^>]*>金額<\/th>/.test(page) && (page.match(/<th/g) || []).length === 3, '列は 外注先 と 金額 だけ（<thead> と th 2つ）');
ok(!/T26004|T26010|P26040|受注No|件名|取引先/.test(page), '案件の番号・件名・取引先は載せない');
ok(page.includes('<td>棚原克次</td><td class="num">¥38,000</td>') && page.includes('<td>ポイントブランク（正樹）</td><td class="num">¥56,000</td>'), '外注先と金額');
ok(page.includes('A&lt;b&gt;&amp;C') && !page.includes('A<b>&C'), '文字は無害化してから入れる');
const tail = page.slice(page.indexOf('消費税</td>'));
ok(/^消費税<\/td><td class="num tax">¥19,100<\/td><\/tr><tr class="sum"><td>計（外注費）<\/td><td class="num">¥\d[\d,]*<\/td><\/tr><tr class="sum"><td>粗利/.test(tail), '下は 消費税 → 計 → 粗利 の順（事務の表と同じ）');
ok(page.includes('>' + '¥' + sumOs.toLocaleString('ja-JP') + '<') && page.includes('>' + '¥' + (sumTotal - sumOs).toLocaleString('ja-JP') + '<') && page.includes('請求合計 ¥' + sumTotal.toLocaleString('ja-JP')), '計＝外注費の合計、粗利＝請求合計−外注費');
const noTax = _salesOutsourcePageHTML(_salesOutsourceByVendor([items[0]]), 'x', 55000);
ok(!noTax.includes('消費税</td>') && noTax.includes('¥5,000') && noTax.includes('¥50,000'), '消費税が無い月は消費税の行を出さない');
ok(_salesOutsourcePageHTML(none, '2026-04', 22000) === '' && _salesOutsourcePageHTML(null, 'x', 0) === '', '外注費が無い月はページを足さない');

console.log('\n=== 配線 ===');
const doc = grabFunction(src, '_buildSalesPrintDoc');
ok(/_salesOutsourcePageHTML\(_salesOutsourceByVendor\(filtered\), fileLabel, sumTotal\)/.test(doc), '売上表PDFの中身を作るところで、売上表と同じ合計を渡して足す');
ok(doc.indexOf('${tableHTML}') > 0 && doc.indexOf('${osHTML}') > doc.indexOf('${tableHTML}'), '売上表のあと（最後）に置く');
ok(/\.os-page\s*\{[^}]*break-before:\s*page/.test(doc) && /\.os-page\s*\{[^}]*page-break-before:\s*always/.test(doc), '新しいページから始める');
const open = grabFunction(src, '_openSalesPrint');
ok(/_buildSalesPrintDoc\(filtered, fileLabel\)/.test(open) && /win\.print\(\)/.test(open), '印刷の窓は今までどおり');
ok(/_openSalesPrint\(filtered, monthKey\)/.test(grabFunction(src, 'exportSalesPDFForMonth')) && /_openSalesPrint\(filtered, label\)/.test(grabFunction(src, 'exportSalesPDF')), '月ごとのPDF・上のPDFボタンの両方に出る');
ok.done();

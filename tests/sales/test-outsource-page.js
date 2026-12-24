// tests/sales/test-outsource-page.js — 売上表PDFの最後のページに「外注費のまとめ」を出す（2026-12-24）
// 形は事務の月計の表に合わせる：外注先ごとに1行（外注先／金額）… 消費税 … 計 … 粗利
// 同じ外注先は、但し書き（指名手当・機材など）や枚数・日付がちがっても1行に足す
const { html, grabFunction, makeOk } = require('../kurosawa/_extract');
const ok = makeOk();
const src = html();
['escapeHtml', '_salesOutsourceList', '_osVendorSplit', '_osLooksSame', '_osGroupSimilar', '_osColumnCount', '_salesOutsourceByVendor', '_salesOutsourcePageHTML'].forEach(n => (0, eval)(grabFunction(src, n)));

const items = [
  { num: 'T26004', total: 55000, outsourceCost: 5000, outsourceItems: [{ name: '平岡風馬（指名手当）', cost: 5000 }] },
  { num: 'T26010', total: 307450, outsourceCost: 95700,
    outsourceItems: [{ name: 'ポイントブランク（正樹）2日', cost: 36000 }, { name: '棚原克次（1日）', cost: 18000 }, { name: '下村雄祐（2日）', cost: 33000 }, { name: '消費税', cost: 8700, isTax: true }] },
  { num: 'T26011', total: 22000, outsourceCost: 0, outsourceItems: [] },
  { num: 'T26016', total: 55000, outsourceCost: 5300, outsourceItems: [{ name: '平岡風馬（指名手当）', cost: 5000 }, { name: '平岡風馬（ETC利用料金）', cost: 300 }] },
  { num: 'T26019', total: 159500, outsourceCost: 83600,
    outsourceItems: [{ name: '下村雄祐（3日）', cost: 36000 }, { name: '棚原克次(音声)', cost: 20000 }, { name: 'ﾎﾟｲﾝﾄﾌﾞﾗﾝｸ(正樹)', cost: 20000 }, { name: '消費税', cost: 7600, isTax: true }] },
  { num: 'T26030', total: 66000, outsourceCost: 59400,
    outsourceItems: [{ name: '城間心（機材）', cost: 10000 }, { name: '城間心（指名手当）', cost: 10000 }, { name: '城間心（機材、車）', cost: 16000 }, { name: 'XDCAM 7枚', cost: 14000 }, { name: 'XDCAM 1枚', cost: 2000 }, { name: 'なんぶてっく（宮里）', cost: 1000 }, { name: 'なんぶてっく', cost: 1000 }, { name: '消費税', cost: 5400, isTax: true }] },
  { num: 'T26031', total: 99000, outsourceCost: 33000,
    outsourceItems: [{ name: 'ポイントブランク（正樹）10/31.11/1', cost: 20000 }, { name: 'ポイントブランク（正樹）撮影助手', cost: 10000 }, { name: '消費税', cost: 3000, isTax: true }] },
  { num: 'P26040', total: 110000, outsourceCost: 11000, outsourceItems: [{ name: 'だれか', cost: 10000 }] }, // 明細と合計が合わない
  { num: 'E26041', total: 33000, outsourceCost: 3300, outsourceItems: [{ name: 'A<b>&C（x<y）', cost: 3000 }, { name: '消費税', cost: 300, isTax: true }] },
];
const sumOs = items.reduce((s, it) => s + (it.outsourceCost || 0), 0);
const sumTotal = items.reduce((s, it) => s + (it.total || 0), 0);

console.log('=== 案件ごとに集める（もとになる行） ===');
const list = _salesOutsourceList(items);
ok(list.cases.map(c => c.num).join(',') === 'T26004,T26010,T26016,T26019,T26030,T26031,P26040,E26041', '外注費のある案件だけ・渡した順');
ok(list.total === sumOs && list.cases.every(c => c.rows.reduce((s, r) => s + r.cost, 0) === c.cost), '合計は売上表の外注費と同じ・行の合計＝案件の外注費');
ok(list.cases[6].rows.length === 1 && list.cases[6].rows[0].name === '外注費' && list.cases[6].rows[0].cost === 11000, '明細の合計が合わないときは「外注費」1行（金額をずらさない）');
ok(_salesOutsourceList(null).cases.length === 0 && _salesOutsourceList([items[2]]).total === 0, '外注費が無い・空');

console.log('\n=== 外注先の名前を「だれに払うか」と「但し書き」に分ける ===');
const sp = n => { const v = _osVendorSplit(n); return v.base + '|' + v.notes.join('・'); };
ok(sp('棚原克次（1日）') === '棚原克次|' && sp('棚原克次(1日)') === '棚原克次|' && sp('下村雄祐（2.5日）') === '下村雄祐|' && sp('新城（半日）') === '新城|', '日数は捨てる');
ok(sp('平岡風馬（指名手当）') === '平岡風馬|指名手当' && sp('川野（ドローン）') === '川野|ドローン' && sp('棚原克次(音声)') === '棚原克次|音声', 'かっこの中は但し書き');
ok(sp('城間心（機材、車）') === '城間心|機材・車' && sp('上原章悟（燃料代、高速代）') === '上原章悟|燃料代・高速代' && sp('パッション（音声・CA，機材）') === 'パッション|音声・CA・機材', '但し書きは「、」「・」で分ける');
ok(sp('ポイントブランク（正樹）2日') === 'ポイントブランク|正樹' && sp('ポイントブランク（正樹）10/31.11/1') === 'ポイントブランク|正樹' && sp('ポイントブランク（正樹）撮影助手') === 'ポイントブランク|正樹・撮影助手', 'かっこのうしろ：日数・日付は捨てる／文字は但し書き');
ok(sp('ﾎﾟｲﾝﾄﾌﾞﾗﾝｸ(正樹)') === 'ポイントブランク|正樹' && sp('ＣＭＣ（緑生）') === 'CMC|緑生', '半角カナ・全角英字のゆれをならす');
ok(sp('XDCAM 7枚') === 'XDCAM|' && sp('XDCAM 1枚') === 'XDCAM|' && sp('ライト2灯（城間）') === 'ライト|城間', '名前のうしろの数（枚・灯など）は外す');
ok(sp('Wish Pro（7/12撮影分）') === 'Wish Pro|7/12撮影分' && sp('1日目の撮影') === '1日目の撮影|' && sp('G.Grip(カメラ台)') === 'G.Grip|カメラ台', '日付だけでない文字は消さない');
ok(sp('㈱沖縄映像（浦崎）') === '（株）沖縄映像|浦崎' && sp('(有)サット') === '（有）サット|', '先頭の（株）（有）は名前の一部');
ok(sp('') === '外注|' && sp(null) === '外注|' && sp('（1日）') === '外注|' && sp('（ドローン）') === 'ドローン|', '名前が空なら「外注」・かっこだけなら中身を名前に');

console.log('\n=== 外注先ごとにまとめる ===');
const v = _salesOutsourceByVendor(items);
ok(v.rows.map(r => r.name).join('|') === '平岡風馬|ポイントブランク|棚原克次|下村雄祐|城間心|XDCAM|なんぶてっく|外注費|A<b>&C', '同じ外注先は1行・売上表に出てくる順: ' + v.rows.map(r => r.name).join('|'));
const row = n => v.rows.find(r => r.name === n) || {};
ok(row('平岡風馬').cost === 10300 && row('平岡風馬').notes.join('・') === '指名手当・ETC利用料金', '但し書きがちがっても同じ人は1行に足す（但し書きは並べて残す）');
ok(row('ポイントブランク').cost === 86000 && row('ポイントブランク').notes.join('・') === '正樹・撮影助手', '日数・日付・半角のちがいをまたいで足す: ' + row('ポイントブランク').cost);
ok(row('城間心').cost === 36000 && row('城間心').notes.join('・') === '機材・指名手当・車', '但し書きは重ねて出さない: ' + row('城間心').notes.join('・'));
ok(row('棚原克次').cost === 38000 && row('下村雄祐').cost === 69000 && row('XDCAM').cost === 16000 && row('なんぶてっく').cost === 2000 && row('なんぶてっく').notes.join('') === '宮里', '但し書きの有る無し・枚数のちがいもまとめる');
ok(v.tax === 8700 + 7600 + 5400 + 3000 + 300, '消費税は案件ごとの消費税を足した1行: ' + v.tax);
ok(v.total === sumOs && v.rows.reduce((s, r) => s + r.cost, 0) + v.tax === v.total, '外注先の合計＋消費税＝計＝売上表の外注費の合計: ' + v.total);
const none = _salesOutsourceByVendor([items[2]]);
ok(none.rows.length === 0 && none.total === 0 && _salesOutsourceByVendor(null).rows.length === 0, '外注費が無い・空');

console.log('\n=== 書き方はちがうが、たぶん同じ外注先はとなりに並べる（足しはしない） ===');
const R = (name, notes) => ({ name, notes: notes || [], cost: 1 });
ok(_osLooksSame(R('CMC'), R('CMCふうま')) && _osLooksSame(R('なんぶてっく'), R('なんぶてっく沖縄')), '片方がもう片方の頭');
ok(_osLooksSame(R('パッションかいゆう'), R('パッションプロモーション')), '頭の3文字以上が同じ');
ok(_osLooksSame(R('照明AND OKINAWA', ['知念']), R('照明助手', ['AND内山'])) && _osLooksSame(R('ディスク', ['XDCAM']), R('XDCAM')), 'アルファベットの単語が、相手の名前か但し書きにある');
ok(!_osLooksSame(R('上原章悟'), R('上原覚史')) && !_osLooksSame(R('城間心'), R('城間大嘉')) && !_osLooksSame(R('小野寛明'), R('小橋川和弘')), '名字が同じだけの別の人はいっしょにしない');
ok(!_osLooksSame(R('Wish Pro'), R('G.Grip')) && !_osLooksSame(R('棚原克次', ['CA']), R('洲鎌健太朗', ['CA'])) && !_osLooksSame(R('Brand', []), R('照明AND OKINAWA')), '2文字の単語・但し書きどうし・単語の一部だけでは同じにしない');
ok(!_osLooksSame(R(''), R('CMC')) && !_osLooksSame(null, R('CMC')), '空');
const g = _osGroupSimilar([R('ポイントブランク'), R('CMCふうま'), R('大浦康二'), R('照明AND OKINAWA'), R('パッションかいゆう'), R('城間心'), R('照明助手', ['AND内山']), R('CMC'), R('城間大嘉'), R('パッションプロモーション')]);
ok(g.map(r => r.name).join('|') === 'ポイントブランク|CMCふうま|CMC|大浦康二|照明AND OKINAWA|照明助手|パッションかいゆう|パッションプロモーション|城間心|城間大嘉', '似た名前はとなりへ・ほかは出てきた順のまま: ' + g.map(r => r.name).join('|'));
ok(g.length === 10 && g.reduce((t, r) => t + r.cost, 0) === 10 && _osGroupSimilar([]).length === 0 && _osGroupSimilar(null).length === 0, '行は増えも減りもしない（金額は変わらない）');

console.log('\n=== 1枚に収める：行が多い月は表を横に並べる ===');
ok(_osColumnCount(1) === 1 && _osColumnCount(26) === 1 && _osColumnCount(27) === 2 && _osColumnCount(54) === 2 && _osColumnCount(55) === 3 && _osColumnCount(300) === 3, '26行まで1つ・54行まで2つ・それより多ければ3つ');
const many = n => ({ rows: Array.from({ length: n }, (_, i) => ({ name: '外注先' + i, notes: [], cost: 1000 })), tax: 100 * n, total: 1100 * n });
const tables = h => (h.match(/<table class="os-tbl">/g) || []).length;
const rowsIn = h => h.split('<table class="os-tbl">').slice(1).map(t => (t.match(/<tr[ >]/g) || []).length - 1);
const p10 = _salesOutsourcePageHTML(many(10), 'x', 99999), p40 = _salesOutsourcePageHTML(many(40), 'x', 999999), p90 = _salesOutsourcePageHTML(many(90), 'x', 9999999);
ok(tables(p10) === 1 && /os-c1/.test(p10) && tables(p40) === 2 && /os-c2/.test(p40) && tables(p90) === 3 && /os-c3/.test(p90), '10件は1つ・40件は2つ・90件は3つの表');
ok(rowsIn(p40).join(',') === '22,22' && rowsIn(p90).join(',') === '32,32,30', '表の長さはほぼ同じ: ' + rowsIn(p40) + ' / ' + rowsIn(p90));
ok([p10, p40, p90].every(h => { const last = h.slice(h.lastIndexOf('<table class="os-tbl">')); return ['消費税', '計（外注費）', '請求合計（税込）', '粗利（請求合計 − 外注費）'].every(w => last.includes(w)) && (h.match(/計（外注費）/g) || []).length === 1; }), '消費税・計・請求合計・粗利は、最後の表にまとめて1回だけ');
ok([10, 40, 90].every((n, i) => ([p10, p40, p90][i].match(/<td class="nm">外注先\d+<\/td>/g) || []).length === n), '外注先の行は1つも欠けない');
ok(/<div class="os-page"><div class="os-fit">/.test(p40), '1枚に収めるための枠（os-fit）');

console.log('\n=== ページを作る ===');
const page = _salesOutsourcePageHTML(v, '2026-04', sumTotal);
ok(/class="os-page"/.test(page) && /外注費のまとめ/.test(page) && page.includes('2026-04') && page.includes('外注先 9件'), '改ページ用の枠・見出し・期間・外注先の数');
ok(/<th>外注先<\/th><th[^>]*>金額<\/th>/.test(page) && (page.match(/<th/g) || []).length === 3, '列は 外注先 と 金額 だけ（<thead> と th 2つ）');
ok(!/T26004|T26010|P26040|受注No|件名|取引先/.test(page), '案件の番号・件名・取引先は載せない');
ok(page.includes('<td class="nm">棚原克次<span class="os-sub">（音声）</span></td><td class="num">¥38,000</td>') && page.includes('<td class="nm">下村雄祐</td><td class="num">¥69,000</td>'), '外注先（但し書き）と合計の金額');
ok(page.includes('<td class="nm">城間心<span class="os-sub">（機材・指名手当・車）</span></td><td class="num">¥36,000</td>') && (page.match(/城間心/g) || []).length === 1, '同じ外注先は1行だけ');
ok(page.includes('A&lt;b&gt;&amp;C') && page.includes('（x&lt;y）') && !page.includes('A<b>&C'), '文字は無害化してから入れる（但し書きも）');
const tail = page.slice(page.indexOf('消費税</td>'));
ok(/^消費税<\/td><td class="num tax">¥25,000<\/td><\/tr><tr class="sum"><td class="nm">計（外注費）<\/td><td class="num">¥\d[\d,]*<\/td><\/tr><tr><td class="nm">請求合計（税込）<\/td><td class="num">¥\d[\d,]*<\/td><\/tr><tr class="sum"><td class="nm">粗利/.test(tail), '下は 消費税 → 計 → 請求合計 → 粗利 の順');
ok(page.includes('>' + '¥' + sumOs.toLocaleString('ja-JP') + '<') && page.includes('>' + '¥' + (sumTotal - sumOs).toLocaleString('ja-JP') + '<') && page.includes('>¥' + sumTotal.toLocaleString('ja-JP') + '<'), '計＝外注費の合計、請求合計、粗利＝請求合計−外注費');
const noTax = _salesOutsourcePageHTML(_salesOutsourceByVendor([items[0]]), 'x', 55000);
ok(!noTax.includes('消費税</td>') && noTax.includes('¥5,000') && noTax.includes('¥50,000'), '消費税が無い月は消費税の行を出さない');
ok(_salesOutsourcePageHTML(none, '2026-04', 22000) === '' && _salesOutsourcePageHTML(null, 'x', 0) === '', '外注費が無い月はページを足さない');

console.log('\n=== 配線 ===');
const doc = grabFunction(src, '_buildSalesPrintDoc');
ok(/_salesOutsourcePageHTML\(_salesOutsourceByVendor\(filtered\), fileLabel, sumTotal\)/.test(doc), '売上表PDFの中身を作るところで、売上表と同じ合計を渡して足す');
ok(doc.indexOf('${tableHTML}') > 0 && doc.indexOf('${osHTML}') > doc.indexOf('${tableHTML}'), '売上表のあと（最後）に置く');
ok(/\.os-page\s*\{[^}]*break-before:\s*page/.test(doc) && /\.os-page\s*\{[^}]*page-break-before:\s*always/.test(doc), '新しいページから始める');
ok(/\.os-fit\s*\{[^}]*width:277mm/.test(doc) && /querySelector\('\.os-fit'\)/.test(doc) && /setProperty\('--k'/.test(doc) && /height:186mm/.test(doc) && /font-size:calc\(9pt \* var\(--k\)\)/.test(doc), '1枚より長いときは表の文字と行を小さくする仕上げが入っている');
ok(/<\\\/script>/.test(doc) && !/<\/script>/.test(doc), '印刷の窓に入れる script の閉じは「<\\/script>」と書く（そのまま書くとアプリ本体の script が切れる）');
ok(/td\.nm\s*\{[^}]*white-space:nowrap[^}]*text-overflow:ellipsis/.test(doc), '長い名前は1行のまま（はみ出しは…）＝行の高さがそろう');
const open = grabFunction(src, '_openSalesPrint');
ok(/_buildSalesPrintDoc\(filtered, fileLabel\)/.test(open) && /win\.print\(\)/.test(open), '印刷の窓は今までどおり');
ok(/_openSalesPrint\(filtered, monthKey\)/.test(grabFunction(src, 'exportSalesPDFForMonth')) && /_openSalesPrint\(filtered, label\)/.test(grabFunction(src, 'exportSalesPDF')), '月ごとのPDF・上のPDFボタンの両方に出る');
ok.done();

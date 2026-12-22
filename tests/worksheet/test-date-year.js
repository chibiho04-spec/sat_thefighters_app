// tests/worksheet/test-date-year.js — 日付の「年」を取りちがえない（2026-12-22）
// 事故：12月に 2027年3月3日 の案件を作ると「3/3」とだけ保存され、読む側が「今年」と決めつけて 2026年3月 に出た。
//       同じ理由で、年が明けると 2026年の案件（「4/20〜30」）がすべて 2027年 と読まれるところだった。
const { html, grabFunction, makeOk } = require('../kurosawa/_extract');
const ok = makeOk();
const src = html();
['_docBaseYear', '_ymdOf', '_looseDateYear', 'parseDateStr', 'formatDpDates', '_lastWorkDateForSales',
 'normalizeDate', 'formatDateForDisplay', '_invDateCtx', '_simpleDateCtx'].forEach(n => (0, eval)(grabFunction(src, n)));
const days = (s, ctx) => parseDateStr(s, ctx).map(x => x.y + '/' + x.m + '/' + x.d).join(' ');
const D = (y, m, d) => ({ y, m, d });
const NOW = new Date().getFullYear();

console.log('=== 書類の番号から年を読む ===');
ok(_docBaseYear('T26045') === 2026 && _docBaseYear('P27001') === 2027 && _docBaseYear('E26050-1') === 2026, '受注番号（枝番つきも）');
ok(_docBaseYear('EST-26003') === 2026 && _docBaseYear('INV-26001') === 2026 && _docBaseYear('DLV-27002') === 2027, '見積書・請求書・納品書の番号');
ok(_docBaseYear('P260053') === 2026 && _docBaseYear('D26005') === 2026, '昔の番号');
ok(_docBaseYear('sw1766380000000') === null && _docBaseYear('') === null && _docBaseYear(null) === null && _docBaseYear('0') === null, '番号でないものは「分からない」');

console.log('\n=== 年のない日付は、番号の年で読む（今日が何年でも変わらない） ===');
ok(days('4/20〜22', { base: 2026 }) === '2026/4/20 2026/4/21 2026/4/22', 'T26 の「4/20〜22」は 2026年');
ok(days('4/20〜22', { base: 2025 }) === '2025/4/20 2025/4/21 2025/4/22' && days('1/8・1/31', { base: 2031 }) === '2031/1/8 2031/1/31', '年は今日ではなく番号で決まる');
ok(days('4/28・29', { base: 2026 }) === days('4/28・29').replace(new RegExp(NOW, 'g'), '2026') && days('5/8-7/10', { base: 2026 }).split(' ').length === 64, '読み方そのものは今までと同じ');
ok(days('5/20') === NOW + '/5/20' && days('') === '', '番号が分からないときは今までどおり今年');

console.log('\n=== 年つきの日付はそのまま ===');
ok(days('2027/3/3', { base: 2026 }) === '2027/3/3' && days('2027/1/8〜10', { base: 2026 }) === '2027/1/8 2027/1/9 2027/1/10', '年が書いてあればその年');
ok(days('2026/12/30〜2027/1/2', { base: 2026 }) === '2026/12/30 2026/12/31 2027/1/1 2027/1/2', '年をまたぐ期間');
ok(days('2027/1/8・1/31', { base: 2026 }) === '2027/1/8 2027/1/31' && days('2027/1/28〜2/2・2/10', { base: 2026 }) === '2027/1/28 2027/1/29 2027/1/30 2027/1/31 2027/2/1 2027/2/2 2027/2/10', '前に年が書いてあれば、後ろの「1/31」も同じ年');

console.log('\n=== 請求書：手で打った年なしの作業日は、請求日に近い年 ===');
const inv = (num, invDate) => _invDateCtx(num, { invDate });
ok(days('1/8', inv('T26235', '2027/1/31')) === '2027/1/8', 'T26 の請求書・請求日 2027/1/31 の「1/8」は 2027年');
ok(days('4/20〜22', inv('T26045', '2026/5/31')) === '2026/4/20 2026/4/21 2026/4/22' && days('8/1', inv('E26139', '2026/11/30')) === '2026/8/1', 'ふつうの請求書は番号の年のまま（4か月前でも動かない）');
ok(days('12/28', inv('T27003', '2027/1/15')) === '2026/12/28', 'T27 の請求書・請求日 2027/1/15 の「12/28」は 2026年');
ok(days('5/8', inv('T26045', '2026/4/30')) === '2026/5/8', '先に請求して後で作業（請求日より後）も同じ年');
ok(days('1/8', inv('T26235', '')) === '2026/1/8', '請求日が無ければ番号の年');
ok(_lastWorkDateForSales('1/8〜1/31', inv('EST-26044', '2026/12/17')) === '2027/01/31', '売上の計上日も同じ決まり（見積 12/17・作業 1/8〜1/31 → 2027年）');
ok(_lastWorkDateForSales('4/20〜30', { base: 2026 }) === '2026/04/30' && _lastWorkDateForSales('12/5〜8', { base: 2026 }) === '2026/12/08', '売上の計上日：年なしは番号の年');
ok(_lastWorkDateForSales('2027/1/28〜2/3', { base: 2026 }) === '2027/02/03', '売上の計上日：年つきの期間の後ろも同じ年');

console.log('\n=== 簡易ワークシート（番号なし）：作った日に近い年 ===');
ok(days('1/5', _simpleDateCtx({ createdAt: '2026-12-22T02:00:00.000Z' })) === '2027/1/5' && days('12/20', _simpleDateCtx({ createdAt: '2026-12-22T02:00:00.000Z' })) === '2026/12/20', '12月に作った「1/5」は翌年・「12/20」は同じ年');
ok(days('12/28', _simpleDateCtx({ createdAt: '2027-01-03T02:00:00.000Z' })) === '2026/12/28', '1月に作った「12/28」は前の年');

console.log('\n=== 日付を選ぶ部品：年がちがうときは年つきで書く ===');
const c26 = { base: 2026 };
ok(formatDpDates([D(2026, 5, 20)], c26) === '5/20' && formatDpDates([D(2026, 5, 20), D(2026, 5, 21), D(2026, 5, 22)], c26) === '5/20〜22' && formatDpDates([D(2026, 4, 28), D(2026, 5, 8)], c26) === '4/28・5/8', '番号と同じ年は今までどおり年なし');
ok(formatDpDates([D(2027, 3, 3)], c26) === '2027/3/3', 'T26 の案件で 2027/3/3 を選ぶ → 「2027/3/3」');
ok(formatDpDates([D(2027, 1, 8), D(2027, 1, 31)], c26) === '2027/1/8・2027/1/31' && formatDpDates([D(2027, 1, 8), D(2027, 1, 9), D(2027, 1, 10)], c26) === '2027/1/8〜10', '複数日・期間');
ok(formatDpDates([D(2027, 1, 30), D(2027, 1, 31), D(2027, 2, 1)], c26) === '2027/1/30〜2/1', '月をまたぐ期間');
ok(formatDpDates([D(2026, 12, 30), D(2026, 12, 31), D(2027, 1, 1), D(2027, 1, 2)], c26) === '2026/12/30〜2027/1/2', '年をまたぐ期間は両はしに年');
ok(formatDpDates([D(2026, 12, 28)], { base: 2027 }) === '2026/12/28' && formatDpDates([D(2027, 1, 5)], { base: 2027 }) === '1/5', 'T27 の案件で前の年を選んだときも年つき');
ok(formatDpDates([D(NOW, 5, 20)]) === '5/20' && formatDpDates([D(NOW + 1, 1, 8)]) === (NOW + 1) + '/1/8', '番号が分からないときは「今年かどうか」で決める');
[[D(2027, 3, 3)], [D(2027, 1, 8), D(2027, 1, 31)], [D(2026, 12, 30), D(2026, 12, 31), D(2027, 1, 1)], [D(2026, 4, 28), D(2026, 4, 29), D(2026, 5, 8)], [D(2027, 1, 30), D(2027, 1, 31), D(2027, 2, 1), D(2027, 2, 10)]].forEach(sel => {
  const s = formatDpDates(sel, c26);
  ok(JSON.stringify(parseDateStr(s, c26)) === JSON.stringify(sel), '書いたものを読むと同じ日に戻る：' + s);
  ok(JSON.stringify(parseDateStr(normalizeDate(s), c26)) === JSON.stringify(sel), '　シートを通っても同じ日：' + normalizeDate(s));
});

console.log('\n=== 画面に出すとき：番号とちがう年だけ年を見せる ===');
ok(formatDateForDisplay('2026/04/08', 2026) === '4/8' && formatDateForDisplay('4/20〜30', 2026) === '4/20〜30', '同じ年は今までどおり年なし');
ok(formatDateForDisplay('2027/3/3', 2026) === '2027/3/3' && formatDateForDisplay('2027/1/8・2027/1/31', 2026) === '2027/1/8・2027/1/31', 'ちがう年は年つき');
ok(formatDateForDisplay('2026/12/30〜2027/1/2', 2026) === '12/30〜2027/1/2', '年をまたぐときは、ちがう側だけ年');
ok(formatDateForDisplay('2027/3/3') === '3/3' && formatDateForDisplay('') === '', '番号を渡さない呼び方は今までどおり');

console.log('\n=== 配線 ===');
ok(!/parseDateStr\(data\.date\)/.test(src) && !/parseDateStr\(dateStr\)/.test(src) && !/parseDateStr\(str\)/.test(src), '案件の日程を読むところは、どこも番号の年を渡している');
ok(/_lastWorkDateForSales\(status\.workDate, _invDateCtx\(/.test(src) && !/_lastWorkDateForSales\(status\.workDate\)/.test(src), '売上表：請求書の作業日は番号と請求日で年を決める');
ok(/formatDpDates\(_dpSelected, _dpCtx\)/.test(grabFunction(src, 'dpConfirm')) && /_dpCtx = _dpCtxFor\(targetId\);\s*_dpSelected = parseDateStr\(.*, _dpCtx\);/.test(grabFunction(src, 'openDatePicker')), '日付を選ぶ部品：開くときも決めるときも同じ決まり');
ok(/'wsd-shootdate'/.test(grabFunction(src, '_dpCtxFor')) && /'np-date'/.test(grabFunction(src, '_dpCtxFor')) && /'sw-date'/.test(grabFunction(src, '_dpCtxFor')), 'ワークシート・新規案件・簡易ワークシートの3つの入力に対応');
ok.done();

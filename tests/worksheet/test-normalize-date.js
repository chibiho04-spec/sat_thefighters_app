// tests/worksheet/test-normalize-date.js — 同期で日程をそろえるとき、複数日を初日だけに切らない（2026-12-21）
// 事故：紙の請求書の取り込みで作った案件（日程「2026/04/10・2026/04/13・2026/04/15〜2026/04/17」）が、
//       シートの「案件」には「2026/04/10」だけで送られ、他の端末で初日だけになった。
const { html, grabFunction, makeOk } = require('../kurosawa/_extract');
const ok = makeOk();
const src = html();
(0, eval)(grabFunction(src, 'normalizeDate'));

console.log('=== 今までどおり ===');
ok(normalizeDate('') === '' && normalizeDate(null) === '' && normalizeDate(undefined) === '', '空は空');
ok(normalizeDate('2026-05-20') === '2026/05/20' && normalizeDate('2026/5/2') === '2026/05/02' && normalizeDate('2026年5月20日') === '2026/05/20', '1日だけの日付は yyyy/MM/dd にそろえる');
ok(normalizeDate(new Date(2026, 4, 24)) === '2026/05/24', 'Date はそのまま日付に');
ok(normalizeDate('2026-05-20T03:00:00.000Z') === '2026/05/20' && normalizeDate('2026/05/20 12:30:00') === '2026/05/20', '時刻つきは日付だけにする');
ok(normalizeDate('Sun May 24 2026 00:00:00 GMT+0900 (日本標準時)') === '2026/05/24', 'Date.toString の形も読む');
ok(normalizeDate('5/20') === '5/20' && normalizeDate('5/20〜22') === '5/20〜22' && normalizeDate('4/28・29') === '4/28・29' && normalizeDate('4/20〜30') === '4/20〜30', '手書きの形はそのまま');
ok(normalizeDate('日程未定') === '日程未定', '日付でない文字はそのまま');
ok(normalizeDate('5-20') === '5/20' && normalizeDate('5-20〜22') === '5/20〜22' && normalizeDate('5-20・5-21') === '5/20・5/21', '「5-20」（月-日）のハイフンは「/」にそろえる');
ok(normalizeDate('5/12-17') === '5/12-17' && normalizeDate('5/8-7/10') === '5/8-7/10' && normalizeDate('4/22-25') === '4/22-25', '期間のハイフン（5/12-17）は変えない（前は「5/12/17」になり、シートで 2005年の日付に化けた）');

console.log('\n=== 年つきの複数日を切らない ===');
const multi = '2026/04/10・2026/04/13・2026/04/15〜2026/04/17';
ok(normalizeDate(multi) === multi, '「・」と「〜」のまざった日程をそのまま保つ');
ok(normalizeDate('2026/04/20〜2026/04/30') === '2026/04/20〜2026/04/30', '年つきの期間（〜）');
ok(normalizeDate('2026/04/18・2026/04/19') === '2026/04/18・2026/04/19', '年つきの並び（・）');
ok(normalizeDate('2026/5/20〜22') === '2026/5/20〜22' && normalizeDate('2026/04/28、29') === '2026/04/28、29', '後ろが日だけでも切らない');
ok(normalizeDate('2026/04/22-25') === '2026/04/22-25' && normalizeDate('2026/5/8-7/10') === '2026/5/8-7/10', 'ハイフンの期間も切らない');
ok(normalizeDate(' 2026/04/18・2026/04/19 ') === '2026/04/18・2026/04/19', '前後の空白は取る');

console.log('\n=== 配線 ===');
ok(/'撮影日程':\s*_dateForSheet\(p\.date, num\)/.test(src) && /const s = normalizeDate\(v\)/.test(grabFunction(src, '_dateForSheet')) && /date:\s*normalizeDate\(row\['撮影日程'\]\)/.test(src), 'シートへ送るとき（_dateForSheet 経由）・受け取るときの両方がこの関数を通る');
ok.done();

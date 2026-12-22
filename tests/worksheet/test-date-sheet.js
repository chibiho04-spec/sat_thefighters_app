// tests/worksheet/test-date-sheet.js — シートを往復しても日付がずれない（2026-12-22）
// 事故：シートは「4/26」「2026/04/26」を日付のセルに変える → 取り出すと日本時間 4/26 0:00 が
//       「2026-04-25T15:00:00.000Z」で届く → 文字の先頭だけ切り取って 4/25 にしていた（1日前）。
//       受注日は端末をまたぐたびに1日ずつ早まっていた（最大3日のずれを確認）。
const { html, grabFunction, makeOk } = require('../kurosawa/_extract');
const ok = makeOk();
const src = html();
['normalizeDate', '_docBaseYear', '_ymdOf', '_looseDateYear', '_caseDateCtx', 'parseDateStr', '_dateForSheet', 'projectToOrderRow', 'orderRowToProject', '_localYmd', '_shiftedCaseDateFix', '_simpleDateCtx', '_mediaDateKey']
  .forEach(n => (0, eval)(grabFunction(src, n)));

console.log('=== シートから届く日付（日本時間の0時＝前日の15時Z） ===');
ok(normalizeDate('2026-04-25T15:00:00.000Z') === '2026/04/26', '「2026-04-25T15:00:00.000Z」は 4/26（前は 4/25 になっていた）');
ok(normalizeDate('2026-12-31T15:00:00.000Z') === '2027/01/01' && normalizeDate('2026-02-28T15:00:00.000Z') === '2026/03/01', '年・月をまたぐ日も正しい');
ok(normalizeDate('2026-05-20T03:00:00.000Z') === '2026/05/20' && normalizeDate('2026-05-19T15:00:00Z') === '2026/05/20', '時刻つきはどれも日本時間の日付にする');
ok(normalizeDate('2026-04-26T00:00:00+09:00') === '2026/04/26', '時差つきの書き方も同じ');
ok(normalizeDate('2026-04-26') === '2026/04/26' && normalizeDate('2026/04/26') === '2026/04/26' && normalizeDate('2026/04/26 12:30:00') === '2026/04/26', '時差の書いていない日付は今までどおり');
ok(normalizeDate('4/26') === '4/26' && normalizeDate('2026/04/10・2026/04/13') === '2026/04/10・2026/04/13', '手書きの形・複数日は今までどおり');

console.log('\n=== シートへ送る日程（シートに勝手に読みかえさせない） ===');
ok(_dateForSheet('12/19', 'T26232') === '2026/12/19' && _dateForSheet('3/3', 'P27001') === '2027/03/03', '年のない1日だけの日付は、番号の年をつけて送る（年明けに別の年にされない）');
ok(_dateForSheet('2027/3/3', 'P26149') === '2027/03/03' && _dateForSheet('2026/04/08', 'T26028') === '2026/04/08', '年つきはそのまま');
ok(_dateForSheet('5/12-17', 'T26049') === '5/12〜17' && _dateForSheet('5/4-8', 'T26043') === '5/4〜8' && _dateForSheet('5/8-7/10', 'T26050') === '5/8〜7/10', 'ハイフンの期間は「〜」にして送る（前は 2005年の日付に化けていた）');
ok(_dateForSheet('2026/5/25-29', 'E26028') === '2026/5/25〜29', '年つきのハイフンの期間も同じ');
ok(JSON.stringify(parseDateStr(_dateForSheet('5/12-17', 'T26049'), _caseDateCtx('T26049'))) === JSON.stringify(parseDateStr('5/12-17', _caseDateCtx('T26049'))), '「〜」にしても読める日は同じ');
ok(_dateForSheet('4/20〜30', 'E26017') === '4/20〜30' && _dateForSheet('1/8・1/31', 'P26148') === '1/8・1/31' && _dateForSheet('11/10(火)', 'P26124') === '11/10(火)', 'そのほかの書き方はそのまま');
ok(_dateForSheet('', 'T26001') === '' && _dateForSheet(null, 'T26001') === '' && _dateForSheet('日程未定', 'T26001') === '日程未定', '空・日付でない文字');
ok(_dateForSheet('2026-04-25T15:00:00.000Z', 'T26001') === '2026/04/26', '時刻つきが残っていても正しい日にして送る');

console.log('\n=== 往復 ===');
const round = (date, receivedAt, num) => { const row = projectToOrderRow(num, { date, receivedAt }); return orderRowToProject(row); };
ok(round('12/19', '2026-11-27', 'T26232').date === '2026/12/19' && round('12/19', '2026-11-27', 'T26232').receivedAt === '2026/11/27', '送る形にして受け取っても同じ日');
// シートが日付のセルにして返してきた形（日本時間の0時）で受け取る
const back = orderRowToProject({ '撮影日程': '2026-12-18T15:00:00.000Z', '受注日': '2026-11-26T15:00:00.000Z' });
ok(back.date === '2026/12/19' && back.receivedAt === '2026/11/27', 'シートから戻ってきても 1日前にならない');
let d = '2026/11/27'; for (let i = 0; i < 5; i++) { const sent = projectToOrderRow('T26232', { receivedAt: d })['受注日']; const iso = new Date(Date.UTC(+sent.slice(0, 4), +sent.slice(5, 7) - 1, +sent.slice(8, 10)) - 9 * 3600000).toISOString(); d = orderRowToProject({ '受注日': iso }).receivedAt; }
ok(d === '2026/11/27', '5回往復しても受注日が動かない（前は1回ごとに1日早まった）');

console.log('\n=== 今日の日付（受注日の初期値） ===');
ok(_localYmd(new Date(2026, 11, 22, 8, 30)) === '2026-12-22' && _localYmd(new Date(2027, 0, 1, 0, 5)) === '2027-01-01', '朝9時より前でも今日の日付（前は前日になっていた）');

console.log('\n=== 昔の同期で1日前になった日程を、ワークシートの日程に合わせて直す ===');
ok(_shiftedCaseDateFix('2026/12/15', '12/16', 'T26231') === '12/16', '案件 12/15・ワークシート 12/16 → 12/16 に直す');
ok(_shiftedCaseDateFix('2026/05/24', '2026/5/25-29', 'E26028') === '2026/5/25-29', '期間が1日だけに切れていたものも、ワークシートの書き方に戻す');
ok(_shiftedCaseDateFix('2026/10/23', '10/25', 'T26184') === '10/25' && _shiftedCaseDateFix('2026/11/28', '12/1', 'T26223') === '12/1', '2〜3日ずれたもの（何度も往復した分）も直す');
ok(_shiftedCaseDateFix('2005/12/16', '5/12-17', 'T26049') === '5/12-17' && _shiftedCaseDateFix('2005/04/07', '5/4-8', 'T26043') === '5/4-8', '2005年に化けたものも直す');
ok(_shiftedCaseDateFix('2026/12/16', '12/16', 'T26231') === null && _shiftedCaseDateFix('2026/04/08', '2026/04/08', 'T26028') === null, '合っているものは触らない');
ok(_shiftedCaseDateFix('2026/12/20', '12/16', 'T26231') === null && _shiftedCaseDateFix('2026/12/10', '12/16', 'T26231') === null, '後ろにずれている・4日以上ちがうものは触らない（不具合の跡ではない）');
ok(_shiftedCaseDateFix('12/15', '12/16', 'T26231') === null && _shiftedCaseDateFix('1/8・1/31', '1/9・1/31', 'P26148') === null, '年のない書き方（シートを通っていない）は触らない');
ok(_shiftedCaseDateFix('2026/12/15', '', 'T26231') === null && _shiftedCaseDateFix('2026/12/15', '日程未定', 'T26231') === null && _shiftedCaseDateFix('', '12/16', 'T26231') === null, 'ワークシートに日程が無ければ触らない');
ok(_shiftedCaseDateFix('2026/12/31', '2027/1/1', 'T26240') === '2027/1/1', '年をまたぐ1日前も直す');
ok(_shiftedCaseDateFix('4/22/25', '4/22-25', 'D26006-1') === '4/22-25' && _shiftedCaseDateFix('4/20/5/7', '4/20-5/7', 'E26021') === '4/20-5/7', '期間のハイフンが「/」に変わったものも直す');
ok(_shiftedCaseDateFix('4/22/25', '4/23-25', 'D26006-1') === null && _shiftedCaseDateFix('4/22/25', '4/22〜25', 'D26006-1') === null, '　形が合わないものは触らない');

console.log('\n=== メディア記録の日付（年のない日付は書類の年で読む） ===');
ok(_mediaDateKey('3/3', _caseDateCtx('T26045')) === '2026-03-03' && _mediaDateKey('10/5〜6', _caseDateCtx('T26160')) === '2026-10-05', 'ワークシートの記録は番号の年（今日が何日でも変わらない）');
ok(_mediaDateKey('1/8', _caseDateCtx('P27003')) === '2027-01-08' && _mediaDateKey('2027/1/8', _caseDateCtx('P26148')) === '2027-01-08', '2027年の番号・年つきの日付');
ok(_mediaDateKey('12/25', _simpleDateCtx({ createdAt: '2026-12-20T03:00:00.000Z' })) === '2026-12-25' && _mediaDateKey('1/5', _simpleDateCtx({ createdAt: '2026-12-20T03:00:00.000Z' })) === '2027-01-05', '簡易ワークシートは作った日に近い年');
ok(_mediaDateKey('2026/5/28') === '2026-05-28' && _mediaDateKey('5/28/2026') === '2026-05-28' && _mediaDateKey('') === '', '年つき・空は今までどおり');
ok(/^\d{4}-03-03$/.test(_mediaDateKey('3/3')) && /^\d{4}-03-03$/.test(_mediaDateKey('3/3', { base: null, ref: null })), '書類が分からないとき（LINE・旧記録）は今までどおり今日に近い年');

console.log('\n=== 配線 ===');
ok(/_mediaDateKey\(r\.date, r\.ctx\)/.test(grabFunction(src, '_mediaRecords')) && /ctx: _caseDateCtx\(num\)/.test(grabFunction(src, '_mediaRecords')) && /ctx: _simpleDateCtx\(r\)/.test(grabFunction(src, '_mediaRecords')), 'メディア管理の一覧は書類の年で並べる');
ok(/_repairShiftedCaseDates\(\)\) refreshHomeView/.test(src), 'ワークシートを受け取ったあとにも直す');
ok(/_repairShiftedCaseDates\(\)/.test(grabFunction(src, 'restoreSavedProjects')), '起動時と、案件を受け取ったあとに直す（restoreSavedProjects の中）');
ok(!/_updatedAt/.test(grabFunction(src, '_repairShiftedCaseDates')) && !/_pushOne|pushKind/.test(grabFunction(src, '_repairShiftedCaseDates')), '直すのは端末の中だけ（更新日時を変えない・送信しない）');
ok(/'撮影日程':\s*_dateForSheet\(p\.date, num\)/.test(grabFunction(src, 'projectToOrderRow')), 'シートへ送る日程は _dateForSheet を通る');
ok(!/toISOString\(\)\.slice\(0, ?10\)/.test(grabFunction(src, 'openNewProject')) && !/receivedAt:[^\n]*toISOString\(\)\.slice\(0, ?10\)/.test(src), '受注日の初期値は日本時間の今日');
ok(/_caseDateStr\(p\)/.test(grabFunction(src, '_collectSalesItems')) && !/_lastWorkDateForSales\(p\.date,/.test(src), '売上表：請求書に作業日が無いときは、ワークシートの日程を先に見る');
ok.done();

// tests/sales/test-period-month.js — 売上表の期間で「月」も選べる（2026-12-21）
const { html, grabFunction, makeOk } = require('../kurosawa/_extract');
const ok = makeOk();
const src = html();
['_parseDateForSales', '_salesPeriodMatch', '_salesPeriodLabel', '_salesPeriodOptions'].forEach(n => (0, eval)(grabFunction(src, n)));

console.log('=== 期間に入るかどうか ===');
ok(_salesPeriodMatch('all', '2026/04/14') && _salesPeriodMatch('all', '') && _salesPeriodMatch('', '2025/01/01'), '「すべて」は全部（日付なしも）');
ok(_salesPeriodMatch('2026', '2026/04/14') && !_salesPeriodMatch('2026', '2025/12/31') && !_salesPeriodMatch('2026', ''), '年：その年だけ（今までどおり）');
ok(_salesPeriodMatch('2026-04', '2026/04/01') && _salesPeriodMatch('2026-04', '2026/04/30'), '月：その月の1日〜末日');
ok(!_salesPeriodMatch('2026-04', '2026/03/31') && !_salesPeriodMatch('2026-04', '2026/05/01') && !_salesPeriodMatch('2026-04', '2025/04/14'), '月：前後の月・別の年の同じ月は入らない');
ok(!_salesPeriodMatch('2026-04', '') && !_salesPeriodMatch('2026-04', 'なし'), '月：日付の無い案件は入らない');
ok(_salesPeriodMatch('2026-12', '2026-12-05') && _salesPeriodMatch('2026-4', '2026/4/9'), '書き方のゆれ（ハイフン・ゼロなし）も読む');

console.log('\n=== 名前（PDFの見出しにも使う） ===');
ok(_salesPeriodLabel('all') === '全期間' && _salesPeriodLabel('2026') === '2026年' && _salesPeriodLabel('2026-04') === '2026年4月' && _salesPeriodLabel('2026-12') === '2026年12月', '全期間／2026年／2026年4月');

console.log('\n=== 選択肢 ===');
const o = _salesPeriodOptions(['2026/04/14', '2026/04/30', '2026/12/05', '2025/11/02', '', 'x'], 2026, 'all');
ok(o.map(x => x.value).join(',') === 'all,2026,2026-12,2026-04,2025,2025-11', 'すべて → 年（新しい順）→ データのある月（新しい順）');
ok(o.find(x => x.value === '2026-04').label === '2026年4月', '月の名前は「2026年4月」');
ok(_salesPeriodOptions([], 2027, 'all').map(x => x.value).join(',') === 'all,2027', 'データが無くても今年は出す');
ok(_salesPeriodOptions(['2026/04/14'], 2026, '2026-07').some(x => x.value === '2026-07'), '今選んでいる月はデータが無くなっても消さない（勝手に「すべて」へ戻らない）');
ok(_salesPeriodOptions(['2026/04/14', '2026/04/15'], 2026, 'all').filter(x => x.value === '2026-04').length === 1, '同じ月は1つだけ');

console.log('\n=== 配線 ===');
const render = grabFunction(src, 'renderSalesScreen');
ok(/const period = _fillSalesPeriodSelect\(items\);\s*if \(period !== 'all'\) items = items\.filter\(it => _salesPeriodMatch\(period, it\.date\)\)/.test(render), '画面：選択肢を今のデータで作ってから、年・月でしぼる');
const pdf = grabFunction(src, 'exportSalesPDF');
ok(/_salesPeriodMatch\(period, it\.date\)/.test(pdf) && /_salesPeriodLabel\(period\)/.test(pdf), 'PDF：同じ決まりでしぼり、見出しに「2026年4月」と出す');
ok(/_salesPeriodMatch\(period, it\.date\)/.test(grabFunction(src, '_collectDeptBreakdown')), '部門別の集計も同じ決まり');
ok(!/parseInt\(period, 10\)/.test(src), '年だけを見る古い書き方が残っていない');
const fill = grabFunction(src, '_fillSalesPeriodSelect');
ok(/sel\.dataset\.sig !== sig/.test(fill) && /sel\.value = cur/.test(fill), '選択肢が同じなら作り直さず、選んでいる値を保つ');
ok.done();

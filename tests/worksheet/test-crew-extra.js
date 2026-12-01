// tests/worksheet/test-crew-extra.js — 追加スタッフが開くたびに消えていた不具合（2026-12-01）
const { html, grabFunction, makeOk } = require('../kurosawa/_extract');
const ok = makeOk();
const src = html();
const save = grabFunction(src, 'saveWS');
const open = grabFunction(src, 'openWS');
ok(/data\['crew_extra'\]\s*= document\.getElementById\('wsd-crew-extra'\)/.test(save), '保存は crew_extra という名前');
ok(/ex\.value = String\(saved\['crew_extra'\] \|\| saved\['wsd-crew-extra'\] \|\| ''\)/.test(open), '開くときも crew_extra から読む（昔の名前も読む）');
ok(!/\['wsd-private','wsd-report','wsd-memo','wsd-shootdate','wsd-crew-extra'/.test(open), '保存の名前と違う wsd-crew-extra で読んで空にする処理は無い');
// ふるまい：保存 → 開く で同じ値に戻る
const fields = {}; const el = id => (fields[id] = fields[id] || { value: '' });
global.document = { getElementById: el };
const m = open.match(/const ex = document\.getElementById\('wsd-crew-extra'\);\s*if \(ex\) ex\.value = [^;]+;/);
const restore = new Function('saved', m[0]);
restore({ crew_extra: '城間（スチール）\n山田（ヘアメイク）' });
ok(fields['wsd-crew-extra'].value === '城間（スチール）\n山田（ヘアメイク）', '保存した追加スタッフが（改行ごと）戻る');
restore({});
ok(fields['wsd-crew-extra'].value === '', '追加スタッフの無い案件を開いたら空（前の案件の値は残らない）');
restore({ 'wsd-crew-extra': '昔の名前' });
ok(fields['wsd-crew-extra'].value === '昔の名前', '昔の名前で保存された値も読める');
ok.done();

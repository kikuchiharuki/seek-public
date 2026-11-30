// 製品マスタのチェック: node master/tools/check.js（products.js を直したら実行する）
// 正本の中の誤りは止める。ほかの置き場所（このMacにあるものだけ）とのずれは「ずれ」として並べる
const fs = require('fs'), path = require('path'), assert = require('assert'), os = require('os');
const dir = path.join(__dirname, '..');
const { P, C, S } = new Function(fs.readFileSync(path.join(dir, 'products.js'), 'utf8') +
  '\nreturn { P: PRODUCT_MASTER, C: CARTON_MASTER, S: SHIP_PRODUCTS };')();
const uniq = (l, what) => assert.equal(new Set(l).size, l.length, what + 'が重複: ' + l.filter((x, i) => l.indexOf(x) !== i));
const norm = s => s.trim().replace(/＆/g, '&');
uniq(P.map(p => p.id), 'id');
uniq(P.map(p => p.名称), '名称');
uniq(S.flatMap(s => s.製品名.map(norm)), '出荷ツールの製品名');
const NO_BOX = ['支給箱', 'キュービーテナー', '箱代は製品代込み', ''];
for (const p of P) {
  assert(['出荷中', '終了'].includes(p.状態), p.名称 + ': 状態');
  assert(/^\d{4}-\d\d-\d\d$/.test(p.確認.日付) && p.確認.出どころ, p.名称 + ': 確認の日付と出どころ');
  assert(NO_BOX.includes(p.カートン) || C.some(c => c.名称 === p.カートン), p.名称 + ': カートン表に無い「' + p.カートン + '」');
  if (!p.出荷ツール) continue;
  assert(!('まとめ梱包' in p.出荷ツール), p.名称 + ': まとめ梱包は「まとめ」に書く');
  assert(Number.isInteger(p.まとめ) && p.まとめ >= 1, p.名称 + ': 出荷ツールに出す製品は「まとめ」が必須');
  if (p.まとめ > 1) assert(p.出荷ツール.まとめ梱包の品名記事2, p.名称 + ': まとめ梱包の品名記事2');
}

const gaps = [], read = f => fs.existsSync(f) ? fs.readFileSync(f, 'utf8') : (console.log('（未照合: ' + f + ' が無い）'), null);
const is2 = read(os.homedir() + '/tools/fukuyama-cf408t/is2_products.txt');
if (is2) for (const p of P) for (const name of p.iS2品名) {
  const lines = is2.split(/\r?\n/).filter(l => l.startsWith(name + ' |') && !/2(ケース|ｹｰｽ)1梱包/.test(l));
  const kg = [...new Set(lines.map(l => +l.split('=')[1]))];
  if (p.重さkg != null && !kg.includes(Math.ceil(p.重さkg))) gaps.push(`重量印字の一覧: ${name} は ${kg.join('/') || '登録なし'}、マスタは ${p.重さkg}kg`);
}
const alrit = read(path.join(dir, '../../seek-private/tampermonkey/alrit-mail-highlight.user.js'));
if (alrit) {
  const bd = new Function('return ' + alrit.match(/const BD_BUNDLE = (\{.*?\})/)[1])();
  for (const s of S) for (const n of s.製品名) if ((bd[norm(n)] || 1) !== s.まとめ梱包) gaps.push(`Alritの内訳確認: ${n} は まとめ${bd[norm(n)] || 1}、マスタは ${s.まとめ梱包}`);
}
const seed = read(path.join(dir, '../../seek-private/inventory/seed.json'));
if (seed) {
  const known = new Set(P.flatMap(p => p.在庫ID)), ids = JSON.parse(seed).products;
  for (const x of ids) if (!x.isWarehouse && !known.has(x._id)) gaps.push(`在庫: ${x._id} ${x.name} がマスタに無い`);
  for (const id of known) if (!ids.some(x => x._id === id)) gaps.push(`在庫: マスタの ${id} が在庫に無い`);
}
gaps.forEach(g => console.log('ずれ  ' + g));
console.log(`OK 製品${P.length}（出荷ツール${S.length}） カートン${C.length} ずれ${gaps.length}`);

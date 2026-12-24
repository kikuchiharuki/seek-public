// iS-X用CSVの設定チェック: node tools/check-isx.js（製品マスタのiSX品名記事・列構成を直したら実行する）
const fs = require('fs'), path = require('path'), assert = require('assert');
const src = fs.readFileSync(path.join(__dirname, '../index.html'), 'utf8');
const start = src.indexOf('const CONFIG = {');
const master = fs.readFileSync(path.join(__dirname, '../../master/products.js'), 'utf8');
const cfg = new Function(master + '\n' + src.slice(start, src.indexOf('\n};', start) + 3) + '\nreturn CONFIG;')().invoiceCsv;
const bytes = s => [...s].reduce((n, c) => n + (/[\x00-\x7F｡-ﾟ]/.test(c) ? 1 : 2), 0);

// 2026-11-30にiS-Xの出荷照会からエントリー形式で書き出したCSVの見出し
assert.equal(cfg.formats['iS-X'].columns.map(c => c.replace(/[0-9]/g, d => '０１２３４５６７８９'[d])).join(),
  '荷受人コード,電話番号,住所,住所２,住所３,名前,名前２,郵便番号,特殊計,着店コード,荷送人コード,荷送人担当者,個数,才数,重量,輸送商品１,輸送商品２,品名記事１,品名記事２,品名記事３,品名記事４,品名記事５,品名記事６,配達指定日,必着区分,お客様管理番号,元払区分,保険金額,出荷日付,登録日付');
for (const p of cfg.productMaster) {
  const lists = [p.iSX品名記事];
  if (p.まとめ梱包 >= 2) lists.push(p.まとめ梱包のiSX品名記事);
  for (const l of lists) {
    assert(l?.length >= 1 && l.length <= 6, `${p.製品名[0]}: iSX品名記事は1〜6行`);
    l.forEach(x => assert(bytes(x) <= 18, `${p.製品名[0]}: 「${x}」が${bytes(x)}バイト`));
  }
}
for (const a of cfg.agents) for (const n of Object.values(a.荷送人)) {
  assert(/^\d+[A-Z]?$/.test(n.荷送人コード), a.代理店名[0] + ' 荷送人コード');
  assert(bytes(n.品名記事3 || '') <= 18, n.品名記事3);
}

// 差出人ごとの荷送人コードと品名記事６（様扱いはディーアイだけ。ほかの会社に既定の「ディーアイ様扱い」が残らない）
const grab = name => src.match(new RegExp(`\\nfunction ${name}\\([\\s\\S]*?\\n}`))[0];
const build = new Function('CONFIG', ['findProductMaster', 'findAgent', 'fmtInvoiceDate', 'parseYmd', 'buildInvoiceRecords'].map(grab).join('')
  + '; const splitByCityList = () => null; return buildInvoiceRecords;')({ invoiceCsv: cfg, fileSourceRules: [] });
const rec = (product, agent, quantity = '1') => build({ product, agent, quantity, companyName: 'テスト', deliveryDate: '2026/12/25' }, '2026/12/24', '2026/12/24')[0];
const chk = (product, agent, code, kiji6, qty) => { const r = rec(product, agent, qty); assert.equal(r['荷送人コード'], code, agent); assert.equal(r['品名記事６'], kiji6, product + agent); return r; };
chk('ドレンジャー', '株式会社 ディーアイ', '774286492', 'ディーアイ様扱い');
chk('ドレンジャー', '株式会社イエス-タカギ', '0364174245', '');
chk('ドレンジャー', '', '774286492', 'ディーアイ様扱い');
chk('特殊蒸発防止剤', '株式会社イエスータカギ', '0364174245', '');
chk('特殊蒸発防止剤', 'ホームクリエイト株式会社', '0482021014', '', '3');
chk('抗菌空間ジェル', 'ピュアライフホールディングス株式会社', '774286492', '');
assert(Object.values(chk('特殊蒸発防止剤', '株式会社日本財託管理サービス', '333472414', '')).includes('取扱注意'));
chk('特殊蒸発防止剤', '未登録の会社', '', '');

console.log('OK', cfg.productMaster.length + '製品');

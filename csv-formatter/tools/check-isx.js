// iS-X用CSVの設定チェック: node tools/check-isx.js（製品マスタのiSX品名記事・列構成を直したら実行する）
const fs = require('fs'), path = require('path'), assert = require('assert');
const src = fs.readFileSync(path.join(__dirname, '../index.html'), 'utf8');
const start = src.indexOf('const CONFIG = {');
const master = fs.readFileSync(path.join(__dirname, '../../master/products.js'), 'utf8');
const cfg = new Function(master + '\n' + src.slice(start, src.indexOf('\n};', start) + 3) + '\nreturn CONFIG;')().invoiceCsv;
const bytes = s => [...s].reduce((n, c) => n + (/[\x00-\x7F｡-ﾟ]/.test(c) ? 1 : 2), 0);

assert.equal(cfg.formats['iS-2'].columns.length, 26);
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
for (const a of cfg.agents) for (const n of Object.values(a.荷送人)) assert(bytes(n.品名記事3) <= 18, n.品名記事3);
console.log('OK', cfg.productMaster.length + '製品');

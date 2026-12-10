// 日本の祝日（振替休日・国民の休日を含む）を通信なしで計算する。2020年以降の祝日法どおり
// 照合: node shift/tools/check.js
function jpHolidays(y) {
  const H = new Set(), key = d => d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
  const day = (m, d) => new Date(y, m - 1, d);
  const monday = (m, n) => day(m, 1 + (8 - day(m, 1).getDay()) % 7 + 7 * (n - 1)); // 第n月曜
  // shortcut: 春分・秋分は近似式で2099年まで。官報の発表と食い違ったらここを直す
  const t = 0.242194 * (y - 1980) - Math.floor((y - 1980) / 4);
  const base = [[1, 1], [2, 11], [2, 23], [3, Math.floor(20.8431 + t)], [4, 29], [5, 3], [5, 4], [5, 5],
    [8, 11], [9, Math.floor(23.2488 + t)], [11, 3], [11, 23]].map(([m, d]) => day(m, d))
    .concat([monday(1, 2), monday(7, 3), monday(9, 3), monday(10, 2)]);
  base.forEach(d => H.add(key(d)));
  for (const d of base) {
    // 国民の休日: 祝日に挟まれた平日
    const mid = new Date(d), after = new Date(d);
    mid.setDate(d.getDate() + 1); after.setDate(d.getDate() + 2);
    if (H.has(key(after)) && !H.has(key(mid)) && mid.getDay() !== 0) H.add(key(mid));
  }
  for (const d of base) {
    if (d.getDay() !== 0) continue;
    // 振替休日: 日曜の祝日のあと、最初の祝日でない日
    const s = new Date(d);
    do s.setDate(s.getDate() + 1); while (H.has(key(s)));
    H.add(key(s));
  }
  return H;
}

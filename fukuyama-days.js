// 福山通運の休業日・指定日配達なしの日（ピュア出荷ツールとリードタイム検索で共通）
// ブラウザの localStorage に保存する。両ツールは同じサイトなので、同じブラウザなら片方で登録すれば両方に効く。
// どちらの日も着日計算では「届かない日」として翌日以降へずらす。
// 日曜・祝日は登録しなくても常に休業日扱い（長期休暇以外なら特別料金で対応可能だが、当社は使わない）。
// 保存形式: { dates: [休業日], nodate: [指定日配達なしの日], updated }（dates は v1.92 以前の出荷ツールと互換）
const FUKUYAMA_DAYS = (() => {
  const KEY = 'fukuyamaHolidays';
  const KINDS = { off: '休業日', nodate: '指定日配達なし' };
  let days = {}, updated = '';
  const iso = d => d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
  const label = s => { const [y, m, d] = s.split('-').map(Number); return `${y}/${m}/${d}(${'日月火水木金土'[new Date(y, m - 1, d).getDay()]})`; };

  function save(touch = true) {
    if (touch) { const n = new Date(); updated = `${n.getFullYear()}/${n.getMonth() + 1}/${n.getDate()} ${n.getHours()}:${String(n.getMinutes()).padStart(2, '0')}`; }
    const pick = k => Object.keys(days).filter(s => days[s] === k).sort();
    localStorage.setItem(KEY, JSON.stringify({ dates: pick('off'), nodate: pick('nodate'), updated }));
  }
  function load() {
    days = {};
    try {
      const j = JSON.parse(localStorage.getItem(KEY) || '{}');
      (Array.isArray(j.dates) ? j.dates : []).forEach(s => days[s] = 'off');
      (Array.isArray(j.nodate) ? j.nodate : []).forEach(s => days[s] = 'nodate');
      updated = j.updated || '';
    } catch (e) { days = {}; updated = ''; }
    // 30日より前の登録は捨てる（着日計算は今日以降しか使わない）
    const cut = new Date(); cut.setDate(cut.getDate() - 30);
    const old = Object.keys(days).filter(s => s < iso(cut));
    old.forEach(s => delete days[s]);
    if (old.length) save(false);
  }

  // 画面の登録欄。onChange(msg, isError) は追加・削除・入力ミスのたびに呼ばれる
  function mountBar(el, onChange) {
    el.classList.add('carrier-holiday-bar');
    el.innerHTML = `<span class="ch-title">🚚 福山通運の休業日・指定日配達なしの日</span>
      <span class="ch-chips"></span>
      <span class="ch-add">
        <input type="date" aria-label="追加する日付">
        <select aria-label="種類">${Object.entries(KINDS).map(([k, v]) => `<option value="${k}">${v}</option>`).join('')}</select>
        <button type="button">＋追加</button>
        <span class="ch-updated"></span>
      </span>
      <span class="ch-note">日曜・祝日は登録しなくても休業日扱い（長期休暇以外は特別料金で対応可）</span>`;
    const chips = el.querySelector('.ch-chips'), input = el.querySelector('input'), kind = el.querySelector('select');
    input.addEventListener('click', () => { try { input.showPicker(); } catch (_) {} });
    function render() {
      const list = Object.keys(days).sort(), today = iso(new Date());
      chips.innerHTML = list.length ? '' : '<span class="ch-none">登録なし</span>';
      list.forEach(s => {
        const chip = document.createElement('span');
        chip.className = 'ch-chip ' + days[s] + (s < today ? ' past' : '');
        chip.textContent = `${label(s)} ${KINDS[days[s]]}`;
        const x = document.createElement('button');
        x.type = 'button'; x.textContent = '✕'; x.title = `${label(s)} を削除`;
        x.addEventListener('click', () => {
          if (!confirm(`福山通運の${KINDS[days[s]]}から ${label(s)} を削除しますか？`)) return;
          const k = days[s]; delete days[s]; save(); render();
          onChange(`福山通運の${KINDS[k]} ${label(s)} を削除しました`);
        });
        chip.appendChild(x);
        chips.appendChild(chip);
      });
      el.querySelector('.ch-updated').textContent = updated ? `更新: ${updated}` : '（未設定）';
    }
    el.querySelector('.ch-add button').addEventListener('click', () => {
      const s = input.value;
      if (!s) return onChange('追加する日付をカレンダーで選んでください', true);
      if (days[s]) return onChange(`その日付は${KINDS[days[s]]}として登録済みです`, true);
      days[s] = kind.value; save(); render(); input.value = '';
      onChange(`福山通運の${KINDS[days[s]]} ${label(s)} を追加しました`);
    });
    render();
  }

  const css = document.createElement('style');
  css.textContent = `
.carrier-holiday-bar { display:flex; align-items:center; flex-wrap:wrap; gap:6px; background:#fff; border-radius:8px; padding:8px 14px; margin-top:12px; box-shadow:0 1px 3px rgba(0,0,0,.1); font-size:13px; }
.carrier-holiday-bar .ch-title { font-weight:700; color:#2c3e50; white-space:nowrap; }
.carrier-holiday-bar .ch-chips { display:flex; align-items:center; flex-wrap:wrap; gap:4px; }
.carrier-holiday-bar .ch-chip { background:#fdecea; color:#c0392b; border:1px solid #f5b7b1; border-radius:12px; padding:1px 8px; white-space:nowrap; }
.carrier-holiday-bar .ch-chip.nodate { background:#fff4e0; color:#b45309; border-color:#f5d19b; }
.carrier-holiday-bar .ch-chip.past { background:#f4f4f4; color:#999; border-color:#ddd; }
.carrier-holiday-bar .ch-chip button { border:none; background:none; color:inherit; cursor:pointer; font-size:12px; padding:0 0 0 4px; line-height:1; }
.carrier-holiday-bar .ch-none { color:#999; }
.carrier-holiday-bar .ch-add { display:flex; align-items:center; flex-wrap:wrap; gap:6px; margin-left:auto; }
.carrier-holiday-bar .ch-add input, .carrier-holiday-bar .ch-add select { width:auto; padding:2px 4px; border:1px solid #ccc; border-radius:4px; font-size:13px; }
.carrier-holiday-bar .ch-add button { background:#3498db; color:#fff; border:none; border-radius:4px; padding:3px 10px; cursor:pointer; font-size:13px; }
.carrier-holiday-bar .ch-add button:hover { background:#2f89c5; }
.carrier-holiday-bar .ch-updated { color:#888; font-size:12px; white-space:nowrap; }
.carrier-holiday-bar .ch-note { flex-basis:100%; color:#888; font-size:12px; }`;
  document.head.appendChild(css);

  load();
  return {
    KINDS, mountBar,
    kind: s => days[s] || '',   // 'off' / 'nodate' / ''（日曜・祝日は含まない）
  };
})();

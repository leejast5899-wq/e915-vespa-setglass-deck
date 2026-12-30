// UI strings follow <html lang>: Korean for 'ko', English otherwise.
const ZH = { 'loading': '載入中', 'Previous': '上一步', 'Fullscreen': '全螢幕', 'Autoplay': '自動播放', 'Manual': '手動', 'Sound on/off': '聲音開關', 'Sound off': '聲音關閉', 'Sound on': '聲音開啟', 'Speaker notes': '講者備註', 'Overview': '總覽', 'Help': '說明', 'Paused — stays on this slide': '暫停：停在這一頁', 'Resumed': '繼續播放', 'Pause / resume': '暫停／繼續', 'Paused': '暫停', 'Outline': '目錄', 'Next section': '下一段', 'Previous section': '上一段', 'Go to section': '跳到第 N 段', 'This lesson\'s slide': '本課投影片', 'Slide': '投影片', 'Open outline': '開啟目錄', 'Close': '關閉', 'Title card': '片頭', 'Opening': '開場', 'Tap': '輕點', 'next step': '下一步', 'Swipe': '左右滑', 'previous / next step': '上一步／下一步', 'this list': '這份目錄', 'Black screen': '黑屏', 'Notes': '備註', 'Notes window': '備註視窗', 'Next: ': '下一拍：', 'End': '終', 'Advance to the next step': '前往下一步', 'All scenes': '全部場景', 'Auto': '自動', 'Turn sound on': '開啟聲音', 'Next': '繼續', '→ · Space · click': '→ · 空白鍵 · 點擊', '🔇 Sound off': '🔇 聲音關閉', '🔊 Sound on': '🔊 聲音開啟', '🔊 Turn sound on': '🔊 開啟聲音', 'This presentation needs WebGL 2. Please open it in a recent version of Chrome, Edge, Safari or Firefox.': '這部簡報需要 WebGL 2，請用最新版的 Chrome、Edge、Safari 或 Firefox 開啟。' };
const tr = (en, ko) => { const l = document.documentElement.lang || ''; return l.startsWith('ko') ? ko : l.startsWith('zh') ? (ZH[en] ?? en) : en; };
// On-demand presenter UI: notes, notes window, overview grid, help, toast, sound pill, hash navigation, idle cursor.
import { outlineRows, esc } from './outline.js';
export function installUI(deck, scenes) {
  const ui = document.getElementById('ui');
  const el = (cls, html = '') => { const d = document.createElement('div'); d.className = cls; d.innerHTML = html; return d; };
  let notes = null, grid = null, help = null, win = null, t0 = 0;
  const clock = () => { if (!t0) return '0:00'; const s = Math.floor((performance.now() - t0) / 1000); return Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0'); };
  const toast = (msg) => { const d = el('toast', msg); ui.append(d); setTimeout(() => (d.style.opacity = 0), 1300); setTimeout(() => d.remove(), 1800); };
  const two = (v) => String(v).padStart(2, '0');
  const totalBeats = Math.max(1, scenes.reduce((sum, s) => sum + s.beats.length, 0));
  const beatOffset = (idx, beat) => {
    let off = 0;
    for (let k = 0; k < idx; k++) off += scenes[k].beats.length;
    return off + beat;
  };
  const prog = el('deck-prog', '<i></i>');
  const progFill = prog.querySelector('i');
  ui.append(prog);
  const updateProg = () => {
    const i = deck.info();
    const frac = beatOffset(i.index, i.beat) / Math.max(1, totalBeats - 1);
    progFill.style.transform = `scaleX(${Math.max(0.015, Math.min(1, frac)).toFixed(4)})`;
  };
  updateProg();
  let syncDeskBar = () => {};
  function refresh() {
    const i = deck.info(), S = scenes[i.index], meta = `<b>${clock()}</b><br>${two(i.index + 1)} / ${two(scenes.length)} · ${i.beat + 1} / ${S.beats.length}`;
    const nx = nextNote(i);
    if (notes) {
      notes.querySelector('p').textContent = i.notes || '（本拍無講者備註）';
      const nxEl = notes.querySelector('.next-note');
      if (nxEl) nxEl.textContent = nx ? tr('Next: ', '다음: ') + nx : '（已達簡報最後一拍）';
      notes.querySelector('.meta').innerHTML = meta;
    }
    if (win && !win.closed) {
      const d = win.document;
      d.getElementById('n').textContent = i.notes || '（本拍無講者備註）';
      d.getElementById('m').innerHTML = meta;
      d.getElementById('s').textContent = `${two(i.index + 1)} / ${two(scenes.length)} · ${S.title}`;
      d.getElementById('x').textContent = nx ? tr('Next: ', '다음: ') + nx : '（已達簡報最後一拍）';
    }
  }
  function nextNote(i) { const S = scenes[i.index]; if (i.beat + 1 < S.beats.length) return (S.notes || [])[i.beat + 1] || ''; const N = scenes[i.index + 1]; return N ? '[' + N.title + '] ' + ((N.notes || [])[0] || '') : ''; }
  function hash() { const i = deck.info(); try { history.replaceState(null, '', '#' + i.scene + (i.beat ? '-' + (i.beat + 1) : '')); } catch { /* file: may refuse */ } }
  const sr = document.createElement('div');
  sr.className = 'sr-only';
  sr.setAttribute('aria-live', 'polite');
  sr.setAttribute('role', 'status');
  ui.append(sr);
  function syncA11y() {
    const i = deck.info(), S = scenes[i.index];
    if (!S) return;
    const cap = (S.captions || [])[i.beat] || '';
    const hd = (S.headlines || [])[i.beat] || '';
    sr.textContent = `第 ${i.index + 1} / ${scenes.length} 幕：${S.title}（${S.place || ''}）。${hd} ${S.core || ''} ${cap}`;
  }
  deck.on('move', () => { if (!t0) t0 = performance.now(); updateProg(); refresh(); hash(); syncA11y(); syncDeskBar(); });
  syncA11y();
  setInterval(refresh, 1000);
  const toggleNotes = () => {
    if (notes) { notes.remove(); notes = null; }
    else {
      notes = el('notes', '<div class="notes-main"><p></p><div class="next-note"></div></div><div class="notes-side"><div class="meta"></div><div class="notes-acts"><button type="button" data-act="pop" title="開啟雙螢幕講者視窗 (P)">獨立視窗 <kbd>P</kbd></button><button type="button" data-act="close" title="關閉講者備註 (N)">✕</button></div></div>');
      notes.addEventListener('pointerdown', (e) => e.stopPropagation());
      notes.addEventListener('click', (e) => {
        e.stopPropagation();
        if (e.target.closest('[data-act="pop"]')) notesWindow();
        else if (e.target.closest('[data-act="close"]')) toggleNotes();
      });
      ui.append(notes);
      refresh();
    }
    syncDeskBar();
  };
  const toggleGrid = () => {
    if (grid) { grid.remove(); grid = null; syncDeskBar(); return; }
    grid = el('over');
    const head = el('over-head', `<div><h2>全部場景總覽（共 ${scenes.length} 幕）</h2><p>點擊卡片或按數字鍵 <kbd>1</kbd>–<kbd>${scenes.length}</kbd> 跳轉 · <kbd>ESC</kbd> 關閉</p></div><button type="button" class="over-close" aria-label="關閉總覽">✕ 關閉</button>`);
    head.querySelector('.over-close').onclick = (e) => { e.stopPropagation(); toggleGrid(); };
    grid.append(head);
    const wrap = el('over-grid');
    scenes.forEach((s, i) => {
      const fin = !s.beats.some((x) => x.phone) && i === scenes.length - 1;
      const num = fin ? '終' : two(i + 1);
      const b = document.createElement('button');
      b.innerHTML = `<div class="th" data-no="${num}"></div><div class="over-meta"><em>${num}</em><div><span>${esc(s.title)}</span>${s.place ? `<small>${esc(s.place)}</small>` : ''}</div></div>`;
      const th = deck.R[i].thumb; const box = b.querySelector('.th'); if (th) box.style.backgroundImage = `url(${th})`; else box.classList.add('empty');
      b.setAttribute('aria-current', String(deck.info().index === i));
      b.onclick = (e) => { e.stopPropagation(); toggleGrid(); deck.jump(s.id); };
      wrap.append(b);
    });
    grid.addEventListener('pointerdown', (e) => e.stopPropagation());
    grid.addEventListener('click', (e) => { if (e.target === grid) toggleGrid(); });
    grid.append(wrap);
    ui.append(grid);
    const c = grid.querySelector('[aria-current=true]'); c && c.focus();
    syncDeskBar();
  };
  const toggleHelp = () => {
    if (help) { help.remove(); help = null; syncDeskBar(); return; }
    const groups = [
      ['翻頁與跳轉', [
        ['下一步', '→ · Space · Enter · 滾輪↓'],
        ['上一步', '← · Backspace · 滾輪↑'],
        ['跳上 / 下一幕', 'Shift + ← →  ·  [ ]'],
        ['跳到第 N 幕', `1 – ${scenes.length}`],
        ['本幕重點頁', 'S'],
        ['封面 / 終幕', 'Home / End'],
      ]],
      ['講者工具', [
        ['目錄抽屜', 'T · ☰'],
        ['全部場景總覽', 'O'],
        ['口說提詞列', 'N'],
        ['雙螢幕提詞視窗', 'P'],
        ['切換畫質模式', '工具列 HD 鈕'],
        ['全螢幕切換', 'F'],
        ['自動播放 / 暫停', 'A / K'],
        ['聲音開關 / 黑屏', 'M / .'],
      ]],
      ['3D 互動操控', [
        ['旋轉 3D 視角', '滑鼠拖曳畫面'],
        ['縮放 3D 鏡頭', 'Shift + 滾輪'],
        ['收合 / 展開控制台', 'C'],
        ['關閉彈窗', 'ESC'],
        ['開啟說明', 'H · ?'],
      ]],
    ];
    const cols = groups.map(([t, rows]) => `<section><h3>${t}</h3>${rows.map(([a, b]) => `<div class="hk"><b>${a}</b><span>${b}</span></div>`).join('')}</section>`).join('');
    help = el('help', `<div class="help-card"><header><div><p>PRESENTER SHORTCUTS</p><h2>電腦簡報快捷鍵總覽</h2></div><button type="button" class="help-close">✕ 關閉 <kbd>ESC</kbd></button></header><div class="help-cols">${cols}</div></div>`);
    help.addEventListener('pointerdown', (e) => e.stopPropagation());
    help.addEventListener('click', (e) => {
      e.stopPropagation();
      if (e.target === help || e.target.closest('.help-close')) toggleHelp();
    });
    ui.append(help);
    syncDeskBar();
  };
  const notesWindow = () => {
    try {
      win = open('', 'v2030-notes', 'width=980,height=680'); if (!win) throw 0;
      win.document.title = tr('Speaker notes', '발표자 노트');
      win.document.body.innerHTML = `<style>
        *{box-sizing:border-box}
        body{margin:0;background:#0c1018;color:#f3f5fa;font:18px/1.6 "NotoSansTC",system-ui,sans-serif;padding:28px 34px;min-height:100vh;display:flex;flex-direction:column;gap:20px}
        header{display:flex;justify-content:space-between;align-items:center;gap:16px;padding-bottom:14px;border-bottom:1px solid rgba(255,214,150,.22)}
        #s{font-size:20px;font-weight:700;color:#ffd696}
        #m{color:#b4bdd0;font-size:16px;font-variant-numeric:tabular-nums;text-align:right;line-height:1.4}
        #n{flex:1;font-size:28px;line-height:1.6;white-space:pre-line;padding:18px 22px;border-radius:14px;background:rgba(255,255,255,.04);border:1px solid rgba(255,255,255,.09)}
        #x{color:#8ceeff;font-size:19px;white-space:pre-line;padding:14px 18px;border-radius:12px;background:rgba(92,216,238,.08);border:1px solid rgba(92,216,238,.25)}
        footer{display:flex;gap:10px;flex-wrap:wrap}
        button{cursor:pointer;border:1px solid rgba(255,255,255,.22);background:rgba(255,255,255,.09);color:#fff;padding:11px 18px;border-radius:10px;font:600 15px/1 system-ui,sans-serif}
        button:hover{background:rgba(255,214,150,.2);border-color:#ffd696}
        button.pri{background:rgba(255,214,150,.22);border-color:#ffd696;color:#fff}
        button.rt{margin-left:auto}
      </style>
      <header><div id="s"></div><div id="m"></div></header>
      <div id="n"></div>
      <div id="x"></div>
      <footer>
        <button id="bp">← 上一拍</button>
        <button id="bn" class="pri">下一拍 →</button>
        <button id="bs">本幕重點 (S)</button>
        <button id="br" class="rt">重設計時</button>
      </footer>`;
      win.document.getElementById('bp').onclick = () => { deck.back(); refresh(); };
      win.document.getElementById('bn').onclick = () => { deck.advance(); refresh(); };
      win.document.getElementById('bs').onclick = () => { toSlide(); refresh(); };
      win.document.getElementById('br').onclick = () => { t0 = performance.now(); refresh(); };
      win.document.onkeydown = key; refresh();
    } catch { if (!notes) toggleNotes(); }
  };
  // ---- sections: scene starts; slides: a scene's phone (slide) beat, if it has one
  const slideBeat = (S) => S.beats.findIndex((b) => b.phone);
  const nextSection = (d) => { const i = deck.info(); if (d < 0 && i.beat > 0) return deck.jump(i.index, 0); const j = i.index + d; if (j >= 0 && j < scenes.length) deck.jump(j, 0); };
  const toSlide = () => { const i = deck.info(), b = slideBeat(scenes[i.index]); if (b >= 0 && i.beat !== b) deck.jump(i.index, b); };
  // ---- desktop presenter toolbar (top-right bar, left of T 目錄; hidden on touch)
  const IC = {
    slide: '<svg viewBox="0 0 16 16"><rect x="2" y="3" width="12" height="10" rx="1.8"/><path d="M5 7h6M5 9.8h4"/></svg>',
    notes: '<svg viewBox="0 0 16 16"><path d="M3 2.5h10v11H3z"/><path d="M5.5 6h5M5.5 8.5h5M5.5 11h3"/></svg>',
    over: '<svg viewBox="0 0 16 16"><rect x="2" y="2.5" width="5" height="4.5" rx="1"/><rect x="9" y="2.5" width="5" height="4.5" rx="1"/><rect x="2" y="9" width="5" height="4.5" rx="1"/><rect x="9" y="9" width="5" height="4.5" rx="1"/></svg>',
    qual: '<svg viewBox="0 0 16 16"><path d="M8 2l1.8 3.9L14 6.5l-3 3 .7 4.2L8 11.7 4.3 13.7 5 9.5l-3-3 4.2-.6z"/></svg>',
    fs: '<svg viewBox="0 0 16 16"><path d="M2.5 6V2.5H6M10 2.5h3.5V6M13.5 10v3.5H10M6 13.5H2.5V10"/></svg>',
  };
  const deskBar = el('desk-bar', `
    <button type="button" class="desk-btn" data-cmd="slide" title="跳至本幕重點頁 (S)">${IC.slide}<span>重點</span><kbd>S</kbd></button>
    <button type="button" class="desk-btn" data-cmd="notes" title="口說提詞列 (N)">${IC.notes}<span>提詞</span><kbd>N</kbd></button>
    <button type="button" class="desk-btn" data-cmd="over" title="全部場景總覽 (O)">${IC.over}<span>總覽</span><kbd>O</kbd></button>
    <button type="button" class="desk-btn" data-cmd="qual" title="切換畫質模式（自動高清 / 鎖定HD / 流暢）">${IC.qual}<span>高清</span></button>
    <button type="button" class="desk-btn" data-cmd="fs" title="全螢幕切換 (F)">${IC.fs}<span>全螢幕</span><kbd>F</kbd></button>
    <button type="button" class="desk-btn ico" data-cmd="help" title="快捷鍵總覽 (H / ?)" aria-label="快捷鍵總覽">?</button>`);
  deskBar.setAttribute('aria-label', '電腦簡報工具列');
  deskBar.addEventListener('pointerdown', (e) => e.stopPropagation());
  deskBar.addEventListener('click', (e) => {
    e.stopPropagation();
    const btn = e.target.closest('[data-cmd]');
    if (!btn) return;
    deck.audio.unlock();
    const cmd = btn.dataset.cmd;
    if (cmd === 'slide') toSlide();
    else if (cmd === 'notes') toggleNotes();
    else if (cmd === 'over') toggleGrid();
    else if (cmd === 'qual' && deck.getMode && deck.setMode) {
      const order = ['auto', 'hd', 'smooth'];
      const next = order[(order.indexOf(deck.getMode()) + 1) % order.length];
      deck.setMode(next);
      syncDeskBar();
      const lbl = next === 'hd' ? '鎖定 HD' : next === 'smooth' ? '流暢優先' : '自動高清';
      toast(`畫質：${lbl}（${deck.gfx.W}×${deck.gfx.H}）`);
    } else if (cmd === 'fs') {
      if (document.fullscreenElement) document.exitFullscreen();
      else document.documentElement.requestFullscreen().catch(() => {});
    } else if (cmd === 'help') toggleHelp();
  });
  ui.append(deskBar);
  syncDeskBar = () => {
    const i = deck.info(), sb = slideBeat(scenes[i.index]), fs = !!document.fullscreenElement;
    const bSlide = deskBar.querySelector('[data-cmd="slide"]');
    const bNotes = deskBar.querySelector('[data-cmd="notes"]');
    const bOver = deskBar.querySelector('[data-cmd="over"]');
    const bQual = deskBar.querySelector('[data-cmd="qual"]');
    const bFs = deskBar.querySelector('[data-cmd="fs"]');
    const bHelp = deskBar.querySelector('[data-cmd="help"]');
    bSlide.classList.toggle('dis', sb < 0 || i.beat === sb);
    bSlide.classList.toggle('on', sb >= 0 && i.beat === sb);
    bNotes.classList.toggle('on', !!notes);
    bOver.classList.toggle('on', !!grid);
    if (bQual && deck.getMode) {
      const m = deck.getMode();
      bQual.classList.toggle('on', m === 'hd');
      bQual.querySelector('span').textContent = m === 'hd' ? '鎖定HD' : m === 'smooth' ? '流暢' : '高清';
    }
    bFs.classList.toggle('on', fs);
    bFs.querySelector('span').textContent = fs ? '退出' : '全螢幕';
    bHelp.classList.toggle('on', !!help);
  };
  addEventListener('fullscreenchange', syncDeskBar);
  syncDeskBar();
  // ---- outline drawer (top-right ☰): every scene and every slide, click to jump
  let toc = null;
  const burger = document.createElement('button'); burger.type = 'button'; burger.className = 'burger'; burger.setAttribute('aria-label', tr('Open outline', '목차 열기'));
  burger.innerHTML = '<span class="t-lbl">T 目錄</span><span class="bars"><i></i><i></i><i></i></span>';
  burger.addEventListener('pointerdown', (e) => e.stopPropagation());
  burger.addEventListener('click', (e) => { e.stopPropagation(); toggleToc(); });
  ui.append(burger);
  function toggleToc() {
    if (toc) { const t = toc; toc = null; t.classList.remove('open'); burger.classList.remove('x'); setTimeout(() => t.remove(), 420); return; }
    toc = el('toc'); burger.classList.add('x');
    const cur = deck.info();
    let li = '';
    const rows = outlineRows(scenes).map((r) => {
      const here = cur.index === r.i, sb = slideBeat(scenes[r.i]);
      const sid = scenes[r.i]?.id || '';
      const grp = sid.startsWith('vespa') ? 'vespa' : (sid.startsWith('pride') || sid.startsWith('set')) ? 'setglass' : '';
      if (r.kind === 'scene') { const open = li ? '</li>' : ''; li = 'x';
        return `${open}<li class="${here ? 'here' : ''}"${grp ? ` data-group="${grp}"` : ''}><button data-i="${r.i}" data-b="0" class="sc${here && cur.beat !== sb ? ' on' : ''}"><em>${esc(r.num)}</em><span><b>${esc(r.label)}</b>${r.sub ? `<small>${esc(r.sub)}</small>` : ''}</span></button>`; }
      return `<button data-i="${r.i}" data-b="${r.b}" class="sl${here && cur.beat === r.b ? ' on' : ''}"><em>${tr('Slide', '슬라이드')}</em><span>${esc(r.label)}</span></button>`;
    }).join('') + (li ? '</li>' : '');
    const card = (window.__DECK && window.__DECK.card) || {};
    const opening = deck.showTitle ? `<li class="open-row"><button data-title="1" class="sc"><em>00</em><span><b>${tr('Opening', '오프닝')}</b><small>${tr('Title card', '타이틀')}　${esc(card.title || document.title.split('：')[0])}</small></span></button></li>` : '';
    toc.innerHTML = `<div class="bk"></div><aside><header><p>${tr('Outline', '목차')}</p><h2>${document.title.split('：')[0]}</h2></header><ol>${opening}${rows}</ol>
<footer class="keys"><span><kbd>⇧</kbd><kbd>←</kbd><kbd>→</kbd> 跳整幕</span><span><kbd>1</kbd>–<kbd>${scenes.length}</kbd> 第 N 幕</span><span><kbd>S</kbd> 重點頁</span><span><kbd>C</kbd> 收合面板</span><span><kbd>F</kbd> 全螢幕</span><span><kbd>T</kbd> 目錄</span></footer><footer class="taps"><span><b>${tr('Tap', '탭')}</b> ${tr('next step', '다음')}</span><span><b>${tr('Swipe', '스와이프')} ← →</b> ${tr('previous / next step', '이전 / 다음')}</span><span><b>☰</b> ${tr('this list', '목차')}</span></footer></aside>`;
    toc.addEventListener('pointerdown', (e) => e.stopPropagation());
    toc.addEventListener('click', (e) => {
      e.stopPropagation(); deck.audio.unlock();
      if (e.target.closest('button[data-title]')) { toggleToc(); deck.showTitle(); return; }
      const b = e.target.closest('button[data-i]'); if (b) { deck.jump(+b.dataset.i, +b.dataset.b); toggleToc(); return; }
      if (e.target.classList.contains('bk')) toggleToc();
    });
    ui.append(toc); requestAnimationFrame(() => requestAnimationFrame(() => { if (!toc) return; toc.classList.add('open'); const on = toc.querySelector('button.on') || toc.querySelector('li.here button'); if (on) { if (cur.index <= 2) toc.querySelector('ol').scrollTop = 0; else on.scrollIntoView({ block: 'center' }); on.focus({ preventScroll: true }); } }));
  }
  function key(e) {
    if (e.metaKey || e.ctrlKey || e.altKey) return;
    const k = e.key; deck.audio.unlock();
    if (grid && k !== 'Escape' && k !== 'o' && k !== 'O') return;
    if (toc && (k === 'Enter' || k === ' ') && document.activeElement && document.activeElement.closest('.toc')) return;   // let the focused outline row click
    if (toc && (k === 'ArrowDown' || k === 'ArrowUp')) { e.preventDefault(); const bs = [...toc.querySelectorAll('button[data-i],button[data-title]')]; const j = bs.indexOf(document.activeElement); const n = bs[Math.max(0, Math.min(bs.length - 1, (j < 0 ? 0 : j + (k === 'ArrowDown' ? 1 : -1))))]; n && n.focus(); return; }
    if (e.shiftKey && (k === 'ArrowRight' || k === 'ArrowLeft')) { e.preventDefault(); if (!e.repeat) nextSection(k === 'ArrowRight' ? 1 : -1); return; }
    if (k === ']' || k === '[') { nextSection(k === ']' ? 1 : -1); return; }
    if (/^[0-9]$/.test(k)) { const j = k === '0' ? 9 : +k - 1; if (j < scenes.length) deck.jump(j, 0); return; }
    const handleAdvance = () => {
      const i = deck.info(), S = scenes[i.index];
      if (i.index === scenes.length - 1 && i.beat === S.beats.length - 1) {
        toast('已到終幕 · 按 T 開目錄跳轉，或點右下角 QR 試玩');
        return;
      }
      deck.advance();
    };
    if (['ArrowRight', 'ArrowDown', ' ', 'PageDown', 'Enter'].includes(k)) { e.preventDefault(); if (!e.repeat) handleAdvance(); }
    else if (['ArrowLeft', 'ArrowUp', 'PageUp', 'Backspace'].includes(k)) { e.preventDefault(); if (!e.repeat) deck.back(); }
    else if (k === 'Home') deck.jump(0);
    else if (k === 'End') deck.jump(scenes.length - 1);
    else if (k === 'f' || k === 'F') { if (document.fullscreenElement) document.exitFullscreen(); else document.documentElement.requestFullscreen().catch(() => {}); }
    else if (k === 'a' || k === 'A') { deck.setAuto(!deck.auto); toast(deck.auto ? tr('Autoplay', '자동 재생') : tr('Manual', '수동 진행')); }
    else if (k === 'k' || k === 'K') { const h = deck.hold(); toast(h ? tr('Paused — stays on this slide', '일시 정지') : tr('Resumed', '계속')); }
    else if (k === 'm' || k === 'M') { deck.mute(); toast(deck.muted ? tr('Sound off', '소리 끔') : tr('Sound on', '소리 켬')); pill.update(); }
    else if (k === 'n' || k === 'N') toggleNotes();
    else if (k === 'p' || k === 'P') notesWindow();
    else if (k === 'o' || k === 'O') toggleGrid();
    else if (k === 't' || k === 'T') toggleToc();
    else if (k === 's' || k === 'S') toSlide();
    else if (k === '?' || k === 'h' || k === 'H') toggleHelp();
    else if (k === '.' || k === 'b' || k === 'B') deck.toggleBlack();
    else if (k === 'Escape') { if (grid) toggleGrid(); if (help) toggleHelp(); if (toc) toggleToc(); }
  }
  addEventListener('keydown', key);
  let idle; const wake = () => { document.body.classList.remove('idle'); clearTimeout(idle); idle = setTimeout(() => document.body.classList.add('idle'), 2200); };
  addEventListener('pointermove', wake); addEventListener('pointerdown', wake); wake();
  addEventListener('hashchange', () => { const m = /^#([a-z0-9]+)(?:-(\d+))?$/.exec(location.hash); if (!m) return; const i = deck.info(); const b = m[2] ? +m[2] - 1 : 0; if (m[1] !== i.scene || b !== i.beat) deck.jump(m[1], b); });
  // advance cue: appears only when the current beat has finished and the deck waits for input.
  // Dots show the position inside the scene; in autoplay a ring counts down to the automatic advance.
  (() => {
    const prevBtn = document.createElement('button');
    prevBtn.type = 'button';
    prevBtn.className = 'prev-btn';
    prevBtn.setAttribute('aria-label', tr('Previous', '이전'));
    prevBtn.title = '上一步 (←)';
    prevBtn.textContent = '←';
    prevBtn.addEventListener('pointerdown', (e) => e.stopPropagation());
    prevBtn.addEventListener('click', (e) => { e.stopPropagation(); deck.audio.unlock(); deck.back(); });
    ui.append(prevBtn);

    const b = document.createElement('button'); b.type = 'button'; b.className = 'cue'; b.setAttribute('aria-label', tr('Advance to the next step', '다음으로 넘기기'));
    // film-slate cue: scene number · beat ticks | label + hairline arrow (in autoplay the hairline fills as a countdown)
    b.innerHTML = `<span class="sc"><b></b><span></span></span><span class="ticks"></span><span class="sep"></span><span class="lbl"></span><span class="ar"><i></i></span>`;
    b.addEventListener('pointerdown', (e) => e.stopPropagation());
    b.addEventListener('click', (e) => {
      e.stopPropagation(); deck.audio.unlock();
      const i = deck.info(), S = scenes[i.index];
      if (i.index === scenes.length - 1 && i.beat === S.beats.length - 1) {
        toast('已到終幕 · 按 T 開目錄跳轉，或點右下角 QR 試玩');
        return;
      }
      deck.advance();
    });
    ui.append(b);
    const dots = b.querySelector('.ticks'), lbl = b.querySelector('.lbl'), fg = b.querySelector('.ar i'), no = b.querySelector('.sc b'), of = b.querySelector('.sc span');
    let n = -1, key = '';
    const updateCounter = () => {
      const info = deck.info();
      no.textContent = two(info.index + 1);
      of.textContent = '/ ' + two(scenes.length);
      prevBtn.classList.toggle('dis', info.index === 0 && info.beat === 0);
    };
    deck.on('move', updateCounter);
    updateCounter();
    const loop = () => {
      requestAnimationFrame(loop);
      const c = deck.cue();
      const info = deck.info();
      const modalOpen = !!(grid || help || toc);
      const on = !c.paused && !modalOpen && (c.s === 'wait' || c.s === 'end');
      const k = [on, modalOpen, c.auto, c.held, c.s, info.index, c.beat, c.n].join();
      if (k !== key) {
        key = k;
        b.classList.toggle('on', on);
        b.classList.toggle('hid', modalOpen);
        b.classList.toggle('auto', !!c.auto);
        b.classList.toggle('end', c.s === 'end');
        prevBtn.classList.toggle('hid', modalOpen);
        prevBtn.classList.toggle('dis', info.index === 0 && info.beat === 0);
        if (c.n !== n) { n = c.n || 0; dots.innerHTML = '<b></b>'.repeat(n); }
        [...dots.children].forEach((d, i) => { d.className = i < c.beat ? 'done' : i === c.beat ? 'cur' : ''; });
        lbl.textContent = c.s === 'end' ? tr('End', '끝') : c.held ? tr('Paused', '일시 정지') : c.auto ? tr('Auto', '자동') : tr('Next', '다음');
        no.textContent = two(info.index + 1); of.textContent = '/ ' + two(scenes.length);
      }
      fg.style.transform = `scaleX(${(c.auto && c.s === 'wait' ? c.k : 0).toFixed(3)})`;
      const nb = notes ? `calc(${notes.offsetHeight + 16}px + 20 * var(--u))` : '';
      if (b.style.bottom !== nb) b.style.bottom = nb;
      if (prevBtn.style.bottom !== nb) prevBtn.style.bottom = nb;
    };
    requestAnimationFrame(loop);
  })();
  // sound pill: visible until audio runs; dims after a while; toggles mute afterwards
  const pill = (() => {
    const b = document.createElement('button'); b.className = 'sound-pill'; b.type = 'button';
    b.title = '聲音開關 (M)';
    b.innerHTML = '<svg viewBox="0 0 22 22"><path d="M3 8.5h3.5L11 4.5v13l-4.5-4H3z"/><path class="w" d="M14.5 8a4 4 0 0 1 0 6M17 5.5a7.5 7.5 0 0 1 0 11"/></svg><span></span>';
    const t = b.querySelector('span');
    const update = () => { const run = deck.audio.running && deck.audio.running(); b.classList.toggle('off', !run || deck.muted); t.textContent = !run ? tr('Turn sound on', '소리 켜기') : deck.muted ? tr('Sound off', '소리 꺼짐') : tr('Sound on', '소리 켜짐'); };
    b.addEventListener('pointerdown', (e) => e.stopPropagation());
    b.addEventListener('click', (e) => { e.stopPropagation(); const run = deck.audio.running && deck.audio.running(); if (!run) deck.audio.unlock(); else deck.mute(); setTimeout(update, 120); });
    ui.append(b); update(); setTimeout(() => b.classList.add('dim'), 5000); setInterval(update, 800);
    return { update };
  })();
}

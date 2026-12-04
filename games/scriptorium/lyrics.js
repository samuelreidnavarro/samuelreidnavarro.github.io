/* Scriptorium add-on: lyrics. Typed under the notes, in every app.
   Add > Lyrics (or L with a note selected, or a click on any syllable) opens a small field under the selected note.
   Space or Tab: on to the next note. Hyphen: the syllable goes on in the next one (Ky-ri-e). Underscore: the next
   note is left without a syllable (a melisma). Shift+Tab, or the arrows at the field's edge: back and forth.
   Backspace in an empty field: back, taking that syllable off. Enter or Escape: done. Pasting a whole text fills
   the notes from here on, a syllable each (words split at their hyphens; an underscore skips a note).
   The syllables are the score's own (**text columns in the kern, one per verse, Ky- -ri- -e), so saving, export,
   the share link and undo all have them. Add > New verse writes a further line of text under the same notes. */
(window.SCRIPTORIUM = window.SCRIPTORIUM || {}).addons = (window.SCRIPTORIUM.addons || []).concat([function(){
  const list = $('#addList'); if (!list) return;
  list.insertAdjacentHTML('beforeend',
    '<button class="tb" id="addLyr" title="Type the words under the selected note: Space goes on to the next note, a hyphen joins the syllables of a word, underscore leaves a note without one; paste a whole text to fill the notes (L, or click a syllable)">Lyrics</button>' +
    '<button class="tb" id="addVerse" title="A further verse: another line of words under the same notes">New verse</button>' +
    '<button class="tb" id="addCopyLyr" aria-expanded="false" title="Give one voice the words of another: each syllable goes to the note that sounds with it, or else to the nearest note">Copy lyrics to another voice</button>' +
    '<div class="moreset lyrcopy" id="lyrCopySet" hidden><label><span>From</span><select id="lyrFrom" aria-label="Voice that has the words"></select></label>' +
    '<label><span>To</span><select id="lyrTo" aria-label="Voice that gets them"></select></label>' +
    '<button class="tb" id="lyrCopyGo">Copy</button></div>');
  /* the pictures beside the entries, as for the engine's own */
  {
    const {T, put, mini, W} = addPvKit;
    const fs = 'font-size="1.7"', N3 = [[1.4, 4], [5.2, 5], [9, 3]];
    put('addLyr', mini(-2, 0.75, N3) + T(1.2, 4, 'Ky', fs) + T(5.1, 4, 'ri', fs) + T(8.9, 4, 'e', fs));
    put('addVerse', mini(-2, 0.6, N3) + T(1.2, 2.5, 'Ky', fs) + T(5.1, 2.5, 'ri', fs) + T(8.9, 2.5, 'e', fs) + T(0.9, 4.9, 'Chri', fs) + T(5, 4.9, 'ste', fs) + T(8.9, 4.9, 'e', fs));
    const sm = 'font-size="1.25"', w = W - 1.6;
    put('addCopyLyr', mini(-2.1, 0.42, N3, w) + T(1.2, 0.9, 'Ky', sm) + T(5, 0.9, 'ri', sm) + T(8.8, 0.9, 'e', sm) +
      mini(1.6, 0.42, N3, w) + T(1.2, 4.6, 'Ky', sm) + T(5, 4.6, 'ri', sm) + T(8.8, 4.6, 'e', sm) +
      `<path d="M10.3 -0.6V2.6M9.8 2L10.3 2.7L10.8 2" fill="none" stroke="currentColor" stroke-width="0.16"/>`);
  }

  const L = {inp: null, vi: -1, ei: -1, verse: 0, busy: false};
  /* the notes a syllable can go on: a note's start, not a rest, nor the later parts of a tied note */
  const sylNote = e => e && !e.rest && !e.tieEnd && !e.tieMid;
  const nextNote = (v, ei, dir) => { for (let i = ei + dir; i >= 0 && i < v.events.length; i += dir) if (sylNote(v.events[i])) return i; return -1; };
  const verseOf = () => Math.max(0, st.verse || 0);
  const cur = e => { const s = e && e.syl && e.syl[verseOf()]; return s && s !== '.' ? s : ''; };
  /* how a syllable is written in the field: without the leading dash of a word's later syllables, with its own trailing one */
  const shown = s => s.replace(/^-/, '').replace(/_/g, ' ');
  /* kern **text can't take a tab, and a token must not look like an interpretation, comment or barline */
  const clean = s => s.replace(/[\t\r\n]+/g, ' ').trim().replace(/ +/g, '_').replace(/^[*!=]+/, '');

  /* the leading dashes follow the trailing ones: a syllable after one that ends in "-" starts with "-" */
  function relink(v, verse){
    let prevHy = false;
    for (const e of v.events) {
      if (!sylNote(e)) continue;
      const s = e.syl && e.syl[verse];
      if (!s || s === '.') continue;
      const core = s.replace(/^-+/, '');
      if (!core || core === '-') { e.syl[verse] = undefined; continue; }
      e.syl[verse] = (prevHy ? '-' : '') + core;
      prevHy = /-$/.test(core);
    }
  }
  function setSyl(v, ei, text, verse){
    const e = v.events[ei]; if (!e) return;
    e.syl = e.syl ? e.syl.slice() : [];
    const t = clean(text);
    e.syl[verse] = t && t !== '-' && t !== '.' ? t : undefined;
    if (t) v.verses = Math.max(v.verses || 0, verse + 1);
  }
  /* trailing verses that no voice uses any more are dropped from the file */
  function trimVerses(){
    for (const v of piece.voices) {
      let n = v.verses || 0;
      while (n > 0 && !v.events.some(e => e.syl && e.syl[n - 1] && e.syl[n - 1] !== '.')) n--;
      v.verses = n;
      v.events.forEach(e => { if (e.syl && e.syl.length > n) e.syl.length = n; });
    }
  }
  const okVoice = v => { if (!CBA.guard()) return false; if (!writable(v)) { refuse(); return false; } return true; };

  const rawSyl = (e, verse) => { const s = e && e.syl && e.syl[verse]; return s && s !== '.' ? s : ''; };
  /* ◀ ▶ under the field, Shift+arrow or Cmd/Ctrl+arrow: the syllable moves to the previous or next note of this voice
     (a note, never a rest or the middle of a tied note). If that note has a syllable, it and the ones after it move on too,
     up to the first note without one, so the words keep their order */
  function nudge(dir){
    if (!L.inp || !piece) return;
    save();
    const vi = L.vi, verse = L.verse, v = piece.voices[vi];
    const N = []; v.events.forEach((e, i) => { if (sylNote(e)) N.push(i); });
    const p = N.indexOf(L.ei); if (p < 0) return;
    if (!rawSyl(v.events[L.ei], verse)) { toast('Type a syllable first, then move it.'); return; }
    let q = p + dir;
    while (q >= 0 && q < N.length && rawSyl(v.events[N[q]], verse)) q += dir;
    if (q < 0 || q >= N.length) { toast(dir > 0 ? 'No free note after it: the voice ends.' : 'No free note before it: the voice begins.'); return; }
    L.busy = true;
    commit(() => {
      const w = piece.voices[vi];
      const vals = N.map(i => rawSyl(w.events[i], verse).replace(/^-+/, ''));
      for (let j = q; j !== p; j -= dir) setSyl(w, N[j], vals[j - dir], verse);
      setSyl(w, N[p], '', verse);
      relink(w, verse); trimVerses();
    });
    L.busy = false;
    go(vi, N[p + dir]);
  }
  /* the words of one voice given to another: each syllable to the note of that voice that starts with it, else to the
     nearest note start, in order (never two on one note, never on the middle of a held note). Every verse; the
     other voice's own words in those verses are replaced (Undo brings them back) */
  function copyLyrics(from, to){
    const S = piece.voices[from], D = piece.voices[to];
    if (!S || !D || from === to) return;
    if (!okVoice(D)) return;
    const nv = S.verses || 0;
    let put = 0, lost = 0;
    commit(() => {
      const d = piece.voices[to], s = piece.voices[from];
      const N = []; d.events.forEach((e, i) => { if (sylNote(e)) N.push(i); });
      for (let verse = 0; verse < nv; verse++) {
        for (const i of N) if (rawSyl(d.events[i], verse)) setSyl(d, i, '', verse);
        let last = -1;
        const src = s.events.filter(e => sylNote(e) && rawSyl(e, verse));
        src.forEach((e, k) => {
          const left = src.length - k - 1;           /* leave room for the syllables still to come */
          let best = -1, bd = Infinity;
          for (let j = last + 1; j < N.length - left; j++) {
            const dt = Math.abs(d.events[N[j]].t - e.t);
            if (dt < bd - 1e-9) { bd = dt; best = j; }
            if (d.events[N[j]].t > e.t + 1e-9) break;   /* later notes are only further away */
          }
          if (best < 0) { lost++; return; }
          setSyl(d, N[best], rawSyl(e, verse).replace(/^-+/, ''), verse);
          last = best; put++;
        });
        relink(d, verse);
      }
      trimVerses();
    });
    if (!put) toast('Nothing copied: ' + (nv ? S.name + ' has no notes to match.' : S.name + ' has no words.'));
    else toast(put + ' syllable' + (put > 1 ? 's' : '') + ' copied from ' + S.name + ' to ' + D.name + (lost ? '; ' + lost + ' left over (too few notes)' : '') + '. Undo takes them back.');
  }

  /* where the field goes: under the note, on its voice's line of words */
  function place(){
    const inp = L.inp; if (!inp || !piece) return;
    const v = piece.voices[L.vi]; if (!v || !v.syms) return;
    const k = v.syms.findIndex(q => q.src && q.src.includes(L.ei)); if (k < 0) return;
    const g = pagesEl.querySelector('g.n' + L.vi + '-' + k); if (!g) return;
    const par = g.parentNode;
    let r = null;
    for (const r2 of par.querySelectorAll('rect.stafhit[data-v="' + L.vi + '"]')) if (r2.dataset.k0 !== '' && +r2.dataset.k0 <= k && k <= +r2.dataset.k1) r = r2;
    if (!r) return;
    const own = par.querySelector('text.lyr[data-s="n' + L.vi + '-' + k + '"]');
    let ly = null;
    for (const t of par.querySelectorAll('text.lyr')) { const m = /^n(\d+)-(\d+)/.exec(t.dataset.s || ''); if (m && +m[1] === L.vi && +m[2] >= +r.dataset.k0 && +m[2] <= +r.dataset.k1) { ly = +t.getAttribute('y'); break; } }
    if (ly === null) ly = +r.dataset.top + 6.6;
    const bb = g.getBBox(), ctm = par.getScreenCTM ? par.getScreenCTM() : null; if (!ctm) return;
    const q = (x, y) => new DOMPoint(x, y).matrixTransform(ctm);
    const c = q(bb.x + bb.width / 2, ly - 0.55), unit = q(0, 1).y - q(0, 0).y;
    const wr = wrapEl.getBoundingClientRect();
    const fs = Math.max(13, Math.min(26, unit * 1.7 * 0.95));
    inp.style.fontSize = fs + 'px'; inp.style.height = Math.round(fs * 1.75) + 'px';
    const w = Math.max(64, Math.min(260, (inp.value.length + 2) * fs * 0.58 + 18, own ? own.getBoundingClientRect().width + 40 : 999));
    inp.style.width = w + 'px';
    inp.style.left = Math.max(2, c.x - wr.left - w / 2) + 'px';
    inp.style.top = (c.y - wr.top - inp.offsetHeight / 2) + 'px';
    /* ◀ just left of the field, ▶ just right of it, on its line */
    if (L.nb) {
      const [bl, br] = L.nb.children, il = parseFloat(inp.style.left), it = parseFloat(inp.style.top), ih = inp.offsetHeight;
      bl.style.left = (il - bl.offsetWidth - 3) + 'px'; br.style.left = (il + w + 3) + 'px';
      bl.style.top = br.style.top = (it + (ih - bl.offsetHeight) / 2) + 'px';
    }
  }
  function go(vi, ei){
    const v = piece.voices[vi];
    L.vi = vi; L.ei = ei;
    ed.range = null; ed.picks = null; ed.sel = {vi, ei}; ed.ins = {vi, ei: ei + 1};
    showSel(true);
    L.inp.value = shown(cur(v.events[ei]));
    L.orig = L.inp.value;
    place(); setTimeout(place, 60); setTimeout(place, 420);
    L.inp.focus({preventScroll: true}); L.inp.select();
  }
  /* write what the field holds into the note (one undo step); false when nothing changed */
  function save(){
    if (!L.inp || !piece) return false;
    const v = piece.voices[L.vi]; if (!v || !v.events[L.ei]) return false;
    const val = L.inp.value;
    if (val === L.orig) return false;
    const vi = L.vi, ei = L.ei, verse = L.verse;
    L.busy = true;
    commit(() => { const w = piece.voices[vi]; setSyl(w, ei, val, verse); relink(w, verse); trimVerses(); });
    L.busy = false; L.orig = val;
    return true;
  }
  function step(dir, opts = {}){
    const v = piece.voices[L.vi];
    let n = nextNote(v, L.ei, dir);
    if (opts.skip && n >= 0) {
      /* a melisma: the note after this one keeps no syllable */
      const vi = L.vi, at = n;
      if (cur(v.events[at])) { L.busy = true; commit(() => { const w = piece.voices[vi]; setSyl(w, at, '', L.verse); relink(w, L.verse); trimVerses(); }); L.busy = false; }
      n = nextNote(piece.voices[vi], at, 1);
    }
    if (n < 0) { if (dir > 0) { toast('That was the last note of the voice.'); } return; }
    go(L.vi, n);
  }
  function close(keep){
    const inp = L.inp; if (!inp) return;
    if (keep) save();
    L.inp = null; inp.remove();
    if (L.nb) { L.nb.remove(); L.nb = null; }
    viewerEl.removeEventListener('scroll', place); window.removeEventListener('resize', place);
    showSel();
  }
  /* a whole text pasted: a syllable on each note from here on */
  function fill(text){
    const toks = [];
    for (const w of text.replace(/[‐‑]/g, '-').split(/\s+/).filter(Boolean)) {
      if (/^_+$/.test(w)) { for (let i = 0; i < w.length; i++) toks.push(null); continue; }
      const parts = w.split('-').filter(p => p !== '');
      parts.forEach((p, i) => {
        const m = /^(.*?)(_*)$/.exec(p);
        toks.push((m[1] || p) + (i < parts.length - 1 ? '-' : ''));
        for (let j = 0; j < m[2].length && m[1]; j++) toks.push(null);
      });
    }
    if (!toks.length) return;
    const vi = L.vi, verse = L.verse;
    let ei = L.ei, last = ei, used = 0;
    L.busy = true;
    commit(() => {
      const w = piece.voices[vi];
      for (const t of toks) {
        if (ei < 0) break;
        setSyl(w, ei, t === null ? '' : t, verse); last = ei; used++;
        ei = nextNote(w, ei, 1);
      }
      relink(w, verse); trimVerses();
    });
    L.busy = false;
    const n = nextNote(piece.voices[vi], last, 1);
    if (used < toks.length) toast((toks.length - used) + ' syllable' + (toks.length - used > 1 ? 's' : '') + ' left over: the voice has no more notes.');
    go(vi, n >= 0 ? n : last);
  }
  function open(vi, ei, verse){
    if (!piece) return;
    const v = piece.voices[vi]; if (!v || !okVoice(v)) return;
    if (!sylNote(v.events[ei])) { const n = nextNote(v, ei, 1); if (n < 0) { toast('No note to put words under here.'); return; } ei = n; }
    if (L.inp) close(true);
    closePops();
    L.verse = verse === undefined ? verseOf() : verse;
    if (L.verse !== (st.verse || 0)) { st.verse = L.verse; render(); }
    const inp = document.createElement('input');
    inp.className = 'vrename lyrin'; inp.type = 'text'; inp.autocomplete = 'off'; inp.spellcheck = false;
    inp.setAttribute('autocapitalize', 'off'); inp.setAttribute('aria-label', 'Syllable under the note');
    wrapEl.appendChild(inp);
    L.inp = inp;
    /* ◀ ▶: move the syllable to the previous / next note (a tap or click keeps the field open) */
    const nb = document.createElement('div');
    nb.className = 'lyrnudge'; nb.style.display = 'contents';
    nb.innerHTML = '<button type="button" data-d="-1" aria-label="Move the syllable to the previous note" title="Move to the previous note (Shift+←)">◀</button><button type="button" data-d="1" aria-label="Move the syllable to the next note" title="Move to the next note (Shift+→)">▶</button>';
    nb.addEventListener('pointerdown', e => e.preventDefault());
    nb.addEventListener('mousedown', e => { e.preventDefault(); e.stopPropagation(); });
    nb.addEventListener('click', e => { const b = e.target.closest('button[data-d]'); if (!b) return; e.stopPropagation(); nudge(+b.dataset.d); if (L.inp) L.inp.focus({preventScroll: true}); });
    wrapEl.appendChild(nb); L.nb = nb;
    inp.addEventListener('keydown', e => {
      e.stopPropagation();
      const k = e.key, mod = e.ctrlKey || e.metaKey, atStart = inp.selectionStart === 0 && inp.selectionEnd === 0, atEnd = inp.selectionStart === inp.value.length;
      if (mod && (k === 'z' || k === 'Z' || k === 'y' || k === 'Y')) { e.preventDefault(); const vi = L.vi, ei = L.ei; save(); close(false); (k === 'z' || k === 'Z') && !e.shiftKey ? undo() : redo(); open(vi, ei); return; }
      if ((k === 'ArrowLeft' || k === 'ArrowRight') && (e.shiftKey || mod) && !e.altKey) { e.preventDefault(); nudge(k === 'ArrowRight' ? 1 : -1); return; }
      if (k === 'Enter' || k === 'Escape') { e.preventDefault(); close(k === 'Enter'); return; }
      if ((k === ' ' && !e.shiftKey) || (k === 'Tab' && !e.shiftKey)) { e.preventDefault(); save(); step(1); return; }
      if ((k === 'Tab' || k === ' ') && e.shiftKey) { e.preventDefault(); save(); step(-1); return; }
      if (k === '-' && !mod) { e.preventDefault(); const t = inp.value.replace(/-+$/, ''); if (!t) return; inp.value = t + '-'; save(); step(1); return; }
      if (k === '_' && !mod) { e.preventDefault(); save(); step(1, {skip: true}); return; }
      if (k === 'ArrowRight' && atEnd && !e.shiftKey) { e.preventDefault(); save(); step(1); return; }
      if (k === 'ArrowLeft' && atStart && !e.shiftKey) { e.preventDefault(); save(); step(-1); return; }
      if (k === 'Backspace' && !inp.value) {
        e.preventDefault();
        const had = L.orig; inp.value = ''; if (had) save();
        step(-1); return;
      }
    });
    inp.addEventListener('input', place);
    inp.addEventListener('paste', e => {
      const t = (e.clipboardData || window.clipboardData).getData('text');
      if (!t || !/[\s-]/.test(t.trim())) return;      /* one plain syllable: pasted into the field as usual */
      e.preventDefault();
      fill(inp.value.slice(0, inp.selectionStart) + t + inp.value.slice(inp.selectionEnd));
    });
    inp.addEventListener('blur', () => setTimeout(() => { if (L.inp === inp && document.activeElement !== inp && !L.busy) close(true); }, 0));
    viewerEl.addEventListener('scroll', place, {passive: true}); window.addEventListener('resize', place);
    go(vi, ei);
  }
  /* where Add > Lyrics starts: the selected note (the first of a selection), else the note at the caret */
  function startAt(){
    if (!piece) return null;
    if (ed.range || ed.picks) {
      const it = selItems().filter(x => !x.e.rest).sort((a, b) => a.v.idx - b.v.idx || a.e.t - b.e.t);
      if (it.length) return {vi: it[0].v.idx, ei: it[0].v.events.indexOf(it[0].e)};
    }
    if (ed.sel) return {vi: ed.sel.vi, ei: ed.sel.ei};
    if (ed.ins) {
      const v = piece.voices[ed.ins.vi]; if (!v) return null;
      const t = targetSym();
      if (t && !t.rest) return {vi: v.idx, ei: t.src[0]};
      return {vi: v.idx, ei: Math.max(0, Math.min(ed.ins.ei, v.events.length - 1))};
    }
    const vs = visibleVoices(); return vs.length ? {vi: vs[0].idx, ei: 0} : null;
  }
  /* Add > Copy lyrics to another voice: From / To, then Copy */
  {
    const set = $('#lyrCopySet'), btn = $('#addCopyLyr'), fromS = $('#lyrFrom'), toS = $('#lyrTo');
    const words = v => v.events.filter(e => sylNote(e) && rawSyl(e, 0)).length;
    btn.addEventListener('click', () => {
      if (!piece) { toast('Open a score first.'); return; }
      const open = set.hidden;
      set.hidden = !open; btn.setAttribute('aria-expanded', String(open));
      if (!open) return;
      const vs = piece.voices, opt = v => `<option value="${v.idx}">${esc(v.name)}${words(v) ? '' : ' (no words)'}</option>`;
      fromS.innerHTML = vs.map(opt).join(''); toS.innerHTML = vs.map(opt).join('');
      /* from: the selected voice if it has words, else the one with most; to: the selected voice, else the first without words */
      const p = startAt(), selV = p ? vs[p.vi] : null;
      const most = vs.slice().sort((a, b) => words(b) - words(a))[0];
      const src = selV && words(selV) ? selV : most;
      const dst = selV && selV !== src && !words(selV) ? selV : (vs.find(v => v !== src && !words(v)) || vs.find(v => v !== src) || src);
      fromS.value = src.idx; toS.value = dst.idx;
    });
    $('#lyrCopyGo').addEventListener('click', () => {
      if (!piece) return;
      const a = +fromS.value, b = +toS.value;
      if (a === b) { toast('Choose two different voices.'); return; }
      copyLyrics(a, b);
      const lab = (sel, v) => { const o = sel.querySelector('option[value="' + v.idx + '"]'); if (o) o.textContent = v.name + (words(v) ? '' : ' (no words)'); };
      for (const v of piece.voices) { lab(fromS, v); lab(toS, v); }
    });
  }
  $('#addLyr').addEventListener('click', () => { const p = startAt(); if (!p) { toast('Select a note first.'); return; } open(p.vi, p.ei); });
  $('#addVerse').addEventListener('click', () => {
    if (!piece) return;
    const p = startAt(); if (!p) { toast('Select a note first.'); return; }
    const v = piece.voices[p.vi];
    const n = Math.max(1, v.verses || 0);
    /* a new verse begins where the first one does in this voice, unless a note was chosen */
    let ei = p.ei;
    if (!ed.sel && !ed.range && !ed.picks) { const f = v.events.findIndex(e => sylNote(e) && e.syl && e.syl[0] && e.syl[0] !== '.'); if (f >= 0) ei = f; }
    open(p.vi, ei, n);
    if (L.inp) toast('Verse ' + (n + 1) + '. Engraving > Verse shows the others.');
  });
  /* lyrics are edited in any mode: a click on a syllable, or L on a selected note, opens its field */
  /* a click on any syllable opens it. The staff below reaches up over the line of words with its writing area,
     so look under the pointer (and before the engine's own click handlers, which would write a note there) */
  function lyricAt(e){
    for (const el of document.elementsFromPoint(e.clientX, e.clientY)) {
      if (el.matches && el.matches('#pages text.lyr')) return el;
      if (el === pagesEl) break;
    }
    for (const t of pagesEl.querySelectorAll('text.lyr')) {
      const r = t.getBoundingClientRect();
      if (e.clientX >= r.left - 2 && e.clientX <= r.right + 2 && e.clientY >= r.top - 2 && e.clientY <= r.bottom + 2) return t;
    }
    return null;
  }
  const lyrHit = e => {
    if (!piece || !e.target.closest || !e.target.closest('#pages') || e.shiftKey || e.ctrlKey || e.metaKey || e.altKey) return null;
    if (e.target.closest('g[class^="n"]')) return null;           /* a note itself stays a note */
    if (e.target.closest('.sechit')) return null;                /* a section line opens its own menu */
    const t = lyricAt(e); if (!t) return null;
    const m = /^n(\d+)-(\d+)/.exec(t.dataset.s || ''); if (!m) return null;
    const v = piece.voices[+m[1]], q = v && v.syms[+m[2]]; return q && q.src ? {vi: +m[1], ei: q.src[0]} : null;
  };
  /* the pointer is the text cursor over a syllable */
  /* (only for a mouse, and at most once a frame: looking at every syllable on each move made scrolling heavy on an iPad) */
  let ovE = null, ovRaf = 0;
  pagesEl.addEventListener('pointermove', e => {
    if (e.pointerType !== 'mouse') return;
    ovE = e; if (ovRaf) return;
    ovRaf = requestAnimationFrame(() => { ovRaf = 0; const q = ovE; ovE = null; if (!q) return; const on = !!(q.target.closest && !q.target.closest('g[class^="n"]') && lyricAt(q)); pagesEl.classList.toggle('overlyr', on); });
  }, {passive: true});
  for (const type of ['pointerdown', 'mousedown']) document.addEventListener(type, e => { if (lyrHit(e)) { e.stopImmediatePropagation(); } }, true);
  document.addEventListener('click', e => {
    const h = lyrHit(e); if (!h) return;
    e.stopImmediatePropagation(); e.preventDefault();
    open(h.vi, h.ei);
  }, true);
  /* L with one note selected (Shift+L also with only the caret); with several notes selected L stays Ligature */
  document.addEventListener('keydown', e => {
    const tg = e.target, tag = tg.tagName;
    if (!piece || tag === 'INPUT' || tag === 'SELECT' || tag === 'TEXTAREA' || tg.isContentEditable) return;
    if ((e.key !== 'l' && e.key !== 'L') || e.ctrlKey || e.metaKey || e.altKey || ed.range || ed.picks) return;
    if (!ed.sel && !(e.shiftKey && ed.on)) return;
    e.preventDefault(); e.stopImmediatePropagation();
    const p = startAt(); if (p) open(p.vi, p.ei);
  }, true);

}]);

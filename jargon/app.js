/* Samuel's Musical Lexicon. Articles and weeks live in a Cloudflare Worker (see the project's jargon/worker.js).
   Log in: a group code shows that group's weeks; the admin password lets Samuel write. */
(function () {
  const API = new URLSearchParams(location.search).get('api') || 'https://samuels-jargon.samreidn.workers.dev';
  const CODES = { grazare: 'Graz Are', grazgammaut: 'Graz Gammaut' };
  const GROUPS = Object.values(CODES);
  const $ = s => document.querySelector(s);
  const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const store = { get(k) { try { return localStorage.getItem(k); } catch (e) { return null; } }, set(k, v) { try { v == null ? localStorage.removeItem(k) : localStorage.setItem(k, v); } catch (e) {} } };

  let D = { terms: {}, weeks: {} };
  let user = null, pw = null;           /* user: null | 'Samuel' | a group name */
  let viewGroup = 'All terms';
  let markDate = new Date().toISOString().slice(0, 10), markUnplanned = false;
  let delArm = null;

  /* ---------- dates ---------- */
  const monday = iso => { const d = new Date(iso + 'T12:00:00'); d.setDate(d.getDate() - ((d.getDay() + 6) % 7)); return d.toISOString().slice(0, 10); };
  const fmt = iso => new Date(iso + 'T12:00:00').toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric' });
  const weekNo = iso => { const t = new Date(iso + 'T12:00:00'); t.setDate(t.getDate() + 3 - ((t.getDay() + 6) % 7)); const j = new Date(t.getFullYear(), 0, 4); return 1 + Math.round(((t - j) / 864e5 - 3 + ((j.getDay() + 6) % 7)) / 7); };

  /* ---------- text ---------- */
  const titleId = name => Object.keys(D.terms).find(k => D.terms[k].title.toLowerCase() === name.trim().toLowerCase());
  function rich(s) {
    return esc(s).split(/\n\s*\n/).map(p => '<p>' + p.replace(/\n/g, '<br>').replace(/\[\[([^\]]+)\]\]/g, (m, name) => {
      const k = titleId(name); return k ? `<a href="#${k}" data-go="${k}">${esc(name)}</a>` : esc(name);
    }) + '</p>').join('');
  }
  /* t.sug lists the fields that are still Claude's suggestions: grey for Samuel, hidden for everyone else */
  const isSug = (t, k) => (t.sug || []).includes(k);
  const ok = (t, k) => (user === 'Samuel' || !isSug(t, k)) ? (t[k] || '') : '';
  const short = t => (ok(t, 'short') || ok(t, 'def').replace(/\[\[([^\]]+)\]\]/g, '$1').split(/(?<=\.)\s/)[0] || ok(t, 'syn') || '').trim();
  const imgUrl = id => API + '/img/' + id;

  function toast(m) { const el = $('#jgToast'); el.textContent = m; el.hidden = false; clearTimeout(toast.t); toast.t = setTimeout(() => el.hidden = true, 2800); }

  /* ---------- server ---------- */
  /* some networks drop the first connection to the server now and then: try again a few times before giving up */
  async function net(url, opts, tries = 4) {
    for (let i = 0; ; i++) {
      try { return await fetch(url, opts); }
      catch (e) { if (i >= tries - 1) throw e; await new Promise(r => setTimeout(r, [600, 1500, 3000][i] || 3000)); }
    }
  }
  /* the last articles that loaded are kept in this browser, so they still show if the server cannot be reached (read only) */
  let offline = false;
  async function load() {
    try { const r = await net(API + '/data', { cache: 'no-store' }); if (!r.ok) throw 0; const txt = await r.text(); D = JSON.parse(txt); try { localStorage.setItem('jargon-cache', txt); } catch (e) {} offline = false; }
    catch (e) {
      let c = null; try { c = JSON.parse(localStorage.getItem('jargon-cache')); } catch (x) {}
      if (!c) { $('#jgList').innerHTML = '<p class="jg-none">The articles could not be loaded. Please try again later.</p>'; return false; }
      D = c; offline = true; setTimeout(() => toast('The server could not be reached: showing the articles saved in this browser.'), 300);
    }
    D.terms = D.terms || {}; D.weeks = D.weeks || {};
    return true;
  }
  async function save(msg) {
    if (offline) { toast('Not saved: the server could not be reached. Reload the page and try again.'); return false; }
    try {
      const r = await net(API + '/data', { method: 'POST', headers: { 'Content-Type': 'application/json', 'X-Admin': pw }, body: JSON.stringify(D) });
      if (!r.ok) throw new Error(r.status === 401 ? 'The password was not accepted.' : 'Saving failed (' + r.status + ').');
      if (msg) toast(msg);
      return true;
    } catch (e) { toast(e.message && !/fetch/i.test(e.message) ? e.message : 'Saving failed. Check your connection.'); return false; }
  }
  async function upload(file) {
    const blob = await shrink(file);
    const r = await fetch(API + '/img', { method: 'POST', headers: { 'Content-Type': blob.type, 'X-Admin': pw }, body: blob });
    if (!r.ok) throw new Error('Upload failed (' + r.status + ').');
    return (await r.json()).id;
  }
  /* photos get scaled to at most 1600 px; PNG/SVG of music stay sharp */
  function shrink(file) {
    return new Promise(res => {
      if (!/jpeg|webp/.test(file.type)) return res(file);
      const img = new Image(); img.onload = () => {
        const s = Math.min(1, 1600 / Math.max(img.width, img.height)); if (s === 1 && file.size < 600000) return res(file);
        const c = document.createElement('canvas'); c.width = Math.round(img.width * s); c.height = Math.round(img.height * s);
        c.getContext('2d').drawImage(img, 0, 0, c.width, c.height); c.toBlob(b => res(b || file), 'image/jpeg', .86);
      }; img.onerror = () => res(file); img.src = URL.createObjectURL(file);
    });
  }

  /* ---------- weeks ---------- */
  /* every article shows in every group's timeline: a new one (not yet in any week of a group) goes into the current week */
  const thisWeek = () => { const d = new Date(); return monday(d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0')); };
  function ensureAll() {
    GROUPS.forEach(g => {
      const W = D.weeks[g] = D.weeks[g] || {};
      const seen = new Set(Object.values(W).flat().map(x => x[0]));
      const miss = Object.keys(D.terms).filter(k => !seen.has(k)); if (!miss.length) return;
      const wk = thisWeek();
      W[wk] = (W[wk] || []).concat(miss.map(k => [k]));
    });
  }
  const weeksOf = g => Object.entries(D.weeks[g] || {}).filter(([, l]) => l.length).sort((a, b) => b[0].localeCompare(a[0]));
  const markedIn = (g, wk, id) => (D.weeks[g] && D.weeks[g][wk] || []).find(x => x[0] === id);
  function toggleMark(g, id) {
    const wk = monday(markDate);
    D.weeks[g] = D.weeks[g] || {}; const l = D.weeks[g][wk] = D.weeks[g][wk] || [];
    const i = l.findIndex(x => x[0] === id);
    if (i >= 0) l.splice(i, 1); else l.push(markUnplanned ? [id, 1] : [id]);
    if (!l.length) delete D.weeks[g][wk];
    return i < 0;
  }

  /* ---------- drawing ---------- */
  /* every section folds when its title is clicked */
  const sec = (label, inner, closed) => `<details class="jg-sec"${closed ? '' : ' open'}><summary><h3>${label}</h3></summary>${inner}</details>`;
  /* a ChoirBook / CantusFirmus / Canon Maker link -> just the music, drawn by the app in a hidden frame */
  const APPS = { 'choirbook.html': ['ChoirBook', 131], 'cantus-firmus.html': ['CantusFirmus', 167], 'canon-maker.html': ['Canon Maker', 115] };
  const appOf = link => { try { const u = new URL(link, location.href); let f = u.pathname.split('/').pop(); if (/(^|\.)choirbook\.org$/.test(u.hostname)) f = (f || 'choirbook').replace(/\.html$/, '') + '.html'; return APPS[f] ? { u, f, name: APPS[f][0], v: APPS[f][1] } : null; } catch (e) { return null; } };
  function exFrame(link) {
    const a = appOf(link); if (!a) return '';
    const piece = a.u.searchParams.get('piece');
    const src = 'https://choirbook.org/games/' + a.f + '?example=1&' + (piece ? 'piece=' + encodeURIComponent(piece) + '&' : '') + 'v=' + a.v + a.u.hash;
 return `<div class="jg-ex"><iframe class="jg-cb" data-link="${esc(link)}" data-src="${esc(src)}" title="${a.name}" scrolling="no" tabindex="-1" aria-hidden="true"></iframe></div>`;
  }
  /* the drawn example is kept as an SVG next to the article (t.exSvg, made from link t.exSvgFor) */
  /* EXV: how the apps draw an example; a drawing made the older way is drawn again (2: always one line, never broken into systems) */
  const EXV = 2;
  const cached = t => t.ex && t.exSvg && t.exSvgFor === t.ex && t.exV === EXV;
  const exAll = t => [t].concat(t.more || []).filter(o => o.ex);
  const exView = t => cached(t) ? `<div class="jg-ex" data-svg="${esc(t.exSvg)}"></div>` : exFrame(t.ex);
  const svgText = {};
  function fillSvgs(root) {
    root.querySelectorAll('[data-svg]:not([data-filled])').forEach(async el => {
      el.dataset.filled = 1; const id = el.dataset.svg;
      try { svgText[id] = svgText[id] || fetch(imgUrl(id)).then(r => r.ok ? r.text() : Promise.reject()); el.innerHTML = await svgText[id]; el.classList.add('jg-done');
        const sv = el.querySelector('svg');
        /* the music shrinks to the room it has (a long example stays one line, with smaller staves); never drawn bigger than it was made */
        if (sv) { const w = +sv.getAttribute('width'); if (!el.classList.contains('jg-cex') && w) sv.style.maxWidth = w + 'px'; sv.removeAttribute('width'); sv.removeAttribute('height'); const vb = sv.viewBox.baseVal; if (vb && vb.width) sv.style.aspectRatio = vb.width + ' / ' + vb.height; } }
      catch (e) { el.remove(); }
    });
  }
  /* Samuel: keep the drawing of an example once it has been made */
  async function keep(id, link, svg) {
    const T = D.terms[id]; if (user !== 'Samuel' || !T) return;
    const t = exAll(T).find(o => o.ex === link && !cached(o)); if (!t) return;
    try {
      const r = await fetch(API + '/img', { method: 'POST', headers: { 'Content-Type': 'image/svg+xml', 'X-Admin': pw }, body: svg });
      if (!r.ok) return;
      const old = t.exSvg; t.exSvg = (await r.json()).id; t.exSvgFor = link; t.exV = EXV; svgText[t.exSvg] = Promise.resolve(svg);
      if (await save()) { if (old) fetch(API + '/img/' + old, { method: 'DELETE', headers: { 'X-Admin': pw } }).catch(() => {}); refreshThumb(id); }
    } catch (e) {}
  }
  function refreshThumb(id) {
    const el = document.getElementById(id), t = D.terms[id]; if (!el || !t) return;
    const old = el.querySelector('summary .jg-cex'); if (old) old.remove();
    if (cached(t)) { el.querySelector('summary').insertAdjacentHTML('beforeend', `<span class="jg-cex" data-svg="${esc(t.exSvg)}" aria-hidden="true"></span>`); fillSvgs(el); }
  }
  /* examples without a kept drawing get drawn one by one in the background while Samuel is logged in */
  let drawing = false;
  async function drawMissing() {
    if (drawing || user !== 'Samuel') return; drawing = true;
    const todo = [];
    Object.keys(D.terms).forEach(k => exAll(D.terms[k]).forEach(o => { if (!cached(o) && exFrame(o.ex)) todo.push([k, o.ex]); }));
    const host = document.createElement('div'); host.className = 'jg-ex jg-offstage'; document.querySelector('.jg').appendChild(host);
    for (const [k, link] of todo) {
      if (user !== 'Samuel') break;
      host.innerHTML = exFrame(link); const f = host.querySelector('iframe');
      const svg = await new Promise(res => { const tm = setTimeout(() => res(null), 30000); const on = e => { if (e.source !== f.contentWindow || !e.data) return; const key = Object.keys(e.data).find(x => /Example$/.test(x)); if (!key) return; clearTimeout(tm); removeEventListener('message', on); res(e.data[key].svg); }; addEventListener('message', on); f.src = f.dataset.src; });
      if (svg) await keep(k, link, svg);
    }
    host.remove(); drawing = false;
  }
  const openIn = link => { const a = appOf(link); return `<a class="jg-btn" href="${esc(link)}" target="_blank" rel="noopener">Open in ${a ? a.name : 'ChoirBook'}</a>`; };
  function article(id) {
    const t = D.terms[id], A = user === 'Samuel';
    const see = t.see || [];
    const from = Object.keys(D.terms).filter(k => k !== id && (D.terms[k].see || []).includes(id));
    const lk = k => `<a href="#${k}" data-go="${k}">${esc(D.terms[k].title)}</a>`;
    const field = (label, key, hint) => sec(label, `<div class="jg-field${isSug(t, key) ? ' jg-sug' : ''}" contenteditable="true" data-k="${key}" ${hint ? `aria-label="${esc(hint)}"` : ''}>${esc(t[key] || '')}</div>`);
    let h = '';
    if (A) {
      h += field('Title', 'title') + field('Short description', 'short', 'Shown on the card. Empty: the first sentence of the definition.');
      h += field('Synonyms and other spellings', 'syn') + field('Definition', 'def');
      h += sec('Musical examples', `<input class="jg-in" data-k="ex" placeholder="Link from ChoirBook, CantusFirmus or Canon Maker (Copy link)" value="${esc(t.ex || '')}">${t.ex ? exView(t) + `<p class="jg-row">${openIn(t.ex)}</p>` : ''}
        ${(t.more || []).map((o, i) => `<input class="jg-in" data-k="more" data-mi="${i}" placeholder="Link for another example" value="${esc(o.ex || '')}" style="margin-top:.6rem">${o.ex ? exView(o) + `<p class="jg-row">${openIn(o.ex)}</p>` : ''}`).join('')}
        <p class="jg-row"><button class="jg-btn" data-act="addex">Add musical example</button></p>
        ${t.exImg ? `<img class="jg-img" src="${imgUrl(t.exImg)}" alt="">` : ''}
        <div class="jg-row"><button class="jg-btn" data-act="pick" data-key="exImg">${t.exImg ? 'Replace picture' : 'Add picture'}</button>${t.exImg ? '<button class="jg-btn danger" data-act="unimg" data-key="exImg">Remove picture</button>' : ''}</div>`);
      h += sec('Historical origin of the terminus', `<div class="jg-field${isSug(t, 'origin') ? ' jg-sug' : ''}" contenteditable="true" data-k="origin">${esc(t.origin || '')}</div>
        <input class="jg-in" data-k="originLink" placeholder="Link to the source" value="${esc(t.originLink || '')}" style="margin-top:.5rem">`);
      h += sec('Card picture', `${t.img ? `<img class="jg-img" src="${imgUrl(t.img)}" alt="" style="max-width:12rem">` : ''}
        <div class="jg-row"><button class="jg-btn" data-act="pick" data-key="img">${t.img ? 'Replace picture' : 'Add picture'}</button>${t.img ? '<button class="jg-btn danger" data-act="unimg" data-key="img">Remove picture</button>' : ''}</div>`);
      h += sec('See also', `<div class="jg-row">${see.filter(k => D.terms[k]).map(k => `<span class="jg-chip">${lk(k)}<button class="x" data-unlink="${k}" aria-label="Remove link">×</button></span>`).join('')}
        <input class="jg-in jg-addlink" list="jgTerms" placeholder="Link to another term" style="width:auto;flex:1;min-width:10rem"></div>`);
      if (from.length) h += sec('Linked from', `<p>${from.map(lk).join(', ')}</p>`);
      { const all = GROUPS.map(g => { const w = Object.keys(D.weeks[g] || {}).filter(wk => markedIn(g, wk, id)).sort(); return w.length ? `${esc(g)}: ${w.map(wk => `<button class="jg-link" data-wkgo="${wk}">${esc(fmt(wk))}</button>`).join(', ')}` : ''; }).filter(Boolean);
        h += sec('Taught', `<div class="jg-row"><button class="jg-btn" data-wkstep="-7" aria-label="Week before">‹</button><span>Week of</span><input type="date" class="jg-wk" value="${monday(markDate)}" aria-label="Week"><button class="jg-btn" data-wkstep="7" aria-label="Week after">›</button></div>
          <div class="jg-row">${GROUPS.map(g => `<button class="jg-chip${markedIn(g, monday(markDate), id) ? ' on' : ''}" data-mark="${esc(g)}">${esc(g)}</button>`).join('')}</div>
          ${all.length ? `<p class="jg-soft" style="font-size:1rem;margin-top:.4rem">${all.join('<br>')}</p>` : ''}`); }
      h += sec('Comments<span class="jg-ccount"></span>', `<div class="jg-comments jg-noprint" data-term="${id}"></div>`, true);
      h += `<div class="jg-tools"><button class="jg-btn" data-act="board">${onBoard(id) ? 'In the print queue' : 'Print'}</button><button class="jg-btn danger" data-act="del">${delArm === id ? 'Click again to delete' : 'Delete article'}</button></div>`;
      return `<div class="jg-art">${h}</div>`;
    }
    if (ok(t, 'syn')) h += sec('Synonyms and other spellings', rich(t.syn));
    if (ok(t, 'def')) h += sec('Definition', rich(t.def));
    if (t.exImg || exAll(t).length) h += sec(exAll(t).length > 1 ? 'Musical examples' : 'Musical example', `${exAll(t).map(o => exView(o) + `<p class="jg-noprint">${openIn(o.ex)}</p>`).join('')}${t.exImg ? `<img class="jg-img" src="${imgUrl(t.exImg)}" alt="Musical example: ${esc(t.title)}">` : ''}`);
    if (ok(t, 'origin') || t.originLink) h += sec('Historical origin of the terminus', `${rich(ok(t, 'origin'))}${t.originLink ? `<p><a href="${esc(t.originLink)}" target="_blank" rel="noopener">${esc(t.originLink)}</a></p>` : ''}`);
    const links = see.filter(k => D.terms[k]).concat(from.filter(k => !see.includes(k)));
    if (links.length) h += sec('See also', `<p>${links.map(lk).join(', ')}</p>`);
    h += sec('Comments<span class="jg-ccount"></span>', `<div class="jg-comments jg-noprint" data-term="${id}"></div>`, true);
    h += `<div class="jg-tools"><button class="jg-btn" data-act="board">${onBoard(id) ? 'In the print queue' : 'Print'}</button></div>`;
    return `<div class="jg-art">${h}</div>`;
  }

  function card(id, unplanned) {
    const t = D.terms[id]; if (!t) return '';
    const d = short(t);
    return `<details class="jg-card" id="${id}" data-id="${id}"><summary>${t.img ? `<img class="jg-thumb" src="${imgUrl(t.img)}" alt="">` : ''}<span class="jg-t"><h2>${esc(t.title)}</h2>${d ? `<p class="jg-d">${esc(d)}</p>` : ''}</span>${unplanned && user === 'Samuel' ? '<span class="jg-tag">unplanned</span>' : ''}<span class="jg-chev" aria-hidden="true">›</span>${cached(t) ? `<span class="jg-cex" data-svg="${esc(t.exSvg)}" aria-hidden="true"></span>` : ''}</summary></details>`;
  }
  const alpha = ids => ids.sort((a, b) => D.terms[a].title.localeCompare(D.terms[b].title));

  function render() {
    const A = user === 'Samuel';
    $('#jgWho').innerHTML = user ? `${esc(user)} <button class="jg-btn" id="jgOut">Log out</button>` : `<button class="jg-btn" id="jgIn">Log in</button>`;
    $('#jgAdmin').hidden = !A;
    if (A) {
      $('#jgAdmin').innerHTML = `<form class="jg-form" id="jgNew"><input id="jgNewTitle" type="text" placeholder="Title of a new article" aria-label="Title of a new article" autocomplete="off"><button class="jg-btn solid">New article</button></form>
        <span>Timeline: ${['All terms'].concat(GROUPS).map(g => `<button class="jg-chip${g === viewGroup ? ' on' : ''}" data-view="${esc(g)}">${esc(g)}</button>`).join(' ')}</span>
        <label>Marking week <input type="date" id="jgDate" value="${markDate}"></label>
        <label><input type="checkbox" id="jgUnpl" ${markUnplanned ? 'checked' : ''}> unplanned</label>`;
    }
    ensureAll();
    const open = [...document.querySelectorAll('.jg-card[open]')].map(c => c.id);
    const q = $('#jgQ').value.trim().toLowerCase();
    let html = '';
    if (q) {
      const hits = alpha(Object.keys(D.terms).filter(k => { const t = D.terms[k]; return [t.title, t.syn, t.short, t.def, t.origin].join(' ').toLowerCase().includes(q); }));
      html = hits.length ? `<div class="jg-cards">${hits.map(k => card(k)).join('')}</div>` : `<p class="jg-none">No term matches “${esc(q)}”.</p>`;
    } else {
      const g = A ? viewGroup : user;
      if (g && GROUPS.includes(g)) {
        const w = weeksOf(g);
        html = w.length ? w.map(([wk, l]) => `<section class="jg-week"><div class="jg-date">${esc(fmt(wk))}<small>Week ${weekNo(wk)}</small></div><div class="jg-cards">${l.map(([k, u]) => card(k, u)).join('')}</div></section>`).join('')
          : `<p class="jg-none">No weeks yet.</p>`;
      } else html = `<div class="jg-cards">${alpha(Object.keys(D.terms)).map(k => card(k)).join('')}</div>`;
    }
    $('#jgList').innerHTML = html + `<datalist id="jgTerms">${Object.values(D.terms).map(t => `<option value="${esc(t.title)}">`).join('')}</datalist>`;
    open.forEach(k => openCard(k, false));
    fillSvgs(document); drawMissing(); drawRequests(); drawBoard();
  }
  function openCard(id, scroll) {
    const el = document.getElementById(id); if (!el || !el.classList.contains('jg-card')) return false;
    el.open = true; if (!el.querySelector('.jg-art')) el.insertAdjacentHTML('beforeend', article(id));
    startFrames(el);
    if (scroll) el.scrollIntoView({ behavior: 'smooth', block: 'start' });
    return true;
  }
  function redrawCard(id) { const el = document.getElementById(id); if (!el) return; const a = el.querySelector('.jg-art'); if (a) a.outerHTML = article(id); startFrames(el); }
  /* frames load once their card is open; each sends back its music as one SVG, which takes the frame's place */
  /* ---------- comments ---------- */
  const when = iso => new Date(iso).toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric' });
  const para = s => esc(s).replace(/\n/g, '<br>');
  async function loadComments(box) {
    const id = box.dataset.term; let list = [];
    try { const r = await fetch(API + '/comments/' + id, { cache: 'no-store' }); if (r.ok) list = await r.json(); } catch (e) {}
    drawComments(box, list);
  }
  function drawComments(box, list) {
    const A = user === 'Samuel';
    const n = box.closest('.jg-sec') && box.closest('.jg-sec').querySelector('.jg-ccount'); if (n) n.textContent = list.length ? ` (${list.length})` : '';
    box.innerHTML = list.map(c => `<div class="jg-com" data-cid="${esc(c.id)}">
        <div class="jg-com-h"><b>${esc(c.name || 'Anonymous')}</b> <span>${esc(when(c.at))}</span>${A ? ` <button class="jg-link" data-cdel="${esc(c.id)}">Delete</button>` : ''}</div>
        <p>${para(c.text)}</p>
        ${(c.replies || []).map(r => `<div class="jg-com jg-reply"><div class="jg-com-h"><b>Samuel</b> <span>${esc(when(r.at))}</span>${A ? ` <button class="jg-link" data-cdel="${esc(c.id)}" data-rat="${esc(r.at)}">Delete</button>` : ''}</div><p>${para(r.text)}</p></div>`).join('')}
        ${A ? `<form class="jg-cform jg-replyform" data-reply="${esc(c.id)}"><textarea rows="2" placeholder="Reply" aria-label="Reply" required></textarea><button class="jg-btn">Reply</button></form>` : ''}
      </div>`).join('') + (A ? '' : `<form class="jg-cform jg-newcom"><input type="text" placeholder="Name (optional)" aria-label="Name (optional)" maxlength="60"><textarea rows="3" placeholder="Comment" aria-label="Comment" required maxlength="4000"></textarea><input class="jg-hp" name="website" tabindex="-1" autocomplete="off" aria-hidden="true"><button class="jg-btn solid">Send</button></form>`);
  }
  document.addEventListener('submit', async e => {
    const f = e.target; if (!f.classList.contains('jg-cform') || f.classList.contains('jg-reqform')) return;
    e.preventDefault();
    const box = f.closest('.jg-comments'), term = box.dataset.term, text = f.querySelector('textarea').value.trim(); if (!text) return;
    const btn = f.querySelector('button'); btn.disabled = true;
    try {
      let r;
      if (f.dataset.reply) r = await fetch(API + '/comments/' + term, { method: 'POST', headers: { 'Content-Type': 'application/json', 'X-Admin': pw }, body: JSON.stringify({ reply: f.dataset.reply, text }) });
      else r = await fetch(API + '/comments/' + term, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ name: f.querySelector('input[type=text]').value, text, website: f.querySelector('.jg-hp').value }) });
      if (r.status === 429) { toast('Please wait a minute before writing another comment.'); btn.disabled = false; return; }
      if (!r.ok) throw 0;
      toast(f.dataset.reply ? 'Reply posted.' : 'Comment posted.'); loadComments(box);
    } catch (x) { toast('Sending failed. Please try again.'); btn.disabled = false; }
  });
  document.addEventListener('click', async e => {
    const b = e.target.closest('[data-cdel]'); if (!b || user !== 'Samuel') return;
    if (b.dataset.arm !== '1') { b.dataset.arm = '1'; b.textContent = 'Click again to delete'; return; }
    const box = b.closest('.jg-comments');
    const r = await fetch(API + '/comments/' + box.dataset.term, { method: 'POST', headers: { 'Content-Type': 'application/json', 'X-Admin': pw }, body: JSON.stringify({ delete: b.dataset.cdel, replyAt: b.dataset.rat || undefined }) }).catch(() => null);
    if (r && r.ok) { drawComments(box, await r.json()); toast('Deleted.'); } else toast('Deleting failed.');
  });
  function startFrames(el) { fillSvgs(el); el.querySelectorAll('.jg-comments:not([data-loaded])').forEach(b => { b.dataset.loaded = 1; loadComments(b); }); el.querySelectorAll('iframe.jg-cb[data-src]').forEach(f => { f.src = f.dataset.src; f.removeAttribute('data-src'); }); }
  window.addEventListener('message', e => {
    const f = [...document.querySelectorAll('iframe.jg-cb')].find(x => x.contentWindow === e.source);
    if (!f || !e.data) return;
    const key = Object.keys(e.data).find(k => /Example$/.test(k)); if (!key) return;
    const box = f.parentNode; if (box.classList.contains('jg-offstage')) return;
    const card = box.closest('.jg-card'), link = f.dataset.link;
    box.innerHTML = e.data[key].svg; box.classList.add('jg-done');
    if (card && link) keep(card.dataset.id, link, e.data[key].svg);
  });

  /* show a term from a link: if it is not in the current view, search for it */
  function go(id) {
    if (!D.terms[id]) return;
    if (!openCard(id, true)) { $('#jgQ').value = D.terms[id].title; render(); openCard(id, true); }
    try { history.replaceState(null, '', '#' + id); } catch (e) {}
  }

  /* a field saves by itself when you leave it, if it changed; the card's title and description follow */
  document.addEventListener('focusout', e => {
    const f = e.target; if (user !== 'Samuel' || !f.dataset || !f.dataset.k) return;
    const card = f.closest('.jg-card'); if (!card) return;
    const id = card.dataset.id, t = D.terms[id]; if (!t) return;
    const before = JSON.stringify(t);
    collect(id);
    if (!t.title) { t.title = JSON.parse(before).title; f.innerText = t.title; }
    if (JSON.stringify(t) === before) return;
    const sum = card.querySelector('summary .jg-t');
    if (sum) { const d = short(t); sum.innerHTML = `<h2>${esc(t.title)}</h2>${d ? `<p class="jg-d">${esc(d)}</p>` : ''}`; }
    if (f.dataset.k === 'ex' || f.dataset.k === 'more') redrawCard(id);
    save('Saved.');
  });
  /* a suggestion becomes Samuel's own once he changes it or presses Enter in it */
  function approve(f) {
    const card = f.closest('.jg-card'), t = card && D.terms[card.dataset.id]; if (!t || !f.classList.contains('jg-sug')) return false;
    f.classList.remove('jg-sug'); t.sug = (t.sug || []).filter(k => k !== f.dataset.k); if (!t.sug.length) delete t.sug;
    return true;
  }
  document.addEventListener('input', e => { if (e.target.dataset && e.target.dataset.k) approve(e.target); });
  document.addEventListener('keydown', e => {
    const f = e.target; if (e.key !== 'Enter' || !f.classList || !f.classList.contains('jg-sug')) return;
    e.preventDefault(); approve(f); save('Approved.');
  });
  function collect(id) {
    const t = D.terms[id], el = document.getElementById(id);
    const more = [...el.querySelectorAll('[data-k="more"]')];
    if (more.length) t.more = more.map(f => { const o = (t.more || [])[+f.dataset.mi] || {}; const v = f.value.trim(); return v === o.ex ? o : { ex: v }; }).filter(o => o.ex);
    if (t.more && !t.more.length) delete t.more;
    el.querySelectorAll('[data-k]:not([data-k="more"])').forEach(f => { const v = (f.tagName === 'INPUT' ? f.value : f.innerText).replace(/ /g, ' ').trim(); if (v) t[f.dataset.k] = v; else if (f.dataset.k !== 'title') { delete t[f.dataset.k]; if (t.sug) { t.sug = t.sug.filter(k => k !== f.dataset.k); if (!t.sug.length) delete t.sug; } } });
  }

  /* ---------- requested terms ---------- */
  let REQ = [];
  async function loadRequests() { try { const r = await fetch(API + '/requests', { cache: 'no-store' }); if (r.ok) REQ = await r.json(); } catch (e) {} drawRequests(); }
  function drawRequests() {
    const A = user === 'Samuel', el = $('#jgReq'); if (!el) return;
    el.innerHTML = `<h2 class="jg-req-h">Requested terms</h2>
      ${REQ.length ? `<ul class="jg-req-list">${REQ.map(r => `<li><b>${esc(r.title || r.syn || '…')}</b>${r.title && r.syn ? ` <span class="jg-soft">(${esc(r.syn)})</span>` : ''}${r.desc ? `<p>${para(r.desc)}</p>` : ''}${A ? `<span class="jg-row"><button class="jg-link" data-rmake="${esc(r.id)}">Write this article</button><button class="jg-link" data-rdel="${esc(r.id)}">Delete</button></span>` : ''}</li>`).join('')}</ul>` : ''}
      ${A ? '' : `<form class="jg-cform jg-reqform"><input type="text" name="title" placeholder="Term" aria-label="Term" maxlength="120"><input type="text" name="syn" placeholder="Synonyms or other spellings" aria-label="Synonyms or other spellings" maxlength="300"><textarea name="desc" rows="2" placeholder="Description" aria-label="Description" maxlength="2000"></textarea><input class="jg-hp" name="website" tabindex="-1" autocomplete="off" aria-hidden="true"><button class="jg-btn solid">Request</button></form>`}`;
  }
  document.addEventListener('submit', async e => {
    const f = e.target; if (!f.classList.contains('jg-reqform')) return;
    e.preventDefault();
    const v = n => f.elements[n].value.trim(), body = { title: v('title'), syn: v('syn'), desc: v('desc'), website: f.elements.website.value };
    if (!body.title && !body.syn && !body.desc) { toast('Write a term, a synonym or a description.'); return; }
    try {
      const r = await fetch(API + '/requests', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) });
      if (r.status === 429) { toast('Please wait a minute before sending another request.'); return; }
      if (!r.ok) throw 0; toast('Request sent.'); loadRequests();
    } catch (x) { toast('Sending failed. Please try again.'); }
  });
  document.addEventListener('click', async e => {
    const b = e.target.closest('[data-rdel],[data-rmake]'); if (!b || user !== 'Samuel') return;
    const id = b.dataset.rdel || b.dataset.rmake, r = REQ.find(x => x.id === id); if (!r) return;
    if (b.dataset.rmake) {
      const title = r.title || r.syn.split(/[,;]/)[0].trim() || 'New term';
      let k = title.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 60) || 'term';
      if (!titleId(title)) { while (D.terms[k]) k += '-2'; D.terms[k] = { title }; if (r.syn) D.terms[k].syn = r.syn; if (r.desc) D.terms[k].short = r.desc; if (!(await save(`${title} created.`))) return; }
      else k = titleId(title);
    } else if (b.dataset.arm !== '1') { b.dataset.arm = '1'; b.textContent = 'Click again to delete'; return; }
    const res = await fetch(API + '/requests', { method: 'POST', headers: { 'Content-Type': 'application/json', 'X-Admin': pw }, body: JSON.stringify({ delete: id }) }).catch(() => null);
    if (res && res.ok) REQ = await res.json();
    drawRequests();
    if (b.dataset.rmake) { render(); go(titleId(r.title || r.syn.split(/[,;]/)[0].trim() || 'New term')); }
  });

  /* ---------- the board: cards to print together ---------- */
  let BOARD = []; try { BOARD = JSON.parse(store.get('jargon-board') || '[]'); } catch (e) {}
  const onBoard = id => BOARD.includes(id);
  function boardToggle(id) { BOARD = onBoard(id) ? BOARD.filter(k => k !== id) : BOARD.concat(id); store.set('jargon-board', JSON.stringify(BOARD)); drawBoard(true); }
  function drawBoard(flash) {
    BOARD = BOARD.filter(k => D.terms[k]);
    const el = $('#jgBoard'); el.hidden = !BOARD.length;
    const open = el.classList.contains('open');
    el.innerHTML = `<button class="jg-board-tab" data-bact="toggle" aria-expanded="${open}">Print queue <span>${BOARD.length}</span></button>
      <div class="jg-board-body">${BOARD.map(k => `<div class="jg-board-item"><a href="#${k}" data-go="${k}">${esc(D.terms[k].title)}</a><span><button class="jg-btn jg-mini" data-bone="${k}">Print</button><button class="x" data-bdel="${k}" aria-label="Take out of the print queue">×</button></span></div>`).join('')}
      <div class="jg-row"><button class="jg-btn solid" data-bact="print">Print all in one</button><button class="jg-btn" data-bact="clear">Clear</button></div></div>`;
    if (flash) { el.classList.remove('flash'); void el.offsetWidth; el.classList.add('flash'); }
  }
  /* one clean sheet per card: title, synonyms, definition, example, origin and source; nothing to click */
  function sheet(id) {
    const t = D.terms[id], h = [], mine = (t, k) => isSug(t, k) ? '' : (t[k] || '');
    h.push(`<h2>${esc(t.title)}</h2>`);
    if (mine(t, 'syn')) h.push(`<p class="ps-syn">${esc(t.syn)}</p>`);
    if (mine(t, 'def')) h.push(`<h3>Definition</h3>${rich(t.def).replace(/<a [^>]*>|<\/a>/g, '')}`);
    const exs = exAll(t).filter(cached);
    if (exs.length) h.push(`<h3>Musical example${exs.length > 1 ? 's' : ''}</h3>${exs.map(o => `<div class="ps-ex" data-svg="${esc(o.exSvg)}"></div>`).join('')}`);
    if (t.exImg) h.push(`<img class="ps-img" src="${imgUrl(t.exImg)}" alt="">`);
    if (mine(t, 'origin') || t.originLink) h.push(`<h3>Historical origin of the terminus</h3>${rich(mine(t, 'origin')).replace(/<a [^>]*>|<\/a>/g, '')}${t.originLink ? `<p class="ps-link">${esc(t.originLink)}</p>` : ''}`);
    return `<article class="ps-card">${h.join('')}</article>`;
  }
  async function printBoard(only) {
    const list = only ? [only] : BOARD;
    const el = $('#jgPrint'); el.innerHTML = list.map(sheet).join('');
    fillSvgs(el);
    const waitImgs = [...el.querySelectorAll('img')].map(i => i.complete ? 0 : new Promise(r => { i.onload = i.onerror = r; }));
    const t0 = Date.now(); while (el.querySelector('[data-svg]:not(.jg-done)') && Date.now() - t0 < 8000) await new Promise(r => setTimeout(r, 100));
    await Promise.all(waitImgs);
    el.querySelectorAll('.ps-ex svg').forEach(sv => { sv.removeAttribute('height'); });
    const old = document.title; document.title = list.length === 1 ? D.terms[list[0]].title : "Samuel's Musical Lexicon";
    document.body.classList.add('jg-printing'); window.print();
    document.body.classList.remove('jg-printing'); document.title = old;
  }
  document.addEventListener('click', e => {
    const b = e.target.closest('[data-bact],[data-bdel],[data-bone]'); if (!b) return;
    if (b.dataset.bone) { printBoard(b.dataset.bone); return; }
    const el = $('#jgBoard');
    if (b.dataset.bdel) { boardToggle(b.dataset.bdel); document.querySelectorAll(`#${b.dataset.bdel} [data-act=board]`).forEach(x => x.textContent = 'Print'); return; }
    if (b.dataset.bact === 'toggle') { el.classList.toggle('open'); drawBoard(); }
    if (b.dataset.bact === 'clear') { BOARD = []; store.set('jargon-board', '[]'); el.classList.remove('open'); drawBoard(); document.querySelectorAll('[data-act=board]').forEach(x => x.textContent = 'Print'); }
    if (b.dataset.bact === 'print') printBoard();
  });

  /* the week Samuel marks terms in: the same for the whole page; the open card redraws in place */
  function setWeek(iso, card) {
    if (!iso) return; markDate = iso;
    const d = $('#jgDate'); if (d) d.value = markDate;
    document.querySelectorAll('.jg-card[open]').forEach(c => redrawCard(c.dataset.id));
    const el = card && document.getElementById(card.dataset.id); const w = el && el.querySelector('.jg-wk'); if (w) w.focus();
  }
  document.addEventListener('click', e => {
    const b = e.target.closest('[data-wkstep],[data-wkgo]'); if (!b || user !== 'Samuel') return;
    const card = b.closest('.jg-card');
    if (b.dataset.wkgo) return setWeek(b.dataset.wkgo, card);
    const d = new Date(monday(markDate) + 'T12:00:00'); d.setDate(d.getDate() + +b.dataset.wkstep); setWeek(d.toISOString().slice(0, 10), card);
  });
  /* ---------- events ---------- */
  document.addEventListener('toggle', e => { const c = e.target; if (c.classList && c.classList.contains('jg-card') && c.open) openCard(c.id, false); }, true);
  document.addEventListener('click', async e => {
    const b = e.target.closest('button, a[data-go]'); if (!b || !b.closest('.jg')) return;
    if (b.dataset.go) { e.preventDefault(); go(b.dataset.go); return; }
    if (b.id === 'jgIn') { const f = $('#jgLogin'); f.hidden = !f.hidden; if (!f.hidden) $('#jgCode').focus(); return; }
    if (b.id === 'jgOut') { user = pw = null; store.set('jargon-user', null); store.set('jargon-pw', null); render(); return; }
    if (b.dataset.view) { viewGroup = b.dataset.view; render(); return; }
    const card = b.closest('.jg-card'), id = card && card.dataset.id;
    if (!id) return;
    const act = b.dataset.act;
    if (act === 'board') { boardToggle(id); b.textContent = onBoard(id) ? 'In the print queue' : 'Print'; return; }
    if (user !== 'Samuel') return;
    if (act === 'addex') { collect(id); const t = D.terms[id]; t.more = (t.more || []).concat({ ex: '' }); redrawCard(id); const ins = document.querySelectorAll(`#${id} [data-k="more"]`); if (ins.length) ins[ins.length - 1].focus(); return; }
    if (b.dataset.unlink) { collect(id); const t = D.terms[id]; t.see = (t.see || []).filter(k => k !== b.dataset.unlink); redrawCard(id); save('Link removed.'); return; }
    if (b.dataset.mark) { const on = toggleMark(b.dataset.mark, id); b.classList.toggle('on', on); redrawCard(id); if (await save(on ? `Marked for ${b.dataset.mark}.` : `Removed from ${b.dataset.mark}.`)) { if (viewGroup === b.dataset.mark && !$('#jgQ').value) render(); } return; }
    if (act === 'del') {
      if (delArm !== id) { delArm = id; redrawCard(id); return; }
      delete D.terms[id]; Object.values(D.terms).forEach(t => t.see && (t.see = t.see.filter(k => k !== id)));
      Object.values(D.weeks).forEach(W => Object.keys(W).forEach(wk => { W[wk] = W[wk].filter(x => x[0] !== id); if (!W[wk].length) delete W[wk]; }));
      delArm = null; if (await save('Deleted.')) render(); return;
    }
    if (act === 'pick') { collect(id); const f = $('#jgFile'); f.dataset.id = id; f.dataset.key = b.dataset.key; f.value = ''; f.click(); return; }
    if (act === 'unimg') { collect(id); const k = b.dataset.key, old = D.terms[id][k]; delete D.terms[id][k]; if (await save('Picture removed.')) { fetch(API + '/img/' + old, { method: 'DELETE', headers: { 'X-Admin': pw } }).catch(() => {}); render(); } return; }
  });
  $('#jgFile').addEventListener('change', async e => {
    const f = e.target.files[0], { id, key } = e.target.dataset; if (!f || !D.terms[id]) return;
    toast('Uploading…');
    try { const old = D.terms[id][key]; D.terms[id][key] = await upload(f); if (await save('Picture added.')) { if (old) fetch(API + '/img/' + old, { method: 'DELETE', headers: { 'X-Admin': pw } }).catch(() => {}); render(); } }
    catch (err) { toast(err.message || 'Upload failed.'); }
  });
  document.addEventListener('change', e => {
    if (e.target.id === 'jgDate') { markDate = e.target.value || markDate; render(); return; }
    if (e.target.classList.contains('jg-wk')) { setWeek(e.target.value, e.target.closest('.jg-card')); return; }
    if (e.target.id === 'jgUnpl') { markUnplanned = e.target.checked; return; }
    if (e.target.classList.contains('jg-addlink')) {
      const id = e.target.closest('.jg-card').dataset.id, k = titleId(e.target.value);
      if (!k || k === id) { toast('Pick a term from the list.'); return; }
      collect(id); const t = D.terms[id]; t.see = t.see || []; if (!t.see.includes(k)) t.see.push(k);
      redrawCard(id); save(`Linked to ${D.terms[k].title}.`);
    }
  });
  document.addEventListener('submit', async e => {
    if (e.target.id === 'jgNew') {
      e.preventDefault();
      const title = $('#jgNewTitle').value.trim(); if (!title) return;
      if (titleId(title)) { go(titleId(title)); return; }
      let id = title.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 60) || 'term';
      while (D.terms[id]) id += '-2';
      D.terms[id] = { title };
      ensureAll();   /* into the current week of every group */
      if (await save(`${title} created.`)) { $('#jgQ').value = ''; render(); go(id); }
    }
    if (e.target.id === 'jgLogin') {
      e.preventDefault();
      const v = $('#jgCode').value.trim(), g = CODES[v.toLowerCase().replace(/\s+/g, '')], err = $('#jgErr');
      if (g) user = g;
      else {
        let ok = false;
        try { ok = (await fetch(API + '/check', { method: 'POST', headers: { 'X-Admin': v } })).ok; } catch (x) {}
        if (!ok) { err.textContent = 'That name is not on the list.'; err.hidden = false; return; }
        user = 'Samuel'; pw = v; store.set('jargon-pw', v);
      }
      err.hidden = true; $('#jgCode').value = ''; $('#jgLogin').hidden = true; store.set('jargon-user', user);
      render();
    }
  });
  $('#jgQ').addEventListener('input', render);
  window.addEventListener('hashchange', () => { const k = location.hash.slice(1); if (D.terms[k]) go(k); });

  (async function start() {
    const u = store.get('jargon-user');
    if (GROUPS.includes(u)) user = u;
    else if (u === 'Samuel' && store.get('jargon-pw')) { user = 'Samuel'; pw = store.get('jargon-pw'); }
    if (await load()) { loadRequests(); render(); const k = location.hash.slice(1); if (D.terms[k]) go(k); }
  })();
})();

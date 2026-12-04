/* Note input: the editing tools shared by the CantusFirmus and ChoirBook apps.
   Both apps load this one file, so they have the same buttons, the same keys and the same behaviour.
   Each app hands over an adapter A with:
     A.edit()                  true while note input is on (the pen)
     A.state()                 {selected, dur, rest, target: {r, a, p} | null, canUndo, canRedo, hasNotes, durs: [value keys]}
                               target is the note the arrows, accidentals and dot act on: the selected note, or else the
                               note just entered (left of the cursor). a is '' | 'b' | 'n' | '#'
     A.setDur(k) A.setRestMode(on) A.toggleAcc(a) A.toggleDot() A.stepPitch(d) A.moveSel(dir) A.deleteTarget()
     A.typeNote('C') A.typeRest() A.undo() A.redo() A.deselect() A.togglePlay() A.scaleAll(dir) A.shiftOctave(dir)
     A.mutate(fn)              one undoable change
     A.pitched()               the notes that transpose (not rests), each {s, alter}; A.setPitch(h, s, alter)
                               (alter null: no sharp or flat of its own, the signature applies)
     A.toggleEdit()            (optional) N turns note input on and off; the natural then moves to the 0 key
     A.hasSel()                (optional) true when a note, a rest or a range is selected: the keys for accidentals, dot and
                               note values then work outside note input too
     A.range                   [lowest step, highest step]
     A.toast(msg)
*/
(function(){
'use strict';
const DKEYS = ['Mx', 'L', 'B', 'S', 'M', 'Sm', 'F', 'Sf'];
const DNAME = {Mx: 'Maxima', L: 'Longa', B: 'Brevis', S: 'Semibrevis', M: 'Minima', Sm: 'Semiminima', F: 'Fusa', Sf: 'Semifusa'};
/* the values an app offers: the semifusa only where the app draws it (A.semifusa) */
const dkeys = A => A && A.semifusa ? DKEYS : DKEYS.slice(0, 7);
const ACC = {
  'b': {g: 'fl', name: 'Flat',    key: '-'},
  'n': {g: 'na', name: 'Natural', key: 'N'},
  '#': {g: 'sh', name: 'Sharp',   key: '='}
};
const SEMI = [0, 2, 4, 5, 7, 9, 11];
const mod7 = s => ((s % 7) + 7) % 7;
const $ = s => document.querySelector(s);
const CHEV = '<svg class="chev" viewBox="0 0 12 12" aria-hidden="true"><path d="M2 4.2 6 8.4 10 4.2 8.9 3.1 6 6.1 3.1 3.1Z"/></svg>';
const setPressed = (el, on) => el.setAttribute('aria-pressed', on ? 'true' : 'false');

/* o.what: 'melody' | 'voice'; o.whole: 'the whole cantus firmus' | 'the whole voice'; o.extra: the app's own buttons at the end */
function markup(o){
  return `
      <div class="podg">
        <button class="ib" id="undo" aria-label="Undo" title="Undo (Ctrl+Z)"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9 7 4 12l5 5V13.2c4.6-.4 7.4.6 9.6 4.3-.5-5.2-3.6-8.6-9.6-9.2Z"/></svg></button>
        <button class="ib" id="redo" aria-label="Redo" title="Redo (Ctrl+Shift+Z)"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="m15 7 5 5-5 5v-3.8c-4.6-.4-7.4.6-9.6 4.3.5-5.2 3.6-8.6 9.6-9.2Z"/></svg></button>
        <button class="ib" id="del" aria-label="Delete selected note" title="Delete the selected note (Delete)"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M8.5 4h7l.8 1.5H20V7.5H4V5.5h3.7ZM6 9h12l-.9 11H6.9Z"/></svg></button>
      </div>
      <div class="podg" id="navPod">
        <button class="ib" id="selPrev" aria-label="Select the previous note" title="Select the previous note (Left arrow)"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M15.4 4.6 8 12l7.4 7.4 1.6-1.6L11.2 12 17 6.2Z"/></svg></button>
        <button class="ib" id="stepUp" aria-label="Move the selected note up a step" title="Move the selected note up a step (Up arrow)"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4.6 15.4 12 8l7.4 7.4-1.6 1.6L12 11.2 6.2 17Z"/></svg></button>
        <button class="ib" id="stepDown" aria-label="Move the selected note down a step" title="Move the selected note down a step (Down arrow)"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4.6 8.6 12 16l7.4-7.4L17.8 7 12 12.8 6.2 7Z"/></svg></button>
        <button class="ib" id="selNext" aria-label="Select the next note" title="Select the next note (Right arrow)"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M8.6 4.6 16 12l-7.4 7.4L7 17.8 12.8 12 7 6.2Z"/></svg></button>
      </div>
      <div class="podg">
      <div class="pop" id="popDur">
        <span class="sr" id="durLabel">Note value</span>
        <button class="tb popbtn" id="durSum" aria-haspopup="true" aria-label="Note value"></button>
        <div class="popbody"><div class="btns" id="durBtns" role="group" aria-labelledby="durLabel"></div></div>
      </div>
      <button class="ib" id="restBtn" aria-pressed="false" aria-label="Enter rests" title="Enter rests (0)"></button>
      </div>
      <div class="podg"><div class="btns" id="accBtns" role="group" aria-label="Accidental"></div></div>
      <div class="podg"><div class="pop" id="popXform">
        <button class="tb popbtn" id="xfSum" aria-haspopup="true">Transform${CHEV}</button>
        <div class="popbody">
          <div class="btns col">
            <button class="tb" id="xfWho" data-keep aria-expanded="false" aria-controls="xfList" title="Which voices the changes below act on" hidden>All voices${CHEV}</button>
            <div id="xfList" class="advt xflist" role="group" aria-label="Voices to transform" hidden></div>
            <div class="xfrow"><button class="tb xfgrp" data-keep aria-haspopup="true" aria-expanded="false">Octave${SUBCHEV}</button><div class="xfsub" role="group" aria-label="Octave">
              <button class="tb" id="octup" title="Move ${o.whole} up an octave">Octave up</button>
              <button class="tb" id="octdn" title="Move ${o.whole} down an octave">Octave down</button></div></div>
            <div class="xfrow"><button class="tb xfgrp" data-keep aria-haspopup="true" aria-expanded="false">Fifth${SUBCHEV}</button><div class="xfsub" role="group" aria-label="Fifth">
              <button class="tb" id="fifup" title="Move ${o.whole} up a perfect fifth, with every interval kept exactly">Fifth up</button>
              <button class="tb" id="fifdn" title="Move ${o.whole} down a perfect fifth, with every interval kept exactly">Fifth down</button></div></div>
            <div class="xfrow"><button class="tb xfgrp" data-keep aria-haspopup="true" aria-expanded="false">Fourth${SUBCHEV}</button><div class="xfsub" role="group" aria-label="Fourth">
              <button class="tb" id="fouup" title="Move ${o.whole} up a perfect fourth, with every interval kept exactly">Fourth up</button>
              <button class="tb" id="foudn" title="Move ${o.whole} down a perfect fourth, with every interval kept exactly">Fourth down</button></div></div>
            <div class="xfrow"><button class="tb xfgrp" data-keep aria-haspopup="true" aria-expanded="false">Third${SUBCHEV}</button><div class="xfsub" role="group" aria-label="Third">
              <button class="tb" id="m3up" title="Move ${o.whole} up a major third, with every interval kept exactly">Major third up</button>
              <button class="tb" id="m3dn" title="Move ${o.whole} down a major third, with every interval kept exactly">Major third down</button>
              <button class="tb" id="n3up" title="Move ${o.whole} up a minor third, with every interval kept exactly">Minor third up</button>
              <button class="tb" id="n3dn" title="Move ${o.whole} down a minor third, with every interval kept exactly">Minor third down</button></div></div>
            <div class="xfrow"><button class="tb xfgrp" data-keep aria-haspopup="true" aria-expanded="false">Second${SUBCHEV}</button><div class="xfsub" role="group" aria-label="Second">
              <button class="tb" id="tonup" title="Move ${o.whole} up a tone, to the next key on C D E F G A B♭, adding sharps and flats to the notes where needed">Tone up</button>
              <button class="tb" id="tondn" title="Move ${o.whole} down a tone, to the previous key on C D E F G A B♭, adding sharps and flats to the notes where needed">Tone down</button>
              <button class="tb" id="semup" title="Move ${o.whole} up a half tone (a minor second), with every interval kept exactly">Half tone up</button>
              <button class="tb" id="semdn" title="Move ${o.whole} down a half tone (a minor second), with every interval kept exactly">Half tone down</button></div></div>
            <button class="tb" id="dbl" title="Doubles every note and rest: brevis becomes longa, and so on">Double all values</button>
            <button class="tb" id="hlv" title="Halves every note and rest: brevis becomes semibrevis, and so on">Halve all values</button>
            <button class="tb" id="advBtn" data-keep aria-expanded="false" aria-controls="advT">Advanced${CHEV}</button>
            <div id="advT" class="advt" hidden>
              <div class="seg" role="group" aria-label="Direction"><button class="tb" data-dir="1" data-keep aria-pressed="true">Up</button><button class="tb" data-dir="-1" data-keep aria-pressed="false">Down</button></div>
              <div class="ivrow"><select id="advQ" aria-label="Quality of the interval"></select><select id="advN" aria-label="Interval"></select></div>
              <label class="check" title="On: every interval stays exactly the same, so D minor becomes G minor, with sharps and flats on the notes. Off: every note moves the same number of steps along the scale, so D dorian becomes E phrygian"><input type="checkbox" id="advExact" checked> Respect intervallic structure</label>
              <button class="tb" id="advGo">Transpose</button>
            </div>
          </div>
        </div>
      </div></div>
      ${o.extra || ''}`;
}
const SUBCHEV = '<svg class="chev subchev" viewBox="0 0 12 12" aria-hidden="true"><path d="M4.2 2 8.4 6 4.2 10 3.1 8.9 6.1 6 3.1 3.1Z"/></svg>';
/* Transform's Octave / Fifth / Fourth / Third / Second: each opens its Up and Down to the side when hovered (tapped on a touchscreen) */
const STYLE = `.editbar{margin-top:10px}.editbar[hidden]{display:none!important}
.xfrow{position:relative;display:flex;flex-direction:column}
.xfrow>.xfgrp{justify-content:space-between}
.xfrow>.xfsub{display:none;position:absolute;left:calc(100% + 4px);top:-7px;z-index:16;flex-direction:column;gap:4px;padding:6px;min-width:max-content;background:var(--surface);border:1px solid var(--line);border-radius:8px;box-shadow:0 12px 28px -12px rgba(0,0,0,.4)}
.xfrow>.xfsub::before{content:'';position:absolute;left:-10px;top:0;bottom:0;width:10px}
.xfrow.flip>.xfsub{left:auto;right:calc(100% + 4px)}.xfrow.flip>.xfsub::before{left:auto;right:-10px}
@media (hover:hover){.xfrow:hover>.xfsub{display:flex}}
.xfrow.open>.xfsub{display:flex}
@media (max-width:700px){.xfrow>.xfsub{position:static;box-shadow:none;border:0;padding:4px 0 2px 14px;background:none}.xfrow:not(.open)>.xfsub{display:none!important}}
#xfWho{background:var(--accent);border-color:var(--accent);color:var(--accent-ink)}#xfWho.xfonly{cursor:default}`;

/* ---------------- transposition (works on {s, alter}, so on any app's notes) ---------------- */
const KEYS = [0, 2, 4, 5, 7, 9, 10];
const natMidi = s => 12 * (Math.floor(s / 7) + 1) + SEMI[mod7(s)];
const midiOf = h => natMidi(h.s) + h.alter;
function tonePlan(A, dir){
  const pn = A.pitched();
  if (!pn.length) return null;
  const pc = ((midiOf(pn[pn.length - 1]) % 12) + 12) % 12;
  let semis = 0;
  for (let k = 1; k <= 12; k++) { if (KEYS.includes((((pc + dir * k) % 12) + 12) % 12)) { semis = dir * k; break; } }
  if (!semis || pn.some(x => x.s + dir < A.range[0] || x.s + dir > A.range[1])) return null;
  return semis;
}
function transposeTone(A, dir){
  const semis = tonePlan(A, dir);
  if (semis === null) return;
  A.mutate(() => {
    for (const h of A.pitched()) {
      const target = midiOf(h) + semis, s = h.s + dir;
      A.setPitch(h, s, Math.max(-1, Math.min(1, target - natMidi(s))));
    }
  });
}
const IV_NUM = ['unison', 'second', 'third', 'fourth', 'fifth', 'sixth', 'seventh', 'octave'];
const IV_BASE = [0, 2, 4, 5, 7, 9, 11, 12];
const IV_Q = {d: 'diminished', m: 'minor', M: 'major', P: 'perfect', A: 'augmented'};
const ivPerfect = n => n === 0 || n === 3 || n === 4 || n === 7;
const ivQualities = n => n === 0 ? ['A'] : ivPerfect(n) ? ['d', 'P', 'A'] : ['d', 'm', 'M', 'A'];
const ivSemis = (n, q) => IV_BASE[n] + ({d: ivPerfect(n) ? -1 : -2, m: -1, M: 0, P: 0, A: 1})[q];
const adv = {dir: 1, n: 3, q: 'P', exact: true};
function fillAdvIntervals(){
  const N = $('#advN'), Q = $('#advQ');
  if (!adv.exact && adv.n === 0) adv.n = 1;
  N.innerHTML = IV_NUM.map((w, i) => i === 0 && !adv.exact ? '' : `<option value="${i}">${w}</option>`).join('');
  N.value = String(adv.n);
  const qs = ivQualities(adv.n);
  if (!qs.includes(adv.q)) { const alt = ({M: 'P', m: 'P', P: 'M'})[adv.q]; adv.q = qs.includes(alt) ? alt : qs.includes('P') ? 'P' : qs.includes('M') ? 'M' : qs[0]; }
  Q.innerHTML = qs.map(q => `<option value="${q}">${IV_Q[q]}</option>`).join('');
  Q.value = adv.q;
  Q.hidden = !adv.exact;
}
/* the step and alteration that sound `target`; a double sharp or flat is written on the neighbouring letter */
function spellAs(A, h, target){
  for (const ds of [0, 1, -1]) {
    const s = h.s + ds, want = target - natMidi(s);
    if (Math.abs(want) > 1) continue;
    A.setPitch(h, s, want);
    return;
  }
}
function ivTranspose(A, steps, semis, dir, exact){
  const pn = A.pitched();
  if (!pn.length) return;
  if (pn.some(x => x.s + dir * steps < A.range[0] + 1 || x.s + dir * steps > A.range[1] - 1)) { A.toast('That would take the notes out of range.'); return; }
  A.mutate(() => {
    for (const h of A.pitched()) {
      const target = midiOf(h) + dir * semis;
      if (exact) spellAs(A, Object.assign({}, h, {s: h.s + dir * steps}), target);
      else A.setPitch(h, h.s + dir * steps, null);
    }
  });
}
function advTranspose(A){
  const steps = adv.n, semis = ivSemis(adv.n, adv.q), dir = adv.dir;
  const pn = A.pitched();
  if (!pn.length) return;
  if (pn.some(x => x.s + dir * steps < A.range[0] + 1 || x.s + dir * steps > A.range[1] - 1)) { A.toast('That would take the notes out of range.'); return; }
  A.mutate(() => {
    for (const h of A.pitched()) {
      const target = midiOf(h) + dir * semis;
      if (adv.exact) spellAs(A, Object.assign({}, h, {s: h.s + dir * steps}), target);
      else A.setPitch(h, h.s + dir * steps, null);   /* null: no sharp or flat of its own, the signature applies */
    }
  });
}

/* ---------------- the bar ---------------- */
function build(host, o){
  if (!document.getElementById('note-input-style')) {
    const st = document.createElement('style'); st.id = 'note-input-style'; st.textContent = STYLE; document.head.appendChild(st);
  }
  host.innerHTML = markup(o);
}
/* the glyph buttons; iconSVG(glyphKey, minBox) comes from the app (both draw the same glyphs) */
function fill(A, iconSVG){
  const durBtns = $('#durBtns');
  dkeys(A).forEach((k, ix) => {
    const b = document.createElement('button');
    b.className = 'ib'; b.dataset.d = k;
    b.title = `${DNAME[k]} (${ix + 1})`;
    b.setAttribute('aria-label', DNAME[k]);
    b.innerHTML = iconSVG(k, 2.7);
    b.addEventListener('click', () => A.setDur(k));
    durBtns.appendChild(b);
  });
  $('#restBtn').innerHTML = iconSVG('rB', 1.4);
  const accBtns = $('#accBtns');
  /* A click on a flat, natural or sharp writes it in. Hovering it (or holding it down on a touchscreen) opens a small menu below it with
     the editorial one: the same sign, written small above the staff (musica ficta). */
  const SUF = {b: 'Fl', n: 'Na', '#': 'Sh'};
  Object.entries(ACC).forEach(([a, X]) => {
    const b = document.createElement('button');
    b.className = 'ib'; b.dataset.a = a;
    b.title = `${X.name} (${a === 'n' && A.toggleEdit ? (A.repeat ? 'Q' : '0') : X.key})` + (A.toggleAccEd ? '. Hover, hold, right-click or Shift-click for the editorial one' : '');
    b.setAttribute('aria-label', X.name);
    b.innerHTML = iconSVG(X.g, 2.9);
    b.addEventListener('click', () => A.toggleAcc(a));
    if (!A.toggleAccEd) { accBtns.appendChild(b); return; }
    const pop = document.createElement('div');
    pop.className = 'pop accpop'; pop.id = 'popAcc' + SUF[a];
    pop.appendChild(b);
    const body = document.createElement('div');
    body.className = 'popbody';
    const eb = document.createElement('button');
    eb.className = 'ib edv'; eb.id = 'edAcc' + SUF[a]; eb.dataset.ea = a;
    eb.title = `Editorial ${X.name.toLowerCase()}: the same sign, written small above the staff (musica ficta)`;
    eb.setAttribute('aria-label', 'Editorial ' + X.name.toLowerCase());
    eb.innerHTML = iconSVG(X.g, 2.9) + '<i>ed.</i>';
    eb.addEventListener('click', () => { A.toggleAccEd(a); pop.classList.remove('open'); });
    body.appendChild(eb);
    pop.appendChild(body);
    accBtns.appendChild(pop);
    /* touchscreens: holding the button down opens the menu (the tap itself still writes the sign) */
    let timer = 0, held = false;
    const stop = () => { clearTimeout(timer); timer = 0; };
    b.addEventListener('pointerdown', e => {
      held = false;
      if (e.pointerType === 'mouse') return;
      stop();
      timer = setTimeout(() => {
        held = true;
        document.querySelectorAll('.pop.open').forEach(q => { if (q !== pop) q.classList.remove('open'); });
        pop.classList.add('open');
        if (window.__fitMenus) window.__fitMenus();
      }, 420);
    });
    ['pointerup', 'pointercancel', 'pointerleave'].forEach(t => b.addEventListener(t, stop));
    b.addEventListener('click', e => { if (held) { held = false; e.stopImmediatePropagation(); e.preventDefault(); } }, true);
    /* a long press with a finger or pen must not open the browser's own menu (Chrome on a touch laptop reports hover:hover, so this cannot depend on hover:none); a right-click or Shift-click writes the editorial sign at once (Samuel 2026-11-30: a friend in Chrome could not reach it) */
    b.addEventListener('contextmenu', e => {
      e.preventDefault();
      if (e.pointerType && e.pointerType !== 'mouse') return;
      if (held) return;
      A.toggleAccEd(a); pop.classList.remove('open');
    });
    b.addEventListener('click', e => { if (e.shiftKey) { e.stopImmediatePropagation(); e.preventDefault(); A.toggleAccEd(a); pop.classList.remove('open'); } }, true);
  });
  const db = document.createElement('button');
  db.className = 'ib'; db.id = 'dotBtn';
  db.title = 'Dot, punctus (.)';
  db.setAttribute('aria-label', 'Dot (punctus)');
  db.innerHTML = '<svg viewBox="-1 -1 2 2" aria-hidden="true"><circle r="0.3"/></svg>';
  db.addEventListener('click', () => A.toggleDot());
  accBtns.appendChild(db);
  /* coloration: the selected note black (two thirds of its value), or with nothing selected the notes entered next */
  if (A.toggleCol) {
    const cb = document.createElement('button');
    cb.className = 'ib'; cb.id = 'colBtn';
    cb.title = 'Coloration: the selected note black, two thirds of its value; with nothing selected, the notes you enter next (K)';
    cb.setAttribute('aria-label', 'Coloration');
    cb.innerHTML = iconSVG('Sc', 2.9);
    cb.addEventListener('click', () => A.toggleCol());
    accBtns.appendChild(cb);
  }
  /* ligature: the selected notes (two or more) become one ligature, or stop being one */
  if (A.toggleLig) {
    const lb = document.createElement('button');
    lb.className = 'ib'; lb.id = 'ligBtn';
    lb.title = 'Ligature: select at least two notes (click the first, Shift-click the last) and press it to join them; on a ligature, it undoes it (L)';
    lb.setAttribute('aria-label', 'Ligature');
    lb.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 4h18v5h-2V6H5v3H3Z"/><path d="M4 11h7v2.2H6.2v1.6H11V17H4Zm8 3h8v6h-8v-2.2h5.8v-1.6H12Z"/></svg>';
    lb.addEventListener('click', () => A.toggleLig());
    accBtns.appendChild(lb);
  }
  /* Insert or Overwrite: one button, showing the mode in use */
  if (A.toggleOverwrite) {
    const ob = document.createElement('button');
    ob.className = 'tb'; ob.id = 'ovrBtn';
    ob.title = 'Insert: a new note pushes the music after it along. Overwrite: it takes the place of what stands there, so the other voices stay in step. Alt + arrows move the caret by the chosen value, also into a note (I)';
    ob.addEventListener('click', () => A.toggleOverwrite());
    $('#restBtn').parentNode.appendChild(ob);
  }
  /* Grid step: how far the arrow keys move the caret, a value of its own (not the note value being entered) */
  if (A.setNav) {
    const pop = document.createElement('div');
    pop.className = 'pop'; pop.id = 'popNav';
    pop.innerHTML = '<button class="tb popbtn" id="navSum" aria-haspopup="true" aria-label="Grid step" title="Grid step: how far the arrow keys move the caret. It can go on past the last note, into empty space, to write a new one"></button>' +
      '<div class="popbody"><div class="btns col" id="navBtns" role="group" aria-label="Grid step"></div></div>';
    const nb = pop.querySelector('#navBtns');
    dkeys(A).forEach(k => {
      const b = document.createElement('button');
      b.className = 'tb navv'; b.dataset.n = k; b.title = DNAME[k]; b.setAttribute('aria-label', DNAME[k]);
      b.innerHTML = '<span class="navg">' + iconSVG(k, 2.7) + '</span><span>' + DNAME[k] + '</span>';
      b.addEventListener('click', () => A.setNav(k));
      nb.appendChild(b);
    });
    /* its own island, between Undo/Redo and the arrows */
    const pg = document.createElement('div');
    pg.className = 'podg'; pg.id = 'gridPod';
    pg.appendChild(pop);
    $('#navPod').parentNode.insertBefore(pg, $('#navPod'));
  }
}
function wire(A){
  $('#restBtn').addEventListener('click', () => A.setRestMode(!A.state().rest));
  $('#stepUp').addEventListener('click', () => A.stepPitch(1));
  $('#stepDown').addEventListener('click', () => A.stepPitch(-1));
  $('#selPrev').addEventListener('click', () => A.moveSel(-1));
  $('#selNext').addEventListener('click', () => A.moveSel(1));
  $('#del').addEventListener('click', () => A.deleteTarget());
  $('#undo').addEventListener('click', () => A.undo());
  $('#redo').addEventListener('click', () => A.redo());
  $('#dbl').addEventListener('click', () => A.scaleAll(-1));
  $('#hlv').addEventListener('click', () => A.scaleAll(1));
  $('#octdn').addEventListener('click', () => A.shiftOctave(-1));
  $('#octup').addEventListener('click', () => A.shiftOctave(1));
  $('#tonup').addEventListener('click', () => transposeTone(A, 1));
  $('#tondn').addEventListener('click', () => transposeTone(A, -1));
  $('#fifup').addEventListener('click', () => ivTranspose(A, 4, 7, 1, true));
  $('#fifdn').addEventListener('click', () => ivTranspose(A, 4, 7, -1, true));
  $('#fouup').addEventListener('click', () => ivTranspose(A, 3, 5, 1, true));
  $('#foudn').addEventListener('click', () => ivTranspose(A, 3, 5, -1, true));
  $('#m3up').addEventListener('click', () => ivTranspose(A, 2, 4, 1, true));
  $('#m3dn').addEventListener('click', () => ivTranspose(A, 2, 4, -1, true));
  $('#n3up').addEventListener('click', () => ivTranspose(A, 2, 3, 1, true));
  $('#n3dn').addEventListener('click', () => ivTranspose(A, 2, 3, -1, true));
  $('#semup').addEventListener('click', () => ivTranspose(A, 1, 1, 1, true));
  $('#semdn').addEventListener('click', () => ivTranspose(A, 1, 1, -1, true));
  /* the Transform menu shows what can be done with the piece as it is now, whenever it opens (a score just opened had
     the choices of the empty page until something was selected: Samuel 2026-12-04) */
  const xfFresh = () => { try { sync(A); } catch (e) {} };
  $('#popXform').addEventListener('pointerenter', xfFresh);
  $('#xfSum').addEventListener('pointerdown', xfFresh);
  $('#xfSum').addEventListener('focus', xfFresh);
  /* the Up and Down open on the left instead when there is no room on the right */
  document.querySelectorAll('#popXform .xfrow').forEach(row => row.addEventListener('pointerenter', () => {
    row.classList.toggle('flip', row.getBoundingClientRect().right + 150 > window.innerWidth);
  }));
  /* a tap (or click) on Octave, Fifth, Fourth or Tone opens its Up and Down, and closes the others; choosing one closes it */
  document.querySelectorAll('#popXform .xfgrp').forEach(g => g.addEventListener('click', () => {
    const row = g.parentNode, open = !row.classList.contains('open');
    document.querySelectorAll('#popXform .xfrow.open').forEach(r => { r.classList.remove('open'); r.firstElementChild.setAttribute('aria-expanded', 'false'); });
    row.classList.toggle('open', open); g.setAttribute('aria-expanded', String(open));
  }));
  document.querySelectorAll('#popXform .xfsub button').forEach(b => b.addEventListener('click', () => {
    const row = b.closest('.xfrow'); row.classList.remove('open'); row.firstElementChild.setAttribute('aria-expanded', 'false');
  }));
  fillAdvIntervals();
  $('#advBtn').addEventListener('click', () => { const t = $('#advT'); t.hidden = !t.hidden; $('#advBtn').setAttribute('aria-expanded', t.hidden ? 'false' : 'true'); });
  document.querySelectorAll('#advT [data-dir]').forEach(b => b.addEventListener('click', () => {
    adv.dir = Number(b.dataset.dir);
    document.querySelectorAll('#advT [data-dir]').forEach(x => setPressed(x, x === b));
  }));
  $('#advN').addEventListener('change', e => { const was = adv.n; adv.n = Number(e.target.value); if (was === 0) adv.q = 'M'; fillAdvIntervals(); });
  $('#advQ').addEventListener('change', e => { adv.q = e.target.value; });
  $('#advExact').addEventListener('change', e => { adv.exact = e.target.checked; fillAdvIntervals(); });
  $('#advGo').addEventListener('click', () => advTranspose(A));
  /* which voices Transform acts on: all of them, or one (only with more than one voice; A.xform() / A.setXform(v)) */
  if (A.xform) {
    $('#xfWho').addEventListener('click', () => {
      if ($('#xfWho').classList.contains('xfonly')) return;
      const L = $('#xfList'), open = L.hidden;
      if (open) {
        const X = A.xform();
        L.innerHTML = [['all', 'All voices']].concat(X.names.map((n, i) => [String(i), n])).map(([v, n]) =>
          `<button class="tb" data-xf="${v}" data-keep aria-pressed="${String(X.target) === v ? 'true' : 'false'}">${n.replace(/[&<>"]/g, c => '&#' + c.charCodeAt(0) + ';')}</button>`).join('');
      }
      L.hidden = !open; $('#xfWho').setAttribute('aria-expanded', open ? 'true' : 'false');
    });
    $('#xfList').addEventListener('click', e => {
      const b = e.target.closest('[data-xf]'); if (!b) return;
      A.setXform(b.dataset.xf === 'all' ? 'all' : +b.dataset.xf);
      $('#xfList').hidden = true; $('#xfWho').setAttribute('aria-expanded', 'false');
      sync(A);
    });
  }
  /* a choice in the value or Transform menu closes it (not the buttons marked data-keep) */
  document.querySelectorAll('#popDur .popbody, #popXform .popbody').forEach(body => body.addEventListener('click', e => {
    if (!e.target.closest('button') || e.target.closest('[data-keep]')) return;
    setTimeout(() => {
      const p = body.parentNode; p.classList.remove('open');
      if (window.matchMedia && matchMedia('(hover:hover)').matches) { p.classList.add('shut'); p.addEventListener('mouseleave', () => p.classList.remove('shut'), {once: true}); }
      const pb = p.querySelector('.popbtn'); if (pb) pb.setAttribute('aria-expanded', 'false');
      if (document.activeElement && document.activeElement.blur) document.activeElement.blur();
    }, 0);
  }));
  /* keys */
  document.addEventListener('keyup', e => {
    const tag = e.target.tagName;
    if (e.key === ' ' && (tag === 'BUTTON' || tag === 'SUMMARY')) e.preventDefault();   /* a focused button would also "click" */
  });
  document.addEventListener('keydown', e => {
    const t = e.target, tag = t.tagName;
    if (tag === 'INPUT' || tag === 'SELECT' || tag === 'TEXTAREA' || t.isContentEditable) return;
    const mod = e.ctrlKey || e.metaKey, k = e.key, edit = A.edit();
    if (A.key && A.key(e)) { e.preventDefault(); return; }
    if (edit && mod && (k === 'z' || k === 'Z')) { e.preventDefault(); e.shiftKey ? A.redo() : A.undo(); return; }
    if (edit && mod && (k === 'y' || k === 'Y')) { e.preventDefault(); A.redo(); return; }
    /* a selected note (or range) is moved up and down by the arrows in note input, and outside it too */
    if ((edit || (A.canDelete && A.canDelete())) && (k === 'ArrowUp' || k === 'ArrowDown')) {
      e.preventDefault();
      A.stepPitch((k === 'ArrowUp' ? 1 : -1) * (e.shiftKey || mod || e.altKey ? 7 : 1));
      return;
    }
    if (edit && (e.altKey || mod) && (k === 'ArrowLeft' || k === 'ArrowRight') && A.moveCaret) { e.preventDefault(); A.moveCaret(k === 'ArrowLeft' ? -1 : 1); return; }
    if (mod || e.altKey) return;
    if (k === ' ') { e.preventDefault(); A.togglePlay(); return; }
    if (tag === 'BUTTON' && k === 'Enter') return;
    if (k === 'ArrowLeft' || k === 'ArrowRight') { e.preventDefault(); A.moveSel(k === 'ArrowLeft' ? -1 : 1); return; }
    /* Escape leaves note input first (where the app has one to leave), and then clears the selection */
    if (k === 'Escape') { if (edit && A.exitEdit) A.exitEdit(); else A.deselect(); return; }
    if ((k === 'Backspace' || k === 'Delete') && !edit && A.canDelete && A.canDelete()) { e.preventDefault(); A.deleteTarget(); return; }
    /* N: note input on and off, as in Dorico (the natural is then on 0) */
    if ((k === 'n' || k === 'N') && A.toggleEdit && !e.shiftKey) { e.preventDefault(); A.toggleEdit(); return; }
    /* a selected note is changed in any mode: accidentals, dot and note value (in note input, with nothing selected, they are
       for the note the caret stands on, or else for the next note written) */
    const sel = A.hasSel ? A.hasSel() : false;
    /* R repeats the selected note or passage (in note input, with nothing selected: the note just written) */
    if (A.repeat && (k === 'r' || k === 'R') && (edit || sel)) { e.preventDefault(); A.repeat(); return; }
    const restKey = A.repeat ? k === '0' : (k === 'r' || k === 'R');
    if (edit || sel) {
      if (k === '-' || k === '_') { e.preventDefault(); A.toggleAcc('b'); return; }
      if (k === '=' || k === '+' || k === '#') { e.preventDefault(); A.toggleAcc('#'); return; }
      /* with Repeat on R (as in Dorico) the rest is on 0 and the natural on Q (b quadratum); otherwise the natural is on 0 */
      if ((A.repeat ? (k === 'q' || k === 'Q') && A.toggleEdit : k === '0' && A.toggleEdit) || ((k === 'n' || k === 'N') && !A.toggleEdit && edit)) { e.preventDefault(); A.toggleAcc('n'); return; }
      if (k === '.') { e.preventDefault(); A.toggleDot(); return; }
      if (/^[1-8]$/.test(k) && Number(k) <= dkeys(A).length) { e.preventDefault(); A.setDur(DKEYS[Number(k) - 1]); return; }
    }
    /* what can be changed on a selected note is changed in any mode: rest, coloration, ligature */
    if (!edit && sel) {
      if (restKey) { const S = A.state(); if (S.selected) { e.preventDefault(); A.setRestMode(!S.rest); } return; }
      if ((k === 'k' || k === 'K') && A.toggleCol) { e.preventDefault(); A.toggleCol(); return; }
      if ((k === 'l' || k === 'L') && A.toggleLig) { e.preventDefault(); A.toggleLig(); return; }
    }
    if (!edit) return;
    if (/^[a-gA-G]$/.test(k)) { e.preventDefault(); A.typeNote(k.toUpperCase()); return; }
    if (restKey) { e.preventDefault(); A.typeRest(); return; }
    if (k === 'Backspace' || k === 'Delete') { e.preventDefault(); A.deleteTarget(); return; }
    if ((k === 'i' || k === 'I') && A.toggleOverwrite) { e.preventDefault(); A.toggleOverwrite(); return; }
    if ((k === 'k' || k === 'K') && A.toggleCol) { e.preventDefault(); A.toggleCol(); return; }
    if ((k === 'l' || k === 'L') && A.toggleLig) { e.preventDefault(); A.toggleLig(); return; }
  });
}
function sync(A){
  const S = A.state(), t = S.target;
  document.querySelectorAll('#durBtns button').forEach(b => setPressed(b, b.dataset.d === S.dur));
  $('#durLabel').textContent = `Note value: ${(DNAME[S.dur] || '').toLowerCase()}${S.selected ? ', selected' : ''}`;
  const sb = document.querySelector('#durBtns button[data-d="' + S.dur + '"]');
  if (sb) $('#durSum').innerHTML = sb.innerHTML + CHEV;
  setPressed($('#restBtn'), S.rest);
  /* the accidentals, dot and Ed. act on the selected note, or the note under the caret, or (nothing there) the next note written */
  const ta = S.acc !== undefined ? S.acc : t, can = S.canAcc !== undefined ? S.canAcc : !!t;
  document.querySelectorAll('#accBtns button[data-a]').forEach(b => {
    setPressed(b, ta ? !ta.r && ta.a === b.dataset.a : S.armAcc === b.dataset.a);
    b.disabled = !can || (!!ta && ta.r);
  });
  setPressed($('#dotBtn'), ta ? !ta.r && !!ta.p : !!S.armDot);
  document.querySelectorAll('#accBtns button[data-ea]').forEach(b => {
    setPressed(b, ta ? !ta.r && ta.a === b.dataset.ea && !!ta.ed : S.armAcc === b.dataset.ea && !!S.armEd);
    b.disabled = !can || (!!ta && ta.r);
  });
  $('#dotBtn').disabled = !can || (!!ta && ta.r);
  const cb = $('#colBtn'); if (cb) setPressed(cb, !!S.col);
  const lb = $('#ligBtn'); if (lb) { setPressed(lb, !!S.ligOn); lb.disabled = !(S.range || (t && !t.r && t.lig)); }
  if (A.nav && $('#navSum')) {
    const n = A.nav(), src = document.querySelector('#navBtns button[data-n="' + n + '"] .navg');
    $('#navSum').innerHTML = '<span class="navlab">Grid</span>' + (src ? src.innerHTML : '') + CHEV;
    document.querySelectorAll('#navBtns button').forEach(b => setPressed(b, b.dataset.n === n));
  }
  const ob = $('#ovrBtn'); if (ob) { ob.textContent = S.ovr ? 'Overwrite' : 'Insert'; setPressed(ob, !S.ovr); }
  $('#stepUp').disabled = $('#stepDown').disabled = (!t || t.r) && !S.range;
  $('#del').disabled = !t && !S.range && !S.signSel;
  $('#selPrev').disabled = $('#selNext').disabled = !S.hasNotes;
  $('#undo').disabled = !S.canUndo;
  $('#redo').disabled = !S.canRedo;
  const d = S.durs || [];
  const dbl = $('#dbl'), hlv = $('#hlv');
  /* doubling always works (beyond a maxima a note is drawn tied); halving stops only below the semifusa */
  const tooShort = S.minD !== undefined ? S.minD / 2 < 0.0625 - 1e-6 : d.includes('F');
  const tooLong = S.minD === undefined && d.includes('Mx');   /* apps without minD keep the old rule */
  dbl.disabled = !d.length || tooLong;
  hlv.disabled = !d.length || tooShort;
  dbl.title = tooLong ? 'A maxima has no larger value, so nothing can be doubled' : 'Doubles every note and rest: brevis becomes longa, and so on';
  hlv.title = tooShort ? 'A note here is already a semifusa (or shorter), so nothing can be halved' : 'Halves every note and rest: brevis becomes semibrevis, and so on';
  if (A.xform) {
    const X = A.xform(), many = X.names.length > 1, who = X.target === 'all' ? null : X.names[X.target];
    /* the red button says what Transform acts on: the selection, all the voices, or the one voice chosen in it (Samuel 2026-12-04) */
    const label = X.range ? 'Transform selection' : who ? 'Transform ' + who : 'Transform all voices', pick = many && !X.range;
    $('#xfWho').hidden = false;
    if (!pick) $('#xfList').hidden = true;
    $('#xfWho').classList.toggle('xfonly', !pick);
    $('#xfWho').title = X.range ? 'The changes below act on the selected notes. Click away the selection to transform whole voices' : pick ? 'Which voices the changes below act on: click to choose one' : 'The changes below act on all the voices';
    $('#xfWho').innerHTML = label.replace(/[&<>"]/g, c => '&#' + c.charCodeAt(0) + ';') + (pick ? CHEV : '');
    $('#xfSum').innerHTML = 'Transform' + CHEV;
  }
  const pn = A.pitched();
  $('#octdn').disabled = !pn.length || pn.some(x => x.s - 7 < A.range[0]);
  $('#octup').disabled = !pn.length || pn.some(x => x.s + 7 > A.range[1]);
  $('#tonup').disabled = tonePlan(A, 1) === null;
  $('#tondn').disabled = tonePlan(A, -1) === null;
  $('#fifup').disabled = !pn.length || pn.some(x => x.s + 4 > A.range[1] - 1);
  $('#fifdn').disabled = !pn.length || pn.some(x => x.s - 4 < A.range[0] + 1);
  $('#fouup').disabled = !pn.length || pn.some(x => x.s + 3 > A.range[1] - 1);
  $('#foudn').disabled = !pn.length || pn.some(x => x.s - 3 < A.range[0] + 1);
  $('#m3up').disabled = $('#n3up').disabled = !pn.length || pn.some(x => x.s + 2 > A.range[1] - 1);
  $('#m3dn').disabled = $('#n3dn').disabled = !pn.length || pn.some(x => x.s - 2 < A.range[0] + 1);
  $('#semup').disabled = !pn.length || pn.some(x => x.s + 1 > A.range[1] - 1);
  $('#semdn').disabled = !pn.length || pn.some(x => x.s - 1 < A.range[0] + 1);
  $('#advGo').disabled = !pn.length;
}
window.NoteInput = {DKEYS, DNAME, ACC, build, fill, wire, sync};
})();

(function(){
'use strict';
/* ------------------------------------------------------------------ */
/* Scriptorium: the one engine of ChoirBook, CantusFirmus and Canon    */
/* Maker. Each app is a small page that sets window.SCRIPTORIUM (its   */
/* name, repertoire and add-ons) and loads this file.                  */
/* ------------------------------------------------------------------ */
const APP = Object.assign({
  id: 'choirbook', name: 'ChoirBook', page: 'choirbook.html', store: 'choirbook', msg: 'choirbook',
  pieces: [], catalogue: false, openFile: true, keep: true, drop: true, emptyStaves: false, newFirst: false
}, window.SCRIPTORIUM || {});
const H = APP.hooks = APP.hooks || {};
const L = Object.assign({lib: 'Repertoire', newScore: 'New score', newTitle: 'A new, empty score to write polyphony in', mine: 'My scores',
  mineHint: 'Star a piece in the library to keep it here. Scores you write with New score are kept here too.',
  mineSub: 'Your score, kept in this browser, '}, APP.labels || {});
const escH = s => String(s).replace(/[&<>"]/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
{
  const esc = escH;
  /* Open menu icons (Samuel 2026-12-01): one plain line icon per choice, the same size and stroke, in the text's colour */
  const IC = d => `<svg class="of-i" viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round">${d}</svg>`;
  const ICO = {
    lib: IC('<path d="M4 4.5h3.2v15H4zM8.6 4.5h3.2v15H8.6z"/><path d="m13.4 5.6 3.1-.8 3.6 14.1-3.1.8z"/><path d="M4 8h3.2M8.6 8h3.2M4 16h3.2M8.6 16h3.2"/>'),
    open: IC('<path d="M3.5 7V5.5a1 1 0 0 1 1-1h4.3l2 2.2h7.7a1 1 0 0 1 1 1V9"/><path d="M3.5 7v11.5h15.2l2.3-8.6a.7.7 0 0 0-.7-.9H7.2a1 1 0 0 0-1 .7L3.5 18.5"/>'),
    neu: IC('<path d="M13.5 3.5H6.5a1 1 0 0 0-1 1v15a1 1 0 0 0 1 1h11a1 1 0 0 0 1-1V8.5z"/><path d="M13.5 3.5v5h5"/><path d="M12 11.5v6M9 14.5h6"/>'),
    mine: IC('<path d="M6.5 3.5h11a1 1 0 0 1 1 1v16l-6.5-4.2-6.5 4.2v-16a1 1 0 0 1 1-1z"/><path d="M13.6 7.2v5.1"/><ellipse cx="12.1" cy="12.4" rx="1.7" ry="1.25" fill="currentColor" stroke="none" transform="rotate(-20 12.1 12.4)"/><path d="M13.6 7.2c.9.3 1.6.9 1.8 1.9"/>'),
    trash: IC('<path d="M4 6.5h16M9.5 6.5V4.8a.8.8 0 0 1 .8-.8h3.4a.8.8 0 0 1 .8.8v1.7"/><path d="M6 6.5l1 13a1 1 0 0 0 1 .9h8a1 1 0 0 0 1-.9l1-13"/><path d="M10 10.5v6M14 10.5v6"/>'),
    recent: IC('<circle cx="12" cy="12" r="8"/><path d="M12 7.5V12l3 2"/>'),
    search: IC('<circle cx="10.5" cy="10.5" r="6"/><path d="m15 15 5 5"/>')
  };
  window.__openIcons = ICO;
  const LIBSUB = L.libSub !== undefined ? L.libSub : L.lib === 'Repertoire' ? 'Digitized corpus' : '';
  const LIBBTN = LIBSUB
    ? `<button class="tb openfile" id="libBtn" aria-haspopup="true" aria-expanded="false" aria-controls="library">${ICO.lib}<span class="of-t">${esc(L.lib)}</span><span class="of-f">${esc(LIBSUB)}</span></button>`
    : `<button class="tb" id="libBtn" aria-haspopup="true" aria-expanded="false" aria-controls="library">${ICO.lib}${esc(L.lib)}</button>`;
  /* Open menu order (Samuel 2026-11-14): Repertoire, Open file, New score, then Recent scores and My scores */
  const OPENBTN = `<button class="tb openfile" id="openBtn"${APP.openFile === false ? ' hidden' : ''}>${ICO.open}<span class="of-t">Open file</span><span class="of-f">.choirbook.xml · .mxl · MuseScore · MEI · MIDI · LilyPond · .krn · .gabc · CMME</span></button>`;
  const NEWBTN = `<button class="tb" id="newBtn" title="${esc(L.newTitle)}">${ICO.neu}${esc(L.newScore)}</button>`;
  document.body.insertAdjacentHTML('afterbegin', `<main class="wrap">
  <header class="top"><h1>${esc(APP.name)}</h1></header>

  <section class="tools" aria-label="View">
    <div class="bar">
      <div class="podg split" id="editPod"><button class="ib" id="editBtn" aria-pressed="false" aria-label="Note input" title="Note input: write, change and remove notes (N; Escape leaves it)"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3.5 17.3 14.8 6l3.2 3.2L6.7 20.5 3 21Zm13.7-12.6 1.4-1.4a1.5 1.5 0 0 1 2.1 0l1.1 1.1a1.5 1.5 0 0 1 0 2.1l-1.4 1.4Z"/></svg></button><button class="ib edmore" id="editMore" aria-expanded="false" aria-controls="editBar" aria-label="Editing tools" title="Show or hide the editing tools"><svg class="chev" viewBox="0 0 12 12" aria-hidden="true"><path d="M2 4.2 6 8.4 10 4.2 8.9 3.1 6 6.1 3.1 3.1Z"/></svg></button></div>
${APP.popsBeforeVoices || ''}
      <div class="podg"><div class="pop" id="popVoices">
        <button class="tb popbtn" aria-haspopup="true" aria-expanded="false">Voices<svg class="chev" viewBox="0 0 12 12" aria-hidden="true"><path d="M2 4.2 6 8.4 10 4.2 8.9 3.1 6 6.1 3.1 3.1Z"/></svg></button>
        <div class="popbody"><table class="voices" id="voiceTable"></table><div id="staffCombine" hidden></div></div>
      </div></div>
      <div class="podg" id="secPod" hidden><div class="pop" id="popSect">
        <button class="tb popbtn" aria-haspopup="true" aria-expanded="false">Sections<svg class="chev" viewBox="0 0 12 12" aria-hidden="true"><path d="M2 4.2 6 8.4 10 4.2 8.9 3.1 6 6.1 3.1 3.1Z"/></svg></button>
        <div class="popbody"><div id="secBody"></div></div>
      </div></div>
      <div class="podg"><div class="pop" id="popPage">
        <button class="tb popbtn" aria-haspopup="true" aria-expanded="false">Layout<svg class="chev" viewBox="0 0 12 12" aria-hidden="true"><path d="M2 4.2 6 8.4 10 4.2 8.9 3.1 6 6.1 3.1 3.1Z"/></svg></button>
        <div class="popbody"><div class="staffset">
          <div class="subhead">Page</div>
          <span class="lab">Format</span><div class="btns" id="viewList" role="group" aria-label="Format"><button class="tb" data-v="score">Score</button><button class="tb" data-v="parts">Parts</button><button class="tb" data-v="choir">Choirbook</button></div>
          <span class="lab">Size</span><div class="btns" id="paperSeg" role="group" aria-label="Size"><button class="tb" data-v="A3">A3</button><button class="tb" data-v="A4">A4</button><button class="tb" data-v="A5">A5</button><button class="tb" data-v="web" title="The music fills the window, without pages">Web</button></div>
          <span class="lab pageonly">Orientation</span><div class="btns pageonly" id="orientSeg" role="group" aria-label="Orientation"><button class="tb" data-v="portrait">Portrait</button><button class="tb" data-v="landscape">Landscape</button></div>
          <div class="subhead">Staves &amp; Notes</div>
          <label class="ctl" for="size">Staff size</label><div class="rng-wrap" data-for="size"><input type="range" id="size" min="1" max="7" step="0.05"><div class="rng-meta"><button type="button" class="rng-bound" data-end="min" title="Click to change minimum"></button><span class="rng-val" title="Current value"></span><button type="button" class="rng-bound" data-end="max" title="Click to change maximum"></button></div></div>
          <span class="lab-lock"><label class="ctl" for="noteSize">Note size</label><button type="button" class="lockbtn" id="sizeLock" aria-pressed="true" aria-label="Lock note size to staff size" title="Locked to staff size — click to adjust independently"></button></span><div class="rng-wrap" data-for="noteSize"><input type="range" id="noteSize" min="1" max="7" step="0.05"><div class="rng-meta"><button type="button" class="rng-bound" data-end="min" title="Click to change minimum"></button><span class="rng-val" title="Current value"></span><button type="button" class="rng-bound" data-end="max" title="Click to change maximum"></button></div></div>
          <span class="lab">Hide empty staves</span><div class="btns" id="hideEmptySeg" role="group" aria-label="Hide empty staves"><button class="tb" data-v="on" title="A staff with nothing to sing in a system is left out of that system (never in the first system)">On</button><button class="tb" data-v="off" title="Every voice has its staff in every system">Off</button></div>
          <button type="button" class="tb morebtn" id="stavesMore" aria-expanded="false" title="Staff and note colours and thickness">More<svg class="chev" viewBox="0 0 12 12" aria-hidden="true"><path d="M2 4.2 6 8.4 10 4.2 8.9 3.1 6 6.1 3.1 3.1Z"/></svg></button>
          <div class="moreset" id="stavesMoreSet" hidden>
          <span class="lab">Staff colour</span><div class="swatches" id="staffSeg" role="group" aria-label="Staff colour"></div>
          <span class="lab-lock"><span class="lab">Note colour</span><button type="button" class="lockbtn" id="colLock" aria-pressed="true" aria-label="Lock note colour to staff colour" title="Locked to staff colour — click to adjust independently"></button></span><div class="swatches" id="noteColSeg" role="group" aria-label="Note colour"></div>
          <label class="ctl" for="thickL" title="Thicker staff lines, barlines and ledger lines">Staff line thickness</label><div class="rng-wrap" data-for="thickL"><input type="range" id="thickL" min="0" max="0.16" step="0.005"><div class="rng-meta"><button type="button" class="rng-bound" data-end="min" title="Click to change minimum"></button><span class="rng-val" title="Current value"></span><button type="button" class="rng-bound" data-end="max" title="Click to change maximum"></button></div></div>
          <label class="ctl" for="thick" title="Thicker notes, rests, clefs, signs, stems and ties">Note thickness</label><div class="rng-wrap" data-for="thick"><input type="range" id="thick" min="0" max="0.16" step="0.005"><div class="rng-meta"><button type="button" class="rng-bound" data-end="min" title="Click to change minimum"></button><span class="rng-val" title="Current value"></span><button type="button" class="rng-bound" data-end="max" title="Click to change maximum"></button></div></div>
          </div>
          <div class="subhead">Spacing</div>
          <label class="ctl" for="hs">Horizontal spacing</label><div class="rng-wrap" data-for="hs"><input type="range" id="hs" min="-0.4" max="1.2" step="0.01"><div class="rng-meta"><button type="button" class="rng-bound" data-end="min" title="Click to change minimum"></button><span class="rng-val" title="Current value"></span><button type="button" class="rng-bound" data-end="max" title="Click to change maximum"></button></div></div>
          <span class="lab">Even spacing</span><div class="btns" id="evenSeg" role="group" aria-label="Even spacing"><button class="tb" data-v="on" title="Every note takes room in proportion to its length, in reading and in note input alike">On</button><button class="tb" data-v="off" title="The music keeps its engraved spacing">Off</button></div>
          <label class="ctl" for="vs">Vertical spacing</label><div class="rng-wrap" data-for="vs"><input type="range" id="vs" min="0" max="2" step="0.02"><div class="rng-meta"><button type="button" class="rng-bound" data-end="min" title="Click to change minimum"></button><span class="rng-val" title="Current value"></span><button type="button" class="rng-bound" data-end="max" title="Click to change maximum"></button></div></div>
          <span class="lab">Allow measures across systems</span><div class="btns" id="measSeg" role="group" aria-label="Allow measures across systems"><button class="tb" data-v="on" title="A line of music may end in the middle of a measure, wherever it is full">Yes</button><button class="tb" data-v="off" title="A line of music always ends at a barline, so a measure is never split between two lines (unless one measure is longer than a whole line)">No</button></div>
          <span class="lab">Equal staff distances</span><div class="btns" id="eqSeg" role="group" aria-label="Equal staff distances"><button class="tb" data-v="on" title="All staves of a system the same distance apart">On</button><button class="tb" data-v="off" title="Each staff as close to the one above as its notes, stems and words allow">Off</button></div>
          <label class="ctl" for="ss">Space between systems</label><div class="rng-wrap" data-for="ss"><input type="range" id="ss" min="0" max="3" step="0.05"><div class="rng-meta"><button type="button" class="rng-bound" data-end="min" title="Click to change minimum"></button><span class="rng-val" title="Current value"></span><button type="button" class="rng-bound" data-end="max" title="Click to change maximum"></button></div></div>
          <div class="subhead">Plainchant</div>
          <span class="lab">Chant lines</span><div class="btns" id="chAlignSeg" role="group" aria-label="Plainchant alignment"><button class="tb" data-v="left" title="Chant lines start at the left margin">Left</button><button class="tb" data-v="center" title="Chant lines centred on the page">Center</button><button class="tb" data-v="right" title="Chant lines end at the right margin">Right</button></div>
          <span class="lab">Chant notes</span><div class="btns" id="chStyleSeg" role="group" aria-label="Plainchant note style"><button class="tb" data-v="classic" title="Light square notes">Classic</button><button class="tb" data-v="solid" title="Bigger, blockier notes of an older look">Solid</button></div>
        </div></div>
      </div></div>
      <div class="podg"><div class="pop" id="popLook">
        <button class="tb popbtn" aria-haspopup="true" aria-expanded="false">Engraving<svg class="chev" viewBox="0 0 12 12" aria-hidden="true"><path d="M2 4.2 6 8.4 10 4.2 8.9 3.1 6 6.1 3.1 3.1Z"/></svg></button>
        <div class="popbody"><div class="staffset">
          <div class="subhead">Notation</div>
          <span class="lab">Notation</span><div class="btns" id="notaSeg" role="group" aria-label="Notation"><button class="tb" data-v="real" title="White mensural notation">White</button><button class="tb" data-v="black" title="Black mensural notation, for this piece only: filled notes, the semiminima with a flag, coloration in red">Black</button><button class="tb" data-v="fake" title="Modern rhythm, with ties and triplets">Modern</button></div>
          <span class="lab" id="headLab">Note heads</span><div class="btns" id="headSeg" role="group" aria-label="Note heads in modern notation"><button class="tb" data-v="modern" title="Round modern note heads (in modern notation)">Modern</button><button class="tb" data-v="old" title="Lozenge note heads (in modern notation)">Old</button></div>
          <span class="lab">Ligatures</span><div class="btns" id="ligSeg" role="group" aria-label="Ligatures"><button class="tb" data-v="on" title="Ligatures drawn as ligatures (in mensural notation)">On</button><button class="tb" data-v="time" title="Ligatures keep their shape but are stretched: every note starts where it falls in time, in line with the other voices">In time</button><button class="tb" data-v="off" title="The notes of a ligature written one by one, under a bracket">Off</button></div>
          <span class="lab">Rests</span><div class="btns" id="restSeg" role="group" aria-label="Rests"><button class="tb" data-v="modern" title="Modern rests: the whole rest hanging from a line, the half rest sitting on one, the quarter's zigzag, the eighth's hook">Modern</button><button class="tb" data-v="old" title="Mensural rests: short strokes, their length showing the value">Old</button></div>
          <span class="lab">Rests in time</span><div class="btns" id="restTimeSeg" role="group" aria-label="Rests in time"><button class="tb" data-v="on" title="Every rest stands where it falls in time, in line with the other voices">In time</button><button class="tb" data-v="off" title="Rests that follow one another stand close together, as in the sources (old rests only)">Together</button></div>
          <span class="lab">Ties</span><div class="btns" id="tiesSeg" role="group" aria-label="Ties in white and black notation"><button class="tb" data-v="black" title="A note too long for one note value is written in pieces joined by a black tie, as in 16th-century sources">Black</button><button class="tb" data-v="red" title="The same ties in red: in 15th-century music such a note usually points to an error, so they mark a place to look at">Red</button></div>
          <span class="lab">Stem direction</span><div class="btns" id="stemSeg" role="group" aria-label="Stem direction"><button class="tb" data-v="adaptive" title="Stems flip automatically near the top or bottom of the staff">Adaptive</button><button class="tb" data-v="strict" title="Historical mensural stem directions: minima, semiminima and fusa stems always point up; longa and maxima tails always point down (on single-voice staves)">Strict</button></div>
          <span class="lab">Clefs</span><div class="btns" id="clefSeg" role="group" aria-label="Clefs"><button class="tb" data-v="modern" title="Only treble, octave treble and bass clefs, chosen from each voice's original clef and range">Modern</button><button class="tb" data-v="orig" title="The clefs written in the file (C clefs and so on), as they were before any clef was changed by hand">Original</button></div>
          <span class="lab">Staff lines</span><div class="btns lines-ctl" id="linesSeg" role="group" aria-label="Staff lines"><button class="tb" data-v="5">Five</button><button class="tb" data-v="4">Four</button><input type="number" id="linesNum" min="1" max="15" step="1" inputmode="numeric" title="Custom number of staff lines (1–15)" aria-label="Number of staff lines"></div>
          <div class="subhead">Bars &amp; Accidentals</div>
          <span class="lab">Barlines</span><div class="btns" id="barSeg" role="group" aria-label="Barlines"><button class="tb" data-v="none">None</button><button class="tb" data-v="tick">Ticks</button><button class="tb" data-v="out" title="Short ticks above and below the staff, nothing across it">Outside ticks</button><button class="tb" data-v="full">Through the staff</button></div>
          <label class="lab" for="bnumSel">Bar numbers</label><select id="bnumSel" title="Bar numbers above the staff, placed by time: they work with the barlines hidden too"><option value="off">None</option><option value="line">At the start of every line</option><option value="1">Every bar</option><option value="5">Every 5 bars</option><option value="10">Every 10 bars</option></select>
          <label class="lab bnx" for="bunitSel">A bar is</label><select class="bnx" id="bunitSel" title="What one bar is when counting"><option value="bar">From barline to barline</option><option value="mens">A breve of the mensuration sign</option><option value="S">A semibreve</option><option value="B">A breve</option><option value="Bp">A perfect breve (dotted)</option><option value="L">A long</option><option value="Lp">A perfect long</option></select>
          <span class="lab bnx">Bar numbers over</span><div class="btns bnx" id="bposSeg" role="group" aria-label="Bar numbers over"><button class="tb" data-v="top" title="Above the highest staff of each system">Top staff</button><button class="tb" data-v="all" title="Above every staff">Every staff</button></div>
          <span class="lab">Editorial accidentals</span><div class="btns" id="edSeg" role="group" aria-label="Editorial accidentals"><button class="tb" data-v="on">On</button><button class="tb" data-v="off">Off</button></div>
          <span class="lab">Accidentals</span><div class="btns" id="accSeg" role="group" aria-label="Accidental style"><button class="tb" data-v="modern" title="Standard vertical sharp and natural">Modern</button><button class="tb" data-v="old" title="Renaissance diagonal double-cross sharp (diesis) and square b quadratum">Old</button></div>
          <div class="subhead">Lyrics</div>
          <label class="lab" for="lyrFontSel">Font</label><select id="lyrFontSel" title="Font used for lyrics"></select>
          <label class="ctl" for="lyrPt">Size</label><span class="pt-field"><input type="number" id="lyrPt" min="4" max="36" step="0.5" inputmode="decimal" aria-label="Lyrics size in points"><span>pt</span></span>
          <span class="lab">Syllable dashes</span><div class="btns" id="dashSeg" role="group" aria-label="Syllable dashes"><button class="tb" data-v="on">On</button><button class="tb" data-v="off">Off</button></div>
          <span class="lab">Text layer</span><div class="btns" id="origTxtSeg" role="group" aria-label="Text layer"><button class="tb" data-v="modern" title="Modern edition lyrics only">Modern</button><button class="tb" data-v="orig" title="Original-orthography text only">Original</button><button class="tb" data-v="both" title="Modern lyrics with original spelling underneath">Both</button></div>
          <span class="lab" id="verseLab">Verse</span><div class="btns" id="verseSeg" role="group" aria-label="Verse"></div>
          <div class="subhead">Title</div>
          <label class="lab" for="titleFontSel">Font</label><select id="titleFontSel" title="Font of the title"></select>
          <label class="ctl" for="titlePt">Size</label><span class="pt-field"><input type="number" id="titlePt" class="txtpt" data-k="titlePt" min="4" max="48" step="0.5" inputmode="decimal" aria-label="Size of the title in points"><span>pt</span></span>
          <div class="subhead">Voice names</div>
          <label class="lab" for="vnameFontSel">Font</label><select id="vnameFontSel" title="Font of the voice names at the staves"></select>
          <label class="ctl" for="vnamePt">Size</label><span class="pt-field"><input type="number" id="vnamePt" class="txtpt" data-k="vnamePt" min="4" max="48" step="0.5" inputmode="decimal" aria-label="Size of the voice names in points"><span>pt</span></span>
          <div class="subhead">Staff text</div>
          <label class="lab" for="stextFontSel">Font</label><select id="stextFontSel" title="Font of the words written at the staff (section names such as Secunda pars)"></select>
          <label class="ctl" for="stextPt">Size</label><span class="pt-field"><input type="number" id="stextPt" class="txtpt" data-k="stextPt" min="4" max="48" step="0.5" inputmode="decimal" aria-label="Size of the staff text in points"><span>pt</span></span>
          <div class="secline" role="separator"></div>
          <span class="lab pslab">Presets</span><div id="presetBox"><div id="presetList"></div><div id="presetNew"><button class="tb" id="presetAdd">Save current settings as preset</button><span id="presetForm" hidden><input id="presetName" type="text" placeholder="Name" maxlength="30" autocomplete="off"><button class="tb" id="presetOk">Save</button></span></div></div>
        </div></div>
      </div></div>
      <div class="podg"><div class="pop" id="popView">
        <button class="tb popbtn" aria-haspopup="true" aria-expanded="false">View<svg class="chev" viewBox="0 0 12 12" aria-hidden="true"><path d="M2 4.2 6 8.4 10 4.2 8.9 3.1 6 6.1 3.1 3.1Z"/></svg></button>
        <div class="popbody"><div class="staffset">
          <div id="viewMirror" style="display:contents"></div>
          <span class="lab" id="flowLab">Pages</span><div class="btns" id="flowSeg" role="group" aria-label="Pages"><button class="tb" data-v="vertical">Vertical</button><button class="tb" data-v="horizontal">Horizontal</button></div>
          <span class="lab" id="scrollLab">Scroll</span><div class="btns" id="scrollSeg" role="group" aria-label="Scroll"><button class="tb" data-v="vertical" title="Systems below each other">Vertical</button><button class="tb" data-v="horizontal" title="The score as one long line, scrolling sideways">Horizontal</button></div>
          <span class="lab">Paper colour</span><div class="swatches" id="paperColSeg" role="group" aria-label="Paper colour"></div>
          <span class="lab">Show unprintable</span><div class="btns" id="unprintSeg" role="group" aria-label="Show unprintable"><button class="tb" data-v="on" title="Show the marks that are only on screen, never printed, such as the red ratio over a sign with a custom speed">On</button><button class="tb" data-v="off" title="Hide the marks that are never printed: the screen shows the page as it prints">Off</button></div>
          <div class="subhead">Interface</div>
          <span class="lab">Dark mode</span><div class="btns" id="darkSeg" role="group" aria-label="Dark mode"><button class="tb" data-v="auto" title="Light or dark as your device is set (many devices turn dark in the evening)">Auto</button><button class="tb" data-v="on">On</button><button class="tb" data-v="off">Off</button></div>
          <span class="lab">Interface font</span><div class="btns" id="sysFontSeg" role="group" aria-label="Interface font"><button class="tb" data-v="off" title="Menus, buttons and panels in IM Fell English, like the music">Serif</button><button class="tb" data-v="on" title="Menus, buttons and panels in a plain sans-serif (Helvetica, or a free look-alike); the music is not changed">Sans-serif</button></div>
          <span class="lab">Background colour</span><div class="swatches" id="uiBgSeg" role="group" aria-label="Background colour"></div>
          <label class="ctl" for="idleSec" title="How long the controls wait, after the mouse stops, before they fold away (0 = never)">Hide controls after</label><span class="pt-field"><input type="number" id="idleSec" min="0" max="600" step="1" inputmode="numeric" aria-label="Hide controls after, in seconds (0 = never)"><span>s (0 = never)</span></span>
          <label class="ctl" for="glassRange" title="How transparent the menus and buttons are">Window transparency</label><input type="range" id="glassRange" min="0" max="0.95" step="0.01" data-num-scale="100" data-num-unit="%">
          <label class="ctl" for="gridRange" title="How strongly the grid lines show in Note input">Grid intensity</label><input type="range" id="gridRange" min="0.3" max="5" step="0.05">
          <div class="subhead">Critical apparatus</div>
          <span class="lab">Commentary</span><div class="btns" id="annSeg" role="group" aria-label="Editorial commentary"><button class="tb" data-v="on">Show</button><button class="tb" data-v="off">Hide</button><button class="tb" id="openCritBtn" type="button" title="Open the Critical Notes drawer">Notes…</button></div>
          <span class="lab">Ossias</span><div class="btns" id="ossiaSeg" role="group" aria-label="Variant ossias"><button class="tb" data-v="on">Show</button><button class="tb" data-v="off">Hide</button></div>
        </div></div>
      </div></div>
      <div class="podg"><div class="pop" id="popAdd">
        <button class="tb popbtn" aria-haspopup="true" aria-expanded="false">Add<svg class="chev" viewBox="0 0 12 12" aria-hidden="true"><path d="M2 4.2 6 8.4 10 4.2 8.9 3.1 6 6.1 3.1 3.1Z"/></svg></button>
        <div class="popbody"><div class="btns col" id="addList">
          <button class="tb" id="addInc" title="The original clefs, mensuration signs and first notes of every voice, before the staves">Incipit</button>
          <button class="tb" id="addAmb" title="The range of every voice (its lowest and highest note) after the clef of its first staff, as in modern transcriptions. Again to take it off">Ambitus</button>
          <button class="tb" id="addChantBtn" title="A plainchant passage at the selected note or the caret: square notes on four lines, typed and edited as all other notes (the other voices rest meanwhile)">Plainchant</button>
          <button class="tb" id="gabcTextBtn" title="The selected plainchant passage as GABC text, to read or change">GABC text</button>
          <div class="divrow" id="addDivRow" role="group" aria-label="Division mark after the selected note"><span>Division mark</span><button class="tb" data-div="," title="Quarter bar (divisio minima): ,">,</button><button class="tb" data-div=";" title="Half bar (divisio minor): ;">;</button><button class="tb" data-div=":" title="Full bar (divisio maior): :">:</button><button class="tb" data-div="::" title="Double bar (divisio finalis): : twice">::</button></div>
          <button class="tb" id="addMens" title="Put a mensuration sign at the selected note, in the selected voice or voices only (select several voices to give them all one)">Mensuration sign</button>
          <button class="tb" id="addClef" title="A new clef at the selected note, in the selected voice or voices only; click it to choose which. Again to take it off">Clef change</button>
          <button class="tb" id="addKey" title="A new key signature at the selected note, in the selected voice or voices only; hover (tap on a phone) it to change it. Again to take it off">Key signature change</button>
          <button class="tb" id="addFerm" title="A fermata (corona) over the selected note or notes (again to take it off)">Fermata (corona)</button>
          <button class="tb" id="addSignum" title="A signum congruentiae over the selected note (visual alignment mark, no effect on playback)">Signum congruentiae</button>
          <button class="tb" id="addCustos" title="Add or remove an explicit custos at the selected note">Custos</button>
          <button class="tb" id="addLacuna" title="Mark a lacuna (missing passage) at the selected note or range">Lacuna</button>
          <button class="tb" id="addSec" title="A section line through all the staves at the selected note or the caret, apart from the barlines; click it to make it double or take it off">Section line</button><button class="tb" id="addDbl" title="A double barline through all the staves before the selected notes (or at the caret): it ends a section">Double barline</button>
          <button class="tb" id="addMark" title="A rehearsal mark, [A], [B] and so on, over the selected note (again to take it off)">Rehearsal mark</button>
          <button class="tb" id="addText" title="Text above the staff at the selected note or caret (e.g. Prima pars, Patrem omnipotentem); click existing staff text to edit or clear it">Staff text</button>
          <button class="tb" id="addOrigBtn" title="Type original-orthography syllables inline under the selected note (Shift+L)">Original text</button>
          <button class="tb" id="addAnnBtn" title="Attach or edit a marginalia commentary note on the selected note or rest">Editorial commentary</button>
          <button class="tb" id="addVarBtn" title="Create or edit an alternate source reading (ossia) for the selected passage">Variant reading (Ossia)</button>
        </div></div>
      </div></div>
      <div class="podg" id="readingPod" hidden><div class="pop" id="popReading">
        <button class="tb popbtn" id="readingBtn" aria-haspopup="true" aria-expanded="false" title="Switch active source reading (updates notation and playback)">Reading: Default<svg class="chev" viewBox="0 0 12 12" aria-hidden="true"><path d="M2 4.2 6 8.4 10 4.2 8.9 3.1 6 6.1 3.1 3.1Z"/></svg></button>
        <div class="popbody"><div class="btns col" id="readingList"></div></div>
      </div></div>
      <div class="grow">
        <div class="podg"><div class="pop" id="popInfo">
          <button class="tb popbtn" aria-haspopup="true" aria-expanded="false">Info<svg class="chev" viewBox="0 0 12 12" aria-hidden="true"><path d="M2 4.2 6 8.4 10 4.2 8.9 3.1 6 6.1 3.1 3.1Z"/></svg></button>
          <div class="popbody"><div class="pagemeta infobox"><label class="lab" for="metaTitle">Title</label><input id="metaTitle" type="text" autocomplete="off"><label class="lab" for="metaComp">Composer</label><input id="metaComp" type="text" autocomplete="off"><label class="lab" for="metaEditor">Editor</label><div class="transrow"><span id="metaEdLock" hidden></span><input id="metaEditor" type="text" autocomplete="off" placeholder="Editor name"></div><label class="lab" for="metaSource">Source</label><input id="metaSource" type="text" autocomplete="off" placeholder="Manuscript / print"><label class="lab" for="metaLicence">Licence</label><input id="metaLicence" type="text" autocomplete="off" placeholder="e.g. CC BY 4.0"><label class="lab" for="metaNotes">Notes</label><textarea id="metaNotes" rows="2" placeholder="Editorial or public notes"></textarea><span class="lab">Origin</span><div id="infoSrc"></div></div></div>
        </div></div>
        <div class="podg" id="libPod"><div class="libwrap"><div class="pop" id="popOpen">
          <button class="tb popbtn" aria-haspopup="true" aria-expanded="false">Open<svg class="chev" viewBox="0 0 12 12" aria-hidden="true"><path d="M2 4.2 6 8.4 10 4.2 8.9 3.1 6 6.1 3.1 3.1Z"/></svg></button>
          <div class="popbody"><div class="btns col" id="openList">
${APP.catalogue ? LIBBTN + OPENBTN + NEWBTN + '<div class="rhead" id="recentHead" hidden>' + ICO.recent + 'Recent scores</div><div id="openRecent"></div><label class="osearch" id="openSearch" hidden>' + ICO.search + '<input type="search" id="openQ" placeholder="Search ' + esc(L.mine) + '" aria-label="Search ' + esc(L.mine) + '" autocomplete="off"></label><div id="openFound"></div><button class="tb openfile" id="myBtn">' + ICO.mine + '<span class="of-t">' + esc(L.mine) + '</span><span class="of-f">Everything you have kept</span></button><button class="tb openfile" id="trashBtn">' + ICO.trash + '<span class="of-t">Trash</span><span class="of-f" id="trashSub">Scores you deleted (the newest 20 are kept)</span></button>' : APP.newFirst ? NEWBTN + LIBBTN + OPENBTN : LIBBTN + OPENBTN + NEWBTN}
          </div></div>
        </div>
          <div id="library" class="library" role="dialog" aria-label="Pieces" hidden></div>
        </div></div>
        <div class="podg">
          <div class="pop" id="popExport">
            <button class="tb popbtn" aria-haspopup="true" aria-expanded="false">Export<svg class="chev" viewBox="0 0 12 12" aria-hidden="true"><path d="M2 4.2 6 8.4 10 4.2 8.9 3.1 6 6.1 3.1 3.1Z"/></svg></button>
            <div class="popbody"><div class="btns col expbody" id="exportList">
              <div class="expmain">
                <button class="tb" id="linkBtn" title="A link that opens this score, with your changes, for anyone">Copy link</button>
                <button class="tb" id="printBtn" title="A PDF of the whole score, at the paper size chosen in Layout (A3, A4, A5)">Download PDF</button>
                <button class="tb" id="keepBtn" title="Keep a copy of this piece, with your changes, in ${esc(L.mine)}"${APP.keep === false ? ' hidden' : ''}>Save to ${esc(L.mine)}</button>
                <button class="tb" id="saveAsBtn" title="Keep this piece, with your changes, as a new score in ${esc(L.mine)} under a new name, and go on in the new one (the one you were in stays as it is)"${APP.keep === false ? ' hidden' : ''}>Save as…</button>
              </div>
              <div class="exph">Open in</div>
              <div class="btns col" id="sendList"></div>
              <div class="exph">Save as a file</div>
              <div class="expfiles">
                <button class="tb xf" id="cbBtn" title="Everything about this piece in one file: the music and words, the layout, the incipit, the clefs and staves. Opens again exactly as it is now"><b>.choirbook.xml</b><i>Everything</i></button>
                <button class="tb xf" id="saveBtn" title="Save this piece, with your changes, as a .krn file (Humdrum **kern)"><b>.krn</b><i>Humdrum</i></button>
                <button class="tb xf" id="cmmeBtn" title="Save this piece as CMME XML (.cmme.xml) with full mensural metadata and pass-through"><b>.cmme.xml</b><i>CMME</i></button>
                <button class="tb xf" id="mxlBtn" title="MusicXML (.mxl), for MuseScore, Dorico, Sibelius, Finale: in modern notation"><b>.mxl</b><i>MusicXML</i></button>
                <button class="tb xf" id="mscBtn" title="MuseScore (.mscz), in modern notation, one staff per voice, with the lyrics"><b>.mscz</b><i>MuseScore</i></button>
                <button class="tb xf" id="lyBtn" title="LilyPond (.ly), in modern notation: one staff per voice, with the lyrics"><b>.ly</b><i>LilyPond</i></button>
                <button class="tb xf" id="midBtn" title="MIDI (.mid), one track per voice, with the lyrics"><b>.mid</b><i>MIDI</i></button>
                <button class="tb xf" id="gabcBtn" title="GABC (.gabc), chant for Gregorio: one voice, the one you are editing (else the top one), with its syllables"><b>.gabc</b><i>Gregorio</i></button>
                <button class="tb xf" id="svgBtn" title="The page you see, as an SVG picture"><b>.svg</b><i>Picture</i></button>
                <button class="tb xf" id="pngBtn" title="The page you see, as a PNG picture"><b>.png</b><i>Picture</i></button>
              </div>
            </div></div>
          </div>
        </div>
        <div class="podg" id="findHelpPod">
          <button type="button" class="ib" id="findBtn" aria-label="Find feature" title="Find any tool or feature in the app (⌘K / /)"><svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="10.5" cy="10.5" r="6" fill="none" stroke="currentColor" stroke-width="2.2"/><path d="M15.2 15.2 20.4 20.4" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"/></svg></button>
          <button type="button" class="ib" id="helpBtn" aria-label="Help &amp; Glossary" title="Help &amp; Glossary: search any term (?)"><span style="font-family:Georgia,serif;font-weight:700;font-size:16px;line-height:1">?</span></button>
        </div>
      </div>
      <input type="file" id="fileIn" accept=".krn,.kern,.txt,.musicxml,.xml,.mxl,.mscz,.mscx,.mei,.mid,.midi,.ly,.gabc,.cmme,.choirbook" hidden>
    </div>
    <div class="bar editbar" id="editBar" hidden></div>
  </section>

  <div class="markbar" id="markBar" hidden><span id="markTxt"></span><button id="markClear">Clear marking</button></div>
  <div class="viewwrap">
    <div class="ackov" id="ackOv" role="dialog" aria-label="Acknowledgments" hidden><div class="ackbox"><button class="ackx" id="ackX" aria-label="Close" title="Close">×</button><div class="ackbody" id="ackBody"></div></div></div>
    <section class="viewer" id="viewer" aria-label="Music"><div id="pages"></div></section>
    <button class="fsbtn" id="fsBtn" aria-label="Full screen" title="Full screen"><svg viewBox="0 0 24 24" aria-hidden="true"><path id="fsIcon" d="M3 3h7v2.4H5.4V10H3Zm11 0h7v7h-2.4V5.4H14ZM3 14h2.4v4.6H10V21H3Zm15.6 0H21v7h-7v-2.4h4.6Z"/></svg></button>
    <div class="fsctl" id="fsCtl"><button id="fsPlay" aria-label="Play" title="Play"><svg viewBox="0 0 14 14" aria-hidden="true"><path id="fsPlayIcon" d="M3 1.5 12.5 7 3 12.5Z"/></svg></button></div>
    <button class="pagenav prev" id="pgPrev" aria-label="Previous page" title="Previous page"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M15.4 4.6 8 12l7.4 7.4 1.6-1.6L11.2 12 17 6.2Z"/></svg></button>
    <div id="countBox" aria-live="off" hidden></div>
    <ul id="clefPick" class="menu" role="menu" aria-label="Clef" hidden></ul>
    <ul id="notePick" class="menu" role="menu" aria-label="Note" hidden></ul>
    <ul id="chClefMenu" class="menu" role="menu" aria-label="Chant clef" hidden></ul>
    <div id="margCard" class="floatcard" role="dialog" aria-label="Editorial commentary" hidden></div>
    <div id="ossiaCard" class="floatcard ossiacard" role="dialog" aria-label="Variant reading" hidden></div>
    <aside id="critDrawer" class="critdrawer" role="dialog" aria-label="Critical notes" hidden></aside>
    <button class="pagenav next" id="pgNext" aria-label="Next page" title="Next page"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M8.6 4.6 16 12l-7.4 7.4L7 17.8 12.8 12 7 6.2Z"/></svg></button>
    <div class="handbox" id="handBox" title="The tactus: the hand drops on one beat and lifts on the next" aria-hidden="true"><svg viewBox="-20 -36 236 190"><g id="handRot"></g></svg></div><div class="handbox pendbox" id="pendBox" aria-hidden="true"><svg viewBox="-20 -36 236 190"><g id="pendG"><path d="M66 158 H130 L120 142 H76Z" fill="currentColor"/><g id="pendRot"><line x1="98" y1="150" x2="98" y2="-16" stroke="currentColor" stroke-width="4" stroke-linecap="round"/><rect x="84" y="14" width="28" height="34" rx="4" fill="currentColor"/></g></g></svg></div><div class="handpop" id="handPop" role="group" aria-label="Hand settings" hidden><label for="handSizeP">Size</label><input type="range" id="handSizeP" min="0.4" max="2.5" step="0.05"><label for="handOpP">Opacity</label><input type="range" id="handOpP" min="0.05" max="1" step="0.05" data-num-scale="100" data-num-unit="%"></div>
  </div>
  <div id="findPop" class="findpop" role="dialog" aria-label="Find feature" hidden>
    <div class="findhead"><svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="10.5" cy="10.5" r="6" fill="none" stroke="currentColor" stroke-width="2.2"/><path d="M15.2 15.2 20.4 20.4" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"/></svg><input id="findInput" type="search" placeholder="Find any tool or feature (e.g. rest, ligature, gregorian, clef, ossia)…" autocomplete="off"><button type="button" class="findx" id="findX" aria-label="Close">×</button></div>
    <div class="findlist" id="findList" role="listbox"></div>
  </div>
  <div id="spotTip" class="spottip" hidden></div>
  <div id="helpOv" class="helpov" role="dialog" aria-label="Help and Glossary" hidden>
    <div class="helpbox">
      <div class="helphead">
        <h2>Help &amp; Glossary</h2>
        <input id="helpSearch" type="search" placeholder="Search any term (e.g. ligature, coloration, punctus, plainchant, ossia, custos)…" autocomplete="off">
        <button type="button" class="helpx" id="helpX" aria-label="Close" title="Close (Esc)">×</button>
      </div>
      <div class="helpcats" id="helpCats" role="tablist"></div>
      <div class="helplist" id="helpList"></div>
      <form class="fbbox" id="fbBox" hidden><textarea id="fbText" rows="4" maxlength="5000" placeholder="Found a bug, or have an idea? Write it here and press Send. No name or email needed." aria-label="Your feedback"></textarea><input type="text" name="_honey" id="fbHoney" tabindex="-1" autocomplete="off" aria-hidden="true" class="fbhoney"><div class="fbrow"><span class="fbmsg" id="fbMsg" role="status"></span><button type="submit" class="chbtn" id="fbSend">Send</button></div></form>
      <div class="helpfoot"><button type="button" class="chbtn" id="fbBtn" aria-expanded="false" title="Tell us about a bug or an idea: just text, no email needed">Send feedback</button><button type="button" class="chbtn" id="verBtn" title="What is new in each version, and what was fixed">Version history</button><button type="button" class="chbtn" id="ackBtn" aria-haspopup="dialog" title="Who made the apps, and what they are built on">Acknowledgments</button></div>
    </div>
  </div>

  <div class="chbar" id="chantBar" role="dialog" aria-label="GABC text of the plainchant" hidden>
    <div class="chrow">
      <span class="chlab">GABC</span>
      <textarea id="chRaw" rows="2" spellcheck="false" autocomplete="off" placeholder="(c4) Glo(g)ri(h)a(g) …" title="The plainchant passage as GABC text: change it and press Enter (Shift+Enter for a new line), or click outside"></textarea>
      <button type="button" class="chbtn" id="chDone" title="Close the GABC text (Esc)">Done</button>
    </div>
  </div>

  <section class="transport" aria-label="Playback and sound">
    <div class="tp-main">
    <button id="play" aria-label="Play" title="Play (space bar)"><svg viewBox="0 0 14 14" aria-hidden="true"><path id="playIcon" d="M2 1 13 7 2 13Z"/></svg><span>Play</span></button>
    <div class="podg" id="podSing">
    <div class="pop" id="popSing">
      <button class="ib" id="mic" aria-pressed="false" aria-haspopup="true" aria-label="Microphone" title="Microphone: the note you sing shows as a faint red dot on the selected staff. Hover (on a phone: the arrow) for its options"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 14.6a3.4 3.4 0 0 0 3.4-3.4V5.4a3.4 3.4 0 0 0-6.8 0v5.8a3.4 3.4 0 0 0 3.4 3.4Zm6-3.5a6 6 0 0 1-12 0H4.3a7.7 7.7 0 0 0 6.8 7.6V22h1.8v-3.3a7.7 7.7 0 0 0 6.8-7.6Z"/></svg><span class="singchev" aria-hidden="true"><svg class="chev" viewBox="0 0 12 12"><path d="M2 4.2 6 8.4 10 4.2 8.9 3.1 6 6.1 3.1 3.1Z"/></svg></span></button>
      <div class="popbody">
        <div class="btns col" role="group" aria-label="Microphone options">
        <button class="tb" id="micFlex" data-keep aria-pressed="true" title="On: the dot follows your exact pitch, a little above or below its note when you are sharp or flat. Off: it sits on the nearest note">Flexible pitch</button>
        <button class="tb" id="micDia" data-keep aria-pressed="false" title="What you sing is written with the notes of the scale only (B or B flat as your voice has it), never a chromatic note">Diatonic</button>
        <button class="tb" id="micPhones" data-keep aria-pressed="false" title="On: no filtering, so unisons and octaves with the organ show too. Off: the organ is filtered out of what the microphone hears, for singing along through speakers">Headphones</button>
        <button class="tb" id="micShow" data-keep aria-pressed="true" title="The note you sing shows as a faint red dot on the selected staff">Show pitch on staff</button>
        </div>
        <div class="latrow" title="The time from the organ sounding to your voice reaching the microphone, so what you sing is written in the right place. Empty: worked out by itself">
          <label for="micLat">Latency</label><input type="number" id="micLat" min="0" max="600" step="1" inputmode="numeric" placeholder="auto"><span>ms</span>
          <button class="tb" id="micClap" data-keep title="Eight clicks: clap with each one, and the latency is measured">Clap test</button>
        </div>
      </div>
    </div>
    <div class="pop" id="popRec">
      <button class="ib" id="recGo" aria-pressed="false" aria-haspopup="true" aria-label="Record" title="Record: the music plays and what you sing (or play on the keyboard) is written out as a staff of its own. Press again to stop. Hover (on a phone: the arrow) for its options"><svg viewBox="0 0 24 24" aria-hidden="true"><circle class="recring" cx="12" cy="12" r="8.2"/><circle class="reccore" cx="12" cy="12" r="5"/></svg><span class="singchev" aria-hidden="true"><svg class="chev" viewBox="0 0 12 12"><path d="M2 4.2 6 8.4 10 4.2 8.9 3.1 6 6.1 3.1 3.1Z"/></svg></span></button>
      <div class="popbody">
        <div class="btns col" role="group" aria-label="Record options">
        <button class="tb" id="micNotate" data-keep aria-pressed="true" title="Record writes out what you sing and what you play on the keyboard, while the music plays, as staves of their own (Sung, Played). Recording again replaces them; Ctrl+Z brings the earlier ones back"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3.5 17.3 14.8 6l3.2 3.2L6.7 20.5 3 21Zm13.7-12.6 1.4-1.4a1.5 1.5 0 0 1 2.1 0l1.1 1.1a1.5 1.5 0 0 1 0 2.1l-1.4 1.4Z"/></svg>Notate</button>
        <button class="tb" id="recAudio" data-keep aria-pressed="false" title="Record keeps your voice as a sound recording (with the organ too when Headphones is on), in this browser. The recordings are listed below"><span class="recdot"></span>Record audio</button>
        </div>
        <div class="recbox">
          <div id="recList" class="reclist"></div>
        </div>
      </div>
    </div>
    </div>
    <div class="tp-stack">
    <div class="podg" id="podModes">
    <button id="loop" aria-pressed="false" title="Repeat until stopped; adds a repeat sign at the end">Loop</button>
    <div class="pop" id="popMetro">
      <button class="tb popbtn" id="metro" aria-haspopup="true" title="How the beat is shown or heard">Metronome<svg class="chev" viewBox="0 0 12 12" aria-hidden="true"><path d="M2 4.2 6 8.4 10 4.2 8.9 3.1 6 6.1 3.1 3.1Z"/></svg></button>
      <div class="popbody"><div class="btns col" id="beatList" role="group" aria-label="Beat">
        <button class="tb" data-beat="hand" data-keep aria-pressed="true">Hand (tactus)</button>
        <button class="tb" data-beat="pendulum" data-keep aria-pressed="false">Pendulum metronome</button>
        <button class="tb" data-beat="tick" data-keep aria-pressed="false">Audible tick</button>
      </div></div>
    </div>
    </div>
    <div class="podg" id="podCount"><label class="ctl cntin" title="Beats counted in, with clicks, before the music starts. Empty or 0: none"><span class="cntlbl">Count-in</span><input type="number" id="countIn" min="0" max="32" step="1" inputmode="numeric" placeholder="0" aria-label="Beats to count in"></label></div>
    <div class="tempo-row podg" role="group" aria-label="Tempo">
      <div class="unitpick">
        <button id="unitBtn" class="unitbtn" aria-haspopup="listbox" aria-expanded="false"></button>
        <ul id="unitList" class="menu" role="listbox" aria-label="Note value that gets the beat" tabindex="-1" hidden></ul>
      </div>
      <span class="eq" aria-hidden="true">=</span>
      <div class="stepper">
        <button id="tempoDown" aria-label="Slower" title="Slower">−</button>
        <input type="number" id="tempo" min="10" max="300" step="1" inputmode="numeric" aria-label="Beats per minute">
        <button id="tempoUp" aria-label="Faster" title="Faster">+</button>
      </div>
      <button id="tap" title="Tap the beat twice or more: the tempo follows your taps">Tap</button>
      <button id="heart" class="ib" aria-label="Semibrevis at the pulse: 60 per minute" title="Semibrevis = 60 per minute, a resting pulse (Gaffurius takes the semibrevis as one heartbeat)"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 21.2s-7.6-4.7-9.7-9.4C.8 8.4 2.9 4.8 6.5 4.8c2.2 0 3.7 1.3 5.5 3.3 1.8-2 3.3-3.3 5.5-3.3 3.6 0 5.7 3.6 4.2 7-2.1 4.7-9.7 9.4-9.7 9.4Z"/></svg></button>
    </div>
    </div>
    </div>
    <div class="tp-tools">
      <div class="podg" id="podSound">
        <div class="pop" id="popVol"><button type="button" class="ib" id="volBtn" aria-haspopup="true" aria-expanded="false" aria-label="Volume" title="Volume: hover (on a touch screen, tap) for the slider"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3.5 9.2h3.9L12.6 5v14l-5.2-4.2H3.5Zm11.6-1.1a5.5 5.5 0 0 1 0 7.8l-1.2-1.2a3.8 3.8 0 0 0 0-5.4Zm2.7-2.7a9.3 9.3 0 0 1 0 13.2l-1.2-1.2a7.6 7.6 0 0 0 0-10.8Z"/></svg></button>
          <div class="popbody"><div class="volbox"><input type="range" id="vol" min="0" max="100" step="1" aria-label="Volume"></div></div></div>
        <label class="ctl hzctl" title="The pitch of a′ in Hz">a′<span class="eqs"> =</span><input type="number" id="ref" min="100" max="1000" step="any" inputmode="decimal" aria-label="Pitch of a′ in Hz">Hz</label>
        <button id="toggleSet" aria-expanded="false" aria-controls="tpSide" title="Show or hide all the sound settings">Sound<svg class="chev" viewBox="0 0 12 12" aria-hidden="true"><path d="M2 4.2 6 8.4 10 4.2 8.9 3.1 6 6.1 3.1 3.1Z"/></svg></button>
      </div>
    </div>
  </section>

  <section class="tp-side" id="tpSide" aria-label="Sound settings" hidden>
    <div class="mixcol" id="mixCol">
      <div class="tg">Mixer</div>
      <div class="mxr gen"><label class="mxn" for="reg" title="The sound of every voice that is set to General">General</label><span class="mxg"></span><select id="reg"><option value="gedackt">Gedackt 8′ (stopped flute)</option><option value="principal">Principal 8′</option><option value="plenum">Principal chorus (8′ 4′ 2′)</option><option value="flute">Open flute 8′</option><option value="regal">Regal (soft reed)</option><option value="sine">Sine</option><option value="custom">Your own (drawbars)</option></select><span class="mxg"></span></div>
      <div class="mixlist" id="mixList"></div>
    </div>
    <div class="tcol" id="soundCol">
      <label class="check"><input type="checkbox" id="audition"> Hear notes while editing</label>
    </div>
    <div class="tcol" id="toneCol">
      <div class="tg">Tone</div>
      <label for="bright">Brightness</label><input type="range" id="bright" min="0" max="100" step="1"><output id="bo"></output>
      <label for="room">Room</label><input type="range" id="room" min="0" max="100" step="1"><output id="ro"></output>
      <div class="tune" id="tune"></div>
    </div>
  </section>

  <div id="toast" role="status" aria-live="polite"></div>
</main>`);
  if (!document.getElementById('pagerule')) document.head.insertAdjacentHTML('beforeend', '<style id="pagerule">@page{size:A4 portrait;margin:0}</style>');
  document.title = APP.name;
}
let EMBED = false;
try { EMBED = window.self !== window.top; } catch (e) { EMBED = true; }
if (EMBED) document.documentElement.classList.add('embedded');

/* Pieces shipped with the app: APP.pieces, files in games/choirbook/ (ChoirBook ships none now: everything comes from the library).
   APP.first: the piece shown on a first visit. APP.moved: old piece keys (saved state, favourites, old links) and the key that replaces each. */
const PIECES = APP.pieces || [];
const FIRST = APP.first || PIECES[0] || null;
const MOVED = APP.moved || {};

/* Glyph outlines in staff-space units, y pointing down. b = [left, top, right, bottom]. */
const GLY = {"Mx":{"d":"M2.456 -0.684H2.42C2.396 -0.684 2.38 -0.664 2.38 -0.64V-0.54H0.12V-0.64C0.12 -0.664 0.1 -0.684 0.076 -0.684H0.04C0.02 -0.684 0 -0.664 0 -0.64V0.644C0 0.668 0.02 0.688 0.04 0.688H0.076C0.1 0.688 0.12 0.668 0.12 0.644V0.544H2.38V3.504C2.38 3.528 2.396 3.548 2.42 3.548H2.456C2.48 3.548 2.5 3.528 2.5 3.504V-0.64C2.5 -0.664 2.48 -0.684 2.456 -0.684ZM2.38 -0.292V0.3H0.12V-0.292Z","b":[0.0,-0.684,2.5,3.548]},"L":{"d":"M1.256 -0.684H1.22C1.196 -0.684 1.18 -0.664 1.18 -0.64V-0.54H0.12V-0.64C0.12 -0.664 0.1 -0.684 0.076 -0.684H0.04C0.02 -0.684 0 -0.664 0 -0.64V0.644C0 0.668 0.02 0.688 0.04 0.688H0.076C0.1 0.688 0.12 0.668 0.12 0.644V0.544H1.18V3.504C1.18 3.528 1.196 3.548 1.22 3.548H1.256C1.28 3.548 1.3 3.528 1.3 3.504V-0.64C1.3 -0.664 1.28 -0.684 1.256 -0.684ZM1.18 -0.292V0.3H0.12V-0.292Z","b":[0.0,-0.684,1.3,3.548]},"B":{"d":"M1.26 -0.688H1.224C1.2 -0.688 1.18 -0.668 1.18 -0.644V-0.544H0.12V-0.644C0.12 -0.668 0.104 -0.688 0.08 -0.688H0.044C0.02 -0.688 0 -0.668 0 -0.644V0.64C0 0.664 0.02 0.684 0.044 0.684H0.08C0.104 0.684 0.12 0.664 0.12 0.64V0.54H1.18V0.64C1.18 0.664 1.2 0.684 1.224 0.684H1.26C1.28 0.684 1.3 0.664 1.3 0.64V-0.644C1.3 -0.668 1.28 -0.688 1.26 -0.688ZM1.18 -0.296V0.296H0.12V-0.296Z","b":[0.0,-0.688,1.3,0.684]},"S":{"d":"M0.68 -0.724C0.672 -0.736 0.66 -0.74 0.648 -0.74C0.632 -0.736 0.624 -0.732 0.616 -0.724L0.008 -0.028C0.004 -0.016 0 -0.008 0 0C0 0.016 0.004 0.02 0.008 0.028L0.616 0.724C0.624 0.732 0.636 0.736 0.648 0.736C0.66 0.736 0.672 0.732 0.68 0.724L1.272 0.028C1.276 0.02 1.28 0.012 1.28 0C1.28 -0.008 1.276 -0.02 1.272 -0.028ZM0.74 0.468 0.24 -0.108 0.56 -0.472 1.04 0.108Z","b":[0.0,-0.74,1.28,0.736]},"M":{"d":"M1.272 -0.028 0.712 -0.712V-3.504C0.712 -3.524 0.692 -3.544 0.668 -3.544H0.632C0.608 -3.544 0.592 -3.524 0.592 -3.504V-0.712L0.008 -0.028C0 -0.02 0 -0.008 0 0C0 0.012 0 0.02 0.008 0.028L0.616 0.724C0.624 0.732 0.636 0.736 0.648 0.736C0.66 0.736 0.672 0.732 0.68 0.724L1.272 0.028C1.276 0.02 1.28 0.012 1.28 0C1.28 -0.008 1.276 -0.02 1.272 -0.028ZM0.74 0.468 0.24 -0.108 0.56 -0.472 1.04 0.108Z","b":[0.0,-3.544,1.28,0.736]},"Sm":{"d":"M1.272 -0.028 0.712 -0.712V-3.504C0.712 -3.524 0.692 -3.544 0.668 -3.544H0.632C0.608 -3.544 0.588 -3.524 0.588 -3.504V-0.712L0.008 -0.028C0 -0.02 0 -0.008 0 0C0 0.012 0 0.02 0.008 0.028L0.616 0.724C0.624 0.732 0.636 0.736 0.648 0.736C0.66 0.736 0.672 0.732 0.68 0.724L1.272 0.028C1.276 0.02 1.28 0.012 1.28 0C1.28 -0.008 1.276 -0.02 1.272 -0.028Z","b":[0.0,-3.544,1.28,0.736]},"F":{"d":"M1.384 -2.16 0.712 -3.508C0.696 -3.512 0.692 -3.54 0.668 -3.54C0.664 -3.54 0.656 -3.544 0.652 -3.544C0.648 -3.544 0.644 -3.54 0.64 -3.54C0.608 -3.54 0.588 -3.52 0.588 -3.496V-0.708L0.008 -0.024C0 -0.016 0 -0.004 0 0.004C0 0.016 0 0.024 0.008 0.032L0.616 0.728C0.624 0.736 0.636 0.744 0.648 0.744C0.66 0.744 0.672 0.736 0.68 0.728L1.272 0.032C1.276 0.024 1.28 0.016 1.28 0.004C1.28 -0.004 1.276 -0.016 1.272 -0.024L0.708 -0.708V-3.22L1.268 -2.1C1.28 -2.08 1.304 -2.064 1.328 -2.064C1.336 -2.064 1.344 -2.068 1.356 -2.072C1.38 -2.084 1.392 -2.108 1.392 -2.132C1.392 -2.144 1.388 -2.152 1.384 -2.16Z","b":[0.0,-3.544,1.392,0.744]},"rL":{"d":"M0.192 -0.936C0.192 -0.972 0.164 -1 0.128 -1H0.064C0.028 -1 0 -0.972 0 -0.936V0.936C0 0.972 0.028 1 0.064 1H0.128C0.164 1 0.192 0.972 0.192 0.936Z","b":[0.0,-1.0,0.192,1.0]},"rB":{"d":"M0.192 -0.936C0.192 -0.972 0.164 -1 0.128 -1H0.064C0.028 -1 0 -0.972 0 -0.936V-0.064C0 -0.028 0.028 0 0.064 0H0.128C0.164 0 0.192 -0.028 0.192 -0.064Z","b":[0.0,-1.0,0.192,0.0]},"rS":{"d":"M0.192 -0.936C0.192 -0.972 0.164 -1 0.128 -1H0.064C0.028 -1 0 -0.972 0 -0.936V-0.564C0 -0.528 0.028 -0.5 0.064 -0.5H0.128C0.164 -0.5 0.192 -0.528 0.192 -0.564Z","b":[0.0,-1.0,0.192,-0.5]},"rM":{"d":"M0.192 -0.436C0.192 -0.472 0.164 -0.5 0.128 -0.5H0.064C0.028 -0.5 0 -0.472 0 -0.436V-0.064C0 -0.028 0.028 0 0.064 0H0.128C0.164 0 0.192 -0.028 0.192 -0.064Z","b":[0.0,-0.5,0.192,0.0]},"rSm":{"d":"M0.512 -0.54 0.156 -0.656C0.152 -0.66 0.144 -0.66 0.14 -0.66H0.064C0.028 -0.66 0 -0.632 0 -0.596V-0.064C0 -0.028 0.028 0 0.064 0H0.128C0.164 0 0.192 -0.028 0.192 -0.064V-0.444L0.448 -0.356C0.456 -0.352 0.46 -0.352 0.468 -0.352C0.496 -0.352 0.524 -0.372 0.532 -0.396L0.552 -0.46C0.552 -0.464 0.556 -0.472 0.556 -0.476C0.556 -0.504 0.54 -0.532 0.512 -0.54Z","b":[0.0,-0.66,0.556,0.0]},"rF":{"d":"M0.044 -0.54C0.016 -0.532 0 -0.504 0 -0.476C0 -0.472 0.004 -0.464 0.004 -0.46L0.024 -0.396C0.032 -0.372 0.06 -0.352 0.088 -0.352C0.096 -0.352 0.1 -0.352 0.108 -0.356L0.364 -0.444V-0.064C0.364 -0.028 0.392 0 0.428 0H0.492C0.528 0 0.556 -0.028 0.556 -0.064V-0.596C0.556 -0.632 0.528 -0.66 0.492 -0.66H0.416C0.412 -0.66 0.404 -0.66 0.4 -0.656Z","b":[0.0,-0.66,0.556,0.0]},"gP":{"d":"M0.916 -0.356C0.988 -0.352 1.052 -0.332 1.1 -0.304C1.104 -0.304 1.108 -0.3 1.112 -0.3C1.12 -0.3 1.132 -0.304 1.14 -0.308C1.204 -0.348 1.292 -0.496 1.292 -0.524C1.292 -0.544 1.288 -0.548 1.284 -0.552C1.212 -0.604 1.132 -0.632 1.044 -0.632C1.028 -0.632 1.012 -0.628 0.996 -0.628L1.016 -0.668C1.092 -0.832 1.188 -1.036 1.188 -1.236C1.188 -1.256 1.188 -1.28 1.184 -1.3C1.164 -1.512 1.004 -1.828 0.864 -2.076C0.96 -2.232 1.02 -2.404 1.08 -2.584C1.116 -2.704 1.208 -3.024 1.208 -3.288C1.208 -3.508 1.148 -3.688 0.944 -3.688C0.924 -3.688 0.904 -3.688 0.884 -3.684C0.512 -3.628 0.4 -3.24 0.372 -3.092C0.36 -3.036 0.356 -2.976 0.356 -2.92C0.356 -2.652 0.464 -2.396 0.588 -2.164L0.704 -1.968C0.5 -1.72 0.228 -1.52 0.076 -1.228C0.032 -1.136 0 -1.036 0 -0.936V-0.916C0.008 -0.564 0.244 -0.496 0.244 -0.496C0.244 -0.496 0.256 -0.484 0.272 -0.484C0.284 -0.484 0.3 -0.492 0.316 -0.508C0.36 -0.552 0.376 -0.6 0.384 -0.612C0.388 -0.62 0.396 -0.636 0.396 -0.64C0.396 -0.648 0.388 -0.66 0.372 -0.672C0.308 -0.672 0.124 -0.828 0.124 -1.04C0.124 -1.056 0.124 -1.072 0.128 -1.088C0.18 -1.448 0.52 -1.652 0.74 -1.908C0.848 -1.732 0.96 -1.548 1.012 -1.356C1.036 -1.272 1.048 -1.192 1.048 -1.104C1.048 -0.972 1.02 -0.84 0.956 -0.696L0.92 -0.612C0.796 -0.572 0.668 -0.48 0.544 -0.32C0.44 -0.188 0.4 -0.056 0.4 0.08C0.4 0.188 0.428 0.3 0.468 0.408C0.524 0.556 0.716 0.676 0.88 0.676H0.904C1.108 0.66 1.356 0.432 1.356 0.084C1.356 0.024 1.348 -0.04 1.332 -0.104C1.332 -0.104 1.204 -0.116 1.108 -0.116C1.06 -0.116 1.016 -0.112 1.004 -0.104C0.996 -0.104 0.988 -0.092 0.976 -0.08C0.944 -0.16 0.916 -0.244 0.916 -0.336ZM0.824 -2.144C0.756 -2.268 0.692 -2.364 0.664 -2.412C0.604 -2.508 0.492 -2.848 0.492 -3.128C0.492 -3.264 0.52 -3.388 0.592 -3.46C0.632 -3.5 0.7 -3.52 0.768 -3.52C0.852 -3.52 0.94 -3.488 0.992 -3.42C1.06 -3.328 1.084 -3.212 1.084 -3.096C1.084 -3.012 1.072 -2.928 1.06 -2.848C1.024 -2.636 0.964 -2.424 0.872 -2.228ZM0.596 -0.26C0.66 -0.324 0.752 -0.356 0.84 -0.36C0.816 -0.264 0.804 -0.168 0.804 -0.084C0.804 0.012 0.824 0.092 0.876 0.14C0.884 0.144 0.904 0.144 0.924 0.144C0.964 0.144 1.024 0.14 1.068 0.14C1.108 0.14 1.14 0.144 1.144 0.156C1.156 0.184 1.164 0.252 1.164 0.312C1.164 0.364 1.16 0.408 1.144 0.408C1.124 0.412 1.088 0.416 1.048 0.416C0.88 0.416 0.596 0.34 0.596 -0.184Z","b":[0.0,-3.688,1.356,0.676]},"fP":{"d":"M1.94 -0.484C1.948 -0.5 1.952 -0.512 1.952 -0.528C1.952 -0.552 1.944 -0.576 1.928 -0.608C1.904 -0.656 1.704 -1.008 1.668 -1.06L1.644 -1.092V-2.324C1.644 -2.344 1.624 -2.364 1.604 -2.364H1.552C1.528 -2.364 1.512 -2.344 1.512 -2.324V-1.136C1.48 -1.12 1.448 -1.084 1.416 -1.02L1.096 -0.46C1.092 -0.436 1.072 -0.42 1.072 -0.396C1.072 -0.38 1.08 -0.36 1.096 -0.332C1.132 -0.272 1.284 0.008 1.308 0.044C1.32 0.06 1.324 0.072 1.324 0.08C1.324 0.088 1.32 0.096 1.308 0.112C1.308 0.112 1.308 0.116 1.088 0.504C1.08 0.524 1.072 0.544 1.072 0.568C1.072 0.588 1.076 0.608 1.088 0.624C1.12 0.664 1.336 1.04 1.368 1.088L1.388 1.12V4.236C1.388 4.26 1.404 4.276 1.428 4.276H1.48C1.5 4.276 1.52 4.26 1.52 4.236V1.14C1.548 1.12 1.58 1.088 1.616 1.032C1.756 0.812 1.936 0.468 1.936 0.468C1.936 0.468 1.944 0.452 1.944 0.42C1.944 0.396 1.94 0.36 1.916 0.324C1.864 0.24 1.72 -0.02 1.72 -0.02C1.712 -0.036 1.704 -0.048 1.704 -0.064C1.704 -0.076 1.708 -0.088 1.716 -0.104ZM1.312 -0.54 1.468 -0.804 1.716 -0.388 1.556 -0.116ZM0.864 -0.72C0.84 -0.72 0.82 -0.716 0.816 -0.664C0.808 -0.588 0.792 -0.508 0.696 -0.508H0.228C0.192 -0.508 0.144 -0.536 0.132 -0.64V-0.68C0.132 -0.704 0.108 -0.72 0.084 -0.72H0.048C0.02 -0.72 0 -0.704 0 -0.68V0.704C0 0.724 0.02 0.744 0.048 0.744H0.084C0.108 0.744 0.132 0.724 0.132 0.704V0.632C0.152 0.54 0.196 0.54 0.224 0.54H0.708C0.748 0.54 0.788 0.552 0.816 0.632V3.776C0.816 3.848 0.836 3.848 0.864 3.848H0.896C0.924 3.848 0.944 3.848 0.944 3.776V-0.644C0.944 -0.712 0.924 -0.72 0.896 -0.72ZM0.228 0.212C0.192 0.212 0.144 0.184 0.132 0.08V-0.088C0.152 -0.18 0.196 -0.18 0.224 -0.18H0.708C0.748 -0.18 0.788 -0.168 0.816 -0.088V0.064C0.808 0.136 0.792 0.212 0.696 0.212ZM1.556 0.824 1.312 0.4 1.468 0.136 1.716 0.552Z","b":[0.0,-2.364,1.952,4.276]},"c1":{"d":"M0.928 1.256C0.952 1.256 0.976 1.256 0.976 1.188V-2.16C0.976 -2.228 0.952 -2.228 0.928 -2.228H0.892C0.864 -2.228 0.84 -2.228 0.84 -2.16V-1.252C0.832 -1.18 0.82 -1.104 0.72 -1.104H0.236C0.196 -1.104 0.148 -1.132 0.136 -1.236V-3.132C0.136 -3.2 0.112 -3.2 0.084 -3.2H0.052C0.024 -3.2 0 -3.2 0 -3.132V1.328C0 1.396 0.024 1.396 0.052 1.396H0.084C0.112 1.396 0.136 1.396 0.136 1.328V1.228C0.144 1.156 0.16 1.076 0.256 1.076H0.72C0.82 1.076 0.832 1.116 0.84 1.188C0.84 1.256 0.864 1.256 0.892 1.256ZM0.732 -0.696C0.772 -0.696 0.816 -0.684 0.84 -0.604V-0.452C0.84 -0.436 0.836 -0.42 0.832 -0.404C0.816 -0.332 0.772 -0.312 0.74 -0.312H0.256C0.16 -0.312 0.144 -0.388 0.136 -0.46V-0.604C0.16 -0.696 0.204 -0.696 0.232 -0.696ZM0.256 0.676C0.16 0.676 0.144 0.6 0.136 0.528V0.44C0.14 0.376 0.156 0.308 0.224 0.292H0.732C0.744 0.292 0.752 0.292 0.764 0.296C0.824 0.316 0.836 0.38 0.84 0.44V0.544C0.828 0.648 0.78 0.676 0.74 0.676Z","b":[0.0,-3.2,0.976,1.396]},"c2":{"d":"M0.892 2.188H0.928C0.952 2.188 0.976 2.188 0.976 2.12V-2.176C0.976 -2.244 0.952 -2.244 0.928 -2.244H0.892C0.864 -2.244 0.84 -2.244 0.84 -2.176V-1.228C0.832 -1.156 0.82 -1.076 0.72 -1.076H0.256C0.16 -1.076 0.144 -1.156 0.136 -1.228V-3.132C0.136 -3.2 0.112 -3.2 0.084 -3.2H0.052C0.024 -3.2 0 -3.2 0 -3.132V2.332C0 2.4 0.024 2.4 0.052 2.4H0.084C0.112 2.4 0.136 2.4 0.136 2.332V1.196C0.148 1.092 0.196 1.064 0.236 1.064H0.72C0.82 1.064 0.832 1.14 0.84 1.212V2.12C0.84 2.188 0.864 2.188 0.892 2.188ZM0.84 -0.544V-0.44C0.836 -0.38 0.824 -0.316 0.764 -0.296C0.752 -0.292 0.744 -0.292 0.732 -0.292H0.224C0.156 -0.308 0.14 -0.376 0.136 -0.44V-0.528C0.144 -0.6 0.16 -0.676 0.256 -0.676H0.74C0.78 -0.676 0.828 -0.648 0.84 -0.544ZM0.84 0.452V0.604C0.816 0.684 0.772 0.696 0.732 0.696H0.232C0.204 0.696 0.16 0.696 0.136 0.604V0.46C0.144 0.388 0.16 0.312 0.256 0.312H0.74C0.772 0.312 0.816 0.332 0.832 0.404C0.836 0.42 0.84 0.436 0.84 0.452Z","b":[0.0,-3.2,0.976,2.4]},"c3":{"d":"M0.892 -2.228C0.864 -2.228 0.84 -2.228 0.84 -2.16V-1.252C0.832 -1.18 0.82 -1.104 0.72 -1.104H0.236C0.196 -1.104 0.148 -1.132 0.136 -1.236V-3.132C0.136 -3.2 0.112 -3.2 0.084 -3.2H0.052C0.024 -3.2 0 -3.2 0 -3.132V3.132C0 3.2 0.024 3.2 0.052 3.2H0.084C0.112 3.2 0.136 3.2 0.136 3.132V1.228C0.144 1.156 0.16 1.076 0.256 1.076H0.72C0.82 1.076 0.832 1.156 0.84 1.228V2.176C0.84 2.244 0.864 2.244 0.892 2.244H0.928C0.952 2.244 0.976 2.244 0.976 2.176V-2.16C0.976 -2.228 0.952 -2.228 0.928 -2.228ZM0.84 -0.452C0.84 -0.436 0.836 -0.42 0.832 -0.404C0.816 -0.332 0.772 -0.312 0.74 -0.312H0.256C0.16 -0.312 0.144 -0.388 0.136 -0.46V-0.604C0.16 -0.696 0.204 -0.696 0.232 -0.696H0.732C0.772 -0.696 0.816 -0.684 0.84 -0.604ZM0.84 0.544C0.828 0.648 0.78 0.676 0.74 0.676H0.256C0.16 0.676 0.144 0.6 0.136 0.528V0.44C0.14 0.376 0.156 0.308 0.224 0.292H0.732C0.744 0.292 0.752 0.292 0.764 0.296C0.824 0.316 0.836 0.38 0.84 0.44Z","b":[0.0,-3.2,0.976,3.2]},"c4":{"d":"M0.892 -2.188C0.864 -2.188 0.84 -2.188 0.84 -2.12V-1.212C0.832 -1.14 0.82 -1.064 0.72 -1.064H0.236C0.196 -1.064 0.148 -1.092 0.136 -1.196V-2.332C0.136 -2.4 0.112 -2.4 0.084 -2.4H0.052C0.024 -2.4 0 -2.4 0 -2.332V3.132C0 3.2 0.024 3.2 0.052 3.2H0.084C0.112 3.2 0.136 3.2 0.136 3.132V1.228C0.144 1.156 0.16 1.076 0.256 1.076H0.72C0.82 1.076 0.832 1.156 0.84 1.228V2.176C0.84 2.244 0.864 2.244 0.892 2.244H0.928C0.952 2.244 0.976 2.244 0.976 2.176V-2.12C0.976 -2.188 0.952 -2.188 0.928 -2.188ZM0.84 -0.452C0.84 -0.436 0.836 -0.42 0.832 -0.404C0.816 -0.332 0.772 -0.312 0.74 -0.312H0.256C0.16 -0.312 0.144 -0.388 0.136 -0.46V-0.604C0.16 -0.696 0.204 -0.696 0.232 -0.696H0.732C0.772 -0.696 0.816 -0.684 0.84 -0.604ZM0.84 0.544C0.828 0.648 0.78 0.676 0.74 0.676H0.256C0.16 0.676 0.144 0.6 0.136 0.528V0.44C0.14 0.376 0.156 0.308 0.224 0.292H0.732C0.744 0.292 0.752 0.292 0.764 0.296C0.824 0.316 0.836 0.38 0.84 0.44Z","b":[0.0,-2.4,0.976,3.2]},"c5":{"d":"M0.928 -1.276H0.892C0.864 -1.276 0.84 -1.276 0.84 -1.208C0.832 -1.136 0.82 -1.096 0.72 -1.096H0.256C0.16 -1.096 0.144 -1.176 0.136 -1.248V-1.348C0.136 -1.416 0.112 -1.416 0.084 -1.416H0.052C0.024 -1.416 0 -1.416 0 -1.348V3.112C0 3.18 0.024 3.18 0.052 3.18H0.084C0.112 3.18 0.136 3.18 0.136 3.112V1.216C0.148 1.112 0.196 1.084 0.236 1.084H0.72C0.82 1.084 0.832 1.16 0.84 1.232V2.14C0.84 2.208 0.864 2.208 0.892 2.208H0.928C0.952 2.208 0.976 2.208 0.976 2.14V-1.208C0.976 -1.276 0.952 -1.276 0.928 -1.276ZM0.256 -0.696H0.74C0.78 -0.696 0.828 -0.668 0.84 -0.564V-0.46C0.836 -0.4 0.824 -0.336 0.764 -0.316C0.752 -0.312 0.744 -0.312 0.732 -0.312H0.224C0.156 -0.328 0.14 -0.396 0.136 -0.46V-0.548C0.144 -0.62 0.16 -0.696 0.256 -0.696ZM0.732 0.676H0.232C0.204 0.676 0.16 0.676 0.136 0.584V0.44C0.144 0.368 0.16 0.292 0.256 0.292H0.74C0.772 0.292 0.816 0.312 0.832 0.384C0.836 0.4 0.84 0.416 0.84 0.432V0.584C0.816 0.664 0.772 0.676 0.732 0.676Z","b":[0.0,-1.416,0.976,3.18]},"n8":{"d":"M0.452 -0.988C0.404 -0.988 0.356 -0.984 0.316 -0.964C0.212 -0.924 0.156 -0.836 0.156 -0.74C0.156 -0.684 0.176 -0.628 0.22 -0.576C0.224 -0.576 0.228 -0.572 0.228 -0.564C0.228 -0.552 0.22 -0.548 0.204 -0.544C0.1 -0.508 0 -0.392 0 -0.28C0 -0.272 0.004 -0.252 0.008 -0.232C0.04 -0.084 0.232 0 0.368 0C0.424 0 0.488 -0.008 0.532 -0.024C0.644 -0.072 0.716 -0.176 0.716 -0.284C0.716 -0.332 0.704 -0.376 0.68 -0.42C0.664 -0.44 0.664 -0.46 0.664 -0.484C0.664 -0.508 0.672 -0.528 0.696 -0.548C0.732 -0.576 0.82 -0.608 0.82 -0.748C0.82 -0.948 0.532 -0.988 0.468 -0.988ZM0.356 -0.82C0.364 -0.888 0.42 -0.916 0.48 -0.92C0.548 -0.92 0.608 -0.9 0.64 -0.864C0.664 -0.84 0.676 -0.796 0.676 -0.76C0.672 -0.688 0.652 -0.568 0.584 -0.568C0.572 -0.568 0.552 -0.576 0.532 -0.584C0.492 -0.612 0.46 -0.652 0.428 -0.684C0.396 -0.72 0.356 -0.764 0.356 -0.82ZM0.22 -0.436C0.232 -0.452 0.252 -0.464 0.276 -0.464C0.284 -0.464 0.316 -0.448 0.332 -0.44C0.356 -0.424 0.376 -0.404 0.4 -0.384C0.444 -0.344 0.48 -0.3 0.5 -0.248C0.508 -0.228 0.516 -0.212 0.516 -0.192C0.516 -0.128 0.448 -0.048 0.368 -0.048C0.292 -0.048 0.184 -0.128 0.156 -0.256C0.152 -0.268 0.152 -0.276 0.152 -0.284C0.152 -0.328 0.168 -0.372 0.192 -0.404C0.196 -0.416 0.208 -0.428 0.22 -0.436Z","b":[0.0,-0.988,0.82,0.0]},"fl":{"d":"M0.82 0.58V-0.22C0.82 -0.352 0.752 -0.416 0.624 -0.504C0.492 -0.584 0.348 -0.604 0.292 -0.608C0.24 -0.608 0.236 -0.584 0.236 -0.572V-0.404C0.236 -0.3 0.272 -0.296 0.272 -0.296L0.44 -0.2C0.568 -0.132 0.744 -0.004 0.744 0.144C0.744 0.276 0.656 0.284 0.632 0.284C0.448 0.284 0.264 0.156 0.152 0.024C0.116 -0.012 0.108 -0.036 0.108 -0.048C0.108 -0.048 0.12 -1.416 0.12 -1.496C0.12 -1.58 0.12 -1.648 0.072 -1.652C0.008 -1.652 0 -1.56 0 -1.508V0.216C0.028 0.308 0.072 0.34 0.072 0.34C0.324 0.584 0.7 0.604 0.764 0.604C0.812 0.604 0.82 0.584 0.82 0.58Z","b":[0.0,-1.652,0.82,0.604]},"na":{"d":"M0 0.432C0.008 0.456 0.016 0.464 0.04 0.472L0.328 0.424V0.604C0.328 0.864 0.328 0.992 0.324 1C0.356 1.012 0.376 1.016 0.38 1.016C0.396 1.016 0.408 1.008 0.408 0.992V-0.428C0.404 -0.44 0.396 -0.456 0.38 -0.456C0.332 -0.456 0.276 -0.448 0.092 -0.412V-1.004C0.072 -1.008 0.056 -1.012 0.04 -1.012C0.032 -1.012 0.016 -1.008 0 -1.004ZM0.336 0.208 0.084 0.248C0.084 -0.048 0.084 -0.196 0.088 -0.196L0.336 -0.236Z","b":[0.0,-1.012,0.408,1.016]},"sh":{"d":"M0.948 -0.472C0.976 -0.484 0.996 -0.516 0.996 -0.54V-0.824C0.996 -0.844 0.984 -0.856 0.968 -0.856C0.96 -0.856 0.956 -0.856 0.948 -0.852C0.948 -0.852 0.868 -0.82 0.848 -0.816C0.82 -0.816 0.792 -0.836 0.792 -0.868V-1.356C0.792 -1.38 0.768 -1.4 0.736 -1.4C0.696 -1.4 0.672 -1.38 0.672 -1.356V-0.836C0.668 -0.796 0.656 -0.744 0.62 -0.72C0.572 -0.692 0.436 -0.636 0.368 -0.62C0.332 -0.62 0.32 -0.668 0.32 -0.7V-1.18C0.32 -1.204 0.292 -1.224 0.264 -1.224C0.224 -1.224 0.2 -1.204 0.2 -1.18V-0.64C0.2 -0.584 0.176 -0.544 0.152 -0.532C0.128 -0.52 0.048 -0.488 0.048 -0.488C0.02 -0.48 0 -0.448 0 -0.424V-0.14C0 -0.116 0.012 -0.104 0.032 -0.104C0.036 -0.104 0.044 -0.108 0.048 -0.108C0.048 -0.108 0.108 -0.132 0.136 -0.148C0.14 -0.148 0.144 -0.152 0.148 -0.152C0.176 -0.152 0.2 -0.112 0.2 -0.08V0.316C0.2 0.36 0.18 0.396 0.156 0.408C0.132 0.416 0.048 0.452 0.048 0.452C0.02 0.46 0 0.492 0 0.516V0.8C0 0.824 0.012 0.836 0.032 0.836C0.036 0.836 0.044 0.832 0.048 0.832C0.048 0.832 0.104 0.808 0.14 0.796C0.144 0.792 0.148 0.792 0.152 0.792C0.18 0.792 0.2 0.836 0.2 0.856V1.348C0.2 1.372 0.224 1.392 0.252 1.392C0.292 1.392 0.32 1.372 0.32 1.348V0.792C0.32 0.74 0.34 0.712 0.36 0.704L0.604 0.604C0.608 0.604 0.616 0.6 0.62 0.6C0.652 0.6 0.672 0.648 0.672 0.672V1.172C0.672 1.196 0.696 1.216 0.724 1.216C0.768 1.216 0.792 1.196 0.792 1.172V0.604C0.792 0.572 0.808 0.524 0.836 0.512C0.864 0.5 0.948 0.468 0.948 0.468C0.976 0.456 0.996 0.424 0.996 0.4V0.116C0.996 0.096 0.984 0.084 0.968 0.084C0.96 0.084 0.956 0.084 0.948 0.088L0.844 0.128C0.82 0.128 0.792 0.104 0.792 0.056V-0.316C0.792 -0.344 0.812 -0.42 0.844 -0.432ZM0.672 0.18C0.648 0.26 0.46 0.34 0.368 0.34C0.344 0.34 0.324 0.332 0.32 0.32C0.312 0.304 0.308 0.216 0.308 0.12C0.308 -0.004 0.312 -0.144 0.32 -0.176C0.328 -0.244 0.512 -0.328 0.612 -0.328C0.64 -0.328 0.664 -0.32 0.672 -0.304C0.68 -0.284 0.688 -0.184 0.688 -0.076C0.688 0.032 0.68 0.144 0.672 0.18Z","b":[0.0,-1.4,0.996,1.392]},"cu":{"d":"M0.04 -0.3C0.024 -0.276 0.004 -0.236 0.004 -0.208C0.004 -0.184 0.016 -0.168 0.06 -0.168C0.104 -0.168 0.148 -0.224 0.18 -0.264C0.216 -0.312 0.252 -0.36 0.292 -0.404C0.32 -0.436 0.34 -0.456 0.356 -0.456C0.372 -0.456 0.384 -0.44 0.4 -0.408L0.656 -0.032C0.668 -0.012 0.688 -0.004 0.712 -0.004C0.732 -0.004 0.756 -0.012 0.768 -0.024C0.788 -0.052 1.036 -0.384 1.064 -0.416C1.08 -0.432 1.092 -0.44 1.1 -0.44C1.112 -0.44 1.12 -0.428 1.132 -0.408C1.152 -0.384 1.356 -0.064 1.396 -0.024C1.416 -0.004 1.436 0 1.46 0C1.488 0 1.512 -0.008 1.524 -0.024C1.552 -0.056 2.404 -1.468 2.444 -1.528C2.452 -1.54 2.456 -1.556 2.456 -1.568C2.456 -1.584 2.452 -1.596 2.44 -1.608C2.424 -1.624 2.4 -1.644 2.376 -1.644C2.372 -1.644 2.324 -1.62 2.304 -1.6C2.272 -1.56 1.7 -0.592 1.652 -0.532C1.64 -0.52 1.636 -0.52 1.636 -0.516C1.616 -0.488 1.604 -0.476 1.596 -0.476C1.592 -0.476 1.588 -0.484 1.584 -0.492L1.56 -0.528C1.536 -0.564 1.368 -0.92 1.328 -0.964C1.308 -0.984 1.292 -0.992 1.272 -0.992C1.252 -0.992 1.232 -0.984 1.216 -0.964C1.184 -0.928 0.984 -0.58 0.948 -0.536C0.928 -0.508 0.908 -0.496 0.892 -0.496C0.872 -0.496 0.856 -0.516 0.844 -0.536C0.82 -0.568 0.616 -0.9 0.596 -0.936C0.596 -0.976 0.54 -0.988 0.512 -0.992C0.492 -0.992 0.48 -0.984 0.46 -0.956C0.432 -0.928 0.412 -0.888 0.392 -0.856C0.308 -0.728 0.228 -0.6 0.148 -0.472Z","b":[0.004,-1.644,2.456,0.0]},"cd":{"d":"M0.04 -0.688 0.148 -0.516C0.228 -0.388 0.308 -0.26 0.392 -0.132C0.412 -0.1 0.432 -0.06 0.46 -0.032C0.48 -0.004 0.492 0.004 0.512 0.004C0.54 0 0.596 -0.012 0.596 -0.052C0.616 -0.088 0.82 -0.42 0.844 -0.452C0.856 -0.472 0.872 -0.492 0.892 -0.492C0.908 -0.492 0.928 -0.48 0.948 -0.452C0.984 -0.408 1.184 -0.06 1.216 -0.024C1.232 -0.004 1.252 0.004 1.272 0.004C1.292 0.004 1.308 -0.004 1.328 -0.024C1.368 -0.068 1.536 -0.424 1.56 -0.46L1.584 -0.496C1.588 -0.504 1.592 -0.512 1.596 -0.512C1.604 -0.512 1.616 -0.5 1.636 -0.472C1.636 -0.468 1.64 -0.468 1.652 -0.456C1.7 -0.396 2.272 0.572 2.304 0.612C2.324 0.632 2.372 0.656 2.376 0.656C2.4 0.656 2.424 0.636 2.44 0.62C2.452 0.608 2.456 0.596 2.456 0.58C2.456 0.568 2.452 0.552 2.444 0.54C2.404 0.48 1.552 -0.932 1.524 -0.964C1.512 -0.98 1.488 -0.988 1.46 -0.988C1.436 -0.988 1.416 -0.984 1.396 -0.964C1.356 -0.924 1.152 -0.604 1.132 -0.58C1.12 -0.56 1.112 -0.548 1.1 -0.548C1.092 -0.548 1.08 -0.556 1.064 -0.572C1.036 -0.604 0.788 -0.936 0.768 -0.964C0.756 -0.976 0.732 -0.984 0.712 -0.984C0.688 -0.984 0.668 -0.976 0.656 -0.956L0.4 -0.58C0.384 -0.548 0.372 -0.532 0.356 -0.532C0.34 -0.532 0.32 -0.552 0.292 -0.584C0.252 -0.628 0.216 -0.676 0.18 -0.724C0.148 -0.764 0.104 -0.82 0.06 -0.82C0.016 -0.82 0.004 -0.804 0.004 -0.78C0.004 -0.752 0.024 -0.712 0.04 -0.688Z","b":[0.004,-0.988,2.456,0.656]}};
/* filled (coloured) note heads: the outer contour of the void shapes */
/* modern note heads: oval heads, stems on the right going up and on the left going down (the 'd' glyphs) */
{
  const r2 = v => Math.round(v * 1000) / 1000;
  const ell = (cx, rx, ry, rot, sw) => { const a = rot * Math.PI / 180, dx = rx * Math.cos(a), dy = rx * Math.sin(a);
    return `M${r2(cx + dx)} ${r2(dy)}A${rx} ${ry} ${rot} 1 ${sw} ${r2(cx - dx)} ${r2(-dy)}A${rx} ${ry} ${rot} 1 ${sw} ${r2(cx + dx)} ${r2(dy)}Z`; };
  const head = ell(0.65, 0.65, 0.45, -20, 1), hole = ell(0.65, 0.5, 0.19, -30, 0);
  const up = 'M1.13 -0.2V-3.5H1.25V-0.2Z', dn = 'M0.05 0.2V3.5H0.17V0.2Z';
  const flagU = 'M1.13 -3.5H1.25C1.33 -2.8 2.15 -2.45 1.9 -1.25C1.86 -2.15 1.45 -2.45 1.25 -2.55Z';
  const flagD = 'M0.05 3.5H0.17C0.25 2.8 1.07 2.45 0.82 1.25C0.78 2.15 0.37 2.45 0.17 2.55Z';
  const B = [0, -0.55, 1.3, 0.55], BU = [0, -3.5, 1.3, 0.55], BD = [0, -0.55, 1.3, 3.5];
  GLY.nS = {d: ell(0.75, 0.75, 0.5, 0, 1) + ell(0.75, 0.42, 0.27, 55, 0), b: [0, -0.5, 1.5, 0.5]};
  GLY.nB = {d: 'M0 -0.62H0.1V0.62H0Z M0.2 -0.62H0.3V0.62H0.2Z' + ell(1.15, 0.75, 0.5, 0, 1) + ell(1.15, 0.42, 0.27, 55, 0) + 'M2 -0.62H2.1V0.62H2Z M2.2 -0.62H2.3V0.62H2.2Z', b: [0, -0.62, 2.3, 0.62]};
  GLY.nL = {d: GLY.nB.d + 'M2.2 0.6H2.3V3.5H2.2Z', b: [0, -0.62, 2.3, 3.5]};
  GLY.nM = {d: head + hole + up, b: BU}; GLY.nMd = {d: head + hole + dn, b: BD};
  GLY.nQ = {d: head + up, b: BU}; GLY.nQd = {d: head + dn, b: BD};
  GLY.nE = {d: head + up + flagU, b: BU}; GLY.nEd = {d: head + dn + flagD, b: BD};
  void B;
}
GLY.F2 = {d: GLY.F.d + 'M0.708 -2.62L1.268 -1.5C1.28 -1.48 1.304 -1.464 1.328 -1.464C1.336 -1.464 1.344 -1.468 1.356 -1.472C1.38 -1.484 1.392 -1.508 1.392 -1.532C1.392 -1.544 1.388 -1.552 1.384 -1.56L0.708 -2.91Z', b: GLY.F.b};
for (const k of ['Mx','L','B','S','M']) GLY[k + 'c'] = {d: GLY[k].d.slice(0, GLY[k].d.indexOf('Z') + 1), b: GLY[k].b};
/* the semifusa (Samuel 2026-11-15): one flag (or hook) more than the fusa. White: a black head with two flags (the black
   fusa's shape); black notation: three flags; modern: a sixteenth; its rest: the fusa rest with a second hook */
function shiftPath(d, dy){
  const out = []; let cmd = '', k = 0;
  const per = {M: 2, L: 2, C: 2, S: 2, Q: 2, T: 2, H: 1, V: 1, A: 7, Z: 0};
  for (const tok of d.match(/[A-Za-z]|-?\d*\.?\d+(?:e-?\d+)?/g)) {
    if (/[A-Za-z]/.test(tok)) { cmd = tok.toUpperCase(); k = 0; out.push(tok); continue; }
    let v = +tok;
    const n = per[cmd] || 2;
    if ((cmd === 'V') || (cmd === 'A' && k % 7 === 6) || (n === 2 && k % 2 === 1)) v += dy;
    out.push((Math.round(v * 1000) / 1000).toString()); k++;
  }
  return out.join(' ').replace(/ ([A-Za-z]) /g, '$1').replace(/^([A-Za-z]) /, '$1').replace(/ ([A-Za-z])$/, '$1');
}
{
  const flag2 = GLY.F2.d.slice(GLY.F.d.length);
  GLY.Sf = {d: GLY.F2.d, b: GLY.F2.b};
  GLY.F3 = {d: GLY.F2.d + shiftPath(flag2, 0.45), b: GLY.F2.b};
  /* coloured small values (sesquialtera / triplet semiminima, fusa, semifusa): since Mc already uses the unflagged
     black diamond shape, coloured Sm (1/6) takes 1 flag (F), coloured F (1/12) takes 2 flags (Sf), coloured Sf takes 3 (F3) */
  GLY.Smc = {d: GLY.F.d, b: GLY.F.b};
  GLY.Fc = {d: GLY.Sf.d, b: GLY.Sf.b};
  GLY.Sfc = {d: GLY.F3.d, b: GLY.F3.b};
  /* Historical accidental styles: shO (Renaissance diagonal double-cross diesis), shX (early single diagonal cross), naO (square b quadratum) */
  const barP = (x1, y1, x2, y2, hw) => {
    const dx = x2 - x1, dy = y2 - y1, len = Math.hypot(dx, dy) || 1, nx = -dy / len * hw, ny = dx / len * hw;
    const r = n => Math.round(n * 1000) / 1000;
    return `M${r(x1 + nx)} ${r(y1 + ny)}L${r(x2 + nx)} ${r(y2 + ny)}L${r(x2 - nx)} ${r(y2 - ny)}L${r(x1 - nx)} ${r(y1 - ny)}Z`;
  };
  {
    /* Old Renaissance diesis (shO) and b quadratum (naO), sized to match modern sharp/natural height */
    const cx = 0.72, L = 0.88, s = 0.25, u = Math.SQRT1_2, vy = 1.24, hw = 0.072;
    GLY.shO = {
      d: barP(cx - L * u + s * u, (-L * u - s * u) * vy, cx + L * u + s * u, (L * u - s * u) * vy, hw) +
         barP(cx - L * u - s * u, (-L * u + s * u) * vy, cx + L * u - s * u, (L * u + s * u) * vy, hw) +
         barP(cx - L * u + s * u, (L * u + s * u) * vy, cx + L * u + s * u, (-L * u + s * u) * vy, hw) +
         barP(cx - L * u - s * u, (L * u - s * u) * vy, cx + L * u - s * u, (-L * u - s * u) * vy, hw),
      b: [0.02, -1.16, 1.42, 1.16]
    };
    GLY.shX = {
      d: barP(0.46 - 0.34, -0.34, 0.46 + 0.34, 0.34, 0.062) + barP(0.46 - 0.34, 0.34, 0.46 + 0.34, -0.34, 0.062),
      b: [0.06, -0.4, 0.86, 0.4]
    };
    GLY.naO = {
      d: 'M0.04 -1.32H0.16V0.62H0.04ZM0.48 -0.62H0.60V1.32H0.48ZM0.04 -0.50H0.60V-0.25H0.04ZM0.04 0.25H0.60V0.50H0.04Z',
      b: [0.04, -1.32, 0.60, 1.32]
    };
  }
  const flagU = 'M1.13 -3.5H1.25C1.33 -2.8 2.15 -2.45 1.9 -1.25C1.86 -2.15 1.45 -2.45 1.25 -2.55Z';
  const flagD = 'M0.05 3.5H0.17C0.25 2.8 1.07 2.45 0.82 1.25C0.78 2.15 0.37 2.45 0.17 2.55Z';
  GLY.nX = {d: GLY.nE.d + shiftPath(flagU, 0.6), b: GLY.nE.b};
  GLY.nXd = {d: GLY.nEd.d + shiftPath(flagD, -0.6), b: GLY.nEd.b};
  GLY.rSf = {d: shiftPath(GLY.rF.d, -0.32) + GLY.rF.d, b: [GLY.rF.b[0], GLY.rF.b[1] - 0.32, GLY.rF.b[2], GLY.rF.b[3]]};
}
/* modern rests (Samuel 2026-12-04): drawn from the middle line (y 0); a staff space is 1 */
{
  const dot = (cx, cy, r) => `M${cx - r} ${cy}A${r} ${r} 0 1 1 ${cx + r} ${cy}A${r} ${r} 0 1 1 ${cx - r} ${cy}Z`;
  GLY.mrS = {d: 'M0 -1H1.1V-0.5H0Z', b: [0, -1, 1.1, -0.5]};
  GLY.mrM = {d: 'M0 -0.5H1.1V0H0Z', b: [0, -0.5, 1.1, 0]};
  GLY.mrB = {d: 'M0 -1H0.48V0H0Z', b: [0, -1, 0.48, 0]};
  GLY.mrL = {d: 'M0 -1H0.48V1H0Z', b: [0, -1, 0.48, 1]};
  GLY.mrMx = {d: 'M0 -1H0.48V1H0Z M0.8 -1H1.28V1H0.8Z', b: [0, -1, 1.28, 1]};
  GLY.mrQ = {d: 'M0.32 -1.45L0.98 -0.62C0.72 -0.38 0.6 -0.18 0.6 0.02C0.6 0.22 0.72 0.4 0.98 0.62L0.9 0.7C0.62 0.52 0.36 0.56 0.36 0.82C0.36 1 0.48 1.2 0.66 1.42L0.6 1.46C0.3 1.24 0.08 1 0.08 0.74C0.08 0.44 0.36 0.32 0.62 0.36L0.12 -0.22C0.38 -0.46 0.48 -0.68 0.48 -0.88C0.48 -1.08 0.36 -1.28 0.26 -1.4Z', b: [0.08, -1.45, 0.98, 1.46]};
  const hook = (dx, dy) => `M${0.3 + dx} ${-0.32 + dy}C${0.55 + dx} ${-0.24 + dy} ${0.8 + dx} ${-0.34 + dy} ${0.98 + dx} ${-0.66 + dy}L${1.08 + dx} ${-0.6 + dy}C${0.86 + dx} ${-0.2 + dy} ${0.56 + dx} ${-0.12 + dy} ${0.3 + dx} ${-0.2 + dy}Z` + dot(0.32 + dx, -0.48 + dy, 0.2);
  GLY.mrE = {d: hook(0, 0) + 'M0.98 -0.64L1.08 -0.6L0.6 1.05H0.48Z', b: [0.12, -0.68, 1.08, 1.05]};
  GLY.mrX = {d: hook(0, 0) + hook(-0.2, 0.68) + 'M0.98 -0.64L1.08 -0.6L0.4 1.72H0.28Z', b: [-0.08, -0.68, 1.08, 1.72]};
}

const NATSC = 1.3;   /* the natural sign is drawn a little larger than its glyph (Samuel 2026-11-14) */
const accGlyph = k => {
  const s = typeof st !== 'undefined' ? st.accStyle : 'modern';
  if (s === 'old') return k === 'sh' ? 'shO' : k === 'na' ? 'naO' : k;
  return k;
};
const gw = k => { const g = accGlyph(k); return (GLY[g].b[2] - GLY[g].b[0]) * (g === 'na' ? NATSC : 1); };
const f = n => (Math.round(n * 1000) / 1000).toString();
const esc = s => String(s).replace(/[&<>"]/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
const EPS = 1e-6, eq = (a, b) => Math.abs(a - b) < 1e-4;
/* times are kept on a grid fine enough for every value: thirds, fifths, sevenths, and halvings down to 1/512 (a semiminima
   or a dotted minima under a proportion such as 8/5 needs 1/32 or finer; the old 1/5040 grid broke them) */
const rt = x => Math.round(x * 161280) / 161280;
const $ = s => document.querySelector(s);

/* Manuscript paper textures: selectable from the Paper swatch dropdown in Engraving */
const PAPER_TEXTURES = [
  ['vellum-cream',   '#F3E8CE', 'Warm Cream Vellum'],
  ['vellum-ivory',   '#F7EED9', 'Light Ivory Vellum'],
  ['vellum-chamois', '#F5EBD3', 'Fine Chamois Vellum'],
  ['vellum-chalk',   '#FAF4E4', 'Chalked Vellum'],
  ['vellum-gold',    '#EDE0C1', 'Stippled Golden Vellum'],
  ['laid',           '#F0E4C9', 'Laid & Chain-Line'],
  ['rag',            '#EAE0C8', 'Flecked Rag Pulp'],
  ['crisp',          '#F7F0DF', 'Bright Crisp Ivory'],
  ['classic',        '#EFE3C7', 'Cloudy Parchment']
];
const PAPER_URLS = {};
function makePaperUrl(kind){
  if (PAPER_URLS[kind]) return PAPER_URLS[kind];
  try {
    const rng = seed => { let s = seed >>> 0; return () => (s = (s * 1664525 + 1013904223) >>> 0) / 4294967296; };
    const noise = (seed, cell, w, h) => {
      const r = rng(seed), gw = Math.ceil(w / cell) + 2, gh = Math.ceil(h / cell) + 2, g = new Float32Array(gw * gh);
      for (let i = 0; i < g.length; i++) g[i] = r();
      return (x, y) => {
        const fx = x / cell, fy = y / cell, x0 = Math.floor(fx), y0 = Math.floor(fy), tx = fx - x0, ty = fy - y0;
        const ix = ((x0 % (gw - 1)) + gw - 1) % (gw - 1), iy = ((y0 % (gh - 1)) + gh - 1) % (gh - 1);
        const sx = tx * tx * (3 - 2 * tx), sy = ty * ty * (3 - 2 * ty);
        const a = g[iy * gw + ix], b = g[iy * gw + ix + 1], c = g[(iy + 1) * gw + ix], d = g[(iy + 1) * gw + ix + 1];
        return a + (b - a) * sx + (c - a + (a - b + d - c) * sx) * sy;
      };
    };
    const w = 384, h = 384, ox = 48, oy = 48, gw = w + ox, gh = h + oy, k = w / 1600;
    const fine = noise(21, kind === 'vellum-chamois' ? 0.95 : 1.25, w, h);
    const mid = noise(22, 3.6, w, h), streak = noise(23, 8.5, w, h), big = noise(13, 180 * k, w, h), fox = noise(14, 40 * k, w, h);
    const raw = rng(101);
    const src = new Float32Array(gw * gh * 3);
    for (let y = 0; y < gh; y++) for (let x = 0; x < gw; x++) {
      const i = (y * gw + x) * 3;
      let r = 243, g = 232, b = 206;
      if (kind === 'vellum-cream') {
        const pore = (fine(x, y) - 0.5) * 20 + (mid(x * 0.8, y * 0.8) - 0.5) * 8;
        const fol = raw() < 0.04 ? -15 : raw() > 0.955 ? 9 : 0, v = pore + fol;
        r = 243 + v; g = 232 + v * 0.95; b = 206 + v * 0.86;
      } else if (kind === 'vellum-ivory') {
        const pore = (fine(x, y) - 0.5) * 18 + (mid(x * 0.9, y * 0.9) - 0.5) * 7;
        const fol = raw() < 0.038 ? -14 : raw() > 0.95 ? 8 : 0, v = pore + fol;
        r = 247 + v; g = 238 + v * 0.96; b = 217 + v * 0.88;
      } else if (kind === 'vellum-chamois') {
        const pore = (fine(x, y) - 0.5) * 16 + (raw() - 0.5) * 11;
        r = 245 + pore; g = 235 + pore * 0.95; b = 211 + pore * 0.88;
      } else if (kind === 'vellum-chalk') {
        const pore = (fine(x, y) - 0.5) * 19 + (mid(x, y) - 0.5) * 6;
        const fol = raw() < 0.042 ? -15 : raw() > 0.95 ? 7 : 0, v = pore + fol;
        r = 250 + v; g = 244 + v * 0.96; b = 228 + v * 0.90;
      } else if (kind === 'vellum-gold') {
        const pore = (fine(x, y) - 0.5) * 22 + (mid(x * 0.8, y * 0.8) - 0.5) * 10;
        const fol = raw() < 0.045 ? -18 : raw() > 0.96 ? 10 : 0, v = pore + fol;
        r = 237 + v; g = 221 + v * 0.95; b = 186 + v * 0.85;
      } else if (kind === 'laid') {
        const wire = Math.sin(y * (2 * Math.PI / 4)) * 8.5;
        const cd = Math.abs((x % 48) - 24), chain = cd < 1.2 ? -10 : cd < 2.4 ? 4.5 : 0;
        const fib = (mid(x * 0.12, y * 1.8) - 0.5) * 13 + (fine(x, y) - 0.5) * 9, v = wire + chain + fib;
        r = 240 + v; g = 228 + v * 0.96; b = 201 + v * 0.88;
      } else if (kind === 'rag') {
        const fx = (streak(x * 0.14, y * 2.4) - 0.5) * 17, fy = (streak(x * 2.4, y * 0.14) - 0.5) * 14;
        const gr = (fine(x, y) - 0.5) * 13, fl = raw() < 0.012 ? -42 : raw() < 0.028 ? -20 : 0, v = fx + fy + gr;
        r = 234 + v + fl * 0.85; g = 222 + v * 0.95 + fl * 0.95; b = 196 + v * 0.9 + fl * 1.1;
      } else if (kind === 'crisp') {
        const tooth = (fine(x, y) - 0.5) * 14 + (raw() - 0.5) * 8;
        r = 247 + tooth; g = 240 + tooth * 0.98; b = 223 + tooth * 0.92;
      } else {
        const n = (big(x, y) - 0.5) * 13 + (mid(x, y) - 0.5) * 6 + (fine(x, y) - 0.5) * 5;
        const laid = (mid(x * 0.15, y * 2.5) - 0.5) * 7, wv = (mid(x * 0.3, y * 0.3) - 0.5) * 60 * k;
        const fx = Math.max(0, fox(x + wv, y - wv) * 0.7 + big(x * 2, y * 2) * 0.3 - (1 - 0.05 * 2.6)) * 90;
        r = 239 + n + laid - fx * 0.4; g = 227 + n + laid - fx * 0.7; b = 199 + n * 1.2 + laid - fx;
      }
      src[i] = r; src[i + 1] = g; src[i + 2] = b;
    }
    const cv = document.createElement('canvas'); cv.width = w; cv.height = h;
    const cx = cv.getContext('2d'), img = cx.createImageData(w, h), d = img.data;
    const at = (x, y, c) => src[(y * gw + x) * 3 + c];
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
      const tx = x < ox ? x / ox : 1, ty = y < oy ? y / oy : 1, i = (y * w + x) * 4;
      for (let c = 0; c < 3; c++) {
        const row = yy => at(x, yy, c) * tx + (x < ox ? at(x + w, yy, c) * (1 - tx) : 0);
        d[i + c] = row(y) * ty + (y < oy ? row(y + h) * (1 - ty) : 0);
      }
      d[i + 3] = 255;
    }
    cx.putImageData(img, 0, 0);
    return (PAPER_URLS[kind] = `url(${cv.toDataURL('image/jpeg', 0.88)})`);
  } catch (e) { return 'none'; }
}
makePaperUrl('vellum-cream');

/* ------------------------------------------------------------------ */
/* Vocabulary                                                          */
/* ------------------------------------------------------------------ */
/* bottom = diatonic step of the bottom staff line (C4 = 28); pos = staff position of the clef's own line */
const CLEFS = {
  treble8:  {bottom:23, g:'gP', pos:2, oct:true},
  treble:   {bottom:30, g:'gP', pos:2},
  g1:       {bottom:32, g:'gP', pos:0},
  c1:       {bottom:28, g:'c1', pos:0},
  c2:       {bottom:26, g:'c2', pos:2},
  c3:       {bottom:24, g:'c3', pos:4},
  c4:       {bottom:22, g:'c4', pos:6},
  c5:       {bottom:20, g:'c5', pos:8},
  f3:       {bottom:20, g:'fP', pos:4},
  bass:     {bottom:18, g:'fP', pos:6},
  none:     {bottom:28, g:'c1', pos:0, none:true}
};
const MENS_CLEFS = ['c1','c2','c3','c4','f3','bass','treble'];
const KERN_CLEF = {G1:'g1', G2:'treble', Gv2:'treble8', G2v:'treble8', F4:'bass', F3:'f3', C1:'c1', C2:'c2', C3:'c3', C4:'c4', C5:'c5', none:'none', X:'none'};
const LETTERS = 'cdefgab';
const ACCG = {'-1':'fl', '0':'na', '1':'sh'};
const SHAPE_REST = {Mx:'rL', L:'rL', B:'rB', S:'rS', M:'rM', Sm:'rSm', F:'rF', Sf:'rSf'};
const STEMMED = {M:1, Sm:1, F:1, Sf:1, Mc:1};
const TAILED = {L:1, Lc:1, Mx:1, Mxc:1};

/* ------------------------------------------------------------------ */
/* Humdrum **kern reader                                               */
/* ------------------------------------------------------------------ */
function recipDur(tok){
  const m = tok.match(/(\d+)(?:%(\d+))?(\.*)/);
  if (!m) return null;
  let d;
  if (/^0+$/.test(m[1])) d = Math.pow(2, m[1].length);
  else d = (m[2] ? +m[2] : 1) / +m[1];
  const k = m[3].length;
  d *= 2 - Math.pow(0.5, k);
  return {d, dots: k, rational: !!m[2], rest: tok.slice(0, m.index) + tok.slice(m.index + m[0].length)};
}
function parsePitchAlt(rest){
  const pm = rest.match(/([a-gA-G])\1*/);
  if (/r/.test(rest) || !pm) return null;
  const L = pm[0], ch = L[0], idx = LETTERS.indexOf(ch.toLowerCase());
  const step = ch === ch.toLowerCase() ? 28 + 7 * (L.length - 1) + idx : 28 - 7 * L.length + idx;
  const after = rest.slice(rest.indexOf(L) + L.length);
  const am = after.match(/^(#+|-+|n)?(i)?(?:X([#\-n]))?/);
  let alt = null, ed = false, sg;
  if (am && am[1]) { alt = am[1][0] === '#' ? am[1].length : am[1][0] === '-' ? -am[1].length : 0; ed = !!am[2]; if (am[3]) sg = am[3]; }
  return sg ? {step, alt, ed, sg} : {step, alt, ed};
}
/* Note appearance, for the eye only (Clemens Goldberg's editions: a black note against a white one in the same chord
   marks the supplementary note, not coloration). Kern signifiers: N black, + white, j red. */
const LOOK_SIG = {black: 'N', white: '+', red: 'j'};
/* Division marks (Samuel 2026-11-25), as in the chant books, for any notation: after a note, a quarter bar (divisio minima, ,),
   a half bar (minor, ;), a whole bar (maior, :) or a double bar (finalis, ::). Kept as *div(x) after the note. */
const DIV_MARKS = [',', ';', ':', '::'];
const DIV_NAMES = {',': 'Quarter bar (divisio minima)', ';': 'Half bar (divisio minor)', ':': 'Full bar (divisio maior)', '::': 'Double bar (divisio finalis)'};
function lookOfTok(tok){ return tok.includes('N') ? 'black' : tok.includes('j') ? 'red' : tok.includes('+') ? 'white' : null; }
function parseNoteTok(raw){
  const parts = raw.trim().split(/\s+/);
  const tok = parts[0];
  const r = recipDur(tok);
  if (!r) return null;
  const rest = r.rest;
  const ev = {d: r.d, kd: r.d, dots: r.dots, rational: r.rational};
  ev.tieStart = tok.includes('['); ev.tieEnd = tok.includes(']'); ev.tieMid = tok.includes('_');
  ev.ferm = tok.includes(';');
  ev.signum = tok.includes('$'); /* signum congruentiae (no playback pause) */
  ev.colH = tok.includes('@');   /* coloured as written (CMME), user signifier */
  ev.cdot = ev.colH && tok.includes('Z');   /* a coloured note that keeps its dot: black, dotted, and sounding two thirds of the dotted value */
  { const lk = lookOfTok(tok); if (lk) ev.look = lk; }   /* how the note is shown only (black, white, red): no effect on its value */
  ev.altd = tok.includes('~');
  ev.dd = tok.includes('Y');      /* punctus divisionis: divides the perfection, adds nothing */
  ev.pa = tok.includes('W');      /* punctus additionis on an already-perfect value: keeps it perfect, adds nothing */
  ev.stemDirOvr = tok.includes('U') ? 'u' : tok.includes('J') ? 'd' : tok.includes('Q') ? 'n' : '';
  ev.stemSideOvr = tok.includes('K') ? 'l' : tok.includes('R') ? 'r' : '';
  ev.long = /l/.test(rest.replace(/[a-gA-G]/g, ''));
  ev.tupS = tok.includes('V'); ev.tupE = tok.includes('Z');
  const p0 = parsePitchAlt(rest);
  if (!p0) { ev.rest = true; return ev; }
  ev.step = p0.step; ev.alt = p0.alt; ev.ed = p0.ed; if (p0.sg) ev.sg = p0.sg;
  if (parts.length > 1) {
    const chord = [];
    for (let i = 1; i < parts.length; i++) {
      const ri = recipDur(parts[i]);
      const pi = parsePitchAlt(ri ? ri.rest : parts[i]);
      if (pi && pi.step !== ev.step && !chord.some(c => c.step === pi.step)) { const lk = lookOfTok(parts[i]); if (lk) pi.look = lk; chord.push(pi); }
    }
    if (chord.length) { chord.sort((a, b) => a.step - b.step); ev.chord = chord; }
  }
  return ev;
}
function prettyName(s){
  const m = String(s || '').match(/^([^,]+),\s*(.+)$/);
  return m ? m[2] + ' ' + m[1] : (s || '');
}
/* HTML entities in the reference records (JRP titles: mari&eacute;e) */
function decodeEnt(t){ const d = document.createElement('textarea'); d.innerHTML = t; return d.value; }
function defaultExt(){
  return {credits:{}, rests:{}, custos:[], lacunae:[], origText:{}, ann:[], ligKind:{}, variants:[], activeVer:'', chants:[], pass:[]};
}
function ensureExt(P){
  if (!P) return defaultExt();
  if (!P.ext || typeof P.ext !== 'object') P.ext = defaultExt();
  const d = defaultExt();
  for (const k of Object.keys(d)) if (P.ext[k] === undefined || P.ext[k] === null) P.ext[k] = d[k];
  return P.ext;
}
function extHasData(ext){
  if (!ext) return false;
  if (ext.credits && Object.values(ext.credits).some(v => v && String(v).trim())) return true;
  if (ext.rests && Object.keys(ext.rests).length) return true;
  if (ext.origText && Object.keys(ext.origText).length) return true;
  if (ext.ligKind && Object.keys(ext.ligKind).length) return true;
  if (ext.activeVer) return true;
  for (const k of ['custos','lacunae','ann','variants','chants','pass']) if (Array.isArray(ext[k]) && ext[k].length) return true;
  return false;
}
function parseKern(text){
  const lines = text.split(/\r?\n/);
  const meta = {};
  const ext = defaultExt();
  const voices = [];
  let cols = null;                 /* per column: {type:'kern', v} | {type:'text', v, verse} | {type:'other'} */
  const bars = [], sections = [], barNums = [];
  let pendingSection = null;
  for (const raw of lines) {
    const L = raw.replace(/\s+$/, '');
    if (!L) continue;
    if (L.startsWith('!!')) {
      let m = L.match(/^!!!EXT:\s*(.+)$/);
      if (m) {
        try {
          const obj = JSON.parse(m[1]);
          if (obj && typeof obj === 'object') {
            if (obj.credits) Object.assign(ext.credits, obj.credits);
            if (obj.rests) Object.assign(ext.rests, obj.rests);
            if (obj.origText) Object.assign(ext.origText, obj.origText);
            if (obj.ligKind) Object.assign(ext.ligKind, obj.ligKind);
            if (obj.activeVer) ext.activeVer = obj.activeVer;
            for (const k of ['custos','lacunae','ann','variants','chants','pass']) {
              if (Array.isArray(obj[k])) ext[k].push(...obj[k]);
            }
          }
        } catch (err) {}
        continue;
      }
      m = L.match(/^!!!([^:]+):\s*(.*)$/);
      if (m) { if (!(m[1] in meta)) meta[m[1]] = m[2].includes('&') ? decodeEnt(m[2]) : m[2]; continue; }
      m = L.match(/^!!section:\s*(.*)$/);
      if (m) pendingSection = m[1];
      continue;
    }
    const tok = L.split('\t');
    if (L.startsWith('**')) {
      cols = [];
      let last = null;
      for (const s of tok) {
        if (s === '**kern') {
          last = {name:null, abbr:'', kclef:null, events:[], mets:[], keys:[], clefs:[], verses:0, t:0};
          voices.push(last); cols.push({type:'kern', v:last});
        } else if ((s === '**text' || s === '**silbe') && last) {
          cols.push({type:'text', v:last, verse:last.verses++});
        } else cols.push({type:'other'});
      }
      continue;
    }
    if (!cols) continue;
    if (tok[0].startsWith('!')) continue;
    if (tok.some(s => s === '*^' || s === '*v')) {
      /* a voice dividing in two (divisi): only its first line is read */
      const nc = [];
      for (let i = 0; i < tok.length; ) {
        const c = cols[i] || {type:'other'};
        if (tok[i] === '*^') { nc.push(c, {type: c.type + 'X', v: c.v}); i++; }
        else if (tok[i] === '*v') {
          let j = i; while (j < tok.length && tok[j] === '*v') j++;
          const run = cols.slice(i, j);
          nc.push(run.find(x => x && !/X$/.test(x.type)) || run[0]);
          i = j;
        } else { nc.push(c); i++; }
      }
      cols = nc;
      continue;
    }
    if (tok[0].startsWith('*')) {
      tok.forEach((s, i) => {
        const c = cols[i];
        if (!c || c.type !== 'kern') return;
        const v = c.v;
        let m;
        if ((m = s.match(/^\*I"(.*)$/))) v.name = m[1].trim();
        else if ((m = s.match(/^\*I'(.*)$/))) v.abbr = m[1];
        else if ((m = s.match(/^\*clef(.+)$/))) v.clefs.push({t: v.t, c: m[1], ei: v.events.length});
        else if ((m = s.match(/^\*oclef(.+)$/))) { if (!v.oclef) v.oclef = m[1]; }
        else if ((m = s.match(/^\*k\[(.*)\]$/))) {
          const alts = {};
          (m[1].match(/[a-g](#+|-+)/g) || []).forEach(a => { alts[a[0]] = a[1][0] === '#' ? 1 : -1; });
          v.keys.push({t: v.t, alts, raw: m[1], ei: v.events.length});
        }
        else if ((m = s.match(/^\*met\((.*)\)$/))) v.mets.push({t: v.t, sign: m[1], ei: v.events.length});
        /* the modern equivalent of the sign before it (our own tandem, e.g. *mod(3/1)): printed in modern notation, and the barlines follow it */
        else if ((m = s.match(/^\*mod\((.*)\)$/))) { const q = v.mets[v.mets.length - 1]; if (q && eq(q.t, v.t) && m[1]) q.mod = m[1]; }
        else if ((m = s.match(/^\*M(\d+)\/(\d+)$/))) v.lastM = +m[1] / +m[2];
        else if (s === '*lig') { v.ligN = (v.ligN || 0) + 1; v.ligOn = v.ligN; }
        else if (s === '*Xlig') v.ligOn = 0;
        /* plainchant (Samuel 2026-11-25): *chant ... *Xchant around a passage of a voice written in square notation; *chclef(c3)
           the chant clef from the next note on; *neu(...) the next note's chant marks; *div(;) a division mark after the note before */
        else if (s === '*chant') v.chOn = true;
        else if (s === '*Xchant') v.chOn = false;
        else if ((m = s.match(/^\*chclef\((.*)\)$/))) v.pendChClef = m[1];
        else if ((m = s.match(/^\*neu\((.*)\)$/))) v.pendNeu = m[1];
        else if ((m = s.match(/^\*div\((.*)\)$/))) { const q = v.events[v.events.length - 1]; if (q && DIV_MARKS.includes(m[1])) q.div = m[1]; }
        else if (s === '*divisi') v.isSub = true;
      });
      continue;
    }
    if (tok[0].startsWith('=')) {
      const t = Math.max(...voices.map(v => v.t));
      const s = tok[0];
      if (t > EPS && !/-/.test(s)) bars.push({t: rt(t), type: (s.startsWith('==') || s.includes('||')) ? 'double' : s.includes('!') ? 'sec' : 'single'});
      { const bm = s.match(/^=+(\d+)/); if (bm && !barNums.some(b => b.n === +bm[1])) barNums.push({n: +bm[1], t: rt(t)}); }
      continue;
    }
    /* data line */
    const started = new Map();
    tok.forEach((s, i) => {
      const c = cols[i];
      if (!c || c.type !== 'kern' || s === '.') return;
      const ev = parseNoteTok(s);
      if (!ev) return;
      const v = c.v;
      ev.t = rt(v.t); ev.syl = [];
      if (v.ligOn && !ev.rest) ev.lig = v.ligOn;
      if (v.chOn) ev.ch = true;
      if (v.pendChClef) { if (v.chOn) ev.chClef = v.pendChClef; v.pendChClef = ''; }
      if (v.pendNeu) { if (!ev.rest) ev.neu = v.pendNeu; v.pendNeu = ''; }
      if (pendingSection !== null) { sections.push({t: ev.t, label: pendingSection}); pendingSection = null; }
      v.events.push(ev); v.t = rt(v.t + ev.d);
      started.set(v, ev);
    });
    tok.forEach((s, i) => {
      const c = cols[i];
      if (!c || c.type !== 'text' || s === '.' || s.startsWith('!')) return;
      const ev = started.get(c.v);
      if (ev) ev.syl[c.verse] = s;
    });
  }
  if (!voices.length) throw new Error('No **kern voices found in this file.');
  voices.forEach((v, i) => {
    v.end = v.t;
    if (v.name === null) v.name = 'Voice ' + (voices.length - i);
    { const c0 = v.clefs.find(q => q.t < EPS); v.kclef = c0 ? c0.c : null; }
  });
  const titleKey = Object.keys(meta).find(k => k === 'OTL') || Object.keys(meta).find(k => k.startsWith('OTL'));
  let title = (titleKey ? meta[titleKey] : 'Untitled').replace(/\s*\.\.\.\s*/g, ' … ');
  if (meta.OPR) title = meta.OPR + ': ' + title;
  const composer = prettyName(meta.COM || meta.COA || '');
  /* top voice first */
  const vs = voices.slice().reverse();
  vs.forEach((v, i) => {
    if (v.isSub && i > 0) {
      let p = i - 1;
      while (p > 0 && vs[p].isSub) p--;
      v.subOf = p;
    }
    delete v.isSub; delete v.chOn; delete v.pendChClef; delete v.pendNeu;
  });
  const end = Math.max(...vs.map(v => v.end));
  if (meta.ENC && !ext.credits.editor) ext.credits.editor = meta.ENC;
  if ((meta.SMS || meta.SCT) && !ext.credits.source) ext.credits.source = [meta.SMS, meta.SCT].filter(Boolean).join(' — ');
  if (meta.YEC && !ext.credits.licence) ext.credits.licence = meta.YEC;
  if (meta.ONB && !ext.credits.notes) ext.credits.notes = meta.ONB;
  const res = {title, composer, attributed: !meta.COM && !!meta.COA, voices: vs, bars: bars.filter(b => b.t < end - EPS), sections, end, meta, barNums, ext};
  /* a score with mensuration signs but no barlines at all (one written here) gets them by itself, at every perfection */
  if (!res.bars.length && !meta.BARS && end > EPS && vs.some(v => v.mets.length)) meta.BARS = 'auto';
  /* plainchant sections of the old kind (a separate GABC system, before 2026-11-25) become chant passages of real notes */
  if (ext.chants.length) legacyChants(res);
  autoRebar(res);
  fillBars(res);
  return res;
}

/* ------------------------------------------------------------------ */
/* Mensuration signs                                                   */
/* ------------------------------------------------------------------ */
/* A sign: its shape (O C, dot, stroke, reversed), a number or a proportion (3, 2, 3/2, 4/3), and, after a ';', the
   higher levels that no shape shows: ';mp' modus perfectus (a longa is three breves), ';xp' maximodus perfectus (a maxima
   is three longae). T tempus, P prolatio, M modus, X maximodus (2 or 3); p the proportion (written = sounding x p). */
function mensBase(sign){ return String(sign || '').split(';')[0]; }
function parseSpeedFactor(raw){
  if (!raw) return 1;
  const fr = String(raw).match(/^(\d+(?:\.\d+)?)\s*\/\s*(\d+(?:\.\d+)?)$/);
  if (fr) { const a = +fr[1], b = +fr[2]; return (a > 0 && b > 0) ? a / b : 1; }
  const n = +raw;
  return (n > 0 && isFinite(n)) ? n : 1;
}
function mensInfo(sign){
  const full = sign || '', s = mensBase(full), ext = full.slice(s.length);
  const circle = /O/.test(s), dot = /\./.test(s);
  const fr = s.match(/(\d+)\s*\/\s*(\d+)/), num = fr ? '' : (s.match(/\d+/) || [''])[0];
  /* under 3 and 3/2 the notes go in threes, as in tempus perfectum */
  const T = circle || num === '3' || (fr && +fr[1] === 3) ? 3 : 2;
  const P = dot ? 3 : 2;
  /* proportions: JRP gives sounding values, so written = sounding x p */
  const baseP = fr ? +fr[1] / +fr[2] : num === '3' ? 1.5 : num === '2' ? 2 : 1;
  const sfm = ext.match(/;sf=([0-9.]+(?:\/[0-9.]+)?)/);
  const sfRaw = sfm ? sfm[1] : '';
  const sf = parseSpeedFactor(sfRaw);
  const p = baseP * sf;
  const eqm = ext.match(/;eq=([MSBL])/);
  const M = /mp/.test(ext) ? 3 : 2, X = /xp/.test(ext) ? 3 : 2;
  return {T, P, p, baseP, sf, sfRaw, eq: eqm ? eqm[1] : '', M, X};
}
function metAt(v, t){
  let s = null;
  for (const m of v.mets) if (m.t <= t + EPS) s = m.sign;
  return s;
}

/* ------------------------------------------------------------------ */
/* From sounding durations to notated shapes                           */
/* ------------------------------------------------------------------ */
/* values in written semibreves for a mensuration */
function valueTable(T, P, M = 2, X = 2){
  const S = P === 3 ? 1.5 : 1, B = T * S, L = M * B;
  return [['Mx', X * L], ['L', L], ['B', B], ['S', S], ['M', 0.5], ['Sm', 0.25], ['F', 0.125], ['Sf', 0.0625]];
}
function shapeReal(w, T, P, M = 2, X = 2){
  const tab = valueTable(T, P, M, X), S = tab[3][1], B = tab[2][1], L = tab[1][1];
  for (const [g, v] of tab) if (eq(w, v)) return {g};
  if (T === 3 && eq(w, 2 * S)) return {g:'B', imp:true};
  if (M === 3 && eq(w, 2 * B)) return {g:'L', imp:true};
  if (X === 3 && eq(w, 2 * L)) return {g:'Mx', imp:true};
  if (P === 3 && eq(w, 1)) return {g:'S'};
  if (T === 3 && eq(w, 4 * S)) return {g:'L', col:true};
  for (const [g, v] of tab) {
    const imperfectLevel = g === 'B' ? T === 2 : g === 'S' ? P === 2 : g === 'L' ? M === 2 : g === 'Mx' ? X === 2 : true;
    if (imperfectLevel && eq(w, v * 1.5)) return {g, dot:true};
  }
  for (const [g, v] of tab) if (eq(w * 1.5, v)) return {g, col:true};
  /* last resort, before splitting into tied notes: a dot of addition even on a perfect value */
  for (const [g, v] of tab) if (eq(w, v * 1.5)) return {g, dot:true};
  /* a note imperfected by a part further down (ad partem remotam), still written as one note (Samuel 2026-12-05, O pia, "Tandem"):
     in prolatio maior one minim short (five minims for a breve), in tempus perfectum one semibreve short (a longa of five
     semibreves under O, made short by the semibreve after it), in modus perfectus one breve short */
  const parts = [];
  if (P === 3) parts.push(0.5);
  if (T === 3) parts.push(S);
  if (M === 3) parts.push(B);
  for (const p of parts) for (const [g, v] of tab) if ((g === 'B' || g === 'L' || g === 'Mx') && v > 2 * p + EPS && eq(w, v - p)) return {g, part:true};
  return null;
}
/* a black dotted note: it sounds two thirds of its dotted value, which is the plain value of its shape */
function shapeColDot(w, T, P, M, X){
  for (const [g, v] of valueTable(T, P, M, X)) if (eq(w, v)) return {g, col: true, dot: true};
  return null;
}
/* an altered note is written as the shape half its value (alteration is not marked in white or black notation) */
function shapeAlt(w, T, P, M, X){
  for (const [g, v] of valueTable(T, P, M, X)) if (eq(w, 2 * v)) return {g};
  return null;
}
/* a note the source writes black (CMME): the white shape it is two thirds of (the usual coloration), three quarters of
   (minor colour: a black breve with a black semibreve), or the same value blackened (semibreves in a hemiola under 3) */
function shapeCol(w, T, P, M, X){
  const tab = valueTable(T, P, M, X);
  for (const f of [1.5, 4 / 3, 1]) for (const [g, v] of tab) if (eq(w * f, v) && (f !== 1 || (g !== 'M' && g !== 'Sm' && g !== 'F' && g !== 'Sf'))) return {g, col:true};
  return null;
}
function shapeFake(d){
  const tab = [['Mx', 8], ['L', 4], ['B', 2], ['S', 1], ['M', 0.5], ['Sm', 0.25], ['F', 0.125], ['Sf', 0.0625]];
  for (const [g, v] of tab) if (eq(d, v)) return {g};
  for (const [g, v] of tab) if (eq(d, v * 1.5)) return {g, dot:true};
  for (const [g, v] of tab) if (eq(d, v * 1.75)) return {g, dot:true, dot2:true};
  for (const [g, v] of tab) if (eq(d * 1.5, v)) return {g, tup:3};
  for (const [g, v] of tab) if (eq(d * 1.5, v * 1.5)) return {g, dot:true, tup:3};
  return null;
}
/* break a value into plain shapes, largest first */
function decompose(w, T, P){
  const tab = valueTable(T, P), out = [];
  let r = w, guard = 0;
  while (r > 0.01 && guard++ < 20) {
    let pick = tab.find(([g, v]) => v <= r + EPS);
    if (!pick) pick = tab[tab.length - 1];
    out.push(pick); r -= pick[1];
  }
  return out;
}

/* ------------------------------------------------------------------ */
/* The mensural rules (Samuel 2026-11-15), for scores written here (!!!MENS: rules)   */
/* A note is written as a shape; how long it sounds follows from the sign and from what stands around it:
   - perfection: in tempus perfectum a breve is three semibreves, in prolatio maior a semibrevis three minims (modus is always
     imperfect here: a longa is two breves);
   - imperfection: a perfect note followed (a.p.p., the usual) or else preceded (a.p.a.) by the one smaller value that makes a third,
     is imperfected, loses a third;
   - alteration: the second of two such smaller notes before a perfect note is doubled;
   - a dot adds half of an imperfect value; on a perfect note it would be a dot of division, which is not written yet.
   Notes are shapes, so changing the sign or a neighbour re-counts them. Coloured notes, rests and notes of unknown shape keep their length. */
const MENS_RANK = {Mx: 0, L: 1, B: 2, S: 3, M: 4, Sm: 5, F: 6, Sf: 7};
/* the rules count the notes of scores written here and of the user's own scores; the repertoire keeps the lengths its edition gives,
   unless switched on in the sign's menu (Mensural rules: On) */
const mensRulesOn = () => !!(piece && piece.meta && (piece.meta.MENS === 'rules' || (piece.meta.MENS !== 'off' && typeof pieceKey === 'string' && /^(mine|file):/.test(pieceKey) && piece.meta.BARS === 'auto')));
/* the length of a shape in the sign standing at t, before perfection and the rest (written value, a minim = 0.5), and in sounding value */
function nomW(g, T, P, M, X){ const r = valueTable(T, P, M, X).find(x => x[0] === g); return r ? r[1] : null; }
/* is this shape a perfect one in the sign standing at t (a breve in tempus perfectum, a semibrevis in prolatio maior) */
function perfectShape(v, t, g){ const mi = mensInfo(metAt(v, t)); return isPerfectLevel(g, mi); }
const isPerfectLevel = (g, mi) => (g === 'B' && mi.T === 3) || (g === 'S' && mi.P === 3) || (g === 'L' && mi.M === 3) || (g === 'Mx' && mi.X === 3);
function nomD(v, t, g){ const mi = mensInfo(metAt(v, t)), w = nomW(g, mi.T, mi.P, mi.M, mi.X); return rt(w / mi.p); }
/* the written shape of an event, as it now stands in its sign: {g, dot} or null (coloured, tied oddly or of no shape: kept as it is) */
function shapeOfEvent(e, mi){
  if (e.colH || e.long || e.tupS || e.tupE) return null;
  const w = rt(e.d * mi.p), tab = valueTable(mi.T, mi.P, mi.M, mi.X);
  if (e.rest) { const r = tab.find(x => eq(w, x[1])); return r ? {g: r[0], rest: true} : null; }
  if (e.altd) { const a = shapeAlt(w, mi.T, mi.P, mi.M, mi.X); return a ? {g: a.g, altd: true, dd: !!e.dd} : null; }
  const sh = shapeReal(w, mi.T, mi.P, mi.M, mi.X);
  if (!sh || sh.col) return null;
  return {g: sh.g, dot: !!sh.dot && !e.dd && !e.pa, dd: !!e.dd, pa: !!e.pa};
}
/* one voice: tied parts (made by the barlines) are one note again, then every note takes its value from its shape and its neighbours.
   `map` is returned: where each old event went (so the selection and the caret can follow). */
function logicalNotes(v){
  const ev = v.events, n = ev.length, L = [];
  for (let i = 0; i < n; i++) {
    const e = ev[i], it = {i, parts: [i], e, d: e.d};
    if (!e.rest && e.tieStart && !e.tieEnd) {
      let j = i + 1;
      while (j < n && !ev[j].rest && ev[j].step === e.step) {
        it.parts.push(j); it.d = rt(it.d + ev[j].d);
        if (ev[j].tieEnd && !ev[j].tieStart) { j++; break; }
        j++;
      }
      i = j - 1;
    }
    L.push(it);
  }
  return L;
}
function mensurate(v){
  retime(v);
  const ev = v.events, n = ev.length;
  const map = new Array(n + 1);
  /* 1. logical notes: tied parts joined */
  const L = logicalNotes(v);
  /* 2. shapes, in the sign each note stands under (or, after a sign change, the one it was written under: e._sh) */
  const zones = [];
  let cur = null;
  for (const it of L) {
    const t = it.e.t, sign = metAt(v, t);
    const key = sign || '';
    if (!cur || cur.key !== key) { cur = {key, mi: mensInfo(sign), items: []}; zones.push(cur); }
    const mi = cur.mi;
    it.mi = mi;
    const sh = it.e.ch ? null : it.e._sh !== undefined ? it.e._sh : shapeOfEvent(Object.assign({}, it.e, {d: it.d}), it.e._shmi || mi);   /* plainchant keeps its lengths */
    it.sh = sh;
    it.rigid = !sh;
    it.val = sh ? (nomW(sh.g, mi.T, mi.P, mi.M, mi.X) * (sh.dot ? 1.5 : 1)) : rt(it.d * mi.p);
    it.rank = sh ? MENS_RANK[sh.g] : -1;
    it.altd = false;
    cur.items.push(it);
  }
  /* 3. perfection, imperfection and alteration, zone by zone: the semibrevis level first (prolatio), then the breve (tempus) */
  const apa = mensOpt('apa'), imp2 = mensOpt('imp2');
  for (const z of zones) {
    const mi = z.mi, tab = valueTable(mi.T, mi.P, mi.M, mi.X), S = tab[3][1], B = tab[2][1], L = tab[1][1];
    /* from the smallest level up: prolatio (semibrevis), tempus (brevis), modus (longa), maximodus (maxima) */
    const levels = [];
    if (mi.P === 3) levels.push({g: 'S', rank: 3, perf: S, imp: 2 * 0.5, u: 0.5});
    if (mi.T === 3) levels.push({g: 'B', rank: 2, perf: 3 * S, imp: 2 * S, u: S});
    if (mi.M === 3) levels.push({g: 'L', rank: 1, perf: 3 * B, imp: 2 * B, u: B});
    if (mi.X === 3) levels.push({g: 'Mx', rank: 0, perf: 3 * L, imp: 2 * L, u: L});
    for (const lv of levels) {
      const it = z.items;
      const cand = x => !x.rigid && !x.sh.rest && x.sh.g === lv.g && !x.sh.dot && !x.sh.altd;
      const lower = x => x.rank > lv.rank;
      let prev = null, run = [], prevB = null;   /* prevB: in prolatio maior, the breve (two perfections) just before the run of minims */
      const settle = (next, div) => {
        if (!run.length) return;
        const r = run.reduce((a, x) => a + x.val, 0), m = r / lv.u;
        if (Math.abs(m - Math.round(m)) < 1e-6) {
          const k = Math.round(m) % 3;
          if (k === 1) {
            /* the usual reading: the note before is imperfected (a parte post); the other choice: the note after (a parte ante) */
            const first = apa ? next : prev, second = apa ? prev : next;
            if (first && !first.done) { first.val = lv.imp; first.done = true; }
            else if (second && !second.done) { second.val = lv.imp; second.done = true; }
          } else if (k === 2) {
            const last = run[run.length - 1];
            if (imp2 && prev && next && !prev.done && !next.done) { prev.val = lv.imp; prev.done = true; next.val = lv.imp; next.done = true; }
            /* the same with a breve before the two minims: the first minim takes one from the breve (five minims), the second from the semibrevis after them */
            else if (imp2 && !prev && prevB && !prevB.done && next && !next.done && lv.g === 'S') { prevB.val = rt(prevB.val - lv.u); prevB.done = true; next.val = lv.imp; next.done = true; }
            else if ((next || (div && (!prev || prev.done))) && !last.rigid && !last.sh.rest && !last.sh.dot && Math.abs(last.val - lv.u) < 1e-6) { last.val = 2 * lv.u; last.altd = true; }
          }
        }
        run = [];
      };
      for (const x of it) {
        /* a dot on a perfect note keeps it perfect; a punctus divisionis also divides the perfection after it */
        if (cand(x)) { x.val = lv.perf; x.done = !!(x.sh.dd || x.sh.pa); settle(x, false); prev = x.sh.dd ? null : x; prevB = null; }
        else if (lower(x) && !x.rigid) {
          run.push(x);
          if (x.sh.dd && x.rank === lv.rank + 1) { settle(null, true); prev = null; }
        }
        else { settle(null, false); prev = null; prevB = lv.g === 'S' && mi.T === 2 && !x.rigid && !x.sh.rest && !x.sh.dot && !x.sh.altd && x.sh.g === 'B' ? x : null; }
      }
      settle(null, false);
    }
  }
  /* 3b. prolatio maior, a larger note (breve, longa) followed by minims up to a dot of division: the group between two perfections of
     the semibrevis must make whole perfections (three minims each), and what is over is taken off the larger note. A breve (six minims)
     followed by one minim and a punctus divisionis is five minims long: the minim takes one from it. (The semibrevis followed by minims
     is imperfected above, as always.) */
  for (const z of zones) {
    if (z.mi.P !== 3) continue;
    const perf = 1.5, it = z.items;
    for (let k = 0; k < it.length; k++) {
      const x = it[k];
      if (x.rigid || x.sh.rest || !x.sh.dd || x.rank <= 3) continue;
      let a = k;
      while (a - 1 >= 0 && !it[a - 1].rigid && !it[a - 1].sh.rest && it[a - 1].rank > 3 && !(it[a - 1].sh.dd)) a--;
      const lead = a > 0 ? it[a - 1] : null;
      if (!lead || lead.rigid || lead.sh.rest || lead.sh.dot || lead.sh.altd || lead.done || lead.rank > 2) continue;
      let r = lead.val; for (let j = a; j <= k; j++) r += it[j].val;
      const over = rt(r % perf);
      if (over > EPS && over < perf - EPS && lead.val - over > EPS) { lead.val = rt(lead.val - over); lead.done = true; }
    }
  }
  /* 4. written back; tied parts leave */
  const out = [];
  for (const z of zones) for (const it of z.items) {
    const e = it.e;
    if (!it.rigid) { e.d = rt(it.val / it.mi.p); e.altd = !!it.altd; }
    else e.d = it.d;
    e.kd = e.d;
    delete e._sh; delete e._shmi;
    if (it.parts.length > 1) { e.tieStart = e.tieEnd = e.tieMid = false; for (const j of it.parts.slice(1)) e.ferm = e.ferm || ev[j].ferm; }
    out.push(it);
  }
  const keep = [];
  for (const it of out) { for (const j of it.parts) map[j] = keep.length; keep.push(it.e); }
  map[n] = keep.length;
  const marks = [...v.mets, ...v.keys, ...v.clefs];
  for (const m of marks) m.ei = m.ei >= 0 && m.ei < map.length ? map[m.ei] : m.ei;
  v.events = keep;
  return map;
}
/* Double or halve the values of a voice (dir -1: double, 1: halve), all its notes or those for which only(e) holds.
   With the mensural rules on, the notes are counted again from their shapes after every change, so the shape itself
   goes one value up or down (brevis to longa, ...) and the rules count it under the sign: halving then gives back
   exactly what doubling took (Samuel 2026-12-04: halving after doubling sometimes did nothing) */
const SH_UP = {Sf: 'F', F: 'Sm', Sm: 'M', M: 'S', S: 'B', B: 'L', L: 'Mx'}, SH_DN = {F: 'Sf', Sm: 'F', M: 'Sm', S: 'M', B: 'S', L: 'B', Mx: 'L'};
/* what stands at a time moves with the music: the double bars and section lines (when every voice changes), the custodes, lacunae,
   commentary notes, variants and the per-note items of the voices that change. The single barlines stay where the sign
   puts them: notes are cut at them and tied, and joined again before the next change (scaleVoice) */
function scaleTimes(vs, k){
  const all = vs.length === piece.voices.length, on = new Set(vs.map(v => v.idx));
  /* the barlines stay with the mensuration sign (Samuel 2026-12-04: "drawn by the mensuration sign. Period."); only a
     double bar or a section line, which ends a passage of the music, moves with it */
  if (all) for (const b of piece.bars) if (b.type !== 'single') b.t = rt(b.t * k);
  if (all) piece.bars.sort((a, b) => a.t - b.t);
  /* and the single barlines are laid again from the signs over the whole (now longer or shorter) piece */
  if (all && piece.voices.some(v => v.mets.some(m => m.sign))) { for (const v of piece.voices) retime(v); autoRebar(piece, true, Math.max(...piece.voices.map(v => v.events.reduce((t, e) => rt(t + e.d), 0)))); }
  const ext = ensureExt(piece);
  for (const key of ['rests', 'origText', 'ligKind']) {
    const o = ext[key], n = {};
    for (const [ek, val] of Object.entries(o || {})) { const m = /^(\d+):(.+)$/.exec(ek); n[m && on.has(+m[1]) ? m[1] + ':' + rt(+m[2] * k) : ek] = val; }
    ext[key] = n;
  }
  for (const key of ['custos', 'lacunae', 'ann', 'variants']) for (const it of ext[key] || []) {
    if (!on.has(it.vi)) continue;
    if (typeof it.t === 'number') it.t = rt(it.t * k);
    if (typeof it.endT === 'number') it.endT = rt(it.endT * k);
    if (key === 'lacunae' && typeof it.d === 'number') it.d = rt(it.d * k);
  }
  if (all) for (const c of ext.chants || []) if (typeof c.t === 'number') c.t = rt(c.t * k);
}
function scaleVoice(v, dir, only){
  const k = dir < 0 ? 2 : 0.5, step = dir < 0 ? SH_UP : SH_DN, rules = mensRulesOn();
  /* tied parts become one note again first: the barlines cut it anew where they now stand */
  if (!rules && !only) {
    const ev = v.events, keep = [], map = new Array(ev.length + 1);
    for (let i = 0; i < ev.length; i++) {
      const e = ev[i]; map[i] = keep.length;
      /* rests that follow each other are one rest again too (the barlines cut them anew), unless a sign stands between */
      if (keep.length && e.rest && keep[keep.length - 1].rest && !e.ferm && !keep[keep.length - 1].ferm && !e.rational && !keep[keep.length - 1].rational && ![...v.mets, ...v.keys, ...v.clefs].some(m => m.ei === i)) {
        const p = keep[keep.length - 1]; p.d = rt(p.d + e.d); p.kd = p.d; continue;
      }
      /* a part that goes on from the one before (its end, or a middle part) joins it; a middle part leaves it open */
      if (keep.length && !e.rest && (e.tieEnd || e.tieMid) && !e.chord) {
        const p = keep[keep.length - 1];
        if (!p.rest && (p.tieStart || p._open) && p.step === e.step && !p.chord && !p.rational && !e.rational && !p.colH && !e.colH) {
          p.d = rt(p.d + e.d); p.kd = p.d; p.ferm = p.ferm || e.ferm;
          p._open = !!e.tieMid || (!!e.tieStart && !e.tieEnd);
          p.tieStart = p._open && !p.tieEnd; p.tieMid = p._open && !!p.tieEnd;
          continue;
        }
      }
      keep.push(e);
    }
    map[ev.length] = keep.length;
    for (const e of keep) delete e._open;
    if (keep.length !== ev.length) {
      for (const m of [...v.mets, ...v.keys, ...v.clefs]) m.ei = m.ei >= 0 && m.ei < map.length ? map[m.ei] : m.ei;
      v.events = keep;
    }
  }
  for (const it of rules ? logicalNotes(v) : v.events.map(e => ({e, d: e.d}))) {
    const e = it.e;
    if (only && !only(e)) continue;
    if (rules && !e.ch) {
      const sh = shapeOfEvent(Object.assign({}, e, {d: it.d}), mensInfo(metAt(v, e.t)));
      if (sh && step[sh.g]) { e._sh = Object.assign({}, sh, {g: step[sh.g], altd: false}); e.altd = false; }
      else delete e._sh;
    }
    if (rules && it.parts) for (const j of it.parts) v.events[j].d = rt(v.events[j].d * k);
    else { e.d = rt(e.d * k); e.kd = e.d; }
  }
}
/* the shapes of a voice, kept on its events for the moment before a sign changes (they are what the notes were written as) */
function stashShapes(v){
  for (const it of logicalNotes(v)) { const mi = mensInfo(metAt(v, it.e.t)); it.e._sh = shapeOfEvent(Object.assign({}, it.e, {d: it.d}), mi); }
}
/* Checks (games/scriptorium/tests/mensural.html). mensTest: the rules on a small score; each note's written length
   (a semibrevis = 1). mensCheck: a piece against its signs and the rules: voices of equal length, barlines on the
   perfections of the sign, and every note the rules would count otherwise than the file does. */
function mensTest(text, opt){
  const keep = piece;
  try {
    const P = parseKern(text); P.meta.MENS = 'rules'; if (opt) P.meta.MENSOPT = opt; piece = P;
    return P.voices.map(v => { mensurate(v); retime(v); return v.events.map(e => rt(e.d * mensInfo(metAt(v, e.t)).p)); });
  } finally { piece = keep; }
}
function mensCheck(text, opt){
  const keep = piece;
  try {
    const P = parseKern(text); piece = P;
    const ends = P.voices.map(v => rt(v.end));
    const out = {title: P.title, voices: P.voices.length, ends, equalEnds: ends.every(x => Math.abs(x - ends[0]) < 1e-6),
      signs: [...new Set(P.voices.flatMap(v => v.mets.map(m => m.sign)))], bars: P.bars.length, barsOffGrid: 0, notes: 0, rulesDiffer: 0, examples: []};
    const v0 = P.voices[0];
    for (const b of P.bars) {
      let m = null; for (const x of v0.mets) if (x.t <= b.t + EPS) m = x;
      if (!m) continue;
      const mi = mensInfo(m.sign), len = mi.T * (mi.P === 3 ? 1.5 : 1) / mi.p, k = (b.t - m.t) / len;
      if (Math.abs(k - Math.round(k)) > 1e-6) out.barsOffGrid++;
    }
    const Q = parseKern(text); piece = Q; Q.meta.MENS = 'rules'; if (opt) Q.meta.MENSOPT = opt; else delete Q.meta.MENSOPT;
    Q.voices.forEach(v => {
      const before = logicalNotes(v).map(it => ({t: it.e.t, d: it.d}));
      mensurate(v); retime(v);
      out.notes += before.length;
      before.forEach((b, i) => {
        const a = v.events[i];
        if (!a || Math.abs(a.d - b.d) > 1e-6) { out.rulesDiffer++; if (out.examples.length < 4) out.examples.push((v.name || 'voice') + ' at ' + rt(b.t) + ': file ' + rt(b.d) + ', rules ' + (a ? rt(a.d) : '?')); }
      });
    });
    return out;
  } finally { piece = keep; }
}
function mensurateAll(){
  if (!mensRulesOn()) return null;
  return piece.voices.map(v => { const m = mensurate(v); retime(v); return m; });
}

/* Turn a voice's events into drawable symbols for the chosen notation */
function notate(piece, v, mode){
  const ev = v.events;
  const out = [];
  /* real mensural: no ties, tied notes become one value */
  const evs = [];
  if (mode === 'real') {
    for (let i = 0; i < ev.length; i++) {
      const e = Object.assign({}, ev[i]);
      const i0 = i;
      if (!e.rest && e.tieStart && !e.tieEnd) {
        let j = i + 1;
        while (j < ev.length && !ev[j].rest && ev[j].step === e.step) {
          e.d = rt(e.d + ev[j].d); e.ferm = e.ferm || ev[j].ferm; e.signum = e.signum || ev[j].signum; e.long = e.long || ev[j].long;
          if (ev[j].tieEnd && !ev[j].tieStart) { j++; break; }
          j++;
        }
        i = j - 1;
        e.tieStart = e.tieEnd = false;
      }
      e.src = []; for (let q = i0; q <= i; q++) e.src.push(q);
      evs.push(e);
    }
  } else ev.forEach((e, i) => evs.push(Object.assign({}, e, {src: [i]})));
  /* real mensural: rests that follow each other are one rest (two breve rests are a long rest, two spaces),
     except across a change of sign, a new section or a double bar */
  if (mode === 'real') {
    for (let i = evs.length - 1; i > 0; i--) {
      const a = evs[i - 1], b = evs[i];
      if (!a.rest || !b.rest || a.ferm || !eq(a.t + a.d, b.t)) continue;
      if (v.mets.some(m => m.t > a.t + EPS && m.t <= b.t + EPS)) continue;
      if (piece.sections.some(sec => eq(sec.t, b.t)) || piece.bars.some(br => (br.type === 'double' || br.type === 'sec') && eq(br.t, b.t))) continue;
      a.d = rt(a.d + b.d); a.src = a.src.concat(b.src); a.ferm = b.ferm;
      evs.splice(i, 1);
    }
  }
  /* segments by mensuration, for the perfection grid */
  let segStart = 0, curSign = undefined;
  let inTup = false;
  for (let i = 0; i < evs.length; i++) {
    const e = evs[i];
    const sign = metAt(v, e.t);
    let mens = null, mensT;
    if (sign !== curSign) {
      const changed = v.mets.find(m => eq(m.t, e.t) || (m.t > (i ? evs[i - 1].t : -1) + EPS && m.t <= e.t + EPS));
      if (changed && changed.sign) { mens = changed.sign; mensT = changed.t; }
      /* Modern notation prints the sign's modern equivalent, when it has one, as a time signature */
      if (mode === 'fake' && changed && changed.mod && /^[^/]{1,4}\/[^/]{1,4}$/.test(changed.mod)) mens = 'M:' + changed.mod;
      curSign = sign; segStart = e.t;
    } else if (mode !== 'fake') {
      /* the same sign written again (a copy at a line break in the source, or on purpose) is shown too, so it can be seen and removed
         (Samuel 2026-11-30); the count of the values goes on, it does not start over */
      const again = v.mets.find(m => m.t > (i ? evs[i - 1].t : -1) + EPS && m.t <= e.t + EPS && m.t > EPS);
      if (again && again.sign) { mens = again.sign; mensT = again.t; }
    }
    const mi = mensInfo(sign);
    const base = {mt: mensT, t: e.t, d: e.d, rest: !!e.rest, step: e.step, alt: e.alt, ed: e.ed, sg: e.rest ? null : e.sg || null, chord: !e.rest && e.chord && e.chord.length ? e.chord.map(c => ({step: c.step, alt: c.alt, ed: c.ed, sg: c.sg || null, look: c.look})) : null, look: e.rest ? null : e.look || null, syl: e.syl, ferm: e.ferm, signum: !!e.signum, stemDirOvr: e.stemDirOvr || '', stemSideOvr: e.stemSideOvr || '', mens, sign, src: e.src, lig: e.rest ? 0 : (e.lig || 0), div: e.div || ''};
    /* plainchant: every note the same square note, whatever its length; one held longer has the mora dot */
    if (e.ch) {
      Object.assign(base, {chant: true, chClef: e.chClef || '', neu: e.rest ? '' : e.neu || '', mens: null, g: e.rest ? 'S' : 'B', dot: !e.rest && e.d > 1 + EPS});
      if (e.rest) { base.d = e.d; }
      out.push(base);
      continue;
    }
    if (e.tupS) inTup = true;
    if (mode === 'fake') {
      const wd = rt(e.d * mi.p);
      const sh = e.long && !e.rest ? {g: eq(wd, 2) ? 'B' : 'L'} : shapeFake(wd);
      if (sh) {
        out.push(Object.assign(base, {g: sh.g, dot: !!sh.dot, tieNext: !e.rest && (e.tieStart || e.tieMid), tup: sh.tup ? 1 : 0, tupBase: sh.tup ? wd * 1.5 / (sh.dot ? 1.5 : 1) : 0}));
      } else pushSplit(out, base, wd, 2, 2, !e.rest && (e.tieStart || e.tieMid), mi.p);
      if (e.tupE) inTup = false;
      continue;
    }
    if (e.tupE) inTup = false;
    const w = rt(e.d * mi.p);
    if (e.long && !e.rest) { out.push(Object.assign(base, {g:'L'})); continue; }
    if (e.rest) {
      /* rests: never coloured or dotted; a breve rest fills a perfect or imperfect breve */
      let r = w, t = e.t, first = true;
      const tab = valueTable(mi.T, mi.P, mi.M, mi.X);
      let guard = 0;
      while (r > 0.01 && guard++ < 30) {
        /* breve and long rests stand on the breve grid (a rest is never imperfect: two semibreves of rest in O are two semibreve rests) */
        const Bv = tab[2][1], posB = ((rt(t - segStart) * mi.p) % Bv + Bv) % Bv;
        const room = eq(posB, 0) || eq(posB, Bv) ? r : Math.min(r, Bv - posB);
        let pick = tab.find(([g, val]) => val <= room + EPS && (g !== 'Mx' || eq(posB, 0) && room >= val - EPS));
        /* a rest inside a coloured group counts two thirds of its value */
        const cp = tab.find(([g, val]) => eq(r * 1.5, val));
        if (cp && !tab.some(([g, val]) => eq(r, val))) pick = [cp[0], r];
        if (!pick) pick = tab[tab.length - 1];
        out.push(Object.assign({}, base, {t, d: pick[1] / mi.p, g: pick[0], mens: first ? mens : null, syl: first ? base.syl : []}));
        r = rt(r - pick[1]); t = rt(t + pick[1] / mi.p); first = false;
      }
      continue;
    }
    const sh = (e.altd && shapeAlt(w, mi.T, mi.P, mi.M, mi.X)) || (e.colH && e.cdot && shapeColDot(w, mi.T, mi.P, mi.M, mi.X)) || (e.colH && shapeCol(w, mi.T, mi.P, mi.M, mi.X)) || shapeReal(w, mi.T, mi.P, mi.M, mi.X);
    if (!sh) { pushSplit(out, base, w, mi.T, mi.P, false, mi.p); continue; }
    const pos = rt(((rt(e.t - segStart) * mi.p) % (mi.T * (mi.P === 3 ? 1.5 : 1))));
    out.push(Object.assign(base, {g: sh.g, dot: !!sh.dot || (!!(e.dd || e.pa) && !e.rest), dd: !!e.dd, pa: !!e.pa, col: !!sh.col, imp: !!sh.imp, w, pos}));
  }
  /* each rest drawn is an object of its own: it belongs to the events that lie under it (three rests in a row are drawn as three,
     or as a long and a breve, and each can be selected, resized or deleted alone) */
  for (const q of out) {
    if (!q.rest || !q.src || !q.src.length) continue;
    const own = q.src.filter(k => ev[k] && ev[k].t < q.t + q.d - EPS && ev[k].t + ev[k].d > q.t + EPS);
    if (own.length) q.src = own;
  }
  /* fake mensural: number the triplets once per group of three units */
  if (mode === 'fake') {
    for (let i = 0; i < out.length; i++) {
      if (!out[i].tup) continue;
      const unit = out[i].tupBase, mi = mensInfo(out[i].sign);
      let sum = 0, j = i;
      while (j < out.length && out[j].tup && sum < 3 * unit - EPS) { sum += out[j].d * mi.p * 1.5; j++; }
      out[i].tup = 'start'; out[i].tupTo = j - 1;
      for (let k = i + 1; k < j; k++) out[k].tup = 'in';
      i = j - 1;
    }
  }
  /* coloration in perfect tempus: imperfect breves that cut across the perfection grid are black, with their neighbours;
     and in sesquialtera coloration, a 1/2 note immediately before a coloured semiminima (1/6) is a dotted coloured minima (Mc.) */
  if (mode === 'real') {
    for (let i = 0; i < out.length; i++) {
      const s = out[i];
      if (!s.rest && !s.col && !s.dot && s.g === 'M' && eq(s.w, 0.5)) {
        const nx = out[i + 1];
        if (nx && !nx.rest && nx.col && nx.g === 'Sm') { s.col = true; s.dot = true; }
      }
      if (!s.imp) continue;
      const mi = mensInfo(s.sign), B = mi.T * (mi.P === 3 ? 1.5 : 1);
      if (s.pos + s.w > B + EPS) {
        /* a lone syncopated breve stays white; a run of them (hemiola) is blackened */
        let a = i, b = i;
        while (a > 0 && out[a - 1].imp && !out[a - 1].rest) a--;
        while (b + 1 < out.length && out[b + 1].imp && !out[b + 1].rest) b++;
        /* a hemiola: the run starts on a perfection and fills a whole number of pairs of them */
        let sum = 0; for (let j = a; j <= b; j++) sum += out[j].w;
        const rem = sum % (2 * B);
        if (b > a && eq(out[a].pos, 0) && (eq(rem, 0) || eq(rem, 2 * B))) for (let j = a; j <= b; j++) out[j].col = true;
      }
    }
  }
  return out;
}
function pushSplit(out, base, w, T, P, tieLast, p = 1){
  const parts = decompose(w, T, P);
  let t = base.t;
  parts.forEach(([g, v], k) => {
    out.push(Object.assign({}, base, {t, d: v / p, g, tieNext: !base.rest && (k < parts.length - 1 || tieLast), syl: k ? [] : base.syl, mens: k ? null : base.mens}));
    t = rt(t + v / p);
  });
}

/* clef for a voice: as encoded, or a mensural C/F clef that keeps the range on the staff */
const MODERN_CLEFS = ['treble', 'treble8', 'bass'];
function modernClefOf(cKey, v){
  /* Modern clefs are three: F (bass), G, and G an octave lower (for tenors and most altos). Which one a voice gets follows its range, also when
     the file has it in a G clef already (a tenor written in a violin clef); the clef the file has stays when it fits about as well. */
  if (v) {
    const steps = v.events.filter(e => !e.rest && !e.tieEnd && !e.tieMid).map(e => e.step);
    if (steps.length) {
      const cost = k => {
        const b = CLEFS[k].bottom;
        let c = 0;
        for (const s of steps) {
          const p = s - b;
          if (p < -1) c += Math.ceil((-1 - p) / 2);
          else if (p > 9) c += Math.ceil((p - 9) / 2);
          c += Math.abs(p - 4) * 0.08;
        }
        return c;
      };
      let best = 'treble', bestCost = Infinity;
      MODERN_CLEFS.forEach(k => { const c = cost(k); if (c < bestCost - 1e-9) { bestCost = c; best = k; } });
      if (MODERN_CLEFS.includes(cKey) && cost(cKey) <= bestCost * 1.15 + 1) return cKey;
      return best;
    }
  }
  if (MODERN_CLEFS.includes(cKey)) return cKey;
  if (cKey === 'f3' || cKey === 'c5') return 'bass';
  if (cKey === 'c3' || cKey === 'c4') return 'treble8';
  return 'treble';
}
function chooseClef(v, mode){
  if (mode === 'modern') return modernClefOf(KERN_CLEF[v.kclef], v);
  /* the original clef, when the file gives one (*oclef, from CMME; also kept here the first time a clef is changed by hand) */
  if (v.oclef && CLEFS[KERN_CLEF[v.oclef]]) return KERN_CLEF[v.oclef];
  /* a file with only modern clefs: the old clef that fits the voice's range, as since 2026-12-02 */
  /* tied continuations don't count, so a clef doesn't change because an edit split notes at the barlines */
  const steps = v.events.filter(e => !e.rest && !e.tieEnd && !e.tieMid).map(e => e.step);
  if (!steps.length) return 'c3';
  let best = null, bestCost = Infinity;
  MENS_CLEFS.forEach((k, i) => {
    const b = CLEFS[k].bottom;
    let cost = 0;
    for (const s of steps) { const p = s - b; if (p < -1) cost += Math.ceil((-1 - p) / 2); else if (p > 9) cost += Math.ceil((p - 9) / 2); }
    cost += i * 0.01 * steps.length * 0 + (k === 'treble' ? 0.02 * steps.length : 0);
    if (cost < bestCost - 1e-9) { bestCost = cost; best = k; }
  });
  return best;
}

/* ------------------------------------------------------------------ */
/* State                                                               */
/* ------------------------------------------------------------------ */
if (APP.stickyTools) document.documentElement.classList.add('sticky-tools');
let DOCK = null;     /* where the site page says the browser window is, when embedded: {top, vh, pageTop} */
const KEY = APP.store + ':v1';
const st = {
  inc: {}, thick: 0, thickL: 0, eq: 'off', piece: FIRST, view: 'score', nota: 'real', clefs: 'mens', bars: 'full', staff: 'red', noteCol: 'black', colLock: 'off', dashes: 'on', ed: 'on', heads: 'modern', stems: 'adaptive', accStyle: 'modern', origText: 'modern', ann: 'on', ossia: 'on',
  size: 1.75, noteSize: 1.75, sizeLock: 'on', lyrFont: 'fell', lyrPt: 8.5, printPaper: 'A4', bounds: {}, staves: {},
  evenWrite: 'on', even: 'off', measAcross: 'on', hs: 0.6, vs: 1, tempo: 60, unit: 'S', beatHand: true, beatPend: false, beatTick: false, handOp: 1, handSize: 1, vol: 70, loop: false, verse: 0, paper: 'A4', orient: 'portrait', flow: 'vertical', paperCol: 'parchment', vis: {}, lines: '5', dark: 'auto', hideEmpty: 'off', ties: 'red', rests: 'auto', restTime: 'on', lig: 'on', mens: 'on', webScroll: 'vertical', zoom: 1, bnum: 'off', bunit: 'bar', bpos: 'top', chAlign: 'left', chStyle: 'classic', secBreak: 'same', secAuto: 'off',
  ...(APP.defaults || {})
};
const ST_DEFAULT = JSON.parse(JSON.stringify(st));   /* the usual settings, before this browser's own: a link carries only what differs */
const HAD_SAVED = !!localStorage.getItem(KEY);
try { Object.assign(st, JSON.parse(localStorage.getItem(KEY) || '{}')); } catch (e) {}
if (!st.tempoV2) { if (st.tempo === 90 || st.tempo === undefined) st.tempo = 60; if (!st.unit) st.unit = 'S'; st.tempoV2 = 1; }
if (st.bnum === '2' || st.bnum === '4') st.bnum = '5';
if (st.origText === 'off' || !st.origText) st.origText = 'modern';
else if (st.origText === 'on') st.origText = 'both';
if (!st.ossia) st.ossia = 'on';
if (!st.bounds || typeof st.bounds !== 'object') st.bounds = {};
delete st.ctlMode;   /* the old Controls setting (On movement | At the edges) is gone: the controls always wake on movement */
/* the spacing sliders now cover only their tight end */
/* every piece opens with the same look: staff size and spacing */
const LOOK = {size: 1.5, hs: 0.47, vs: 0.6, ss: 0.8};
function resetLook(){ Object.assign(st, LOOK); st.noteSize = st.size; st.sizeLock = 'on'; save(); for (const k of ['size', 'noteSize', 'hs', 'vs', 'ss']) { const el = document.getElementById(k); if (el) el.value = st[k]; } }
for (const [k, v] of Object.entries(LOOK)) if (typeof st[k] !== 'number' || !isFinite(st[k])) st[k] = v;
if (typeof st.noteSize !== 'number' || !isFinite(st.noteSize) || st.sizeLock !== 'off') st.noteSize = st.size;
if (st.sizeLock !== 'off') st.sizeLock = 'on';
if (!st.noteCol) st.noteCol = 'black';
if (st.colLock !== 'on' && st.colLock !== 'off') st.colLock = st.staff === st.noteCol ? 'on' : 'off';
if (!st.lyrFont) st.lyrFont = 'fell';
/* sizes (pt) of the title, voice names and staff text (Samuel 2026-11-25); in drawing units pt / 5 */
const TEXT_PT = [['titlePt', 17], ['vnamePt', 9], ['stextPt', 9.5]];
const ptU = k => Math.max(0.6, Math.min(10, (+st[k] || TEXT_PT.find(x => x[0] === k)[1]) / 5));
for (const [k, d] of TEXT_PT) if (typeof st[k] !== 'number' || !isFinite(st[k])) st[k] = d;
if (!st.titleFont) st.titleFont = 'pica'; if (!st.vnameFont) st.vnameFont = 'fell'; if (!st.stextFont) st.stextFont = 'fell';
if (st.sysFont !== 'on') st.sysFont = 'off';
/* the tactus hand is now the beige of the site's name box (Samuel 2026-11-24): a pale colour, so it is drawn fully opaque unless one changes that */
if (!st.handBeige) { if (st.handOp === 0.3 || typeof st.handOp !== 'number') st.handOp = 1; st.handBeige = 1; }
/* the controls fold away after a few seconds on a computer; on a phone or tablet they stay unless one sets a time oneself
   (Samuel 2026-12-04: autohide off by default on mobile). idleOwn marks a time chosen in View, which is always kept */
const TOUCH_DEV = (navigator.maxTouchPoints || 0) > 0 || !!(window.matchMedia && matchMedia('(hover:none)').matches);
if (typeof st.idleSec !== 'number' || !isFinite(st.idleSec) || st.idleSec < 0 || (TOUCH_DEV && !st.idleOwn)) st.idleSec = TOUCH_DEV ? 0 : 3;
if (!st.stems) st.stems = 'adaptive';
if (st.accStyle !== 'old') st.accStyle = 'modern';
if (typeof st.lyrPt !== 'number' || !isFinite(st.lyrPt)) st.lyrPt = typeof st.lyrSize === 'number' && isFinite(st.lyrSize) ? Math.round(st.lyrSize * 5 * 2) / 2 : 8.5;
if (!st.printPaper || st.printPaper === 'web') st.printPaper = st.paper && st.paper !== 'web' ? st.paper : 'A4';
st.hs = Math.max(-2, Math.min(10, st.hs)); st.vs = Math.max(0, Math.min(10, st.vs)); st.ss = Math.max(0, Math.min(10, st.ss));
if (st.bars === 'mstrich') st.bars = 'full';
/* barlines now stand in each staff only; everyone starts again from those */
if (st.barsV !== 2) { st.bars = 'full'; st.barsV = 2; }
/* presets (shared by the apps through the browser): the two built-in ones and the ones Samuel saves; one of them opens every score */
const PRESET_KEYS = ['clefMode', 'thick', 'thickL', 'eq', 'nota', 'heads', 'stems', 'accStyle', 'clefs', 'bars', 'bnum', 'bunit', 'bpos', 'staff', 'noteCol', 'colLock', 'lines', 'paperCol', 'size', 'noteSize', 'sizeLock', 'lyrFont', 'lyrPt', 'titleFont', 'vnameFont', 'stextFont', 'titlePt', 'vnamePt', 'stextPt', 'hs', 'vs', 'ss', 'dashes', 'ed', 'lig', 'hideEmpty', 'ties', 'rests', 'restTime', 'view', 'paper', 'printPaper', 'orient', 'flow'];
const MENS1 = {eq: 'off', nota: 'real', stems: 'adaptive', accStyle: 'modern', clefs: 'modern', bars: 'out', bnum: 'line', bunit: 'bar', bpos: 'top', staff: 'black', noteCol: 'black', colLock: 'on', lines: '5', paperCol: 'white', size: 1.5, noteSize: 1.5, sizeLock: 'on', lyrFont: 'fell', lyrPt: 8.5, titlePt: 17, vnamePt: 9, stextPt: 9.5, hs: 0.47, vs: 0.6, ss: 0.8, dashes: 'on', ed: 'on', lig: 'on', view: 'score', paper: 'A4', printPaper: 'A4', orient: 'portrait', flow: 'vertical'};
const MENS2 = {...MENS1, bars: 'none', bnum: 'off', clefs: 'mens', size: 1.65, noteSize: 1.65, dashes: 'off'};
const CF1 = {eq: 'off', nota: 'real', stems: 'adaptive', accStyle: 'modern', clefs: 'modern', bars: 'none', bnum: 'off', bunit: 'bar', bpos: 'top', staff: 'red', noteCol: 'black', colLock: 'off', lines: '5', paperCol: 'parchment', size: 3.6, noteSize: 3.6, sizeLock: 'on', lyrFont: 'fell', lyrPt: 8.5, titlePt: 17, vnamePt: 9, stextPt: 9.5, hs: 0.47, vs: 0.6, ss: 0.85, dashes: 'on', ed: 'on', lig: 'on', view: 'score', paper: 'web', printPaper: 'A4'};
const CF2 = {...CF1, clefs: 'mens', dashes: 'off'};
const IS_CF = APP.id === 'cantus-firmus';
const IS_CAT = APP.id === 'cat-melodia' || APP.id === 'cat-contrapunctus';
const BUILTIN = IS_CF ? [{name: 'Preset 1', s: CF1, fixed: true}, {name: 'Preset 2', s: CF2, fixed: true}] : [{name: 'Preset 1', s: MENS1, fixed: true}, {name: 'Preset 2', s: MENS2, fixed: true}];
const PKEY = IS_CF ? 'scriptorium:presets:cf' : IS_CAT ? 'scriptorium:presets:cat' : 'scriptorium:presets';
function presetStore(){ let o = {}; try { o = JSON.parse(localStorage.getItem(PKEY) || '{}') || {}; } catch (e) {} return {custom: Array.isArray(o.custom) ? o.custom : [], active: o.active === undefined || o.active === 'Mensural 1' ? 'Preset 1' : o.active === 'Mensural 2' ? 'Preset 2' : o.active}; }
function presetPut(o){ try { localStorage.setItem(PKEY, JSON.stringify(o)); } catch (e) {} }
const presetAll = () => [...BUILTIN, ...presetStore().custom];
function presetApply(pr){ for (const k of PRESET_KEYS) if (pr.s[k] !== undefined) st[k] = pr.s[k]; if (pr.s.noteSize === undefined || st.sizeLock !== 'off') st.noteSize = st.size; if (pr.s.noteCol === undefined) st.noteCol = 'black'; if (pr.s.colLock === undefined) st.colLock = st.staff === st.noteCol ? 'on' : 'off'; }
{ const P = presetAll().find(q => q.name === presetStore().active); if (P) { presetApply(P); st.barsV = 2; } if (IS_CF) { st.view = 'score'; st.paper = 'web'; } if (IS_CAT) { st.paperCol = 'white'; st.staff = 'black'; st.noteCol = 'black'; st.colLock = 'on'; st.clefs = 'modern'; if (APP.id === 'cat-melodia') { st.view = 'score'; st.paper = 'web'; } } }
/* no Modern/Old clefs choice any more (Samuel 2026-12-02): the clefs are the ones written in the piece, and you change them
   yourself by clicking a clef. The setting stays readable in old files and presets, but it no longer changes anything
   (the CAT apps keep their modern clefs). */
/* Engraving → Clefs is back as Modern / Original (Samuel 2026-12-04), kept under a new name (clefMode) so that the old
   "clefs" values in presets and files written before 2026-12-02 do not come back to life */
if (!IS_CAT) {
  if (st.clefMode !== 'modern') st.clefMode = 'orig';
  Object.defineProperty(st, 'clefs', {get: () => st.clefMode === 'modern' ? 'modern' : 'mens', set: () => {}, enumerable: true, configurable: true});
}
/* an app may open at a staff size of its own, whatever the preset says (CAT Melodia: a big staff for the query melody, Samuel 2026-11-24) */
if (APP.startSize) { st.size = st.noteSize = APP.startSize; }
/* changing an engraving setting unticks the ticked preset: the settings are now "current settings" of their own */
const LOOK_KEYS = ['clefMode', 'thick', 'thickL', 'eq', 'nota', 'heads', 'stems', 'accStyle', 'clefs', 'bars', 'bnum', 'bunit', 'bpos', 'staff', 'noteCol', 'colLock', 'lines', 'paperCol', 'size', 'noteSize', 'sizeLock', 'lyrFont', 'lyrPt', 'titleFont', 'vnameFont', 'stextFont', 'titlePt', 'vnamePt', 'stextPt', 'hs', 'vs', 'ss', 'dashes', 'ed', 'lig', 'hideEmpty', 'ties', 'rests', 'restTime'];
function presetDrift(){
  const S = presetStore(); if (!S.active) return;
  const P = presetAll().find(q => q.name === S.active);
  if (P && LOOK_KEYS.every(k => P.s[k] === undefined || P.s[k] === st[k] || k === 'clefs')) return;
  S.active = ''; presetPut(S); if (typeof presetList === 'function' && document.getElementById('presetList')) presetList();
}
/* Undo and redo cover the look of the score as well as the notes: engraving settings, staff size, spacing, paper, which voices show,
   the incipit. Each change is one step in the same history as the music (a slider drag, which sends many changes, is one step). */
const STYLE_KEYS = [...PRESET_KEYS, 'verse', 'barsV', 'mens'];
function styleObj(){
  let pk = null, pc = null; try { pk = pieceKey; pc = piece; } catch (e) {}
  const o = {_k: pk}; for (const k of STYLE_KEYS) o[k] = st[k];
  o.inc = JSON.parse(JSON.stringify(st.inc || {}));
  o.staves = JSON.parse(JSON.stringify((st.staves && pk && st.staves[pk]) || null));
  o.black = !!(pk && st.black && st.black[pk]);
  if (pc) o.vis = pc.voices.map(v => { const q = vis(v.idx); return [q.on, q.notes, q.lyr, q.play]; });
  return o;
}
let styleLast = JSON.stringify(styleObj()), styleAt = 0, styleBusy = false;
function styleNote(){
  let E; try { E = ed; } catch (e) { return; }
  const cur = JSON.stringify(styleObj());
  if (cur === styleLast) return;
  const prev = styleLast; styleLast = cur;
  if (styleBusy || !E || !E.undo) return;
  if (JSON.parse(prev)._k !== JSON.parse(cur)._k) return;
  const now = performance.now(), top = E.undo[E.undo.length - 1];
  if (!(top && typeof top === 'object' && now - styleAt < 900)) E.undo.push({style: JSON.parse(prev)});
  styleAt = now; E.redo = [];
  try { syncEdit(); } catch (e) {}
}
function styleApply(snap){
  styleBusy = true;
  for (const k of STYLE_KEYS) if (snap[k] !== undefined) st[k] = snap[k];
  st.inc = snap.inc || {};
  if (snap.staves !== undefined && snap._k) { if (!st.staves || typeof st.staves !== 'object') st.staves = {}; if (snap.staves) st.staves[snap._k] = snap.staves; else delete st.staves[snap._k]; }
  if (snap.black !== undefined && snap._k) { if (!st.black || typeof st.black !== 'object') st.black = {}; if (snap.black) st.black[snap._k] = 1; else delete st.black[snap._k]; }
  if (snap.vis && piece) snap.vis.forEach((a, i) => { const v = piece.voices[i]; if (!v) return; const q = vis(v.idx); [q.on, q.notes, q.lyr, q.play] = a; });
  try { localStorage.setItem(KEY, JSON.stringify(st)); } catch (e) {}
  syncUI(); render();
  styleLast = JSON.stringify(styleObj()); styleBusy = false;
}
const save = () => { presetDrift(); styleNote(); try { localStorage.setItem(KEY, JSON.stringify(st)); } catch (e) {} if (window.Organ) Organ.saveShared(); };
/* playback, metronome and sound: shared/organ.js, the same engine as the CantusFirmus app's */
const UNIT_NAMES = {Mx: 'Maxima', L: 'Longa', B: 'Brevis', S: 'Semibrevis', M: 'Minima', Sm: 'Semiminima', F: 'Fusa', Sf: 'Semifusa'};
let play = false;
Organ.init(st, {
  save: () => save(), replay: () => restartPlay(), toast: m => toast(m), playing: on => { play = on; setPlayIcon(on); document.documentElement.classList.toggle('playing', on); },
  units: ['Mx', 'L', 'B', 'S', 'M', 'Sm', 'F'], unitIcon: k => glyphIcon(k, 0.25), unitName: k => UNIT_NAMES[k],
  regChanged: () => { if (typeof mixSync === 'function') mixSync(); }
});
if (st.audition === undefined) st.audition = true;
let toastTimer = 0;
function toast(msg, act){
  const t = document.getElementById('toast'); if (!t) return;
  t.textContent = msg; t.classList.add('on'); t.classList.toggle('act', !!act);
  if (act) {
    const b = document.createElement('button'); b.type = 'button'; b.className = 'toastact'; b.textContent = act.label;
    b.addEventListener('click', () => { t.classList.remove('on', 'act'); act.fn(); });
    t.appendChild(b);
  }
  clearTimeout(toastTimer); toastTimer = setTimeout(() => t.classList.remove('on', 'act'), act ? 6000 : 2600);
}

let piece = null;           /* parsed piece */
let handTop = -1;           /* where the hand stands beside the music, px */
let pieceKey = null;
/* black notation (Samuel 2026-11-14): a switch per piece, kept in st.black by piece key; in mensural notation the notes are
   filled, the semiminima gets a flag (the fusa two) and coloured notes are red */
if (!st.black || typeof st.black !== 'object') st.black = {};
const BLACK_G = {Mx: 'Mxc', L: 'Lc', B: 'Bc', S: 'Sc', M: 'Mc', Sm: 'F', F: 'F2', Sf: 'F3'};
let BLACK = false;
const isBlack = () => st.nota === 'real' && !!(st.black && st.black[pieceKey]);
/* the Notation choice: White and Modern for every piece, Black for this piece only */
const notaNow = () => st.nota === 'fake' ? 'fake' : isBlack() ? 'black' : 'real';
function blackSync(){
  const el = document.getElementById('notaSeg'); if (!el) return;
  const v = notaNow(); el.querySelectorAll('button').forEach(b => b.setAttribute('aria-pressed', String(b.dataset.v === v)));
  const h = document.getElementById('headSeg'); if (h) h.classList.toggle('dim', st.nota !== 'fake');
  const r = document.getElementById('restSeg'), rm = restsModern();
  if (r) r.querySelectorAll('button').forEach(b => b.setAttribute('aria-pressed', String(b.dataset.v === (rm ? 'modern' : 'old'))));
  const rt2 = document.getElementById('restTimeSeg'); if (rt2) rt2.classList.toggle('dim', rm);
}
/* modern note heads (Samuel 2026-11-14), in modern notation */
const MOD_G = {Mx: 'nL', L: 'nL', B: 'nB', S: 'nS', M: 'nM', Sm: 'nQ', F: 'nE', Sf: 'nX'};
let MODERN = false, RESTMOD = false;
/* modern rests: chosen in Engraving > Rests, or (not chosen) with modern note heads in modern notation */
const restsModern = () => st.rests === 'modern' || (st.rests !== 'old' && st.nota === 'fake' && st.heads !== 'old');
const MOD_REST = {Mx: 'mrMx', L: 'mrL', B: 'mrB', S: 'mrS', M: 'mrM', Sm: 'mrQ', F: 'mrE', Sf: 'mrX'};
const cache = {};

/* per-voice switches: in the layout, notes, lyrics, playback (heard even when not shown) */
/* Playback of a voice has three states: on (heard, and the cursor follows), muted (silent, the cursor still follows) and left out (no sound, no cursor) */
const playState = o => o.play === 'mute' ? 'mute' : o.play === false ? 'off' : 'on';
const PLAY_ICON = {
  on: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 9.5h4l5-4v13l-5-4H3Z"/><path class="w" d="M15.5 8.5a5 5 0 0 1 0 7M18.2 6a8.5 8.5 0 0 1 0 12"/></svg>',
  mute: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 9.5h4l5-4v13l-5-4H3Z"/><path class="w" d="m16 9.5 5 5m0-5-5 5"/></svg>',
  off: '<svg viewBox="0 0 24 24" aria-hidden="true"><path class="w" d="M5 12h14"/></svg>'
};
const PLAY_TIP = {on: 'Heard, and the cursor follows it. Press to mute it', mute: 'Muted: no sound, the cursor still follows it. Press to leave it out altogether', off: 'Left out: no sound and no cursor. Press to play it again'};
function playCell(i, name){
  const t = playState(vis(i));
  return `<td><button type="button" class="ptri" data-i="${i}" data-s="${t}" aria-label="${esc(name)}: playback. ${PLAY_TIP[t]}" title="${PLAY_TIP[t]}">${PLAY_ICON[t]}</button></td>`;
}
function vis(i){
  if (piece && piece.voices && piece.voices[i] && piece.voices[i].subOf >= 0) i = piece.voices[i].subOf;
  const all = st.vis[pieceKey] || (st.vis[pieceKey] = {});
  const o = all[i] || (all[i] = {on: true, notes: true, lyr: true});
  if (o.play === undefined) o.play = true;
  return o;
}

/* ------------------------------------------------------------------ */
/* Text measuring                                                      */
/* ------------------------------------------------------------------ */
const LYR_FONTS = [
  ['fell', 'IM Fell English', '"IM Fell English", Georgia, serif'],
  ['garamond', 'Garamond', '"EB Garamond", Garamond, "Adobe Garamond Pro", Georgia, serif'],
  ['palatino', 'Palatino', '"Palatino Linotype", Palatino, "Book Antiqua", serif'],
  ['baskerville', 'Baskerville', 'Baskerville, "Libre Baskerville", Georgia, serif'],
  ['georgia', 'Georgia', 'Georgia, "Times New Roman", serif'],
  ['times', 'Times', '"Times New Roman", Times, serif'],
  ['sans', 'Sans-serif', 'system-ui, -apple-system, "Helvetica Neue", Arial, sans-serif'],
  ['pica', 'IM Fell Double Pica', '"IM Fell Double Pica", "IM Fell English", Georgia, serif']
];
const fontCss = (k, def) => (LYR_FONTS.find(x => x[0] === k) || LYR_FONTS.find(x => x[0] === def) || LYR_FONTS[0])[2];
/* fonts of the title, the voice names and the staff text (Engraving) */
const TEXT_FONTS = [['titleFont', '#titleFontSel', '--title-font', 'pica'], ['vnameFont', '#vnameFontSel', '--vname-font', 'fell'], ['stextFont', '#stextFontSel', '--stext-font', 'fell']];
const lyrFontCss = () => (LYR_FONTS.find(x => x[0] === st.lyrFont) || LYR_FONTS[0])[2];
const lyrSize = () => Math.max(0.5, Math.min(6, (+st.lyrPt || 8.5) / 5));
let CH_FORCE = 0;   /* while a plainchant line is drawn: four lines, whatever the staff setting */
const staffLinesN = chant => (chant ? 4 : CH_FORCE) || Math.max(1, Math.min(15, parseInt(st.lines, 10) || 5));
const staffTopOff = () => { const n = staffLinesN(); return n === 1 ? 3 : 5 - n; };
const staffBotOff = () => staffLinesN() === 1 ? 5 : 4;
const noteScale = () => (st.sizeLock === 'off' && +st.noteSize > 0 && +st.size > 0) ? Math.max(0.3, Math.min(3, +st.noteSize / +st.size)) : 1;
const mctx = document.createElement('canvas').getContext('2d');
function textW(s, size, italic, fontCss){
  mctx.font = `${italic ? 'italic ' : ''}100px ${fontCss || '"IM Fell English", Georgia, serif'}`;
  return mctx.measureText(s).width / 100 * size;
}

/* ------------------------------------------------------------------ */
/* Preparing voices for layout                                         */
/* ------------------------------------------------------------------ */
const LYR = 1.7;   /* lyric size, staff spaces */
const decoder = document.createElement('textarea');
const parentOf = vi => (piece && piece.voices[vi] && piece.voices[vi].subOf >= 0) ? piece.voices[vi].subOf : vi;
const subVoiceOf = pvi => (piece && piece.voices.find(v => v.subOf === pvi)) || null;
const isLayer2Voice = vi => !!(piece && piece.voices[vi] && piece.voices[vi].subOf >= 0);
function subActiveAt(v2, t){
  if (!v2 || !v2.events) return false;
  let a = 0, b = piece ? piece.end + 1 : 1e9;
  if (piece && piece.bars && piece.bars.length) {
    for (const br of piece.bars) {
      if (br.t <= t + EPS) a = Math.max(a, br.t);
      else { b = Math.min(b, br.t); break; }
    }
  } else { a = Math.max(0, t - 2); b = t + 2; }
  return v2.events.some(e => !e.rest && e.t < b - EPS && e.t + e.d > a + EPS);
}
function staffCfg(){
  if (!st.staves || typeof st.staves !== 'object' || !pieceKey) return null;
  const c = st.staves[pieceKey];
  return c && c.map && typeof c.map === 'object' ? c : null;
}
function staffGroups(vlist){
  const cfg = st.view === 'score' ? staffCfg() : null;
  const hasSub = vlist.some(v => v.subOf >= 0);
  if ((!cfg && !hasSub) || vlist.length < 2) return vlist.map(v => ({id: v.idx, voices: [v]}));
  const byId = new Map(), order = [];
  for (const v of vlist) {
    const pIdx = v.subOf >= 0 ? v.subOf : v.idx;
    const id = cfg && cfg.map[pIdx] !== undefined ? +cfg.map[pIdx] : pIdx;
    if (!byId.has(id)) { const g = {id, voices: []}; byId.set(id, g); order.push(g); }
    byId.get(id).voices.push(v);
  }
  return order;
}
function chooseGroupClef(voices, staffId){
  const cfg = staffCfg();
  if (cfg && cfg.clefs && cfg.clefs[staffId] && CLEFS[cfg.clefs[staffId]]) return cfg.clefs[staffId];
  const steps = [];
  for (const v of voices) for (const e of v.events) if (!e.rest && !e.tieEnd && !e.tieMid) {
    steps.push(e.step);
    if (e.chord) for (const c of e.chord) steps.push(c.step);
  }
  if (!steps.length) return chooseClef(voices[0], st.clefs);
  const cands = st.clefs === 'modern' ? ['bass', 'treble8', 'treble'] : MENS_CLEFS;
  let best = cands[0], bestCost = Infinity;
  for (const k of cands) {
    const b = CLEFS[k].bottom;
    let cost = 0;
    for (const s of steps) {
      const p = s - b;
      if (p < -1) cost += Math.ceil((-1 - p) / 2) * 10;
      else if (p > 9) cost += Math.ceil((p - 9) / 2) * 10;
      cost += Math.abs(p - 4) * 0.25;
    }
    if (cost < bestCost - 1e-9) { bestCost = cost; best = k; }
  }
  return best;
}
function prepare(){
  const mode = st.nota, ls = lyrSize(), lf = lyrFontCss(), ns = noteScale();
  BLACK = isBlack(); MODERN = st.nota === 'fake' && st.heads !== 'old'; RESTMOD = restsModern(); blackSync();
  try { iconsSync(); } catch (e) {}   /* the note value icons in the notation in use (defined with the edit tools, later) */
  piece.voices.forEach((v, i) => { v.idx = i; });
  const sharedMeta = new Map();
  for (const grp of staffGroups(piece.voices.filter(v => vis(v.idx).on))) {
    if (grp.voices.length > 1) {
      const primaries = grp.voices.filter(v => !(v.subOf >= 0));
      const onlyDivisi = primaries.length === 1;
      const clef = onlyDivisi
        ? ((vis(primaries[0].idx).clef && CLEFS[vis(primaries[0].idx).clef]) ? vis(primaries[0].idx).clef : chooseClef(primaries[0], st.clefs))
        : chooseGroupClef(grp.voices, grp.id);
      grp.voices.forEach((v, gi) => {
        const isSub = v.subOf >= 0;
        const subV = !isSub ? grp.voices.find(q => q.subOf === v.idx) : null;
        const dir = isSub ? -1 : onlyDivisi ? 0 : (gi === 0 ? 1 : gi === grp.voices.length - 1 ? -1 : 0);
        sharedMeta.set(v.idx, {clef, dir, subV, isSub, onlyDivisi});
      });
    }
  }
  piece.voices.forEach((v, i) => {
    v.idx = i;
    const sm = sharedMeta.get(i);
    v.clef = sm ? sm.clef : (vis(i).clef && CLEFS[vis(i).clef]) ? vis(i).clef : chooseClef(v, st.clefs);
    v.sharedStaff = !!(sm && !sm.onlyDivisi);
    const syms = notate(piece, v, mode);
    /* a voice with no notes yet still shows its staff, clef and sign, and a place where the first note will stand */
    if (!syms.length) { const m0 = v.mets.find(q => q.t < EPS); syms.push({t: 0, d: 2, rest: true, phantom: true, g: 'B', alt: null, syl: [], src: [], lig: 0, mens: m0 ? m0.sign : null, sign: m0 ? m0.sign : null}); }
    const ext = ensureExt(piece);
    chantClefs(v, syms);
    let prevS = null, ligFirst = null;
    for (const s of syms) {
      const ek = i + ':' + rt(s.t);
      s.restOvr = s.rest && ext.rests[ek] ? ext.rests[ek] : null;
      s.origText = ext.origText[ek] || '';
      s.ligKind = ext.ligKind[ek] || '';
      s.stemDir = sm ? (sm.onlyDivisi && sm.subV ? (subActiveAt(sm.subV, s.t) ? 1 : 0) : sm.dir) : 0;
      s.clef = s.chant ? s.chC : sm ? sm.clef : clefAt(v, s.t);
      s.pos = s.rest ? null : s.step - CLEFS[s.clef].bottom;
      const g = s.rest ? (RESTMOD ? MOD_REST[s.g] : SHAPE_REST[s.g]) : BLACK ? BLACK_G[s.g] || s.g + 'c' : MODERN ? MOD_G[s.g] || s.g : s.g + (s.col ? 'c' : '');
      s.glyph = g; s.red = BLACK && !s.rest && !!s.col;
      s.glyphAuto = s.glyph; s.redAuto = s.red;
      if (s.look && !s.rest) { const lk = lookGlyph(s, s.look); s.glyph = lk.g; s.red = lk.red; }
      s.hw = s.phantom ? 1.2 : s.chant && !s.rest ? CH_PW : s.rest && RESTMOD ? gw(g) : s.rest ? (s.g === 'Mx' ? 1.2 : s.g === 'Sm' || s.g === 'F' || s.g === 'Sf' ? gw(g) : 0.42) : gw(g);
      const nsExtra = ns > 1 ? s.hw * (ns - 1) * 0.5 : 0;
      /* accidental before the head (written ones only; key signature ones are implied) */
      s.acc = null; s.edAcc = null;
      if (!s.rest && s.alt !== null && s.alt !== undefined) {
        const key = keyAt(v, s.t), letter = LETTERS[((s.step % 7) + 7) % 7];
        const sigAlt = key[letter] || 0;
        const a = Math.max(-1, Math.min(1, s.alt));
        /* a sign written on the page is drawn as written (a sharp over a B that sounds natural, a natural over a natural); otherwise a sign shows where the note differs from the signature */
        const drawn = s.sg ? SG_ALT[s.sg] : a;
        /* a chant clef with a flat (cb3) flattens every B after it, as a key signature does */
        const sigA = s.chant && s.chFlat && letter === 'b' ? -1 : sigAlt;
        if (s.sg || a !== sigA) {
          /* a note repeated straight after a note of the same pitch and sign does not get the sign again */
          const again = !s.sg && prevS && !prevS.rest && prevS.step === s.step && prevS.alt === s.alt && !prevS.sg;
          if (!again) { if (s.ed) { if (st.ed === 'on') s.edAcc = ACCG[drawn]; } else s.acc = ACCG[drawn]; }
        }
      }
      prevS = s;
      s.left = (s.acc ? (gw(s.acc) + 0.35) * Math.max(1, ns) : 0) + nsExtra;
      /* a sign for a later note of a drawn ligature stands before the whole ligature (Samuel 2026-12-04): room for it there */
      if (!s.rest && s.lig && ligFirst && ligFirst.lig === s.lig) { if (s.acc && st.lig !== 'off' && st.nota === 'real') ligFirst.left += (gw(s.acc) + 0.25) * Math.max(1, ns); }
      else ligFirst = !s.rest && s.lig ? s : null;
      if (s.chord && s.chord.length) {
        const key = keyAt(v, s.t);
        for (const c of s.chord) {
          c.pos = c.step - CLEFS[s.clef].bottom;
          c.acc = null; c.edAcc = null;
          if (c.alt !== null && c.alt !== undefined) {
            const letter = LETTERS[((c.step % 7) + 7) % 7], sigAlt = key[letter] || 0, a = Math.max(-1, Math.min(1, c.alt));
            const drawn = c.sg ? SG_ALT[c.sg] : a;
            if (c.sg || a !== sigAlt) { if (c.ed) { if (st.ed === 'on') c.edAcc = ACCG[drawn]; } else c.acc = ACCG[drawn]; }
          }
          if (c.acc) s.left = Math.max(s.left, (gw(c.acc) + 0.35) * Math.max(1, ns) + (s.acc ? gw(s.acc) + 0.25 : 0) + nsExtra);
        }
      }
      s.vi = i;
      s.keyc = s.t > EPS && !s.cont ? v.keys.find(q => Math.abs(q.t - s.t) < EPS) || null : null;
      s.clefc = s.t > EPS && !s.cont ? v.clefs.find(q => q.t > EPS && Math.abs(q.t - s.t) < EPS && KERN_CLEF[q.c]) || null : null;
      if (s.clefc && st.clefs === 'modern' && clefAt(v, s.t - 0.01) === s.clef) s.clefc = null;
      if (s.chant) s.clefc = null;
      if (s.clefc) s.left += clefW(s.clef) + 0.9;
      if (s.chClefc) s.left += chClefW(s.chClefc) + 0.5;
      if (s.keyc) { s.keyN = keyChangeGlyphs(v, s.keyc).length; s.left += s.keyN * 1.0 + 0.9; }
      if (s.mens) s.left += mensW(s.mens) + 1.3;
      const hasSec = s.chord && s.chord.length && [s.pos, ...s.chord.map(c => c.pos)].sort((a, b) => a - b).some((p, idx, arr) => idx > 0 && p - arr[idx - 1] <= 1);
      s.right = s.hw + nsExtra + (hasSec ? s.hw * 0.85 * Math.max(1, ns) : 0) + (s.dot ? (s.chant ? 0.45 : 0.75) * Math.max(1, ns) : 0) + (s.div ? (s.div === '::' ? 1.5 : 1.1) : 0);
      const sy = s.syl && s.syl[Math.min(st.verse, s.syl.length - 1)] !== undefined ? s.syl[Math.min(st.verse, (s.syl.length || 1) - 1)] : null;
      s.text = null; s.hy = false; s.hyRaw = false; s.cont = false; s.ww = 0; s.lyo = 0;
      if (sy && sy !== '.') {
        let tx = sy.replace(/^-/, '');
        if (/-$/.test(tx)) { s.hyRaw = true; s.hy = st.dashes === 'on'; tx = tx.slice(0, -1); }
        tx = tx.replace(/\|\|?/g, '').replace(/_/g, ' ').trim();
        if (tx.includes('&')) { decoder.innerHTML = tx; tx = decoder.value; }
        s.text = tx; s.tw = textW(tx, ls, false, lf);
        /* a long note whose stem hangs down through the lyric row: its syllable starts beside the stem, so the row need not drop below the stem (and the staves stay close) */
        if (!s.chant && !s.rest && s.pos !== null && s.pos !== undefined && (STEMMED[s.g] ? isFlipped(s) : TAILED[s.g] ? !isFlipped(s) : false) && 4 - s.pos * 0.5 + 3.6 > 5.1) s.lyo = s.tw / 2 + 0.4 + (TAILED[s.g] ? s.hw / 2 : 0);
      }
      s.end = rt(s.t + s.d);
    }
    /* without dashes a word is written whole from its first syllable on; the later syllables give way to it */
    if (st.dashes === 'off') {
      let owner = null;
      for (const q of syms) {
        if (!q.text) continue;
        if (owner && owner.last.hyRaw) { q.cont = true; owner.word += q.text; owner.last = q; }
        else { owner = q; q.word = q.text; q.last = q; }
      }
      for (const q of syms) if (q.text && !q.cont) { q.ww = textW(q.word, ls, false, lf); delete q.last; }
    }
    syms.forEach((q, k) => { q.id = 'n' + i + '-' + k; });
    /* plainchant: a note joined to the one before in a neume (a ligature, without a syllable of its own) */
    syms.forEach((q, k) => { const p = syms[k - 1]; q.neuCont = !!(q.chant && !q.rest && p && p.chant && !p.rest && q.lig && q.lig === p.lig && !q.text && !q.chClefc && !p.div); });
    syms.forEach((q, k) => { const p = syms[k - 1], n = syms[k + 1]; q.pesTop = !!(q.neuCont && !(p && p.neuCont) && !(n && n.neuCont) && q.pos > p.pos); });
    v.syms = syms;
  });
}
/* the clef in force at time t: the voice's own, until a clef change (Add > Clef change, or a *clef inside the music) */
function clefAt(v, t){
  if (v.sharedStaff) return v.clef;
  let c = v.clef;
  for (const m of v.clefs) if (m.t > EPS && m.t <= t + EPS && KERN_CLEF[m.c]) {
    const ck = KERN_CLEF[m.c];
    c = st.clefs === 'modern' ? modernClefOf(ck, null) : ck;
  }
  return c;
}
/* the clef a line starts with: where a clef change stands at the very start of a line, the line starts with the old clef and the change is drawn as such */
/* a system that begins where the clef changes (a new section, most often) shows the new clef at its start, and only that one:
   no second clef right after it (Samuel 2026-12-04) */
function lineClef(v, t){ if (v.sharedStaff) return v.clef; return clefAt(v, t); }
let MARK_T0 = null;   /* the time a system begins at, while its staves are drawn: a clef change there is the system's own clef */
const clefcAtStart = s => s.clefc && MARK_T0 !== null && Math.abs(s.t - MARK_T0) < EPS;
/* the clef change that governs time t, if there is one (the clef is then edited there, not at the start of the voice) */
function clefChangeAt(v, t){ let g = null; for (const m of v.clefs) if (m.t > EPS && m.t <= t + EPS && KERN_CLEF[m.c]) g = m; return g; }
function keyAt(v, t){
  let k = {};
  for (const e of v.keys) if (e.t <= t + EPS) k = e.alts;
  return k;
}
function mensW(sign){
  const s = sign || '';
  if (s.startsWith('M:')) return Math.max(...s.slice(2).split('/').map(x => x.length)) * 1.25 + 0.4;
  const b = mensBase(s), fr = b.match(/(\d+)\s*\/\s*(\d+)/);
  if (fr) return (/[CO]/.test(b) ? 2.5 : 0) + Math.max(fr[1].length, fr[2].length) * 1.0 + 0.2;
  const hasShape = /[CO]/.test(b), num = (b.match(/\d+/) || [''])[0];
  return (hasShape ? 2.2 : 0) + (num ? 1.2 * num.length + (hasShape ? 0.3 : 0) : 0);
}

/* ------------------------------------------------------------------ */
/* Horizontal layout                                                   */
/* ------------------------------------------------------------------ */
/* horizontal spacing: at 0 the notes stand as close as they can without touching; the slider adds room by duration */
/* Even spacing (Samuel 2026-11-29): one setting, the same in reading and in note input (st.even; the old st.evenWrite was for note input only) */
const evenOn = () => st.even === 'on';
/* in note input, a note that was clicked (and is still the selection) takes a new value from the number keys, while a note just written
   leaves them for the next note (Samuel 2026-11-24) */
const clickedSel = () => !!(ed.clicked && ed.sel && !ed.range && !ed.picks && ed.clicked.vi === ed.sel.vi && ed.clicked.ei === ed.sel.ei);
/* the room a note takes after it. As printed it grows slowly with the note's length; while writing (Even spacing on) it grows in
   proportion to it, so that the grid, whatever its size, stands in evenly spaced lines. */
const spring = d => evenOn()
  ? Math.max(0.02, 0.05 + 0.25 * Math.min(1, st.hs) + (0.15 + 3.4 * Math.max(d, 0.05)) * st.hs)
  : Math.max(0.02, 0.05 + 0.25 * Math.min(1, st.hs) + (0.8 + 2.3 * Math.pow(Math.max(d, 0.05), 0.6)) * st.hs);

/* columns for a set of voices over [a, b) */
function columns(vlist, a, b, withLyrics){
  const map = new Map();
  const col = t => { const k = rt(t); let c = map.get(k); if (!c) { c = {t: k, items: new Map(), bar: null}; map.set(k, c); } return c; };
  for (const v of vlist) for (const s of v.syms) if (s.t >= a - EPS && s.t < b - EPS) col(s.t).items.set(v, s);
  /* no barlines past the end of the music shown (a voice with nothing written yet has none) */
  const vend = Math.max(0, ...vlist.map(v => v.end));
  for (const br of piece.bars) if (br.t > a + EPS && br.t < b - EPS && br.t < vend - EPS) col(br.t).bar = br.type;
  const cols = [...map.values()].sort((x, y) => x.t - y.t);
  /* spacing */
  const lastX = new Map(), lastD = new Map(), lastSyl = new Map(), lastSym = new Map();
  let prev = null;
  const barOn = st.bars === 'full';   /* ticks take no room: the music lies as without barlines (Samuel 2026-11-14) */
  /* the lowest quarter of the spacing slider lets notes and syllables crowd, even overlap */
  const m1 = Math.min(1, st.hs);
  for (const c of cols) {
    let left = 0, right = 0.3;
    for (const s of c.items.values()) { left = Math.max(left, s.left); right = Math.max(right, s.right); }
    c.left = left; c.right = right;
    /* plainchant: no barlines; the notes of a neume stand side by side (the upper note of a two-note pes right above the lower) */
    const allCh = c.items.size > 0 && [...c.items.values()].every(q => q.chant);
    c.allCh = allCh;
    const needBar = !allCh && c.bar && (barOn || c.bar === 'double' || c.bar === 'sec');
    let x = prev ? prev.x + prev.right + left + 0.28 + 0.27 * m1 + (needBar ? 0.5 + 0.4 * m1 : 0) : left;
    const cont = allCh && prev && [...c.items].every(([v, q]) => q.neuCont && lastX.has(v));
    if (cont) {
      x = 0;
      for (const [v, q] of c.items) { const p = lastSym.get(v); x = Math.max(x, lastX.get(v) + (q.pesTop ? 0 : CH_PW * 0.92 + (p && p.dot ? 0.42 : 0) + q.left)); }
    }
    for (const [v, s] of c.items) {
      if (cont) break;
      if (lastX.has(v) && !(s.chant && lastSym.get(v) && lastSym.get(v).chant)) x = Math.max(x, lastX.get(v) + spring(lastD.get(v)) + (needBar ? 0.5 : 0));
      else if (lastX.has(v)) x = Math.max(x, lastX.get(v) + lastSym.get(v).right + s.left + 0.55 + 0.45 * m1);
      if (withLyrics(v) && s.text && !s.cont && lastSyl.has(v)) x = Math.max(x, lastSyl.get(v) + s.tw / 2 - s.hw / 2 - s.lyo + 0.3 + 0.25 * m1);
    }
    c.x = x;
    for (const [v, s] of c.items) {
      lastX.set(v, x); lastD.set(v, s.d); lastSym.set(v, s);
      if (withLyrics(v) && s.text && s.ww) lastSyl.set(v, x + s.hw / 2 + s.lyo - s.tw / 2 + s.ww);
      else if (withLyrics(v) && s.text && !s.cont) lastSyl.set(v, x + s.hw / 2 + s.lyo + s.tw / 2 + (s.hy ? 0.9 : 0));
    }
    prev = c;
  }
  /* Even spacing in Edit Mode: the place of a column follows its time, so the music (and the grid drawn with it) stands evenly, a breve
     twice as wide as a semibreve in every voice. The scale is the one half of the columns need to keep clear of each other (more would spread a line of quick notes very thin); where a
     column needs more room than that (a long syllable, a crowd of accidentals) it keeps its own, and the even flow goes on after it.
     (Before 2026-11-24 only the room after each note grew with its length, which the crowding of the other voices mostly hid.) */
  if (evenOn() && cols.length > 2) {
    const r = [];
    for (let i = 1; i < cols.length; i++) { const dt = cols[i].t - cols[i - 1].t; if (dt > EPS) r.push((cols[i].x - cols[i - 1].x) / dt); }
    r.sort((p, q) => p - q);
    const k = r.length ? r[Math.floor((r.length - 1) * 0.5)] : 0;
    if (k > 0) {
      let px = cols[0].x;
      for (let i = 1; i < cols.length; i++) {
        const gap = cols[i].x - cols[i - 1].x, dt = Math.max(0, cols[i].t - cols[i - 1].t);
        cols[i - 1].x = px;
        px = px + (cols[i].allCh ? gap : Math.max(gap, k * dt));
      }
      cols[cols.length - 1].x = px;
    }
  }
  /* clean break points: no voice holds a note across the column */
  const ptr = new Map(vlist.map(v => [v, 0]));
  for (const c of cols) {
    c.clean = true;
    for (const v of vlist) {
      const syms = v.syms;
      let i = ptr.get(v);
      while (i < syms.length && syms[i].end <= c.t + EPS) i++;
      ptr.set(v, i);
      if (i < syms.length && syms[i].t < c.t - EPS) { c.clean = false; break; }
      if (i < syms.length && eq(syms[i].t, c.t) && syms[i].neuCont) { c.clean = false; break; }   /* a neume is not broken over two lines */
    }
  }
  return cols;
}

/* With Allow measures across systems off: every line ends at a barline, and the barlines to end on are chosen for the whole piece at
   once, so that the lines are filled about evenly (no line of two measures between lines of eleven). A line breaks where the sum of the
   squares of the room left over on each line is smallest. Null when one measure is wider than a line (the lines are then broken as usual). */
function breakLinesBars(cols, avail, firstAvail){
  const CUST = 2.2, n = cols.length;
  const bars = [0]; for (let i = 1; i < n; i++) if (cols[i].bar) bars.push(i); bars.push(n);
  /* where the barlines stop (a stretch far longer than the piece's usual measure, e.g. Dufay's Ave maris stella barred only in its
     first six measures, Samuel 2026-11-30), the lines there may break wherever no voice holds a note across, as with no barlines */
  const tAt = i => i < n ? cols[i].t : cols[n - 1].t + 1e-6;
  const lens = []; for (let k = 1; k < bars.length; k++) lens.push(tAt(bars[k]) - tAt(bars[k - 1]));
  const usual = lens.length > 2 ? lens.slice().sort((a, b) => a - b)[Math.floor(lens.length / 2)] : Infinity;
  const stops = [0];
  for (let k = 1; k < bars.length; k++) {
    if (lens[k - 1] > 2.5 * usual) for (let i = bars[k - 1] + 1; i < bars[k]; i++) if (cols[i].clean) stops.push(i);
    stops.push(bars[k]);
  }
  const last = stops.length - 1;
  const wid = (i, k) => cols[k - 1].x - cols[i].x + cols[i].left + cols[k - 1].right + CUST;
  const best = new Array(stops.length).fill(Infinity), from = new Array(stops.length).fill(-1);
  best[0] = 0;
  for (let a = 0; a < last; a++) {
    if (best[a] === Infinity) continue;
    const W = a === 0 && firstAvail !== undefined ? firstAvail : avail;
    for (let b = a + 1; b <= last; b++) {
      const w = wid(stops[a], stops[b]);
      if (w > W) break;
      const slack = b === last ? 0 : (W - w) / W;   /* the last line may be as short as it is */
      const c = best[a] + slack * slack + 0.02;
      if (c < best[b] - 1e-12) { best[b] = c; from[b] = a; }
    }
  }
  if (best[last] === Infinity) return null;
  const out = [];
  for (let b = last; b > 0; b = from[b]) out.unshift({from: stops[from[b]], to: stops[b]});
  return out;
}
/* break columns into lines of the given width; returns [{from, to}] */
function breakLines(cols, avail, firstAvail){
  if (st.measAcross === 'off') { const r = breakLinesBars(cols, avail, firstAvail); if (r) return r; }
  const lines = [];
  let i = 0;
  const CUST = 2.2;
  while (i < cols.length) {
    const W = lines.length === 0 && firstAvail !== undefined ? firstAvail : avail;
    let j = i + 1, lastClean = -1;
    while (j < cols.length) {
      const width = cols[j].x - cols[i].x + cols[i].left + cols[j].right + CUST;
      if (width > W) break;
      if (cols[j].clean) lastClean = j;
      j++;
    }
    let end = j;
    /* with Allow measures across systems off, a line ends at a barline (a column where a bar stands), the last one that fits */
    let barEnd = -1;
    if (st.measAcross === 'off' && j < cols.length) for (let k = j; k > i; k--) if (cols[k].bar) { barEnd = k; break; }
    /* ...but not before a measure too long for any line (a piece whose barlines stop, Samuel's Ave maris stella 2026-11-30): it is
       broken across lines anyway, so this line is filled with its start instead of ending early at an invisible break */
    if (barEnd > 0) {
      let nb = barEnd + 1; while (nb < cols.length && !cols[nb].bar) nb++;
      if (cols[nb - 1].x - cols[barEnd].x + cols[barEnd].left + cols[nb - 1].right + CUST > avail) barEnd = -1;
    }
    if (barEnd > 0) { lines.push({from: i, to: barEnd}); i = barEnd; continue; }
    /* a line ends where no voice holds a note across, unless that would leave it well short of the margin (a long note in one voice must not make the whole line stretch to fill the space) */
    if (j < cols.length && lastClean > i && cols[lastClean].x - cols[i].x + cols[i].left + cols[lastClean].right + CUST >= 0.72 * W) end = lastClean;
    lines.push({from: i, to: end});
    i = end;
  }
  return lines;
}

/* ------------------------------------------------------------------ */
/* Drawing                                                             */
/* ------------------------------------------------------------------ */
const use = (k, x, y) => { const g = accGlyph(k); return g === 'na' ? `<use href="#g-na" transform="translate(${f(x)} ${f(y)}) scale(${NATSC})"/>` : `<use href="#g-${g}" x="${f(x)}" y="${f(y)}"/>`; };
/* A stem down turns the glyph over. The minim's hollow head is slanted, so a mirror would reverse its slant: it is turned half a circle about the middle of the head instead (the stem stands in the middle), and the head keeps its shape. */
const useT = (k, x, y, sx, sy) => sy === -1 && sx === 1 && GLY[k + 'd'] ? use(k + 'd', x, y) : k === 'M' && sy === -1 && sx === 1
  ? `<use href="#g-M" transform="translate(${f(x + 0.64)} ${f(y)}) rotate(180) translate(-0.64 0)"/>`
  : `<use href="#g-${k}" transform="translate(${f(x)} ${f(y)}) scale(${sx} ${sy})"/>`;
const hl = (x1, x2, y, cls, w) => `<line class="${cls}" x1="${f(x1)}" x2="${f(x2)}" y1="${f(y)}" y2="${f(y)}" stroke-width="${w}"/>`;
const vl = (x, y1, y2, cls, w) => `<line class="${cls}" x1="${f(x)}" x2="${f(x)}" y1="${f(y1)}" y2="${f(y2)}" stroke-width="${w}"/>`;

function clefSvg(c, x, top){
  const C = CLEFS[c];
  if (C && C.none) return `<g class="noclef" opacity=".52"><rect x="${f(x + 0.1)}" y="${f(top + 0.25)}" width="1.9" height="3.5" rx="0.35" fill="none" stroke="currentColor" stroke-width="0.13" stroke-dasharray="0.38 0.28"/><text x="${f(x + 1.05)}" y="${f(top + 2.65)}" text-anchor="middle" font-size="2.1" font-style="italic" fill="currentColor" font-family="IM Fell English,Georgia,serif">?</text></g>`;
  let s = use(C.g, x, top + (8 - C.pos) * 0.5);
  if (C.oct) s += `<g transform="translate(${f(x + (gw(C.g) - gw('n8') * 0.8) / 2)} ${f(top + (8 - C.pos) * 0.5 + GLY[C.g].b[3] + 1.15)}) scale(0.8)">${use('n8', 0, 0)}</g>`;
  return s;
}
const clefW = c => gw(CLEFS[c].g);
function keySig(v, t, clef){
  /* where a key change stands at the very start of a line, the line starts with the old signature and the change is drawn as such */
  const kt = t > EPS && v.keys.some(q => Math.abs(q.t - t) < EPS) ? t - 0.01 : t;
  return keySigOf(keyAt(v, kt), clef);
}
function keySigOf(k, clef){
  const C = CLEFS[clef], out = [];
  for (const L of Object.keys(k)) {
    const idx = LETTERS.indexOf(L);
    let best = null;
    for (let oct = 0; oct < 9; oct++) { const step = 7 * oct + idx, p = step - C.bottom; if (p >= 0 && p <= 8) best = p; }
    if (best === null) for (let oct = 0; oct < 9; oct++) { const step = 7 * oct + idx, p = step - C.bottom; if (p >= -1 && p <= 9) best = p; }
    if (best !== null) out.push({g: ACCG[k[L]], pos: best});
  }
  return out;
}
const NUMPATH = {
  '2': 'M0.1 0.6C0.2 0 1.1 0 1.1 0.65C1.1 1.2 0.4 1.6 0 2.3L1.2 2.3',
  '3': 'M0.1 0.55C0.2 0.1 1 0 1.05 0.6C1.1 1 0.7 1.1 0.5 1.15C0.9 1.2 1.2 1.5 1.1 1.85C1 2.4 0.2 2.5 0 1.9',
  '4': 'M0.95 2.3L0.95 0L0 1.6L1.3 1.6',
  '6': 'M1 0.2C0.3 0 0 1 0.1 1.7C0.15 2.6 1.1 2.5 1.1 1.7C1.1 1.1 0.3 1 0.1 1.7',
  '9': 'M0.1 2.1C0.8 2.3 1.1 1.3 1 0.6C0.95 -0.2 0 -0.1 0 0.6C0 1.2 0.8 1.3 1 0.6',
  '1': 'M0.2 0.5L0.7 0L0.7 2.3M0.2 2.3L1.2 2.3',
  '0': 'M0.6 0C0.1 0 0 0.6 0 1.15C0 1.7 0.1 2.3 0.6 2.3C1.1 2.3 1.2 1.7 1.2 1.15C1.2 0.6 1.1 0 0.6 0Z',
  '5': 'M1.1 0L0.25 0L0.15 1C0.45 0.8 1.1 0.75 1.1 1.5C1.1 2.4 0.25 2.45 0.05 2',
  '7': 'M0.05 0L1.2 0L0.5 2.3',
  '8': 'M0.6 1.1C0.1 1 0.1 0 0.6 0C1.1 0 1.1 1 0.6 1.1C0 1.2 0 2.3 0.6 2.3C1.2 2.3 1.2 1.2 0.6 1.1Z'
};
function mensSvg(sign, x, top){
  if (String(sign || '').startsWith('M:')) return timeSigSvg(String(sign).slice(2).split('/'), x, top);
  const s = mensBase(sign);
  const hasC = /C/.test(s), hasO = /O/.test(s), stroke = /\|/.test(s), dot = /\./.test(s), rev = /r/.test(s);
  const fr = s.match(/(\d+)\s*\/\s*(\d+)/);
  const num = fr ? '' : (s.match(/\d+/) || [''])[0];
  const cy = top + 2, r = 1.05;
  const a = `fill="none" class="ms" stroke-width="0.2" stroke-linecap="round"`;
  let o = '', cx = x + 1.1;
  if (hasO) o += `<circle cx="${f(cx)}" cy="${f(cy)}" r="${r}" ${a}/>`;
  else if (hasC) {
    const dx = r * 0.643 * (rev ? -1 : 1), y1 = cy - r * 0.766, y2 = cy + r * 0.766;
    o += `<path d="M${f(cx + dx)} ${f(y1)}A${r} ${r} 0 1 ${rev ? 1 : 0} ${f(cx + dx)} ${f(y2)}" ${a}/>`;
  }
  if (stroke && (hasC || hasO)) o += vl(cx, cy - 1.75, cy + 1.75, 'ms', 0.2);
  if (dot) o += `<circle class="ink" cx="${f(cx)}" cy="${f(cy)}" r="0.15" stroke="none"/>`;
  /* a proportion as a fraction: the two numbers one over the other (3 over 2: sesquialtera; 4 over 3: sesquitertia) */
  if (fr) {
    const nx = hasC || hasO ? x + 2.5 : x;
    [[fr[1], cy - 2], [fr[2], cy]].forEach(([numr, y]) => [...numr].forEach((ch, i) => {
      const d = NUMPATH[ch];
      o += d ? `<path d="${d}" transform="translate(${f(nx + i * 1.0)} ${f(y)}) scale(0.9)" ${a}/>` : `<text x="${f(nx + i * 1.0)}" y="${f(y + 1.9)}" font-size="2.2">${ch}</text>`;
    }));
  }
  if (num) {
    const nx = hasC || hasO ? x + 2.5 : x;
    /* numerals drawn as thin strokes, like the sign itself (the font's digits are too heavy at this size) */
    [...num].forEach((ch, i) => {
      const d = NUMPATH[ch];
      o += d ? `<path d="${d}" transform="translate(${f(nx + i * 1.2)} ${f(cy - 1.1)}) scale(0.9)" ${a}/>` : `<text x="${f(nx + i * 1.2)}" y="${f(cy + 1.05)}" font-size="3">${ch}</text>`;
    });
  }
  const mi = mensInfo(sign);
  if (mi.sfRaw && Math.abs(mi.sf - 1) > 1e-6) {
    const lbl = mi.sfRaw === '0.5' || mi.sfRaw === '1/2' ? '×½' : '×' + mi.sfRaw;
    o += `<text class="sf-badge" x="${f(cx)}" y="${f(top - 0.55)}" font-size="1.15" text-anchor="middle">${esc(lbl)}</text>`;
  }
  return o;
}
/* a modern time signature: the two numbers, one over the other, each filling half the staff */
function timeSigSvg(rows, x, top){
  const W = Math.max(...rows.map(r => r.length)) * 1.25;
  let o = '';
  rows.forEach((r, k) => {
    const x0 = x + 0.2 + (W - r.length * 1.25) / 2, y0 = top + k * 2;
    [...r].forEach((ch, i) => {
      const d = NUMPATH[ch];
      o += d ? `<path d="${d}" transform="translate(${f(x0 + i * 1.25)} ${f(y0 + 0.05)}) scale(0.95 0.82)" fill="none" class="ms" stroke-width="0.34" stroke-linecap="round" stroke-linejoin="round"/>`
        : `<text x="${f(x0 + i * 1.25 + 0.6)}" y="${f(y0 + 1.75)}" font-size="2.5" font-weight="bold" text-anchor="middle">${esc(ch)}</text>`;
    });
  });
  return o;
}
function ledgers(pos, x, w, top){
  let s = '';
  for (let p = -2; p >= pos; p -= 2) s += hl(x - 0.4, x + w + 0.4, top + 4 - p * 0.5, 'ledger', 0.16);
  for (let p = 2 * staffLinesN(); p <= pos; p += 2) s += hl(x - 0.4, x + w + 0.4, top + 4 - p * 0.5, 'ledger', 0.16);
  return s;
}
const rrect = (x, y1, y2) => `<rect class="ink" x="${f(x)}" y="${f(y1)}" width="0.42" height="${f(y2 - y1)}"/>`;
function restSvg(s, cx, top){
  const k = s.glyph, x = cx - 0.21;
  /* a modern rest: its glyph, centred, on the middle line's height (whole rest under the 4th line, half on the 3rd) */
  if (k && k.startsWith('mr')) return use(k, cx - gw(k) / 2, top + 2);
  if (s.restOvr && s.restOvr.sp > 0) {
    const bot = Math.max(1, Math.min(5, s.restOvr.bot || 2));
    const sp = Math.max(0.5, Math.min(3, s.restOvr.sp));
    const y2 = top + 5 - bot, y1 = y2 - sp;
    if (s.g === 'Mx') return rrect(x - 0.4, y1, y2) + rrect(x + 0.4, y1, y2);
    return rrect(x, y1, y2);
  }
  if (s.g === 'Mx') return rrect(x - 0.4, top + 1, top + 3) + rrect(x + 0.4, top + 1, top + 3);
  if (s.g === 'L') return rrect(x, top + 1, top + 3);
  if (s.g === 'B') return rrect(x, top + 1, top + 2);
  if (s.g === 'S') return rrect(x, top + 1, top + 1.5);
  if (s.g === 'M') return rrect(x, top + 1.5, top + 2);
  return use(k, cx - gw(k) / 2, top + 2);
}
function fermata(cx, y){
  return `<path class="ink" d="M${f(cx - 0.9)} ${f(y)}A0.9 0.85 0 0 1 ${f(cx + 0.9)} ${f(y)}L${f(cx + 0.78)} ${f(y)}A0.78 0.66 0 0 0 ${f(cx - 0.78)} ${f(y)}Z"/><circle class="ink" cx="${f(cx)}" cy="${f(y - 0.22)}" r="0.16"/>`;
}
function signumSvg(cx, y){
  /* Renaissance signum congruentiae: dotted S-flourish, distinct from corona/fermata */
  return `<g class="signum"><path class="ms" fill="none" stroke-width="0.16" stroke-linecap="round" d="M${f(cx + 0.45)} ${f(y - 1.05)}C${f(cx - 0.35)} ${f(y - 1.15)} ${f(cx - 0.4)} ${f(y - 0.55)} ${f(cx)} ${f(y - 0.45)}C${f(cx + 0.42)} ${f(y - 0.35)} ${f(cx + 0.38)} ${f(y + 0.2)} ${f(cx - 0.45)} ${f(y + 0.1)}"/><circle class="ink" cx="${f(cx - 0.52)}" cy="${f(y - 0.5)}" r="0.13"/><circle class="ink" cx="${f(cx + 0.52)}" cy="${f(y - 0.4)}" r="0.13"/></g>`;
}
/* how far a symbol reaches above and below the staff (staff spaces from the top line) */
function extent(s, L = 3.6){
  if (s.rest) return [0, 4];
  const y = 4 - s.pos * 0.5;
  let lo = y - 0.8, hi = y + 0.8;
  const flip = isFlipped(s);
  if (STEMMED[s.g]) { if (flip) hi = y + L; else lo = y - L; }
  if (TAILED[s.g]) { if (flip) lo = y - L; else hi = y + L; }
  if (s.acc) { lo = Math.min(lo, y - (s.acc === 'fl' ? 2.1 : 1.6)); hi = Math.max(hi, y + 1.6); }
  if (s.edAcc) lo = Math.min(lo, Math.min(-0.9, y - (flip ? 1.6 : STEMMED[s.g] ? 4.3 : 1.7)) - 1.5);
  if (s.chord && s.chord.length) {
    for (const c of s.chord) { const cy = 4 - c.pos * 0.5; lo = Math.min(lo, cy - 0.8); hi = Math.max(hi, cy + 0.8); }
  }
  if (s.ferm || s.signum) lo = Math.min(lo, y - 2.2, -1.6);
  return [lo, hi];
}
const isFlipped = s => s.stemDirOvr === 'u' ? !!TAILED[s.g] : s.stemDirOvr === 'd' ? !!STEMMED[s.g] : s.stemDir === 1 ? !!TAILED[s.g] : s.stemDir === -1 ? !!STEMMED[s.g] : st.stems === 'strict' ? false : (STEMMED[s.g] && s.pos >= 7) || (TAILED[s.g] && s.pos <= -1);

/* a key change in the middle of a line: naturals for what is cancelled, then the new signature */
function keyChangeGlyphs(v, kc){
  const prev = keyAt(v, kc.t - 0.01), out = [], clef = clefAt(v, kc.t);
  const gone = {}; for (const L of Object.keys(prev)) if (!kc.alts[L]) gone[L] = 0;
  const nat = keySigOf(Object.fromEntries(Object.keys(gone).map(L => [L, 0])), clef);
  return [...nat.map(q => ({g: 'na', pos: q.pos})), ...keySigOf(kc.alts, clef)];
}
function markSvg(s, X, top){
  let o = '', ox = X - s.left;
  if (clefcAtStart(s)) ox += clefW(s.clef) + 0.9;
  else if (s.clefc) {
    const cw = clefW(s.clef);
    o += `<g class="clefhit" data-v="${s.vi}" data-t="${s.t}"><rect x="${f(ox - 0.2)}" y="${f(top - 1.5)}" width="${f(cw + 0.4)}" height="7" fill="transparent"/>${clefSvg(s.clef, ox, top)}</g>`;
    ox += cw + 0.9;
  }
  if (s.keyc) {
    const gl = keyChangeGlyphs(piece.voices[s.vi], s.keyc);
    let g = '', x = ox;
    for (const k of gl) { g += use(k.g, x, top + 4 - k.pos * 0.5); x += gw(k.g) + 0.15; }
    const kw = Math.max(1.6, x - ox), cx = ox + kw / 2 - 0.05;
    o += `<g class="keyhit" data-v="${s.vi}" data-t="${s.t}"><rect x="${f(ox - 0.2)}" y="${f(top - 2.6)}" width="${f(kw + 0.4)}" height="9.2" fill="transparent"/>${g}` +
      `<g class="ksarr" data-ks="1"><rect x="${f(cx - 0.9)}" y="${f(top - 2.6)}" width="1.8" height="2" fill="transparent"/><path d="M${f(cx - 0.6)} ${f(top - 0.8)}L${f(cx + 0.6)} ${f(top - 0.8)}L${f(cx)} ${f(top - 1.9)}Z"/></g>` +
      `<g class="ksarr" data-ks="-1"><rect x="${f(cx - 0.9)}" y="${f(top + 4.6)}" width="1.8" height="2" fill="transparent"/><path d="M${f(cx - 0.6)} ${f(top + 4.8)}L${f(cx + 0.6)} ${f(top + 4.8)}L${f(cx)} ${f(top + 5.9)}Z"/></g></g>`;
    ox += s.keyN * 1.0 + 0.9;
  }
  if (s.mens) o += `<g class="menshit" data-t="${s.t}"${s.mt !== undefined ? ` data-mt="${s.mt}"` : ''}><rect x="${f(ox - 0.2)}" y="${f(top - 0.5)}" width="${f(X - ox - 0.1)}" height="5" fill="transparent"/>${mensSvg(s.mens, ox, top)}</g>`;
  return o;
}
function symSvg(s, X, top, showNotes, suppressMark, rdy){
  /* with the notes hidden, the key change and mensuration sign stay, like the clef */
  if (!showNotes) return !suppressMark && (s.keyc || s.mens || s.clefc) ? markSvg(s, X, top) : '';
  if (s.ligSvg && s.ligX != null) X = s.ligX;   /* a note of a drawn ligature stands where the ligature puts it */
  if (s.rest && s.restX != null) X = s.restX;    /* Rests together: close after the rest before it */
  const hy = s.rest ? top + (rdy || 0) + 0.5 : top + 4 - s.pos * 0.5 - 1;
  /* the place of a first note in an empty voice: nothing drawn but the sign before it and the cursor's place */
  if (s.phantom) return `<g class="${s.id} phantom"><rect class="selbg" x="${f(X - 0.5)}" y="${f(top - 1.4)}" width="${f(s.hw + 1)}" height="6.8" rx="0.35"/>${!suppressMark && s.mens ? markSvg(s, X, top) : ''}</g>`;
  return `<g class="${s.id}"><rect class="selbg" x="${f(X - 0.5)}" y="${f(top - 1.4)}" width="${f(s.hw + 1)}" height="6.8" rx="0.35"/><rect class="hit" x="${f(X - 0.3)}" y="${f(hy)}" width="${f(s.hw + 0.6)}" height="${s.rest ? 3 : 2}"/>${symInner(s, X, top, suppressMark, rdy)}</g>`;
}
/* the glyph of a note (or of one head of a chord) with a chosen appearance; only the shapes that can be white or
   black (maxima to minima) change between the two, red works on all; modern notation shows red only */
const LOOK_SHAPES = {Mx: 1, L: 1, B: 1, S: 1, M: 1};
function lookGlyph(s, look){
  const auto = {g: s.glyphAuto || s.glyph, red: s.glyphAuto ? !!s.redAuto : !!s.red};
  if (!look || s.rest || s.phantom) return auto;
  const filled = BLACK ? BLACK_G[s.g] || s.g + 'c' : GLY[s.g + 'c'] ? s.g + 'c' : auto.g;
  if (look === 'red') return {g: MODERN ? auto.g : filled, red: true};
  if (MODERN || !LOOK_SHAPES[s.g]) return {g: auto.g, red: false};
  return {g: look === 'black' ? filled : s.g, red: false};
}
function chordHeadSvg(s, x, y, glyph){
  const g = glyph || s.glyph;
  if (g === 'M') return use('S', x, y);
  if (g === 'Mc' || g === 'Sm' || g === 'Smc' || g === 'F' || g === 'Fc' || g === 'F2' || g === 'F3' || g === 'Sf' || g === 'Sfc') return use('Sc', x, y);
  if (g === 'L') return use('B', x, y);
  if (g === 'Lc') return use('Bc', x, y);
  if (g === 'nM') return use('nS', x, y);
  if (g === 'nQ' || g === 'nE' || g === 'nX') return `<ellipse class="ink" cx="0" cy="0" rx="0.54" ry="0.39" transform="translate(${f(x + s.hw * 0.5)} ${f(y)}) rotate(-20)"/>`;
  return use(g, x, y);
}
function symInner(s, X, top, suppressMark, rdy){
  let o = '';
  let hx = X;
  const ns = noteScale(), cx = hx + s.hw / 2;
  if (!suppressMark && (s.mens || s.keyc || s.clefc)) o += markSvg(s, X, top);
  if (s.rest) {
    const rtTop = top + (rdy || 0);
    const r = restSvg(s, cx, rtTop);
    o += Math.abs(ns - 1) > 0.005 ? `<g transform="translate(${f(cx)} ${f(rtTop + 2)}) scale(${f(ns)}) translate(${f(-cx)} ${f(-(rtTop + 2))})">${r}</g>` : r;
    return o;
  }
  const y = top + 4 - s.pos * 0.5;
  let body = '';
  if (s.chClefc) o += `<g class="clefhit" data-v="${s.vi}" data-chant="${s.src && s.src.length ? s.src[0] : ''}"><rect x="${f(X - s.left - 0.1)}" y="${f(top - 0.5)}" width="${f(chClefW(s.chClefc) + 0.4)}" height="6" fill="transparent"/>${chantClefSvg(s.chClefc, X - s.left + 0.1, top + 1)}</g>`;
  if (s.ligSvg) {
    if (!s.chant) o += ledgers(s.pos, hx - s.hw * (ns - 1) * 0.5, s.hw * ns, top);
    if (s.acc) body += use(s.acc, s.ligAccX != null ? s.ligAccX : hx - gw(s.acc) - 0.3, y);
    o += s.ligSvg;
  } else if (s.chord && s.chord.length) {
    const all = [{pos: s.pos, acc: s.acc, main: true, look: s.look}, ...s.chord.map(c => ({pos: c.pos, acc: c.acc, main: false, look: c.look}))].sort((a, b) => a.pos - b.pos);
    const anyLook = all.some(n => n.look);
    let prevPos = -999, prevOff = false;
    for (const n of all) {
      const off = n.pos - prevPos <= 1 && !prevOff;
      n.dx = off ? s.hw * 0.85 : 0;
      prevPos = n.pos; prevOff = off;
    }
    const flip = isFlipped(s), upStem = flip ? !!TAILED[s.g] : !!STEMMED[s.g];
    const hasStem = !!(STEMMED[s.g] || TAILED[s.g]);
    /* place the stemmed/flagged glyph on the extreme notehead in the stem direction so the stem/flag never collides with inner heads */
    const stemIdx = hasStem ? (upStem ? all.length - 1 : 0) : -1;
    let accOff = 0, grp = '';
    all.forEach((n, idx) => {
      const cy = top + 4 - n.pos * 0.5, nx = hx + n.dx;
      o += ledgers(n.pos, nx - s.hw * (ns - 1) * 0.5, s.hw * ns, top);
      /* each head keeps its own appearance (a white main note with a black supplementary one) */
      const lk = anyLook ? lookGlyph(s, n.look) : {g: s.glyph, red: false};
      let hd;
      if (idx === stemIdx) hd = flip ? useT(lk.g, nx, cy, 1, -1) : use(lk.g, nx, cy);
      else hd = chordHeadSvg(s, nx, cy, lk.g);
      grp += anyLook && lk.red ? `<g class="red">${hd}</g>` : hd;
      if (n.acc) { grp += use(n.acc, hx - gw(n.acc) - 0.3 - accOff, cy); accOff += gw(n.acc) + 0.22; }
      if (s.dot) {
        const dx = hx + s.hw + (all.some(q => q.dx) ? s.hw * 0.85 : 0) + (s.dd ? 0.55 : 0.4);
        const dy = top + 4 - (n.pos % 2 === 0 ? n.pos + 1 : n.pos) * 0.5;
        if (n.main) grp += `<g class="dothit"><title>Punctus ${s.dd ? 'divisionis' : 'additionis'}</title><circle class="hit" cx="${f(dx)}" cy="${f(dy)}" r="0.55" fill="transparent"/><circle class="ink" cx="${f(dx)}" cy="${f(dy)}" r="0.19"/><text class="dotkind hit" x="${f(dx + 0.34)}" y="${f(dy + 0.24)}" font-size="0.85" font-style="normal">${s.dd ? 'D' : 'A'}</text></g>`;
        else grp += `<circle class="ink" cx="${f(dx)}" cy="${f(dy)}" r="0.19"/>`;
      }
    });
    if (hasStem) {
      const yTop = top + 4 - all[all.length - 1].pos * 0.5, yBot = top + 4 - all[0].pos * 0.5;
      const anchorX = hx + all[stemIdx].dx;
      const sx = MODERN ? (flip ? anchorX + 0.04 : anchorX + s.hw - 0.14) : (TAILED[s.g] ? anchorX + s.hw - 0.12 : anchorX + s.hw * 0.5 - 0.06);
      grp += `<rect class="ink" x="${f(sx)}" y="${f(yTop)}" width="0.12" height="${f(Math.max(0.1, yBot - yTop))}"/>`;
    }
    body += s.red && !anyLook ? `<g class="red">${grp}</g>` : grp;
  } else {
    o += ledgers(s.pos, hx - s.hw * (ns - 1) * 0.5, s.hw * ns, top);
    if (s.acc) body += use(s.acc, hx - gw(s.acc) - 0.3, y);
    let gm;
    if (s.stemDirOvr === 'n') {
      gm = chordHeadSvg(s, hx, y);
    } else if (s.stemSideOvr === 'l' && (TAILED[s.g] || s.g === 'L' || s.g === 'Mx')) {
      /* mirror horizontally around notehead center so right-side tail flips to left */
      gm = `<g transform="translate(${f(hx + s.hw)} ${f(y)}) scale(-1 ${isFlipped(s) ? -1 : 1}) translate(${f(-hx)} ${f(-y)})">${use(s.glyph, hx, y)}</g>`;
    } else {
      gm = isFlipped(s) ? useT(s.glyph, hx, y, 1, -1) : use(s.glyph, hx, y);
    }
    if (s.cut > 0.02) {
      const upStem = isFlipped(s) ? !!TAILED[s.g] : !!STEMMED[s.g];
      const y0 = upStem ? y - 3.7 + s.cut : y - 1.5, y1 = upStem ? y + 1.5 : y + 3.7 - s.cut;
      body += `<clipPath id="c-${s.id}"><rect x="${f(hx - 1)}" y="${f(y0)}" width="${f(s.hw + 3)}" height="${f(y1 - y0)}"/></clipPath><g clip-path="url(#c-${s.id})"${s.red ? ' class="red"' : ''}>${gm}</g>`;
    } else body += s.red ? `<g class="red">${gm}</g>` : gm;
  }
  if (s.dot && !s.ligSvg && !(s.chord && s.chord.length)) {
    const dx = hx + s.hw + (s.dd ? 0.55 : 0.4), dy = top + 4 - (s.pos % 2 === 0 ? s.pos + 1 : s.pos) * 0.5, dk = s.dd ? 'D' : 'A';
    body += `<g class="dothit"><title>Punctus ${s.dd ? 'divisionis' : 'additionis'}</title><circle class="hit" cx="${f(dx)}" cy="${f(dy)}" r="0.55" fill="transparent"/><circle class="ink" cx="${f(dx)}" cy="${f(dy)}" r="0.19"/><text class="dotkind hit" x="${f(dx + 0.34)}" y="${f(dy + 0.24)}" font-size="0.85" font-style="normal">${dk}</text></g>`;
  }
  if (s.edAcc) {
    const ay = Math.min(top - 0.9, y - (isFlipped(s) ? 1.6 : (STEMMED[s.g] ? 4.3 : 1.7)));
    body += `<g transform="translate(${f(hx + s.hw / 2 - gw(s.edAcc) * 0.36)} ${f(ay)}) scale(0.72)">${use(s.edAcc, 0, 0)}</g>`;
  }
  if (s.ferm) {
    const fy = Math.min(top - 0.7, y - (STEMMED[s.g] && !isFlipped(s) ? 4.1 : 1.2));
    body += fermata(hx + s.hw / 2, fy);
  }
  if (s.signum) {
    const sy = Math.min(top - (s.ferm ? 2.1 : 0.9), y - (STEMMED[s.g] && !isFlipped(s) ? 4.4 : 1.6));
    body += signumSvg(hx + s.hw / 2, sy);
  }
  o += Math.abs(ns - 1) > 0.005 && body ? `<g transform="translate(${f(cx)} ${f(y)}) scale(${f(ns)}) translate(${f(-cx)} ${f(-y)})">${body}</g>` : body;
  return o;
}
function custosSvg(s, x, top){
  if (!s || s.rest) return '';
  const y = top + 4 - s.pos * 0.5;
  return `<use href="#g-${s.pos >= 5 ? 'cd' : 'cu'}" transform="translate(${f(x)} ${f(y + 0.4)}) scale(0.8)"/>`;
}

/* Ligatures. With Ligatures on (and mensural notation) a ligature is drawn as one, compact, as in the sources: square
   notes joined at their sides, every falling step that the rules allow drawn as an oblique (one slanted body for two
   notes), the values shown by the old rules (Apel):
     first note: up-stem on the left = two semibreves (cum opposita proprietate); descending: stem down on the left = brevis,
       none = longa; ascending: none = brevis, stem down on the right = longa
     middle notes: brevis (square or in an oblique), or longa with a stem down on the right; a maxima is twice as wide
     last note: descending: square = longa, oblique = brevis; ascending: none = brevis, stem down on the right = longa
   The notes stand side by side from the first note's place, whatever the spacing of the other voices.
   Anything these rules cannot show (a dot, a minima, a semibrevis elsewhere, a repeated note, a ligature that runs over
   the line), and every ligature with Ligatures off, is written as single notes under a bracket. */
const LIG_W = {B: 1.3, L: 1.3, S: 1.3, M: 1.3, Sm: 1.3, F: 1.3, Mx: 2.5};
const LIG_SHORT = ['S', 'M', 'Sm', 'F'];   /* the values of the pair cum opposita proprietate */
function ligBand(xa, ya, xb, yb, filled, red){
  const P = (d) => `<path class="ink${red ? ' red' : ''}" d="${d}"/>`;
  const dy = yb - ya, dx = xb - xa;
  /* an oblique is a straight slanted band, as printed sources and editions draw it (Samuel 2026-12-04: the slight bow of a
     scribe's quill is handwriting, not part of the notation); a square note is a flat band */
  if (Math.abs(dy) > 0.3) {
    const cx = (xa + xb) / 2, cy = (ya + yb) / 2;
    const E = (o1, o2) => `M${f(xa)} ${f(ya + o1)}Q${f(cx)} ${f(cy + o1)} ${f(xb)} ${f(yb + o1)}L${f(xb)} ${f(yb + o2)}Q${f(cx)} ${f(cy + o2)} ${f(xa)} ${f(ya + o2)}Z`;
    if (filled) return P(E(-0.544, 0.54));
    return P(E(-0.544, -0.296)) + P(E(0.296, 0.54));
  }
  const L = (pts) => P(`M${pts.map(p => f(p[0]) + ' ' + f(p[1])).join('L')}Z`);
  if (filled) return L([[xa, ya - 0.544], [xb, yb - 0.544], [xb, yb + 0.54], [xa, ya + 0.54]]);
  return L([[xa, ya - 0.544], [xb, yb - 0.544], [xb, yb - 0.296], [xa, ya - 0.296]]) + L([[xa, ya + 0.296], [xb, yb + 0.296], [xb, yb + 0.54], [xa, ya + 0.54]]);
}
const ligV = (x, y1, y2) => `<rect class="ink" x="${f(x)}" y="${f(Math.min(y1, y2))}" width="0.12" height="${f(Math.abs(y2 - y1))}"/>`;
function ligShape(G, top){
  /* G: [[sym, X]], all in one line; returns false when the rules can't show it */
  const n = G.length;
  if (n < 2) return false;
  const gs = G.map(([q]) => q.g);
  const lk = G[0][0].ligKind || '';
  const cop = lk === 'cop' || (LIG_SHORT.includes(gs[0]) && gs[1] === gs[0]);
  /* dots are only possible on the two notes of a c.o.p. pair (they just receive their dots) */
  if (G.some(([q], i) => q.rest || q.tieNext || !LIG_W[q.g] || (q.dot && !(cop && i < 2)))) return false;
  for (let i = 1; i < n; i++) if (G[i][0].step === G[i - 1][0].step) return false;
  if (gs.some((g, i) => LIG_SHORT.includes(g) && !(cop && i < 2))) return false;
  const Y = G.map(([q]) => top + 4 - q.pos * 0.5);
  const down = i => G[i][0].step < G[i - 1][0].step;          /* note i lower than the one before */
  /* the first note's value must be one its shape can show */
  if (!cop && !(gs[0] === 'Mx' || (gs[0] === 'B') || (gs[0] === 'L'))) return false;
  /* obliques: a falling step from note i to i+1, i+1 a brevis (or the second semibrevis of c.o.p.), i a brevis, the
     first note (B or L) or the first semibrevis; a falling final brevis must be one */
  const can = lk === 'recta' ? () => false : lk === 'obliqua' ? (i => down(i + 1)) : (i => down(i + 1) && ((cop && i === 0) || (gs[i + 1] === 'B' && (gs[i] === 'B' || (i === 0 && gs[i] === 'L')))));
  const pairAt = new Array(n).fill(false);
  const finalObl = lk !== 'recta' && gs[n - 1] === 'B' && down(n - 1) && !(cop && n === 2);
  if (finalObl && !can(n - 2)) return false;
  if (finalObl) pairAt[n - 2] = true;
  for (let i = 0; i < n - 1; i++) {
    if (pairAt[i]) break;
    if (finalObl && i + 1 >= n - 2) break;
    if (can(i)) { pairAt[i] = true; i++; }
  }
  /* units: a square note, or an oblique for two notes; each note gets its place */
  const units = [];
  for (let i = 0; i < n; i++) { if (pairAt[i]) { units.push([i, i + 1]); i++; } else units.push([i]); }
  const X = new Array(n);
  /* Ligatures "In time" (st.lig 'time'): each note starts where it falls in time, at its own column like the other voices',
     and the shape is stretched between them (an oblique runs on to the next note, however long) */
  const inTime = st.lig === 'time';
  let x = G[0][1];
  /* the notes stay joined whatever their dots (a dot never opens a ligature: Samuel 2026-11-15) */
  for (const u of units) {
    if (u.length === 2) { X[u[0]] = x; X[u[1]] = x + 1.3; x += 2.6; }
    else { X[u[0]] = x; x += LIG_W[gs[u[0]]]; }
  }
  if (inTime) for (let i = 0; i < n; i++) X[i] = Math.max(G[i][1], i ? X[i - 1] + (units.some(u => u[0] === i - 1 && u.length === 2) ? 0.8 : LIG_W[gs[i - 1]]) : -Infinity);
  /* where each unit ends: at the next unit's first note, the last one after its note */
  const R = new Array(n);
  units.forEach((u, k) => {
    const j = u[u.length - 1], xb = k < units.length - 1 ? X[units[k + 1][0]] : X[j] + (u.length === 2 ? 1.3 : LIG_W[gs[j]]);
    for (const q of u) R[q] = xb;
  });
  const parts = G.map(() => '');
  const TL = 3.548;
  units.forEach((u, k) => {
    const i = u[0], j = u[u.length - 1], xa = X[i], xb = R[i];
    const col = u.some(q => G[q][0].col);
    /* an oblique belongs half to each of its two notes (Samuel 2026-12-05): selected or sounding, the first note lights the first
       half of the stroke and the second the rest, not just the closing line */
    if (u.length === 2) {
      const xm = (xa + xb) / 2, ym = (Y[i] + Y[j]) / 2;
      parts[i] += ligBand(xa, Y[i], xm, ym, col || BLACK, BLACK && col);
      parts[j] += ligBand(xm, ym, xb, Y[j], col || BLACK, BLACK && col);
    } else parts[i] += ligBand(xa, Y[i], xb, Y[j], col || BLACK, BLACK && col);
    /* the left side: the first note's, or the joint with the note before (both pitches) */
    if (i === 0) parts[i] += ligV(xa, Y[0] - 0.686, Y[0] + 0.686);
    else parts[i] += ligV(xa, Math.min(Y[i], Y[i - 1]) - 0.686, Math.max(Y[i], Y[i - 1]) + 0.686);
    if (j === n - 1) parts[j] += ligV(xb - 0.12, Y[j] - 0.686, Y[j] + 0.686);
  });
  /* dots, always on a space. The last note's dot stands after it (a line note: the space above, a space note: its own space);
     inside the ligature the note after it is joined on, so the dot stands over the joint, in the space diagonally up and right */
  G.forEach(([q], i) => {
    if (!q.dot) return;
    const line = q.pos % 2 === 0, last = i === n - 1;
    const u = units.find(w => w.includes(i)), w = u.length === 2 ? 1.3 : R[i] - X[i];
    /* over the joint: the space above the higher of the two notes there */
    const hi = !last && Y[i + 1] < Y[i] ? i + 1 : i, hiLine = G[hi][0].pos % 2 === 0;
    const dy = last ? (line ? Y[i] - 0.5 : Y[i]) : (hiLine ? Y[hi] - 0.5 : Y[hi] - 1);
    const dx = last ? R[i] + 0.4 : X[i + 1] - 0.35, dk = q.dd ? 'D' : 'A';   /* inside: just left of the joint, clear of the next note */
    parts[i] += `<g class="dothit"><title>Punctus ${q.dd ? 'divisionis' : 'additionis'}</title><circle class="hit" cx="${f(dx)}" cy="${f(dy)}" r="0.55" fill="transparent"/><circle class="ink" cx="${f(dx)}" cy="${f(dy)}" r="0.2"/><text class="dotkind hit" x="${f(dx + 0.34)}" y="${f(dy + 0.24)}" font-size="0.85" font-style="normal">${dk}</text></g>`;
  });
  /* stems */
  if (cop) parts[0] += ligV(X[0], Y[0] - TL, Y[0]);
  else if (lk === 'sp') { /* sine proprietate: no initial left stem */ }
  else if (gs[0] === 'B' && down(1)) parts[0] += ligV(X[0], Y[0], Y[0] + TL);
  else if (gs[0] === 'L' && !down(1)) parts[0] += ligV(R[0] - 0.12, Y[0], Y[0] + TL);
  else if (!(gs[0] === 'Mx' || (gs[0] === 'L' && down(1)) || (gs[0] === 'B' && !down(1)))) return false;
  for (let i = 1; i < n - 1; i++) {
    if (cop && i === 1) continue;
    if (gs[i] === 'L') parts[i] += ligV(R[i] - 0.12, Y[i], Y[i] + TL);
  }
  const L = n - 1;
  if (!(cop && L === 1)) {
    if (gs[L] === 'L' && !down(L)) parts[L] += ligV(R[L] - 0.12, Y[L], Y[L] + TL);
    if (gs[L] === 'B' && down(L) && !finalObl) return false;
  }
  G.forEach(([q], i) => { q.ligSvg = parts[i] || '<g/>'; q.ligX = X[i]; q.ligAccX = null; });
  /* the signs of the later notes stand before the ligature, on their own line or space, leftwards from the first note's sign:
     before a note inside the ligature they would cut into the note before it */
  let ax = X[0] - (G[0][0].acc ? gw(G[0][0].acc) + 0.3 + 0.25 : 0.3);
  for (let i = 1; i < n; i++) { const q = G[i][0]; if (q.acc) { ax -= gw(q.acc); q.ligAccX = ax; ax -= 0.25; } }
  return true;
}
function ligBracket(G, top, open0, open1){
  let lo = top - 1.1;
  for (const [q] of G) lo = Math.min(lo, top + extent(q)[0] - 0.5);
  const xa = G[0][1] - 0.25, xb = G[G.length - 1][1] + G[G.length - 1][0].hw + 0.25;
  let o = `<rect class="ink" x="${f(xa)}" y="${f(lo)}" width="${f(xb - xa)}" height="0.12"/>`;
  if (!open0) o += `<rect class="ink" x="${f(xa)}" y="${f(lo)}" width="0.12" height="0.7"/>`;
  if (!open1) o += `<rect class="ink" x="${f(xb - 0.12)}" y="${f(lo)}" width="0.12" height="0.7"/>`;
  return o;
}
/* Engraving > Rests in time: Together. Old rests that follow one another in a voice stand close together, from where the
   first one falls, as in the sources (a rest of three breves: the longa's stroke and the brevis's side by side) */
function restsTogether(v, list){
  for (const [q] of list) q.restX = null;
  if (st.restTime !== 'off' || RESTMOD) return;
  for (let i = 0; i < list.length; i++) {
    const [q, x] = list[i];
    if (!q.rest || q.phantom) continue;
    let px = x, prev = q, k = v.syms.indexOf(q);
    while (i + 1 < list.length) {
      const [q2] = list[i + 1];
      if (!q2.rest || q2.phantom || v.syms.indexOf(q2) !== k + 1 || q2.mens || q2.clefc || q2.keyc) break;
      px = Math.min(list[i + 1][1], px + prev.hw + 0.3);
      q2.restX = px; prev = q2; k++; i++;
    }
  }
}
function ligatures(v, list, top){
  for (const [q] of list) { q.ligSvg = null; q.ligX = null; }
  let out = '';
  if (list.some(([q]) => q.chant)) chantNeumes(list, top);
  for (let i = 0; i < list.length; ) {
    const q = list[i][0];
    if (!q.lig || q.chant) { i++; continue; }
    let j = i + 1;
    while (j < list.length && list[j][0].lig === q.lig && !list[j][0].rest && !list[j][0].chant) j++;
    const G = list.slice(i, j);
    const k0 = v.syms.indexOf(q), k1 = v.syms.indexOf(list[j - 1][0]);
    const open0 = k0 > 0 && v.syms[k0 - 1].lig === q.lig && !v.syms[k0 - 1].rest;
    const open1 = k1 >= 0 && k1 + 1 < v.syms.length && v.syms[k1 + 1].lig === q.lig && !v.syms[k1 + 1].rest;
    const drawn = st.lig !== 'off' && st.nota === 'real' && !open0 && !open1 && ligShape(G, top);
    if (!drawn) { for (const [s2] of G) { s2.ligSvg = null; s2.ligX = null; } out += ligBracket(G, top, open0, open1); }
    i = j;
  }
  return out;
}

/* One line of one voice's staff. ctx: {v, cols(from..to), xs, top, x0, x1, last, showNotes, showLyr, first} */
function staffLine(o){
  const {v, top, x0, x1} = o;
  let s = '';
  for (let k = 5 - staffLinesN(); k < 5; k++) s += hl(x0, x1, top + k, 'staff', o.chant && CH_BLK ? 0.2 : 0.12);
  /* clef, key */
  const t0 = o.t0;
  /* a plainchant line: the chant clef of its first note (a click opens the chant clefs) */
  const ch0 = o.chant ? (() => { for (let i = o.from; i < o.to; i++) { const q = o.cols[i].items.get(v); if (q && q.chCl) return q; } return null; })() : null;
  const chCl = o.chant ? (ch0 ? ch0.chCl : autoChantClef([])) : null;
  const clef = o.chant ? chCl.k : lineClef(v, t0), govC = o.chant ? null : clefChangeAt(v, t0);
  /* where the mouse writes notes; on the last line it reaches on to the margin, for adding at the end */
  const hx1 = o.tail ? Math.max(x1, o.tail) : x1;
  /* the times of the line's columns and where they stand, so a click can be turned into a time */
  const tx = []; for (let i = o.from; i < o.to; i++) tx.push(o.cols[i].t + ':' + f(o.xs[i]));
  if (o.tEnd !== undefined && o.tEnd !== null) tx.push(o.tEnd + ':' + f(x1));
  s += `<rect class="stafhit"${o.chant ? ' data-chant="1"' : ''} data-v="${v.idx}" data-tx="${tx.join(',')}" data-top="${f(top)}" data-end="${f(x1)}" data-k0="${o.k0 ?? ''}" data-k1="${o.k1 ?? ''}" x="${f(x0)}" y="${f(top - 2.6)}" width="${f(hx1 - x0)}" height="9.2" fill="transparent"/>`;
  let x;
  if (o.chant) {
    s += `<g class="clefhit" data-v="${v.idx}" data-chant="${ch0 ? ch0.chGov : ''}"><rect x="${f(x0 + 0.2)}" y="${f(top - 0.5)}" width="${f(chClefW(chCl) + 0.6)}" height="6" fill="transparent"/>${chantClefSvg(chCl, x0 + 0.5, top + 1)}</g>`;
    x = x0 + 0.5 + chClefW(chCl) + 0.6;
  } else {
    s += `<g class="clefhit" data-v="${v.idx}"${govC ? ` data-t="${govC.t}"` : ''}><rect x="${f(x0 + 0.2)}" y="${f(top - 1.5)}" width="${f(clefW(clef) + 0.4)}" height="7" fill="transparent"/>${clefSvg(clef, x0 + 0.5, top)}</g>`;
    x = x0 + 0.5 + clefW(clef) + 0.5;
  }
  if (o.amb) { s += ambitusSvg(v, x, top, clef); x += o.amb; }
  /* the key signature: hovering it shows arrows, down adds flats, up goes to no accidental and then sharps */
  if (!o.chant || Object.keys(keyAt(v, t0)).length) { const ks = keySig(v, t0, clef), kx = x; let g = '';
    for (const k of ks) { g += use(k.g, x, top + 4 - k.pos * 0.5); x += gw(k.g) + 0.15; }
    const kw = Math.max(1.6, x - kx), cx = kx + kw / 2 - 0.05;
    /* no mensuration sign yet: a faint one shows when the mouse is over the place, and a click adds it */
    if (!o.chant && t0 < EPS && !v.mets.some(m => m.t < EPS)) s += `<g class="mensadd" data-v="${v.idx}"><rect x="${f(x)}" y="${f(top - 0.5)}" width="2.8" height="5" fill="transparent"/>${mensSvg('C', x + 0.3, top)}</g>`;
    s += `<g class="keyhit" data-v="${v.idx}"><rect x="${f(kx - 0.1)}" y="${f(top - 2.6)}" width="${f(kw + 0.9)}" height="9.2" fill="transparent"/>${g}` +
      `<g class="ksarr" data-ks="1"><rect x="${f(cx - 0.9)}" y="${f(top - 2.6)}" width="1.8" height="2" fill="transparent"/><path d="M${f(cx - 0.6)} ${f(top - 0.8)}L${f(cx + 0.6)} ${f(top - 0.8)}L${f(cx)} ${f(top - 1.9)}Z"/></g>` +
      `<g class="ksarr" data-ks="-1"><rect x="${f(cx - 0.9)}" y="${f(top + 4.6)}" width="1.8" height="2" fill="transparent"/><path d="M${f(cx - 0.6)} ${f(top + 4.8)}L${f(cx + 0.6)} ${f(top + 4.8)}L${f(cx)} ${f(top + 5.9)}Z"/></g></g>`; }
  /* notes (single voice or shared multi-voice staff) */
  const drawLayer = (lv, lShow, lShowLyr, lyrY, dxMap, restDyMap, skipSet, drawCustos, suppressMark) => {
    let out = '', ligOut = '';
    if (lShow) {
      const list = [];
      for (let i = o.from; i < o.to; i++) { const sym = o.cols[i].items.get(lv); if (sym && (!skipSet || !skipSet.has(sym))) list.push([sym, o.xs[i] + (dxMap ? (dxMap.get(sym) || 0) : 0)]); }
      ligOut = ligatures(lv, list, top);
      restsTogether(lv, list);
    }
    const origMode = st.origText === 'orig' ? 'orig' : (st.origText === 'both' || st.origText === 'on') ? 'both' : 'modern';
    const drawModernLyr = lShowLyr && origMode !== 'orig';
    for (let i = o.from; i < o.to; i++) {
      const c = o.cols[i], sym = c.items.get(lv);
      if (!sym) continue;
      const X = o.xs[i] + (dxMap ? (dxMap.get(sym) || 0) : 0);
      const rdy = restDyMap ? (restDyMap.get(sym) || 0) : 0;
      if (!skipSet || !skipSet.has(sym)) out += symSvg(sym, X, top, lShow, suppressMark, rdy);
      if (sym.div && lShow) {
        const dx = (sym.ligX != null ? sym.ligX : X) + sym.hw + (sym.dot ? (sym.chant ? 0.45 : 0.7) : 0) + (sym.div === '::' ? 0.45 : 0.55);
        out += `<g class="divhit" data-v="${lv.idx}" data-ei="${sym.src && sym.src.length ? sym.src[sym.src.length - 1] : -1}"><title>${esc(DIV_NAMES[sym.div] || '')}</title><rect x="${f(dx - 0.4)}" y="${f(top - 0.8)}" width="${f(sym.div === '::' ? 1.25 : 0.8)}" height="5.6" fill="transparent"/>${divSvg(sym.div, dx, top)}</g>`;
      }
      if (drawModernLyr && sym.text && st.dashes !== 'off') {
        out += `<text class="lyr" data-s="${sym.id}" x="${f(X + sym.hw / 2 + sym.lyo)}" y="${f(lyrY)}" font-size="${f(lyrSize())}" text-anchor="middle">${esc(sym.text)}</text>`;
      }
    }
    let prevSyl = null;
    const syms = [];
    for (let i = o.from; i < o.to; i++) { const sym = o.cols[i].items.get(lv); if (sym) syms.push([sym, o.xs[i] + (dxMap ? (dxMap.get(sym) || 0) : 0)]); }
    if (drawModernLyr && st.dashes === 'off') {
      let open = false;
      syms.forEach(([sym, X], k) => {
        if (!sym.text) return;
        if (sym.cont && open) return;
        const x = X + sym.hw / 2 + sym.lyo - sym.tw / 2;
        if (sym.cont) {
          let i = lv.syms.indexOf(sym) - 1;
          while (i >= 0 && (!lv.syms[i].text || lv.syms[i].cont)) i--;
          open = true;
          if (i >= 0 && lv.syms[i].drewAll) return;
        }
        let w = sym.text;
        for (let j = k + 1; j < syms.length; j++) { const q = syms[j][0]; if (!q.text) continue; if (!q.cont) break; w += q.text; }
        if (!sym.cont) { sym.drewAll = w === sym.word || x + sym.ww <= o.lineEnd + 1.2; if (sym.drewAll) w = sym.word; }
        out += `<text class="lyr" data-s="${sym.id}" x="${f(x)}" y="${f(lyrY)}" font-size="${f(lyrSize())}">${esc(w)}</text>`;
        open = true;
      });
    }
    if (drawModernLyr) {
      for (const [sym, X] of syms) {
        if (sym.text) {
          if (prevSyl && prevSyl[0].hy) {
            const a = prevSyl[1] + prevSyl[0].hw / 2 + prevSyl[0].lyo + prevSyl[0].tw / 2, b = X + sym.hw / 2 + sym.lyo - sym.tw / 2;
            if (b - a > 0.6) out += hl((a + b) / 2 - 0.3, (a + b) / 2 + 0.3, lyrY - 0.265 * lyrSize(), 'barl', 0.1);
          }
          prevSyl = [sym, X];
        }
      }
      if (prevSyl && prevSyl[0].hy && !o.last) {
        const a = prevSyl[1] + prevSyl[0].hw / 2 + prevSyl[0].lyo + prevSyl[0].tw / 2;
        if (o.lineEnd - a > 0.8) out += hl(a + 0.3, a + 0.9, lyrY - 0.265 * lyrSize(), 'barl', 0.1);
      }
    }
    if (lShow) {
      for (let k = 0; k < syms.length; k++) {
        const [sym, X] = syms[k];
        /* a note too long for one value is written in pieces joined by a tie, in modern and in white or black notation alike.
           Ties (Samuel 2026-12-04): Black, a plain tie (as in 16th-century sources); Red, the same tie marked as a place to look
           at (in 15th-century music such a note usually points to an error in the piece) */
        if (sym.tieNext && !sym.rest) {
          const nx = syms[k + 1];
          const mens = st.nota === 'real';
          /* in white or black notation the notes stand close: the tie arches from head to head, over them (under them when a stem
             goes up), clear of the longa's tail */
          const xa = mens ? X + sym.hw * 0.5 : X + sym.hw + 0.15, xb = nx ? (mens ? nx[1] + nx[0].hw * 0.5 : nx[1] - 0.15) : o.lineEnd - 1.4;
          const dir = mens ? (sym.stemDir === 1 && !TAILED[sym.g] ? 1 : -1) : sym.stemDir === 1 ? -1 : sym.stemDir === -1 ? 1 : (sym.pos >= 4 ? -1 : 1);
          const y = top + 4 - sym.pos * 0.5 + dir * 0.9;
          out += `<path class="tie${st.nota === 'real' && st.ties === 'red' ? ' tiered' : ''}" fill="none" stroke-width="0.13" d="M${f(xa)} ${f(y)}Q${f((xa + xb) / 2)} ${f(y + dir * 0.9)} ${f(xb)} ${f(y)}"/>`;
        }
        if (sym.tup === 'start') {
          let k2 = k;
          while (k2 + 1 < syms.length && syms[k2 + 1][0].tup === 'in') k2++;
          const xa = X, xb = syms[k2][1] + syms[k2][0].hw;
          let lo = 0;
          for (let q = k; q <= k2; q++) lo = Math.min(lo, extent(syms[q][0])[0]);
          out += `<text x="${f((xa + xb) / 2)}" y="${f(top + lo - 0.5)}" font-size="1.7" text-anchor="middle" font-style="italic">3</text>`;
        }
      }
    }
    out += ligOut;
    /* Beta extensions: original text, explicit custos, lacunae, annotations, variant brackets, plainchant incipits */
    const ext = ensureExt(piece);
    const colX = t => {
      for (let i = o.from; i < o.to; i++) if (o.cols[i].t >= t - EPS) return o.xs[i];
      return x1 - 2.0;
    };
    if (lShowLyr && (origMode === 'orig' || origMode === 'both')) {
      const origY = origMode === 'orig' ? lyrY : lyrY + lyrSize() * 1.08;
      const origFs = origMode === 'orig' ? lyrSize() : lyrSize() * 0.88;
      for (const [sym, X] of syms) {
        if (sym.origText) out += `<text class="orig-lyr" data-s="${sym.id}" data-orig-vi="${lv.idx}" data-orig-ei="${sym.src ? sym.src[0] : -1}" x="${f(X + sym.hw / 2 + sym.lyo)}" y="${f(origY)}" font-size="${f(origFs)}" text-anchor="middle">${esc(sym.origText)}</text>`;
      }
    }
    if (lShow && ext.custos.length) {
      for (const cu of ext.custos) {
        if (cu.vi === lv.idx && cu.t >= o.t0 - EPS && cu.t <= o.tEnd + EPS) {
          out += custosSvg({pos: cu.step - CLEFS[clef].bottom}, colX(cu.t), top);
        }
      }
    }
    if (lShow && ext.lacunae.length) {
      for (const lac of ext.lacunae) {
        const lEnd = rt(lac.t + (lac.d || 2));
        if (lac.vi === lv.idx && lEnd > o.t0 + EPS && lac.t < o.tEnd - EPS) {
          const xa = Math.max(x0 + 2, colX(Math.max(lac.t, o.t0)) - 0.3);
          const xb = Math.min(x1 - 0.5, Math.max(xa + 3.2, colX(Math.min(lEnd, o.tEnd)) - 0.2));
          out += `<g class="lacuna"><rect x="${f(xa)}" y="${f(top - 0.2)}" width="${f(xb - xa)}" height="4.4" rx="0.25"/><text x="${f((xa + xb) / 2)}" y="${f(top + 2.35)}" font-size="1.25" text-anchor="middle">${esc(lac.label || '[lacuna]')}</text></g>`;
        }
      }
    }
    if (lShow && st.ann !== 'off' && ext.ann.length) {
      ext.ann.forEach((an, ai) => {
        if (an.vi === lv.idx && an.t >= o.t0 - EPS && an.t <= o.tEnd + EPS) {
          const ax = colX(an.t) + 0.5, ay = top - 1.5;
          out += `<g class="ann-badge" data-ann="${esc(an.id || String(ai))}"><title>${esc((an.cat ? '[' + an.cat + '] ' : '') + an.text)}</title><rect x="${f(ax - 0.78)}" y="${f(ay - 0.96)}" width="1.56" height="1.28" rx="0.3"/><text x="${f(ax)}" y="${f(ay)}" font-size="0.92" text-anchor="middle">${ai + 1}</text></g>`;
        }
      });
    }
    if (lShow && st.ossia !== 'off' && ext.variants.length) {
      ext.variants.forEach((vr, viIdx) => {
        if (vr.vi === lv.idx && vr.endT > o.t0 + EPS && vr.t < o.tEnd - EPS) {
          const xa = Math.max(x0 + 2, colX(Math.max(vr.t, o.t0)) - 0.2);
          const xb = Math.min(x1 - 0.5, Math.max(xa + 2.2, colX(Math.min(vr.endT, o.tEnd))));
          const by = top - 1.2;
          const alts = (vr.readings || []).filter(r => r.ver && r.ver.toUpperCase() !== 'DEFAULT');
          const lbl = ext.activeVer && alts.some(r => r.ver === ext.activeVer)
            ? ext.activeVer
            : (alts.length ? (alts[0].ver + (alts.length > 1 ? ' +' + (alts.length - 1) : '')) : 'Ossia');
          const pw = Math.max(2.6, lbl.length * 0.56 + 0.9), mx = (xa + xb) / 2;
          out += `<g class="var-br" data-var-id="${esc(vr.id || String(viIdx))}"><title>Click to view or edit variant reading (${esc(lbl)})</title><path fill="none" stroke-width="0.11" stroke-dasharray="0.4 0.3" d="M${f(xa)} ${f(by + 0.4)}V${f(by)}H${f(xb)}V${f(by + 0.4)}"/><rect class="var-pill" x="${f(mx - pw / 2)}" y="${f(by - 1.25)}" width="${f(pw)}" height="1.15" rx="0.3"/><text x="${f(mx)}" y="${f(by - 0.35)}" font-size="0.82" text-anchor="middle">${esc(lbl)}</text></g>`;
        }
      });
    }
    if (drawCustos && !o.last && lShow) { const nx = nextNote(lv, o.tEnd); if (nx) out += o.chant ? (nx.chant ? chantCustosSvg(nx, x1 - 1.15, top) : '') : custosSvg(nx, x1 - 2.0, top); }
    return out;
  };
  if (o.group && o.group.length > 1) {
    const grp = o.group, dxMap = new Map(), restDyMap = new Map(), skipSet = new Set();
    for (let i = o.from; i < o.to; i++) {
      const items = [];
      grp.forEach((gv, gi) => {
        const sym = o.cols[i].items.get(gv);
        if (!sym) return;
        if (gv.subOf >= 0 && sym.rest && !subActiveAt(gv, sym.t)) { skipSet.add(sym); return; }
        items.push([gi, sym]);
      });
      if (items.length < 2) {
        if (items.length === 1 && items[0][1].rest) {
          const gi = items[0][0];
          restDyMap.set(items[0][1], gi === 0 ? -1.1 : gi === grp.length - 1 ? 1.1 : 0);
        }
        continue;
      }
      const notes = items.filter(([, sym]) => !sym.rest), rests = items.filter(([, sym]) => sym.rest);
      if (rests.length === items.length && rests.every(([, r]) => r.g === rests[0][1].g)) {
        for (let k = 1; k < rests.length; k++) skipSet.add(rests[k][1]);
      } else {
        for (const [gi, r] of rests) restDyMap.set(r, gi === 0 ? -1.15 : gi === grp.length - 1 ? 1.15 : 0);
      }
      for (let a = 0; a < notes.length; a++) {
        for (let b = a + 1; b < notes.length; b++) {
          const sa = notes[a][1], sb = notes[b][1];
          const diff = Math.abs(sa.pos - sb.pos);
          if (diff === 1 || (diff === 0 && (sa.glyph !== sb.glyph || sa.col !== sb.col))) {
            dxMap.set(sb, Math.max(dxMap.get(sb) || 0, sa.hw * (diff === 1 ? 0.85 : 0.95)));
          }
        }
      }
    }
    let sharedLyrDrawn = false;
    grp.forEach((gv, gi) => {
      const sh = vis(gv.idx);
      let lShowLyr = false, ly = o.lyrY;
      if (sh.lyr) {
        if (o.diffLyr) {
          if (gi === 0) { lShowLyr = true; ly = o.lyrTopY; }
          else if (gi === grp.length - 1) { lShowLyr = true; ly = o.lyrY; }
        } else if (!sharedLyrDrawn && gv.syms.some(q => q.text)) {
          lShowLyr = true; ly = o.lyrY; sharedLyrDrawn = true;
        }
      }
      MARK_T0 = o.chant ? null : t0;
      s += drawLayer(gv, sh.notes, lShowLyr, ly, dxMap, restDyMap, skipSet, gi === 0, gi > 0);
      MARK_T0 = null;
    });
  } else {
    MARK_T0 = o.chant ? null : t0;
    s += drawLayer(v, o.showNotes, o.showLyr, o.lyrY, null, null, null, true, false);
    MARK_T0 = null;
  }
  return s;
}

/* barlines for a group of staves at column x */
/* segs: the stretches between the staves where a line may run (the lyrics are left clear) */
function barSvg(type, x, tops, single, segs){
  let s = '';
  const style = st.bars, y0 = staffTopOff(), y1 = staffBotOff();
  /* barlines stand in each staff only, never in the space between the staves */
  if (type === 'double') {
    for (const t of tops) { s += vl(x - 0.25, t + y0, t + y1, 'barl', 0.14) + vl(x + 0.25, t + y0, t + y1, 'barl', 0.14); }
    return s;
  }
  /* a section line: a full single line through every staff, whatever the barline style */
  if (type === 'sec') { for (const t of tops) s += vl(x, t + y0, t + y1, 'barl', 0.14); return s; }
  if (style === 'none') return '';
  if (style === 'full') {
    for (const t of tops) s += vl(x, t + y0, t + y1, 'barl', 0.14);
  } else if (style === 'out') {
    /* ticks outside the staff (Samuel 2026-11-16): a short stroke just above the top line and one just below the bottom line, nothing across the staff */
    for (const t of tops) s += vl(x, t + y0 - 0.6, t + y0, 'barl', 0.12) + vl(x, t + y1, t + y1 + 0.6, 'barl', 0.12);
  } else if (style === 'tick') {
    for (const t of tops) s += vl(x, t + y0 - 0.5, t + y0 + 0.5, 'barl', 0.12);   /* one space, across the top line */
  }
  return s;
}
/* the place to click a section line or double bar (to make it single or double, or take it away) */
function secHit(t, x, tops){ const y0 = staffTopOff(), y1 = staffBotOff(); return `<rect class="sechit" data-t="${t}" x="${f(x - 0.6)}" y="${f(tops[0] + y0 - 0.5)}" width="1.2" height="${f(tops[tops.length - 1] + y1 + 0.5 - (tops[0] + y0) + 0.5)}"/>`; }
function finalBar(x, tops){
  let s = '';
  const y0 = staffTopOff(), h = staffBotOff() - y0;
  for (const t of tops) s += `<rect class="ink" x="${f(x)}" y="${f(t + y0)}" width="0.16" height="${f(h)}"/><rect class="ink" x="${f(x + 0.4)}" y="${f(t + y0)}" width="0.5" height="${f(h)}"/>`;
  return s;
}

/* ------------------------------------------------------------------ */
/* Systems: a set of voices laid out together, line by line            */
/* ------------------------------------------------------------------ */
function headerW(v){
  const k = keySig(v, 0, v.clef).length;
  const cw = Math.max(clefW(v.clef), ...v.clefs.filter(m => m.t > EPS && KERN_CLEF[m.c]).map(m => clefW(KERN_CLEF[m.c])));
  return 0.5 + cw + 0.5 + k * 1.0 + 0.6;
}
/* build lines for voices over [a,b) at width W; returns lines with x positions */
function buildLines0(vlist, a, b, W, opts = {}){
  const lyrOn = v => vis(v.idx).lyr;
  const cols = columns(vlist, a, b, lyrOn);
  if (!cols.length && APP.emptyStaves) cols.push({t: 0, items: new Map(), bar: null, left: 0, right: 24, x: 0, clean: true});
  if (!cols.length) return [];
  const hw = Math.max(...vlist.map(headerW));
  const emptyAll = vlist.every(v => !v.events.length);   /* nothing written yet: the staves run the whole width */
  const indent = opts.indent || 0, indent2 = opts.indent2 || 0;
  const avail = W - hw;
  /* the ambitus stands after the clef on the piece's first line */
  const amb = ambOn() && a < EPS && !opts.chant ? AMB_IN : 0;
  const br = breakLines(cols, avail - indent2, avail - indent - amb);
  const allEnd = b >= piece.end - EPS;
  /* the first column of a system: a clef change there is drawn as the system's clef, so its room is not kept */
  const leftAt = c => { const its = [...c.items.values()].filter(q => q && isFinite(q.left)); if (!its.length || !its.some(q => q.clefc)) return c.left;
    return Math.min(c.left, Math.max(0, ...its.map(q => q.left - (q.clefc ? clefW(q.clef) + 0.9 : 0)))); };
  return br.map((L, li) => {
    const ind = li === 0 ? indent : indent2, ab = li === 0 ? amb : 0;
    const lf = leftAt(cols[L.from]), startX = ind + ab + hw + lf;
    const last = li === br.length - 1;
    const lastCol = cols[L.to - 1];
    const natural = lastCol.x - cols[L.from].x;
    const room = W - ind - ab - hw - lf - lastCol.right - (last && allEnd ? 1.6 : 2.4);
    let k = natural > 0 ? room / natural : 1;
    if (last && (k > 1.3 || opts.ragged)) k = 1;
    if (last && (opts.raggedLast || opts.chant || opts.segLast)) k = Math.min(k, 1);
    const xs = [];
    for (let i = L.from; i < L.to; i++) xs[i] = startX + (cols[i].x - cols[L.from].x) * k;
    /* a chant passage's last line ends with its music (at its division mark), as in the chant books */
    const endX = last ? (allEnd || opts.chant || opts.segLast ? xs[L.to - 1] + lastCol.right + 1.2 : Math.max(xs[L.to - 1] + lastCol.right + 2.4, opts.ragged ? 0 : W)) : W;
    return {cols, from: L.from, to: L.to, xs, x0: ind, amb: ab, x1: last && !opts.fullLast && !emptyAll && (allEnd || opts.chant || opts.segLast || opts.ragged || endX < W) ? Math.min(W, endX + (allEnd ? 0.9 : 0)) : W, last, W, endsPiece: last && allEnd, t0: cols[L.from].t, tEnd: L.to < cols.length ? cols[L.to].t : b};
  });
}
/* vertical room a voice needs in a line */
const CUTTABLE = {M: 1, Mc: 1, L: 1, Lc: 1, Mx: 1, Mxc: 1};   /* stems without a flag: they may be drawn shorter where they would hit something */
const STEM_MIN = 2.2;
function lineRoom(v, line){
  const m = Math.min(1, st.vs), pad = 0.05 + 0.25 * m, base = 0.05 + 0.7 * m;
  const n = Math.max(1, line.to - line.from);
  /* per column how far the music reaches above and below the staff (so a neighbouring staff only keeps clear where something really is).
     kind: 'full' stems at their length, 'short' stems that may be cut at the shortest they may be, 'base' without those stems */
  const tEnd = line.tEnd !== undefined ? line.tEnd : line.to < line.cols.length ? line.cols[line.to].t : null;
  const nx = tEnd !== null && !line.endsPiece ? nextNote(v, tEnd) : null;
  const stTop = Math.min(0, 5 - staffLinesN());
  const build = kind => {
    const lo = Array(n).fill(stTop - base), hi = Array(n).fill(4 + base);
    const up = (i, y) => { lo[i] = Math.min(lo[i], y); }, dn = (i, y) => { hi[i] = Math.max(hi[i], y); };
    /* the custos at the line end, pointing at the next note */
    if (nx && !nx.rest && nx.pos !== null && nx.pos !== undefined) { const y = 4 - nx.pos * 0.5; up(n - 1, y - 1.9 - pad); dn(n - 1, y + 1.9 + pad); }
    /* the clef and the key signature at the line start */
    up(0, -1.3 - pad);
    for (const k of keySig(v, line.cols[line.from].t, lineClef(v, line.cols[line.from].t))) { const y = 4 - k.pos * 0.5; up(0, y - (/fl/.test(k.g) ? 2.1 : 1.6) - pad); dn(0, y + 1.6 + pad); }
    for (let i = line.from; i < line.to; i++) {
      const s = line.cols[i].items.get(v);
      if (!s) continue;
      const cut = CUTTABLE[s.glyph] && !s.ligSvg;
      const e = extent(s, kind === 'full' || !cut ? 3.6 : kind === 'short' ? STEM_MIN : 0);
      up(i - line.from, e[0] - pad); dn(i - line.from, e[1] + pad);
    }
    /* a note's reach counts for its neighbours too */
    return [lo.map((x, i) => Math.min(x, lo[i - 1] ?? 0, lo[i + 1] ?? 0)), hi.map((x, i) => Math.max(x, hi[i - 1] ?? 0, hi[i + 1] ?? 0))];
  };
  const [lo2, hi2] = build('full'), [loS, hiS] = build('short'), [loB, hiB] = build('base');
  /* what the lyric row has to clear: not a stem that its syllable stands beside, nor one on a note without a syllable */
  const hiTxt = Array(n).fill(4 + base);
  for (let i = line.from; i < line.to; i++) { const s = line.cols[i].items.get(v); if (s) hiTxt[i - line.from] = Math.max(hiTxt[i - line.from], extent(s, 0)[1] + pad); }
  const txt2 = hiTxt.map((x, i) => Math.max(x, hiTxt[i - 1] ?? 0, hiTxt[i + 1] ?? 0));
  let above = -Math.min(...lo2), below = Math.max(...hi2) - 4;
  const origMode = st.origText === 'orig' ? 'orig' : (st.origText === 'both' || st.origText === 'on') ? 'both' : 'modern';
  const hasMod = v.syms.some(s => s.text), hasOrig = v.syms.some(s => s.origText);
  const lyr = vis(v.idx).lyr && (origMode === 'orig' ? hasOrig : origMode === 'both' ? (hasMod || hasOrig) : hasMod);
  const ls = lyrSize(), lyrExtra = Math.max(0, ls - 1.7) * 0.75, lyrDesc = 0.41 * ls + (origMode === 'both' && hasOrig ? ls * 1.15 : 0);
  const lyrY = Math.max(4 + 1.5 + 1.1 * m, 4 + (Math.max(...txt2) - 4) + 0.9 + 0.6 * m) + lyrExtra;
  if (lyr) {
    /* the lyric row only claims room where a syllable (or its dash) really stands, so a neighbouring staff's stems may pass the empty stretches of the row */
    const hit = new Array(n).fill(!line.xs), sy = [];
    if (line.xs) for (let i = line.from; i < line.to; i++) { const q = line.cols[i].items.get(v); if (q && (q.text || (origMode !== 'modern' && q.origText))) sy.push([q, line.xs[i]]); }
    sy.forEach(([q, X], k) => {
      const cx = X + q.hw / 2 + q.lyo;
      let lo = cx - q.tw / 2 - 0.4, hiX = cx + q.tw / 2 + 0.4;
      if (q.ww && st.dashes === 'off') hiX = Math.max(hiX, X + q.hw / 2 + q.lyo - q.tw / 2 + q.ww + 0.4);
      if (q.hy && k + 1 < sy.length) { const [r, X2] = sy[k + 1]; hiX = Math.max(hiX, X2 + r.hw / 2 + r.lyo - r.tw / 2); }
      else if (q.hy) hiX = line.x1;
      for (let j = line.from; j < line.to; j++) { const mx = line.xs[j] + 0.65; if (mx >= lo && mx <= hiX) hit[j - line.from] = true; }
    });
    for (const H of [hi2, hiS, hiB]) for (let i = 0; i < n; i++) if (hit[i] || hit[i - 1] || hit[i + 1]) H[i] = Math.max(H[i], lyrY + lyrDesc);
    below = Math.max(lyrY + lyrDesc, ...hi2) - 4;
  }
  return {above, below, lyrY, lo: lo2, hi: hi2, loS, hiS, loB, hiB};
}
function nextSym(v, t){
  return v.syms.find(s => s.t >= t - EPS) || null;
}
/* the custos points at the next NOTE: a rest at the start of the next line or page left the line without one (Samuel 2026-11-25) */
function nextNote(v, t){
  return v.syms.find(s => s.t >= t - EPS && !s.rest && s.pos !== null && s.pos !== undefined) || null;
}
/* Bar numbers (Samuel 2026-11-15): Engraving > Bar numbers (Off, at the start of every line, every bar, every 2, 4, 5 or 10)
   counted in barlines or in a value chosen (semibreve, breve, perfect breve, long, perfect long, or the breve of the
   mensuration sign). They stand at the place in time, so they work with the barlines hidden or with none at all. */
const BAR_STARTS = new WeakMap();
function barStarts(){
  const key = st.bunit || 'bar', c = BAR_STARTS.get(piece);
  if (c && c.key === key) return c.list;
  const end = piece.end, list = [0];
  const fixed = {S: 1, B: 2, Bp: 3, L: 4, Lp: 9}[key];
  if (fixed) for (let t = fixed; t < end - EPS; t = rt(t + fixed)) list.push(t);
  else if (key === 'bar' && piece.bars.length) for (const b of piece.bars) { if (b.t > EPS && b.t < end - EPS && !eq(b.t, list[list.length - 1])) list.push(b.t); }
  else {
    /* the breve of the sign in the highest voice (perfect under O, imperfect under C), from every change of sign */
    const v = piece.voices[0], cuts = [...new Set([0, ...v.mets.map(m => rt(m.t))])].sort((a, b) => a - b);
    cuts.forEach((a, i) => {
      const b = i + 1 < cuts.length ? cuts[i + 1] : end, mi = mensInfo(metAt(v, a)), per = valueTable(mi.T, mi.P, mi.M, mi.X)[2][1] / mi.p;
      if (a > EPS && !eq(a, list[list.length - 1])) list.push(a);
      for (let t = rt(a + per); t < b - EPS; t = rt(t + per)) list.push(t);
    });
  }
  BAR_STARTS.set(piece, {key, list});
  return list;
}
/* the numbers a line shows: [{n, t, ci, x, start}] (ci: the column under it, for the room above the staff) */
function barNumbersFor(line){
  if (!st.bnum || st.bnum === 'off' || !piece) return [];
  const L = barStarts(), out = [];
  const t0 = line.t0, t1 = line.tEnd !== undefined ? line.tEnd : Infinity, cols = line.cols;
  const at = t => {
    let i = line.from; while (i + 1 < line.to && cols[i + 1].t <= t + EPS) i++;
    const c = cols[i];
    if (eq(c.t, t)) return {ci: i - line.from, x: line.xs[i] - c.left - (st.bars === 'full' ? 0.85 : 0.6)};
    /* inside a note: between its column and the next, in proportion to the time */
    const nx = i + 1 < line.to ? line.xs[i + 1] : line.x1, nt = i + 1 < line.to ? cols[i + 1].t : t1;
    return {ci: i - line.from, x: line.xs[i] + (nx - line.xs[i]) * Math.min(1, (t - c.t) / Math.max(EPS, nt - c.t))};
  };
  if (st.bnum === 'line') {
    if (t0 < EPS) return [];
    let n = 0; for (const t of L) if (t <= t0 + EPS) n++;
    return [{n, t: t0, ci: 0, x: line.x0 + 0.15, start: true}];
  }
  const every = +st.bnum || 1;
  L.forEach((t, k) => {
    const n = k + 1;
    if (n === 1 || n % every || t < t0 - EPS || t >= t1 - EPS) return;
    if (eq(t, t0)) out.push({n, t, ci: 0, x: line.x0 + 0.15, start: true});
    else out.push(Object.assign({n, t}, at(t)));
  });
  return out;
}
/* how high a bar number stands above a staff (from its top line), given what the music has there */
const barNumY = (room, ci) => Math.min(-0.9, room.lo[ci] ?? -0.9) - 0.45;
function sectionLabels(line, top, W){
  let s = '';
  for (const sec of piece.sections) {
    if (sec.t < line.t0 - EPS || sec.t >= line.tEnd - EPS) continue;
    let i = line.cols.findIndex((c, k) => k >= line.from && k < line.to && c.t >= sec.t - EPS);
    if (i < 0) continue;
    const x = sec.t < EPS ? line.x0 : line.xs[i] - 0.5;
    if (/^[A-Z0-9]{1,3}$/.test(sec.label)) { const S = ptU('stextPt'), w = textW(sec.label, S, false) + 0.9; s += `<g class="seclab" data-t="${sec.t}"><rect x="${f(x - 0.2)}" y="${f(top - 1.55)}" width="${f(w)}" height="2.2" fill="transparent" stroke="currentColor" stroke-width="0.14"/><text x="${f(x + 0.25)}" y="${f(top)}" font-size="${f(S)}">${esc(sec.label)}</text></g>`; }
    else s += `<text class="seclab" data-t="${sec.t}" x="${f(x)}" y="${f(top)}" font-size="${f(ptU('stextPt'))}" font-style="italic">${esc(sec.label)}</text>`;
  }
  return s;
}
/* Incipit: the clef, mensuration sign and first notes of every voice as the piece was when it was opened (original clefs and
   values), set before the staves of the first system (Add > Add incipit) */
const INC = {key: null, snap: null};
function incipitSnap(){
  try {
    INC.key = pieceKey;
    INC.snap = piece.voices.map((v, vi) => ({
      vi,
      clef: v.oclef && CLEFS[KERN_CLEF[v.oclef]] ? KERN_CLEF[v.oclef] : KERN_CLEF[v.kclef] || 'treble',
      mens: metAt(v, 0), key: Object.assign({}, keyAt(v, 0)),
      notes: (() => { const out = []; let n = 0; for (const q of v.syms || []) { if (n >= 5 || out.length >= 9) break; out.push({rest: !!q.rest, step: q.step, alt: q.alt, glyph: q.glyph, g: q.g, hw: q.hw, dot: !!q.dot}); if (!q.rest) n++; } return out; })()
    }));
  } catch (e) { INC.snap = null; }
  if (incipitOn()) render();
}
/* Ambitus (Samuel 2026-11-25): Add > Ambitus shows before every voice's first staff its range, the lowest and the highest
   note as two black heads joined by a line, on a short staff with the voice's clef; worked out from the music each time */
const AMB_IN = 4.2;
const ambOn = () => !!(piece && (st.amb || {})[pieceKey]);
function ambitusOf(v){
  let lo = null, hi = null;
  for (const e of v.events) {
    if (e.rest || e.step === null || e.step === undefined) continue;
    for (const q of [e, ...(e.chord || [])]) { if (lo === null || q.step < lo.step) lo = q; if (hi === null || q.step > hi.step) hi = q; }
  }
  return lo ? {lo, hi} : null;
}
/* the two heads of an ambitus and the line between them, which stops half a space short of each head (Samuel 2026-12-04) */
function ambPair(xa, ya, xb, yb){
  const head = (cx, cy) => `<ellipse class="ink" cx="${f(cx)}" cy="${f(cy)}" rx="0.6" ry="0.42" transform="rotate(-20 ${f(cx)} ${f(cy)})"/>`;
  let o = head(xa, ya);
  if (xb === null) return o;
  o += head(xb, yb);
  const dx = xb - xa, dy = yb - ya, len = Math.hypot(dx, dy), ux = dx / len, uy = dy / len;
  /* from the edge of each head (an oval: wider than tall) half a space on */
  const edge = 0.6 * 0.42 / Math.hypot(0.42 * ux, 0.6 * uy) + 0.5;
  if (len > 2 * edge + 0.3) o += `<line class="ledger amb-line" x1="${f(xa + ux * edge)}" y1="${f(ya + uy * edge)}" x2="${f(xb - ux * edge)}" y2="${f(yb - uy * edge)}" stroke-width="0.13"/>`;
  return o;
}
/* the ambitus drawn on the voice's own first staff, right after its clef (x: where it starts); AMB_IN wide */
function ambitusSvg(v, x, top, clef){
  const a = ambitusOf(v), C = CLEFS[clef]; if (!a || !C) return '';
  const xa = x + 1.2, xb = x + AMB_IN - 1.0;
  const pa = a.lo.step - C.bottom, pb = a.hi.step - C.bottom, ya = top + 4 - pa * 0.5, yb = top + 4 - pb * 0.5;
  let o = ledgers(pa, xa - 0.6, 1.2, top);
  if (pb !== pa) o += ledgers(pb, xb - 0.6, 1.2, top);
  return `<g class="ambitus" data-v="${v.idx}">${o}${ambPair(xa, ya, pb !== pa ? xb : null, yb)}</g>`;
}
function addLabel(id, text){ const b = $(id); if (!b) return; const l = b.querySelector('.addlab'); if (l) l.textContent = text; else b.textContent = text; }
function ambSync(){ addLabel('#addAmb', ambOn() ? 'Remove ambitus' : 'Ambitus'); }
$('#addAmb').addEventListener('click', () => {
  if (!piece) return;
  st.amb = st.amb || {}; if (st.amb[pieceKey]) delete st.amb[pieceKey]; else st.amb[pieceKey] = true;
  save(); ambSync(); render();
});
function incipitOn(){ return !!(piece && INC.snap && INC.key === pieceKey && (st.inc || {})[pieceKey] && INC.snap.length === piece.voices.length); }
/* the clef an incipit staff shows: the original one, or the one chosen by clicking it (the notes stay as they are, at their pitch) */
const incClefOf = q => { const k = ((st.incClef || {})[pieceKey] || {})[q.vi]; return k && CLEFS[k] ? k : q.clef; };
const incAcc = (n, q) => { if (n.rest || n.alt === null || n.alt === undefined) return null; const a = Math.max(-1, Math.min(1, n.alt)); return a !== (q.key[LETTERS[((n.step % 7) + 7) % 7]] || 0) ? ACCG[a] : null; };
function incipitW(){
  let w = 0;
  for (const q of INC.snap) {
    let x = 0.4 + gw(CLEFS[incClefOf(q)].g) + 0.5 + (q.mens ? mensW(q.mens) + 0.6 : 0);
    for (const n of q.notes) { const a = incAcc(n, q); x += (a ? gw(a) + 0.35 : 0) + n.hw + 1.1; }
    w = Math.max(w, x);
  }
  return w + 1.6;
}
function incipitSvg(q, x0, top){
  if (!q) return '';
  const ck = incClefOf(q), C = CLEFS[ck], W = incipitW() - 1.2;
  let o = '';
  for (let k = 5 - staffLinesN(); k < 5; k++) o += hl(x0, x0 + W, top + k, 'staff', 0.12);
  let x = x0 + 0.4;
  o += `<g class="incclefhit" data-v="${q.vi}"><rect x="${f(x - 0.2)}" y="${f(top - 1.5)}" width="${f(gw(C.g) + 0.4)}" height="7" fill="transparent"/>${clefSvg(ck, x, top)}</g>`; x += gw(C.g) + 0.5;
  if (q.mens) { o += mensSvg(q.mens, x, top); x += mensW(q.mens) + 0.6; }
  for (const n of q.notes) {
    if (n.rest) { o += restSvg(n, x + n.hw / 2, top); x += n.hw + 1.1; continue; }
    const pos = n.step - C.bottom, y = top + 4 - pos * 0.5, a = incAcc(n, q);
    if (a) { o += use(a, x, y); x += gw(a) + 0.35; }
    o += ledgers(pos, x, n.hw, top) + use(n.glyph, x, y);
    if (n.dot) o += `<circle class="ink" cx="${f(x + n.hw + 0.4)}" cy="${f(top + 4 - (pos % 2 === 0 ? pos + 1 : pos) * 0.5)}" r="0.19"/>`;
    x += n.hw + 1.1;
  }
  return `<g class="incipit">${o}</g>`;
}
function groupLyricsDiffer(voices, line){
  if (voices.length < 2) return false;
  const topV = voices[0], botV = voices[voices.length - 1];
  const topOn = vis(topV.idx).lyr, botOn = vis(botV.idx).lyr;
  if (!topOn || !botOn) return false;
  let anyTop = false, anyBot = false, diff = false;
  for (let i = line.from; i < line.to; i++) {
    const a = line.cols[i].items.get(topV), b = line.cols[i].items.get(botV);
    const ta = a && a.text ? a.text : '', tb = b && b.text ? b.text : '';
    if (ta) anyTop = true;
    if (tb) anyBot = true;
    if (ta !== tb) diff = true;
  }
  return anyTop && anyBot && diff;
}
function groupRoom(grp, line){
  if (grp.voices.length === 1) return lineRoom(grp.voices[0], line);
  const rs = grp.voices.map(v => lineRoom(v, line));
  const n = rs[0].lo.length;
  const lo = new Array(n), hi = new Array(n), loS = new Array(n), hiS = new Array(n), loB = new Array(n), hiB = new Array(n);
  for (let i = 0; i < n; i++) {
    lo[i] = Math.min(...rs.map(r => r.lo[i]));
    hi[i] = Math.max(...rs.map(r => r.hi[i]));
    loS[i] = Math.min(...rs.map(r => r.loS[i]));
    hiS[i] = Math.max(...rs.map(r => r.hiS[i]));
    loB[i] = Math.min(...rs.map(r => r.loB[i]));
    hiB[i] = Math.max(...rs.map(r => r.hiB[i]));
  }
  let above = Math.max(...rs.map(r => r.above));
  const below = Math.max(...rs.map(r => r.below));
  const lyrY = Math.max(...rs.map(r => r.lyrY));
  const diffLyr = groupLyricsDiffer(grp.voices, line);
  let lyrTopY = 0;
  if (diffLyr) {
    const ls = lyrSize();
    lyrTopY = -(above + 0.55);
    const topEdge = lyrTopY - ls;
    above = Math.max(above, -topEdge + 0.3);
    for (let i = 0; i < n; i++) { loS[i] = Math.min(loS[i], topEdge); loB[i] = Math.min(loB[i], topEdge); }
  }
  return {above, below, lyrY, lyrTopY, diffLyr, lo, hi, loS, hiS, loB, hiB};
}
/* draw one system (several voices stacked, or combined onto shared staves) at y; returns {svg, h} */
function drawSystem(vlist, line, y, opts = {}){
  if (!line.chant) return drawSystem0(line.vlist || vlist, line, y, opts);
  CH_FORCE = 4;
  try {
    const r = drawSystem0(line.vlist || vlist, line, y, {});
    /* plainchant alignment: the line keeps its own width, the whole system moves to the centre or the right of the page */
    const al = st.chAlign, free = (line.W || 0) - (line.x1 || 0);
    if ((al === 'center' || al === 'right') && free > 0.5) r.svg = `<g transform="translate(${f(al === 'center' ? free / 2 : free)},0)">${r.svg}</g>`;
    return r;
  } finally { CH_FORCE = 0; }
}
function drawSystem0(vlist, line, y, opts = {}){
  const groups = (st.view === 'score' || vlist.some(v => v.subOf >= 0)) ? staffGroups(vlist) : vlist.map(v => ({id: v.idx, voices: [v]}));
  const rooms = groups.map(grp => groupRoom(grp, line));
  const gap = Math.max(0.3, 0.5 * st.vs);
  const tops = [];
  let yy = y;
  const secRoom = piece.sections.some(sec => sec.t >= line.t0 - EPS && sec.t < line.tEnd - EPS) ? 2.6 : 0;
  yy += secRoom;
  /* the distance each staff needs from the one above: only where both have something in the same place (or, with equal distances, the largest of them for every pair) */
  const need = groups.map((grp, k) => {
    if (!k) return 0;
    const A = rooms[k - 1], B = rooms[k];
    let d = 0;
    for (let i = 0; i < A.hiS.length; i++) d = Math.max(d, (A.hiS[i] - 4) + -B.loS[i]);
    return d + gap;
  });
  /* bar numbers: above the top staff, or above every staff; they get room of their own where the music leaves none */
  const bnums = line.chant ? [] : barNumbersFor(line), bnAll = st.bpos === 'all' && groups.length > 1;
  if (bnums.length && bnAll) groups.forEach((grp, k) => { if (k) for (const q of bnums) need[k] = Math.max(need[k], (rooms[k - 1].hiS[q.ci] ?? 4) - 4 - barNumY(rooms[k], q.ci) + 1.4); });
  if (st.eq === 'on' && groups.length > 1) { const D = Math.max(...need.slice(1)); for (let k = 1; k < need.length; k++) need[k] = D; }
  if (bnums.length) yy += Math.max(0, Math.max(...bnums.map(q => -barNumY(rooms[0], q.ci) + 1.4)) - rooms[0].above);
  yy += rooms[0].above;
  groups.forEach((grp, k) => {
    if (k) yy += need[k] + 4;
    tops.push(yy);
  });
  yy += 4 + rooms[groups.length - 1].below;
  /* stems that would reach into what the neighbouring staff has at that place (its notes, accidentals or lyrics) are drawn shorter, not the staves further apart */
  for (const v of vlist) for (let i = line.from; i < line.to; i++) { const q = line.cols[i].items.get(v); if (q) q.cut = 0; }
  groups.forEach((grp, k) => {
    for (const v of grp.voices) {
      for (let i = line.from; i < line.to; i++) {
        const q = v.syms && line.cols[i].items.get(v);
        if (!q || q.rest || q.pos === null || q.pos === undefined || !CUTTABLE[q.glyph] || q.ligSvg) continue;
        const ci = i - line.from, y = 4 - q.pos * 0.5, upStem = isFlipped(q) ? !!TAILED[q.g] : !!STEMMED[q.g];
        const max = 3.544 - STEM_MIN;
        if (upStem && k > 0) { const floor = tops[k - 1] + rooms[k - 1].hiB[ci] + 0.1, tip = tops[k] + y - 3.544; if (tip < floor) q.cut = Math.min(max, floor - tip); }
        else if (!upStem && k + 1 < groups.length) { const ceil = tops[k + 1] + rooms[k + 1].loB[ci] - 0.1, tip = tops[k] + y + 3.544; if (tip > ceil) q.cut = Math.min(max, tip - ceil); }
      }
    }
  });
  let s = '';
  if (secRoom) s += sectionLabels(line, tops[0] - rooms[0].above - 0.4, line.x1);
  groups.forEach((grp, k) => {
    const v = grp.voices[0], sh = vis(v.idx);
    let k0 = null, k1 = null;
    for (let ci = line.from; ci < line.to; ci++) { const q = line.cols[ci].items.get(v); if (q) { const kk = +q.id.split('-')[1]; if (k0 === null) k0 = kk; k1 = kk; } }
    s += staffLine({v, chant: !!line.chant, group: grp.voices.length > 1 ? grp.voices : null, k0, k1, cols: line.cols, from: line.from, to: line.to, xs: line.xs, top: tops[k], x0: line.x0, x1: line.x1, amb: line.amb,
      last: line.endsPiece || !!line.endsSeg, tail: line.last ? line.W : null, t0: line.t0, showNotes: sh.notes, showLyr: sh.lyr, lyrY: tops[k] + rooms[k].lyrY, lyrTopY: tops[k] + (rooms[k].lyrTopY || 0), diffLyr: !!rooms[k].diffLyr, lineEnd: line.x1,
      next: nextSym(v, line.tEnd), tEnd: line.tEnd});
    if (opts.inc && grp.voices.length === 1) s += incipitSvg(INC.snap[v.idx], line.x0 - opts.inc, tops[k]);
    if (opts.names) {
      const nX = line.x0 - 0.8 - (opts.inc || 0);
      if (grp.voices.length === 1) {
        const vi = vlist.indexOf(v);
        if (vi >= 0 && opts.names[vi]) s += `<text class="vnamehit"${opts.short ? ' data-short="1"' : ''} data-v="${v.idx}" x="${f(nX)}" y="${f(tops[k] + 2.6)}" font-size="${f(ptU('vnamePt'))}" text-anchor="end" font-style="italic">${esc(opts.names[vi])}</text>`;
      } else {
        const gn = grp.voices.filter(gv => !(gv.subOf >= 0)).map(gv => ({v: gv, name: opts.names[vlist.indexOf(gv)] || ''})).filter(x => x.name);
        const step = Math.min(2.1, 4.4 / Math.max(1, gn.length));
        const y0 = tops[k] + 2.6 - (gn.length - 1) * step * 0.5;
        gn.forEach((item, idx) => {
          s += `<text class="vnamehit"${opts.short ? ' data-short="1"' : ''} data-v="${item.v.idx}" x="${f(nX)}" y="${f(y0 + idx * step)}" font-size="${f(ptU('vnamePt') * 0.92)}" text-anchor="end" font-style="italic">${esc(item.name)}</text>`;
        });
      }
    }
  });
  /* barlines */
  const single = groups.length === 1;
  const segs = [];
  for (let k = 0; k + 1 < groups.length; k++) {
    const a = tops[k] + 4, b = tops[k + 1];
    const hasLyr = groups[k].voices.some(gv => vis(gv.idx).lyr && gv.syms.some(q => q.text));
    if (hasLyr) { const ly = tops[k] + rooms[k].lyrY, ls = lyrSize(); segs.push([[a, ly - ls], [ly + 0.41 * ls, b]]); }
    else segs.push([[a, b]]);
  }
  for (let i = line.from; i < line.to; i++) {
    const c = line.cols[i];
    if (!c.bar || i === line.from || line.chant) continue;   /* chant has its division marks, no barlines */
    /* a tick stands midway between the notes, in the room they already have */
    const pc = i > 0 ? line.cols[i - 1] : null;
    const strong = c.bar === 'double' || c.bar === 'sec';
    const bx = (st.bars === 'tick' || st.bars === 'out') && !strong && pc ? (line.xs[i - 1] + pc.right + line.xs[i] - c.left) / 2 : line.xs[i] - c.left - (st.bars === 'full' || strong ? 0.85 : 0.6);
    s += barSvg(c.bar, bx, tops, single, segs);
    if (strong) s += secHit(c.t, bx, tops);
  }
  /* a barline that falls on the line break goes at the line end */
  if (!line.endsPiece && !line.chant) {
    const br = piece.bars.find(b => eq(b.t, line.tEnd));
    if (br && (br.type === 'double' || br.type === 'sec')) { s += barSvg(br.type, line.x1 - 0.4, tops, single, segs); s += secHit(br.t, line.x1 - 0.4, tops); }
  }
  if (line.endsPiece && !line.chant) s += finalBar(line.x1 - 0.9, tops);
  for (const q of bnums) (bnAll ? tops : tops.slice(0, 1)).forEach((top, k) => {
    s += `<text class="barnum" x="${f(q.x)}" y="${f(top + barNumY(rooms[k], q.ci))}" font-size="1.6" font-style="italic" text-anchor="${q.start ? 'start' : 'middle'}">${q.n}</text>`;
  });
  /* left edge: a thin line joining the staves in score */
  if (groups.length > 1 && opts.join) s += vl(line.x0, tops[0] + staffTopOff(), tops[tops.length - 1] + staffBotOff(), 'barl', 0.14);
  return {svg: s, h: yy - y, tops};
}

/* ------------------------------------------------------------------ */
/* Pages                                                               */
/* ------------------------------------------------------------------ */
const PAPER = {A3: [297, 420], A4: [210, 297], A5: [148, 210]};
/* Choirbook on the Web: every page is as big as the frame (half of it, an opening being two pages) and the music is cut to fit; the arrows turn the page */
const webFit = () => st.paper === 'web' && st.view === 'choir';
const isHoriz = () => webFit() || (st.flow === 'horizontal' && st.paper !== 'web');
function frameSize(){
  const w = ($('.viewwrap').clientWidth || window.innerWidth) - (window.innerWidth <= 700 ? 60 : 40);
  const h = Math.max(320, (wrapEl.classList.contains('fs') ? window.innerHeight : parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--vh')) || 700) - 60);
  return [Math.max(240, w), h];
}
/* ?example=1 (an example shown in Samuel's Musical Lexicon): one very wide, tall page, so the music stays on a single line;
   the page around crops it to the notes and scales it down to the room it has */
const EXAMPLE_MODE = /[?&]example=1/.test(location.search);
function pageGeom(){
  if (EXAMPLE_MODE) { const sp = st.size, w = 20000, h = 1500; return {wmm: w, hmm: h, sp, W: w / sp, H: h / sp, M: 210 * 0.065 / sp}; }
  if (webFit()) {
    const [fw, fh] = frameSize(), pw = fw >= 660 ? fw / 2 : fw, mm = 96 / 25.4;
    const w = pw / mm, h = fh / mm, sp = st.size * 1.2;
    return {fit: true, wmm: w, hmm: h, sp, W: w / sp, H: h / sp, M: Math.min(w, 297) * 0.04 / sp};
  }
  if (st.paper === 'web') {
    const avail = Math.max(240, ($('.viewwrap').clientWidth || window.innerWidth) - (window.innerWidth <= 700 ? 0 : 40));
    /* the two pages of an opening side by side, or one below the other on a narrow screen */
    const w = (st.view === 'choir' && avail >= 660 ? avail / 2 : avail) / (96 / 25.4), sp = st.size * 1.2, H = 100000;
    return {web: true, wmm: w, hmm: H * sp, sp, W: w / sp, H, M: Math.min(w, 297) * 0.04 / sp};
  }
  let [w, h] = PAPER[st.paper] || PAPER.A4;
  if (st.orient === 'landscape') [w, h] = [h, w];
  const sp = st.size * (st.paper === 'A5' ? 0.82 : st.paper === 'A3' ? 1.25 : 1);
  const m = Math.min(w, h) * 0.065;
  return {wmm: w, hmm: h, sp, W: w / sp, H: h / sp, M: m / sp};
}
/* the foot of a page: the credits on the first, the title and the page number on the others */
/* on the Web page a fixed size, about that of the lyrics (the page has no paper size to go by) */
function footFont(G){ return G.web || G.fit ? 1.6 : Math.min(G.wmm, G.hmm) * 0.0115 / G.sp; }
function wrapText(text, size, width){
  const words = text.split(/\s+/).filter(Boolean), lines = [];
  let cur = '';
  for (const w of words) { const t = cur ? cur + ' ' + w : w; if (cur && textW(t, size, false) > width) { lines.push(cur); cur = w; } else cur = t; }
  if (cur) lines.push(cur);
  return lines;
}
function footLines(G){
  const c = creditText(), fs = footFont(G), W = G.W - 2 * G.M;
  /* "Made with" only on real pages (A3 to A5), not on the Web page */
  return [...(c.about ? wrapText(c.about, fs, W) : []), ...(G.web ? [] : [c.made])];
}
/* how far up the first page's credits reach, so the music stops above them */
function footTop(G, first){
  const fs = footFont(G), lh = fs * 1.35, base = G.H - G.M * 0.42;
  /* every printed page carries what the first one says (Samuel 2026-12-04), with the title and page number above it */
  const n = first ? Math.max(1, footLines(G).length) : G.web ? 1 : footLines(G).length + 1;
  return Math.min(G.H - G.M, base - (n - 1) * lh - fs * 1.2);
}
/* Web: the page ends just below the music */
function webGeom(G, yEnd, first){
  const fs = footFont(G), lh = fs * 1.35, n = first ? Math.max(1, footLines(G).length) : 1;
  const H = APP.noFoot ? yEnd + 1.5 : yEnd + 2.8 + (n - 1) * lh + fs * 1.2 + G.M * 0.42;   /* noFoot: no credit line under the music (CAT Melodia's query staff) */
  return {...G, H, hmm: H * G.sp};
}
function footSvg(G, first, num){
  const fs = footFont(G), lh = fs * 1.35, base = G.H - G.M * 0.42;
  let s = '';
  if (APP.noFoot) return '';
  const credits = () => {
    const L = footLines(G), made = creditText().made;
    L.forEach((t, i) => { s += `<text class="foot" x="${f((first ? G.titleW || G.W : G.W) / 2)}" y="${f(base - (L.length - 1 - i) * lh)}" font-size="${f(fs)}" text-anchor="middle"${t === made ? ' font-style="italic"' : ''}>${esc(t)}</text>`; });
    return L.length;
  };
  if (first) credits();
  else {
    const n = G.web ? 0 : credits(), y = base - n * lh;
    const who = piece.composer ? `${piece.title}, ${piece.composer}` : piece.title;
    s += `<text class="foot" x="${f(G.M)}" y="${f(y)}" font-size="${f(fs)}" font-style="italic">${esc(who)}</text>`;
    s += `<text class="foot" x="${f(G.W - G.M)}" y="${f(y)}" font-size="${f(fs)}" text-anchor="end">${num}</text>`;
  }
  return s;
}
function pageSvg(G, body){
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${f(G.W)} ${f(G.H)}" preserveAspectRatio="xMidYMid meet">${body}</svg>`;
}
function titleBlock(G, x0, x1, y, sub){
  const T = ptU('titlePt');
  let s = `<text class="title texthit" data-f="title" x="${f((x0 + x1) / 2)}" y="${f(y + T * 0.94)}" font-size="${f(T)}" text-anchor="middle">${esc(piece.title)}</text>`;
  let h = T + 1.2;
  if (sub) { s += `<text x="${f((x0 + x1) / 2)}" y="${f(y + h + 1.9)}" font-size="2.2" text-anchor="middle" font-style="italic">${esc(sub)}</text>`; h += 2.8; }
  if (piece.composer) { s += `<text class="texthit" data-f="comp" x="${f(x1)}" y="${f(y + h + 1.6)}" font-size="1.9" text-anchor="end">${esc(piece.composer)}</text>`; h += 2.4; }
  return {svg: s, h: h + 1.2};
}
function visibleVoices(){ return piece.voices.filter(v => vis(v.idx).on); }

/* ------------------------------------------------------------------ */
/* Plainchant                                                          */
/* ------------------------------------------------------------------ */
/* Since 2026-11-25 (Samuel: "unify it") plainchant is no separate editor: a chant passage is a stretch of a voice whose
   events are marked chant (kern *chant ... *Xchant). They are ordinary notes, entered, selected, moved, sung to and
   given syllables as all others; a ligature among them is a neume. They are drawn on four lines in square notation (every
   note one square, whatever its length; a note held longer has the mora dot), with a chant clef (c1-c4, f3, f4, with or
   without a B flat; *chclef(cb3)), and where the other voices rest such a passage gets its own system, the chant voice
   alone. The marks of the chant books stay with the notes: *neu(...) holds D (inclinatum, the diamond), _ (horizontal
   episema), ' (vertical episema), v (virga). The division marks (DIV_MARKS) belong to every notation. */
let CH_PW = 0.66, CH_PH = 0.52, CH_BLK = false;
/* the chant note style (Layout > Plainchant): 'classic' = the light square notes, 'solid' = bigger, blockier notes of an older look */
function chDims(){ CH_BLK = st.chStyle === 'solid'; CH_PW = CH_BLK ? 1.0 : 0.66; CH_PH = CH_BLK ? 0.8 : 0.52; }
const CH_CLEFS = {c1: {k: 'c1', type: 'c', line: 1}, c2: {k: 'c2', type: 'c', line: 2}, c3: {k: 'c3', type: 'c', line: 3}, c4: {k: 'c4', type: 'c', line: 4}, f3: {k: 'f3', type: 'f', line: 3}, f4: {k: 'bass', type: 'f', line: 4}};
function parseChClef(str){
  const m = String(str || '').match(/^([cf])(b?)([1-4])$/i); if (!m) return null;
  const b = CH_CLEFS[m[1].toLowerCase() + m[3]]; if (!b) return null;
  return Object.assign({}, b, {flat: !!m[2]});
}
const chClefStr = cl => cl.type + (cl.flat ? 'b' : '') + cl.line;
const chClefW = cl => (cl.type === 'f' ? 1.55 : 1.0) + (cl.flat ? 0.9 : 0);
/* the chant clef that keeps a passage best on the four lines */
function autoChantClef(steps){
  let best = null;
  for (const key of ['c4', 'c3', 'f3', 'c2', 'f4', 'c1']) {
    const c = CH_CLEFS[key], b = CLEFS[c.k].bottom;
    let cost = key === 'c4' ? 0 : 0.3;
    for (const x of steps) { const p = x - b; if (p < -1) cost += (-1 - p) * 3; if (p > 7) cost += (p - 7) * 3; cost += Math.abs(p - 3) * 0.05; }
    if (!best || cost < best.cost - 1e-9) best = {c, cost};
  }
  return Object.assign({}, best ? best.c : CH_CLEFS.c4, {flat: false});
}
/* every chant symbol learns its clef: the one set at the passage start or at a change (chClef), else the one that fits */
function chantClefs(v, syms){
  for (let i = 0; i < syms.length; ) {
    if (!syms[i].chant) { i++; continue; }
    let j = i; while (j < syms.length && syms[j].chant) j++;
    const run = syms.slice(i, j);
    let cur = autoChantClef(run.filter(s => !s.rest && s.step !== null && s.step !== undefined).map(s => s.step)), gov = run[0];
    run.forEach((s, k) => {
      const c = s.chClef && parseChClef(s.chClef);
      s.chClefc = null;
      if (c) { if (k && chClefStr(c) !== chClefStr(cur)) s.chClefc = c; cur = c; gov = s; }
      s.chCl = cur; s.chC = cur.k; s.chFlat = !!cur.flat;
      s.chGov = gov.src && gov.src.length ? gov.src[0] : 0;
      s.chAuto = !(gov.chClef && parseChClef(gov.chClef));
    });
    i = j;
  }
}
function chantClefSvg(cl, x, top){
  const cy = top + (4 - cl.line); /* line 1 = top+3, line 4 = top */
  let s = '';
  if (cl.type === 'c') {
    s += `<rect class="ink" x="${f(x)}" y="${f(cy - 0.58)}" width="0.14" height="1.16"/>`;
    s += `<rect class="ink" x="${f(x)}" y="${f(cy - 0.58)}" width="0.62" height="0.28"/>`;
    s += `<rect class="ink" x="${f(x)}" y="${f(cy + 0.30)}" width="0.62" height="0.28"/>`;
  } else {
    /* Gregorian F-clef: diamond punctum on left + C-clef bars on right */
    s += `<rect class="ink" x="${f(x)}" y="${f(cy - 0.28)}" width="0.46" height="0.46"/>`;
    s += `<rect class="ink" x="${f(x + 0.38)}" y="${f(cy - 0.28)}" width="0.12" height="1.2"/>`;
    s += `<rect class="ink" x="${f(x + 0.62)}" y="${f(cy - 0.58)}" width="0.14" height="1.16"/>`;
    s += `<rect class="ink" x="${f(x + 0.62)}" y="${f(cy - 0.58)}" width="0.54" height="0.26"/>`;
    s += `<rect class="ink" x="${f(x + 0.62)}" y="${f(cy + 0.32)}" width="0.54" height="0.26"/>`;
  }
  if (cl.flat) {
    /* the B flat stands where B is: on a C clef one step below the C, on an F clef three steps above the F */
    const fy = cl.type === 'c' ? cy + 0.5 : cy - 1.5;
    s += `<g transform="translate(${f(x + (cl.type === 'f' ? 1.35 : 0.85))} ${f(fy)}) scale(0.82)">${use('fl', 0, 0)}</g>`;
  }
  return s;
}
/* a division mark after a note: x where it stands; on whatever staff is being drawn (four lines for chant) */
function divSvg(div, x, top){
  const a = top + staffTopOff(), b = top + staffBotOff(), H = b - a;
  let s;
  if (div === ',') s = vl(x, a - 0.45, a + 0.45, 'barl', 0.14);
  else if (div === ';') s = vl(x, a + H * 0.27, a + H * 0.73, 'barl', 0.14);
  else if (div === ':') s = vl(x, a, b, 'barl', 0.15);
  else s = vl(x, a, b, 'barl', 0.15) + vl(x + 0.42, a, b, 'barl', 0.15);
  return s;
}
const isIncl = q => /D/.test(q.neu || '');
/* the neumes of a chant line: notes joined in a ligature (neuCont) drawn as one neume, each note's drawing in ligSvg at ligX
   (so the editor's selection and hit areas stay with every note) */
function chantNeumes(list, top){
  chDims();
  const PW = CH_PW, PH = CH_PH, HW = CH_BLK ? 0.18 : 0.1, RX = CH_BLK ? 0 : 0.06;
  for (let i = 0; i < list.length; ) {
    const q0 = list[i][0];
    if (!q0.chant || q0.rest) { i++; continue; }
    let j = i + 1;
    while (j < list.length && list[j][0].neuCont) j++;
    const G = list.slice(i, j), n = G.length;
    let prevX = null, prevY = null;
    G.forEach(([q, X], k) => {
      const ny = top + 4 - q.pos * 0.5;
      const podTop = n === 2 && k === 1 && q.pos > G[0][0].pos;
      const pes2 = n === 2 && G[1][0].pos - G[0][0].pos === 1 && !isIncl(G[0][0]) && !isIncl(G[1][0]);
      const nx = podTop ? prevX : X;
      let no = '';
      for (let lp = -2; lp >= q.pos; lp -= 2) no += hl(nx - 0.25, nx + PW + 0.25, top + 4 - lp * 0.5, 'ledger', 0.13);
      for (let lp = 8; lp <= q.pos; lp += 2) no += hl(nx - 0.25, nx + PW + 0.25, top + 4 - lp * 0.5, 'ledger', 0.13);
      /* clivis: the stem down on the left of a neume's first note when the next is lower */
      if (k === 0 && n >= 2 && G[1][0].pos < q.pos) no += `<rect class="ink" x="${f(nx)}" y="${f(ny)}" width="${HW}" height="${f(Math.max(1.2, (top + 4 - G[1][0].pos * 0.5) - ny + 0.7))}"/>`;
      /* the hairline joining it to the note before */
      if (prevX !== null) { const vx = podTop ? nx + PW - HW : nx; no += `<rect class="ink" x="${f(vx)}" y="${f(Math.min(prevY, ny))}" width="${HW}" height="${f(Math.max(0.1, Math.abs(ny - prevY)))}"/>`; }
      if (isIncl(q)) {
        const cx = nx + PW / 2;
        no += `<path class="ink" d="M${f(cx)} ${f(ny - 0.36)}L${f(cx + 0.36)} ${f(ny)}L${f(cx)} ${f(ny + 0.36)}L${f(cx - 0.36)} ${f(ny)}Z"/>`;
      } else if (pes2) {
        /* a pes of a second: two flatter squares a hair apart (Samuel 2026-11-24) */
        const h = PH - 0.1, cy = ny + (k === 0 ? 0.03 : -0.03);
        no += `<rect class="ink" x="${f(nx)}" y="${f(cy - h / 2)}" width="${f(PW)}" height="${f(h)}" rx="${RX}"/>`;
      } else no += `<rect class="ink" x="${f(nx)}" y="${f(ny - PH / 2)}" width="${f(PW)}" height="${f(PH)}" rx="${RX}"/>`;
      const nu = q.neu || '';
      if (/v/.test(nu)) no += `<rect class="ink" x="${f(nx + PW - HW)}" y="${f(ny)}" width="${HW}" height="1.5"/>`;
      if (/_/.test(nu)) no += `<rect class="ink" x="${f(nx - 0.04)}" y="${f(ny - 0.52)}" width="${f(PW + 0.08)}" height="${HW}"/>`;
      if (/'/.test(nu)) no += `<rect class="ink" x="${f(nx + PW / 2 - 0.05)}" y="${f(ny + 0.42)}" width="0.1" height="0.45"/>`;
      if (q.dot) no += `<circle class="ink" cx="${f(nx + PW + 0.28)}" cy="${f(q.pos % 2 === 0 ? ny - 0.35 : ny)}" r="${CH_BLK ? 0.2 : 0.15}"/>`;
      q.ligSvg = no; q.ligX = nx;
      prevX = nx; prevY = ny;
    });
    i = j;
  }
}
/* the chant custos at a line end: a small square with a tail up */
function chantCustosSvg(s, x, top){
  if (!s || s.rest || s.pos === null || s.pos === undefined) return '';
  const ny = top + 4 - s.pos * 0.5;
  if (CH_BLK) return `<rect class="ink" x="${f(x)}" y="${f(ny - 0.3)}" width="0.6" height="0.6"/><rect class="ink" x="${f(x + 0.5)}" y="${f(ny - 1.1)}" width="0.14" height="1.2"/>`;
  return `<rect class="ink" x="${f(x)}" y="${f(ny - 0.24)}" width="0.46" height="0.48" rx="0.05"/><rect class="ink" x="${f(x + 0.41)}" y="${f(ny - 1.05)}" width="0.09" height="1.15"/>`;
}
/* the stretches of [a, b) to draw as chant systems: where every voice shown has chant or rests and some voice chant notes;
   [{a, b, vs}] with the voices that sing there */
function chantSpans(vlist, a, b){
  if (!vlist.some(v => v.syms && v.syms.some(s => s.chant && !s.rest))) return [];
  const T = new Set();
  for (const v of vlist) for (const s of v.syms) { if (s.end <= a + EPS || s.t >= b - EPS) continue; T.add(rt(Math.max(a, s.t))); T.add(rt(Math.min(b, s.end))); }
  const ts = [...T].sort((x, y) => x - y);
  const ptr = new Map(vlist.map(v => [v, 0]));
  const out = [];
  let cur = null;
  for (let i = 0; i + 1 < ts.length; i++) {
    const t = ts[i], mid = (t + ts[i + 1]) / 2;
    let poly = false, any = false;
    const sing = [];
    for (const v of vlist) {
      const S = v.syms; let k = ptr.get(v);
      while (k < S.length && S[k].end <= mid) k++;
      ptr.set(v, k);
      const s = S[k];
      if (!s || s.t > mid) continue;
      if (s.chant) { any = true; if (!s.rest) sing.push(v); }
      else if (!s.rest) poly = true;
    }
    if (!poly && any) {
      if (cur && eq(cur.b, t)) { cur.b = ts[i + 1]; sing.forEach(v => cur.vs.add(v)); }
      else { cur = {a: t, b: ts[i + 1], vs: new Set(sing)}; out.push(cur); }
    } else if (!poly && cur && eq(cur.b, t) && !sing.length) {
      /* everyone resting: the chant passage goes on if chant follows */
      cur.pend = ts[i + 1];
    }
  }
  return out.filter(x => x.vs.size).map(x => ({a: x.a, b: x.b, vs: vlist.filter(v => x.vs.has(v))}));
}
/* lines for [a, b): the chant passages as systems of their own (line.chant, line.vlist), the rest as usual */
function buildLines(vlist, a, b, W, opts = {}){
  const spans = chantSpans(vlist, a, b);
  if (!spans.length) return buildLines0(vlist, a, b, W, opts);
  const out = [];
  let t = a, poly1 = true;
  const push = (vl, x, y, chant) => {
    if (y <= x + EPS) return;
    /* the polyphony before a chant passage ends with its music, as the passage does (no custos into the chant) */
    const o = chant ? Object.assign({}, opts, {indent: 0, indent2: 0, chant: true}) : Object.assign({}, opts, poly1 ? {} : {indent: opts.indent2 || 0}, y < b - EPS ? {segLast: true} : {});
    const L = buildLines0(vl, x, y, W, o);
    if (chant) L.forEach(l => { l.chant = true; l.vlist = vl; l.amb = 0; });
    else if (L.length) poly1 = false;
    if (L.length && y < b - EPS) L[L.length - 1].endsSeg = true;
    out.push(...L);
  };
  for (const sp of spans) { push(vlist, t, sp.a, false); push(sp.vs, sp.a, sp.b, true); t = sp.b; }
  push(vlist, t, b, false);
  return out;
}

/* GABC text of a chant passage, and back (the GABC panel, and old plainchant sections) */
function noteToGabc(n){
  const ch = String.fromCharCode('a'.charCodeAt(0) + Math.max(0, Math.min(12, n.pos + 3)));
  let s = (n.acc === 'fl' ? 'x' : n.acc === 'na' ? 'y' : '') + (n.incl ? ch.toUpperCase() : ch);
  if (n.virga) s += 'v';
  if (n.epiH) s += '_';
  if (n.epiV) s += "'";
  if (n.dot) s += '.';
  return s;
}
function serializeGabcChant(parsed){
  const cl = parsed.clef || {type: 'c', line: 4, flat: false};
  let out = `(${cl.type}${cl.flat ? 'b' : ''}${cl.line})`;
  for (let i = 0; i < parsed.items.length; i++) {
    const it = parsed.items[i], prev = i > 0 ? parsed.items[i - 1] : null;
    const sep = (prev && prev.kind === 'syl' && prev.joinNext && it.kind === 'syl') ? '' : ' ';
    if (it.kind === 'clef') {
      const c = it.clef;
      out += ` (${c.type}${c.flat ? 'b' : ''}${c.line})`;
    } else if (it.kind === 'bar') {
      out += ` (${it.bar})`;
    } else if (it.kind === 'syl') {
      const inner = (it.groups || []).map(g => g.bar ? g.bar : (g.notes || []).map(noteToGabc).join('')).filter(Boolean).join('/');
      if (it.text || inner) out += sep + `${it.text || ''}(${inner})`;
    }
  }
  return out;
}
function chantStepOf(cl, pos){
  const clefStep = cl.type === 'f' ? 24 : 28;
  return clefStep - 2 * (cl.line - 1) + pos;
}
/* parsed GABC (parseGabcChant) into events: {events, unit} with ch, lig (from `ligBase` on), syl, div, chClef, neu */
function gabcToEvents(parsed, ligBase){
  const evs = [];
  let lig = ligBase || 0, cl = parsed.clef || {type: 'c', line: 4, flat: false}, pendClef = chClefStr(cl), prevJoin = false;
  const flatNow = () => !!cl.flat;
  const addDiv = b => { const q = evs[evs.length - 1]; if (q && DIV_MARKS.includes(b)) q.div = b; };
  for (const it of parsed.items) {
    if (it.kind === 'clef') { cl = it.clef; pendClef = chClefStr(cl); continue; }
    if (it.kind === 'bar') { addDiv(it.bar); continue; }
    let firstNote = true;
    const text = String(it.text || '').replace(/-$/, '').trim();
    for (const g of it.groups || []) {
      if (g.bar) { addDiv(g.bar); continue; }
      const ns = g.notes || [];
      if (!ns.length) continue;
      const id = ns.length > 1 ? ++lig : 0;
      for (const nt of ns) {
        const step = chantStepOf(cl, nt.pos), L = LETTERS[((step % 7) + 7) % 7];
        const alt = nt.acc === 'fl' ? -1 : nt.acc === 'na' ? 0 : flatNow() && L === 'b' ? -1 : null;
        const e = {d: nt.dot ? 1.5 : 1, rest: false, step, alt, ed: false, syl: [], ch: true};
        if (id) e.lig = id;
        const neu = (nt.incl ? 'D' : '') + (nt.epiH ? '_' : '') + (nt.epiV ? "'" : '') + (nt.virga ? 'v' : '');
        if (neu) e.neu = neu;
        if (pendClef) { e.chClef = pendClef; pendClef = ''; }
        if (firstNote && text) { e.syl = [(prevJoin ? '-' : '') + text.replace(/\s+/g, '_') + (it.joinNext ? '-' : '')]; }
        firstNote = false;
        evs.push(e);
      }
    }
    if (text) prevJoin = !!it.joinNext;
  }
  return evs;
}
/* events of a chant passage into the parsed-GABC form serializeGabcChant writes */
function eventsToGabc(evs, firstClef){
  let cl = firstClef || {type: 'c', line: 4, flat: false};
  const items = []; let cur = null, clef0 = null, prevLig = 0;
  evs.forEach((e, i) => {
    if (e.chClef) { const c = parseChClef(e.chClef); if (c) { if (!items.length && !clef0) clef0 = c; else items.push({kind: 'clef', clef: c}); cl = c; cur = null; } }
    if (!clef0 && !items.length) clef0 = cl;
    if (e.rest) { cur = null; prevLig = 0; if (e.div) items.push({kind: 'bar', bar: e.div}); return; }
    const sy = e.syl && e.syl[0] && !/^[._]$/.test(e.syl[0]) ? String(e.syl[0]) : '';
    const L = LETTERS[((e.step % 7) + 7) % 7];
    const nt = {pos: e.step - chantStepOf(cl, 0), incl: /D/.test(e.neu || ''), epiH: /_/.test(e.neu || ''), epiV: /'/.test(e.neu || ''), virga: /v/.test(e.neu || ''), dot: e.d > 1 + EPS,
      acc: e.alt === -1 && !(cl.flat && L === 'b') ? 'fl' : e.alt === 0 && cl.flat && L === 'b' ? 'na' : ''};
    if (sy || !cur) {
      cur = {kind: 'syl', text: sy.replace(/^-/, '').replace(/-$/, '').replace(/_/g, ' '), groups: [{notes: []}], joinNext: /-$/.test(sy)};
      items.push(cur);
    } else if (!(e.lig && e.lig === prevLig)) cur.groups.push({notes: []});
    cur.groups[cur.groups.length - 1].notes.push(nt);
    prevLig = e.lig || 0;
    if (e.div) { items.push({kind: 'bar', bar: e.div}); cur = null; prevLig = 0; }
  });
  return {clef: clef0 || cl, items};
}
/* Old plainchant sections (ext.chants: {t, title, gabc}, a system of their own between the polyphony) into chant
   passages of the top voice at their place; the other voices rest meanwhile, everything after moves on by their length */
function legacyChants(P){
  const list = P.ext.chants.slice().sort((x, y) => x.t - y.t);
  P.ext.chants = [];
  let shift = 0;
  for (const c of list) {
    const parsed = parseGabcChant(c.gabc || '');
    const v0 = P.voices[0]; if (!v0) break;
    const ligMax = Math.max(0, ...v0.events.map(e => e.lig || 0));
    const evs = gabcToEvents(parsed, ligMax + 100);
    if (!evs.length) continue;
    const T = rt(c.t + shift), D = rt(evs.reduce((s, e) => s + e.d, 0));
    P.voices.forEach((v, vi) => {
      let k = v.events.findIndex(e => e.t >= T - EPS); if (k < 0) k = v.events.length;
      const add = vi === 0 ? evs.map(e => Object.assign({}, e)) : [{d: D, rest: true, alt: null, ed: false, syl: []}];
      v.events.splice(k, 0, ...add);
      chantMarksShift(v, k, add.length);
      retime(v);
    });
    const mv = x => { if (x && typeof x.t === 'number' && x.t >= T - EPS) x.t = rt(x.t + D); };
    P.bars.forEach(mv); P.sections.forEach(mv); (P.barNums || []).forEach(mv);
    for (const k of ['custos', 'lacunae', 'ann', 'variants', 'pass']) (P.ext[k] || []).forEach(x => { mv(x); if (x && typeof x.endT === 'number' && x.endT >= T - EPS) x.endT = rt(x.endT + D); });
    for (const k of ['rests', 'origText', 'ligKind']) {
      const o = P.ext[k] || {}, nu = {};
      for (const [key, val] of Object.entries(o)) { const m = key.match(/^(\d+):(.+)$/); if (m && +m[2] >= T - EPS) nu[m[1] + ':' + rt(+m[2] + D)] = val; else nu[key] = val; }
      P.ext[k] = nu;
    }
    const title = c.title !== undefined && c.title !== null ? String(c.title).trim() : parsed.headerTitle || '';
    if (title && title !== 'Plainchant') P.sections.push({t: T, label: title});
    P.sections.sort((x, y) => x.t - y.t);
    shift = rt(shift + D);
  }
  P.end = Math.max(...P.voices.map(v => v.end));
}
function parseGabcChant(raw){
  let src = String(raw || '').trim();
  let headerTitle = '';
  const sepIdx = src.indexOf('%%');
  if (sepIdx >= 0) {
    const hdr = src.slice(0, sepIdx);
    const nm = hdr.match(/^\s*name\s*:\s*([^;\n]+)/im);
    if (nm) headerTitle = nm[1].trim();
    src = src.slice(sepIdx + 2).trim();
  }
  const items = [];
  let clef = {type: 'c', line: 4, flat: false};
  /* Match syllable-text(neumes) pairs, or standalone (neumes/clef/bar) */
  const re = /([^()\s]*)\(([^)]*)\)|(\S+)/g;
  let m;
  while ((m = re.exec(src))) {
    if (m[3]) {
      /* bare text word without parens */
      items.push({kind: 'syl', text: m[3], groups: []});
      continue;
    }
    const text = (m[1] || '').trim();
    const inner = (m[2] || '').trim();
    /* Clef token e.g. c1..c4, f1..f4, cb3, cb4 */
    const cm = inner.match(/^([cf])(b)?([1-4])$/i);
    if (cm && !text) {
      const cObj = {type: cm[1].toLowerCase(), line: +cm[3], flat: !!cm[2]};
      if (!items.length) clef = cObj;
      else items.push({kind: 'clef', clef: cObj});
      continue;
    }
    /* Pure division bar token: , ; : :: */
    if (!text && /^[,;:]+$/.test(inner)) {
      items.push({kind: 'bar', bar: inner});
      continue;
    }
    /* Parse neume groups separated by / or ! or space */
    const parts = inner.split(/[\/!\s]+/).filter(Boolean);
    const groups = [];
    for (const part of parts) {
      if (/^[,;:]+$/.test(part)) { groups.push({bar: part}); continue; }
      const notes = [];
      let pendingAcc = '';
      for (let i = 0; i < part.length; i++) {
        const ch = part[i];
        const low = ch.toLowerCase();
        if (low >= 'a' && low <= 'm') {
          const pos = low.charCodeAt(0) - 'd'.charCodeAt(0); /* d=0 (line 1), f=2, h=4, j=6 (line 4) */
          const note = {pos, incl: ch !== low, dot: false, epiH: false, epiV: false, virga: false, acc: pendingAcc};
          pendingAcc = '';
          while (i + 1 < part.length && /[._'vxyr~<>o]/.test(part[i + 1])) {
            const mod = part[++i];
            if (mod === '.') note.dot = true;
            else if (mod === '_') note.epiH = true;
            else if (mod === "'") note.epiV = true;
            else if (mod === 'v') note.virga = true;
            else if (mod === 'x') note.acc = 'fl';
            else if (mod === 'y') note.acc = 'na';
          }
          notes.push(note);
        } else if (ch === 'x') pendingAcc = 'fl';
        else if (ch === 'y') pendingAcc = 'na';
        else if (ch === ',' || ch === ';' || ch === ':') {
          if (notes.length) { groups.push({notes: notes.slice()}); notes.length = 0; }
          let bar = ch;
          while (i + 1 < part.length && part[i + 1] === ':') bar += part[++i];
          groups.push({bar});
        }
      }
      if (notes.length) groups.push({notes});
    }
    const afterCh = src[re.lastIndex] || '';
    const joinNext = !!(afterCh && !/\s/.test(afterCh) && afterCh !== '(');
    items.push({kind: 'syl', text, groups, joinNext});
  }
  return {clef, items, headerTitle};
}


/* ------------------------------------------------------------------ */
/* Sections (Samuel 2026-11-29): a piece falls into sections at its double barlines and section lines (and section
   names). Each section can leave voices out (their staves are not drawn there), and sections can run on in the same
   system, or start a new system or a new page. Kept per piece in st.secVis[pieceKey] = {"<start time>": {voice: true|false}}. */
function sectionsOf(P){
  P = P || piece; if (!P) return [];
  const cuts = new Set([0]);
  for (const b of P.bars) if ((b.type === 'double' || b.type === 'sec') && b.t > EPS && b.t < P.end - EPS) cuts.add(rt(b.t));
  for (const q of P.sections) if (q.t > EPS && q.t < P.end - EPS) cuts.add(rt(q.t));
  const ts = [...cuts].sort((x, y) => x - y);
  return ts.map((a, i) => {
    const b = i + 1 < ts.length ? ts[i + 1] : P.end;
    const lab = P.sections.find(q => eq(q.t, a));
    return {i, a, b, key: String(rt(a)), label: lab ? lab.label || '' : '', name: lab && lab.label ? lab.label : 'Section ' + String.fromCharCode(65 + (i % 26))};
  });
}
const secVoiceIdx = v => (v.subOf >= 0 ? v.subOf : v.idx);
function secSilent(sec, v){
  const w = piece.voices[secVoiceIdx(v)] || v;
  return !w.events.some(e => !e.rest && e.t < sec.b - EPS && e.t + e.d > sec.a + EPS);
}
function secMap(){ if (!st.secVis || typeof st.secVis !== 'object') st.secVis = {}; return st.secVis[pieceKey] || {}; }
/* is voice v drawn in section sec: the reader's own choice, else (with "Hide silent voices") whether it sings there */
function secShown(sec, v){
  const m = secMap()[sec.key], k = secVoiceIdx(v);
  if (m && m[k] !== undefined) return !!m[k];
  return st.secAuto === 'on' ? !secSilent(sec, v) : true;
}
function setSecShown(key, vi, on){
  secMap(); const all = st.secVis[pieceKey] || (st.secVis[pieceKey] = {});
  const m = all[key] || (all[key] = {});
  m[vi] = !!on;
}
/* the sections grouped as they are laid out: neighbours with the same voices run on together, unless every section starts afresh */
function sectionGroups(vlist){
  const S = sectionsOf();
  if (S.length < 2) return null;
  const sets = S.map(sec => vlist.filter(v => secShown(sec, v)));
  const differ = sets.some(vs => vs.length !== vlist.length);
  if (!differ && st.secBreak !== 'system' && st.secBreak !== 'page') return null;
  const G = [];
  S.forEach((sec, k) => {
    const vs = sets[k];
    const last = G[G.length - 1];
    if (last && st.secBreak !== 'system' && st.secBreak !== 'page' && last.vs.length === vs.length && last.vs.every((v, i) => v === vs[i])) { last.b = sec.b; last.secs.push(sec); return; }
    G.push({a: sec.a, b: sec.b, vs, secs: [sec]});
  });
  return G;
}

/* Short voice names (Samuel 2026-12-04): S, A, T, Ct, B…, written before the staves of every system after the first. Taken from
   the name unless one is written in the Voices panel or on the page (kept in the file as *I', the Humdrum abbreviation) */
const ABBR_OF = {superius: 'S', supremus: 'S', cantus: 'C', canto: 'C', discantus: 'D', soprano: 'S', altus: 'A', alto: 'A', contratenor: 'Ct', contra: 'Ct',
  tenor: 'T', tenore: 'T', bassus: 'B', basso: 'B', bass: 'B', quintus: 'Q', quinto: 'Q', sextus: 'Sx', sesto: 'Sx', septimus: 'Sp', vagans: 'V',
  triplum: 'Tr', motetus: 'M', duplum: 'D', quadruplum: 'Q', 'basso continuo': 'Bc', continuo: 'Bc', 'bassus generalis': 'Bg', medius: 'M', primus: 'P', secundus: 'Sc'};
function autoAbbr(name){
  const n = String(name || '').trim(); if (!n) return '';
  const m = /^(.*?)(?:\s+(\d+|[ivx]+))?$/i.exec(n), base = m[1].toLowerCase().replace(/\s+/g, ' '), num = m[2] ? m[2].toUpperCase() : '';
  const one = w => ABBR_OF[w] || (w[0] ? w[0].toUpperCase() + (w.length > 1 && /^[^aeiou]/i.test(w[1]) ? '' : '') : '');
  const ab = ABBR_OF[base] || base.split(' ').filter(Boolean).map(one).join(' ');
  return ab + num;
}
function shortName(v){ return APP.voiceNames === false || !v ? '' : String(v.abbr || '').trim() || autoAbbr(v.name); }
function buildScoreItems(vlist, W, opts){
  /* the poly lines are numbered on their own: the first of them carries the voice names (a piece may open with chant) */
  let li = 0;
  const G = sectionGroups(vlist);
  if (!G) return buildLines(vlist, 0, piece.end + 1, W, opts).map(line => ({kind: 'poly', line, li: line.chant ? -1 : li++}));
  /* "Start each section on the same system" (Samuel 2026-12-04): the music runs on as one, and each system shows the voices that
     are shown in a section it touches, so a voice coming in at the very end of a system has its staff there already */
  if (st.secBreak !== 'system' && st.secBreak !== 'page') {
    const S = sectionsOf();
    const L = buildLines(vlist, 0, piece.end + 1, W, opts);
    for (const line of L) {
      if (line.chant) continue;
      const secs = S.filter(sec => sec.a < line.tEnd - EPS && sec.b > line.t0 + EPS);
      const keep = vlist.filter(v => secs.some(sec => secShown(sec, v)));
      if (keep.length && keep.length < vlist.length) line.vlist = keep;
    }
    return L.map(line => ({kind: 'poly', line, li: line.chant ? -1 : li++}));
  }
  const out = [];
  G.forEach((g, k) => {
    if (!g.vs.length) return;
    const lastG = k === G.length - 1;
    const o = Object.assign({}, opts, {indent: opts.secIndent ? opts.secIndent(g.vs, !out.length) : (out.length ? 0 : opts.indent || 0)}, lastG ? {} : {segLast: true});
    const L = buildLines(g.vs, g.a, lastG ? piece.end + 1 : g.b, W, o);
    if (!L.length) return;
    L.forEach(l => { if (!l.vlist) l.vlist = g.vs; });
    L[0].secFirst = true;
    if (out.length && st.secBreak === 'page') L[0].pageBreak = true;
    if (!lastG) L[L.length - 1].endsSeg = true;
    out.push(...L.map(line => ({kind: 'poly', line, li: line.chant ? -1 : li++})));
  });
  return out;
}

function layoutScore(G){
  const vlist = visibleVoices();
  if (!vlist.length) return [];
  const names = vlist.map(v => APP.voiceNames === false ? '' : v.name);   /* CantusFirmus: no names before the staves */
  const inc = incipitOn() ? incipitW() : 0;
  const indent = Math.max(...names.map(n => textW(n, ptU('vnamePt'), true))) + 1.4 + inc;
  /* Web, scrolling sideways: the whole score as one line, as long as the music */
  if (G.web && st.webScroll === 'horizontal') {
    /* one long system: the sections go one after another along it, every voice on its staff all the way (as in a galley view),
       never a second system under the first (Samuel 2026-12-01: two sections drew one above the other) */
    let li = 0;
    const items = buildLines(vlist, 0, piece.end + 1, 1e6, {indent, ragged: true}).map(line => ({kind: 'poly', line, li: line.chant ? -1 : li++}));
    const maxX1 = Math.max(0, ...items.filter(it => it.kind === 'poly').map(it => it.line.x1));
    if (items.length) {
      const need = Math.max(G.W, maxX1 + 2 * G.M + 1);
      const G2 = {...G, W: need, wmm: need * G.sp, titleW: G.W};
      return paginate(G2, items, vlist, (line, li) => li === 0 ? {names, join: true, inc} : {join: true}, null);
    }
  }
  const W = G.W - 2 * G.M;
  /* a section with other voices than the first system names its voices again on its first line */
  const nameOf = v => APP.voiceNames === false ? '' : v.name;
  const secIndent = (vs, first) => first ? indent : Math.max(...vs.map(v => textW(nameOf(v), ptU('vnamePt'), true))) + 1.4;
  const shorts = vlist.map(shortName), indent2 = shorts.some(Boolean) ? Math.max(...shorts.map(n => textW(n, ptU('vnamePt'), true))) + 1.4 : 0;
  const items = buildScoreItems(vlist, W, {indent, secIndent, indent2});
  /* Hide empty staves (Samuel 2026-12-04): after the first system, a voice with nothing to sing in a system is left out of it */
  if (st.hideEmpty === 'on') {
    let first = true;
    for (const it of items) {
      const line = it.line;
      if (!line || line.chant) continue;
      if (first) { first = false; continue; }
      const base = line.vlist || vlist;
      const sings = v => v.syms.some(q => !q.rest && !q.phantom && q.t < line.tEnd - EPS && q.t + q.d > line.t0 + EPS);
      const keep = base.filter(v => sings(v) || (v.subOf >= 0 ? false : base.some(w => w.subOf === v.idx && sings(w))));
      if (keep.length && keep.length < base.length) line.vlist = keep;
    }
  }
  return paginate(G, items, vlist, (line, li) => li === 0 ? {names: line.vlist ? line.vlist.map(nameOf) : names, join: true, inc}
    : line.secFirst && line.vlist ? {names: line.vlist.map(nameOf), join: true}
    : indent2 && !line.chant ? {names: (line.vlist || vlist).map(shortName), short: true, join: true} : {join: true}, null);
}
function paginate(G, lines, vlist, optsFor, sub){
  const pages = [];
  let body = '', y = G.M, first = true, sysOn = false;
  const sysGap = Math.max(1, 2.2 * st.ss + Math.min(1, st.ss));
  const newPage = () => { pages.push(body); body = ''; y = G.M; };
  if (first && !APP.noTitle) { const tb = titleBlock(G, G.M, (G.titleW || G.W) - G.M, y, sub); body += tb.svg; y += tb.h; }   /* noTitle: an app whose page is one query staff (CAT Melodia) */
  const bottom1 = footTop(G, true) - 0.8, bottom = footTop(G, false) - 0.8;
  const W = G.W - 2 * G.M;
  lines.forEach((item, idx) => {
    const line = item && item.kind === 'poly' ? item.line : item;
    const li = item && item.kind === 'poly' ? item.li : idx;
    const probe = drawSystem(vlist, line, 0, optsFor(line, li));
    if (line && line.pageBreak && sysOn) newPage();
    else if (y + probe.h > (pages.length ? bottom : bottom1) && body) newPage();
    sysOn = true;
    const sys = drawSystem(vlist, line, y, optsFor(line, li));
    body += `<g transform="translate(${f(G.M)} 0)">${sys.svg}</g>`;
    y += sys.h + sysGap;
  });
  if (body) pages.push(body);
  if (G.web) return pages.map((b, i) => { const G2 = webGeom(G, y - sysGap, i === 0); return pageSvg(G2, b + footSvg(G2, i === 0, i + 1)); });
  return pages.map((b, i) => pageSvg(G, b + footSvg(G, i === 0, i + 1)));
}
function layoutParts(G){
  const out = [];
  const W = G.W - 2 * G.M;
  for (const v of visibleVoices()) {
    /* a part leaves out the sections where its voice is not shown (and starts a section afresh when asked) */
    const S = sectionsOf();
    let items;
    if (S.length > 1 && (S.some(sec => !secShown(sec, v)) || st.secBreak === 'system' || st.secBreak === 'page')) {
      const R = [];
      for (const sec of S) {
        if (!secShown(sec, v)) continue;
        const r = R[R.length - 1];
        if (r && eq(r.b, sec.a) && st.secBreak !== 'system' && st.secBreak !== 'page') r.b = sec.b; else R.push({a: sec.a, b: sec.b});
      }
      if (!R.length) continue;
      items = []; let li = 0;
      R.forEach((r, k) => {
        const lastR = eq(r.b, piece.end);
        const L = buildLines([v], r.a, lastR ? piece.end + 1 : r.b, W, lastR ? {} : {segLast: true});
        if (!L.length) return;
        L[0].secFirst = true;
        if (k && st.secBreak === 'page') L[0].pageBreak = true;
        if (!lastR) L[L.length - 1].endsSeg = true;
        items.push(...L.map(line => ({kind: 'poly', line, li: li++})));
      });
    } else items = buildScoreItems([v], W, {});
    out.push(...paginate(G, items, [v], () => ({}), v.name));
  }
  return out;
}

/* Choir book: openings with the voices spread over the two pages; every opening covers the same music in each voice */
function choirSides(vlist){
  const n = vlist.length;
  if (n === 1) return [[vlist[0]], []];
  if (n === 2) return [[vlist[0]], [vlist[1]]];
  /* three voices: the busiest has a page to itself, the other two share the opposite page (Samuel 2026-11-25) */
  if (n === 3) {
    const busy = v => v.syms.filter(q => !q.rest).length;
    const solo = vlist.reduce((m, v) => (busy(v) > busy(m) * 1.08 ? v : m), vlist[0]);
    return [[solo], vlist.filter(v => v !== solo)];
  }
  const L = [], R = [];
  vlist.forEach((v, i) => (i % 2 ? R : L).push(v));
  return [L, R];
}
function layoutChoir(G){
  const vlist = visibleVoices();
  if (!vlist.length) return [];
  const sides = choirSides(vlist);
  const W = G.W - 2 * G.M;
  /* each voice's own columns, spaced once */
  const lyrOn = v => vis(v.idx).lyr;
  const vcols = new Map(vlist.map(v => [v, columns([v], 0, piece.end + 1, lyrOn)]));
  /* opening boundaries where no voice holds a note across */
  const times = new Set();
  for (const v of vlist) for (const s of v.syms) times.add(s.t);
  for (const b of piece.bars) times.add(b.t);
  const holds = (v, t) => v.syms.some(s => s.t < t - EPS && s.end > t + EPS);
  let cands = [...times].filter(t => t > EPS && vlist.every(v => !holds(v, t))).sort((a, b) => a - b);
  cands.push(piece.end + 1);
  /* lines a voice needs for [a,b) */
  const hdr = new Map(vlist.map(v => [v, headerW(v)]));
  /* the height a voice needs for [a,b): each line as tall as what is on it (notes, stems, lyrics), at least a space apart */
  const gapC = Math.max(1, 1.6 * st.ss);
  const heightNeeded = (v, a, b) => {
    const cols = vcols.get(v).filter(c => c.t >= a - EPS && c.t < b - EPS);
    if (!cols.length) return 0;
    let h = 2.4;
    breakLines(cols, W - hdr.get(v)).forEach((L, i) => {
      const r = lineRoom(v, {cols, from: L.from, to: L.to});
      const t0 = cols[L.from].t, t1 = L.to < cols.length ? cols[L.to].t : b;
      const sec = piece.sections.some(q => q.t >= t0 - EPS && q.t < t1 - EPS) ? 2.6 : 0;
      /* bar numbers stand above the staff (at the start of a line: every line but the piece's first) */
      const bn = st.bnum && st.bnum !== 'off' && (st.bnum !== 'line' || t0 > EPS) ? 1.4 : 0;
      h += (i ? gapC : 0) + sec + bn + r.above + 4 + r.below;
    });
    return h;
  };
  /* region heights per side; the first opening carries the title */
  const tb = titleBlock(G, G.M, G.W - G.M, G.M, null);
  const capacity = (side, top, first) => {
    const H = (first ? footTop(G, true) - 0.8 : footTop(G, false) - 0.8) - top;
    const n = side.length || 1;
    const per = H / n;
    return side.map(() => per - 0.6);
  };
  const openings = [];
  let a = 0, guard = 0;
  /* a new score with nothing written yet still gets its opening: empty staves, ready for notes (as the Score view shows them) */
  const blank = !(piece.end > EPS);
  while ((blank ? openings.length === 0 : a < piece.end - EPS) && guard++ < 500) {
    const top = G.M + (openings.length === 0 ? tb.h : 0) + 0.4;
    const caps = new Map();
    sides.forEach(side => capacity(side, top, openings.length === 0).forEach((c, k) => caps.set(side[k], c)));
    /* a page shared by two or more voices gives each the room its music needs (Samuel 2026-11-25): a busy tenor may take
       more than half while a quiet bassus takes less; the spare room is shared out evenly. The opening still ends where
       no voice holds a note across, at the same time in every voice. */
    const pageH = openings.length === 0 ? footTop(G, true) - 0.8 - top : footTop(G, false) - 0.8 - top;
    const sideFits = (side, b) => {
      if (side.length < 2) return side.every(v => heightNeeded(v, a, b) <= caps.get(v));
      return side.reduce((h, v) => h + Math.max(3, heightNeeded(v, a, b)) + 2, 0) <= pageH;
    };
    const fits = b => sides.every(side => sideFits(side, b));
    if (blank) { openings.push({a: 0, b: 1, top, caps}); break; }
    let lo = cands.findIndex(t => t > a + EPS);
    if (lo < 0) break;
    let hi = cands.length - 1, best = lo;
    if (fits(cands[hi])) best = hi;
    else {
      while (lo <= hi) { const mid = (lo + hi) >> 1; if (fits(cands[mid])) { best = mid; lo = mid + 1; } else hi = mid - 1; }
    }
    const b = cands[best];
    openings.push({a, b, top, caps});
    a = b;
  }
  /* draw */
  const pages = [];
  openings.forEach((op, oi) => {
    const made = sides.map((side, si) => {
      let body = '', yc = op.top;
      if (oi === 0 && si === 0) body += titleBlock(G, G.M, G.W - G.M, G.M, null).svg;
      const H = (oi === 0 ? footTop(G, true) - 0.8 : footTop(G, false) - 0.8) - op.top, per = H / (side.length || 1);
      /* a shared page: each voice as tall as it really draws, the spare room shared out evenly between them */
      let y0s = null;
      if (!G.web && side.length > 1) {
        const hs = side.map(v => { let h = 2.4; buildLines([v], op.a, op.b, W, {raggedLast: true}).forEach(line => { h += drawSystem([v], line, 0, {}).h + gapC; }); return h + 1.4; });
        const spare = Math.max(0, (H - hs.reduce((x, y) => x + y, 0)) / side.length);
        y0s = []; let y = op.top; hs.forEach(h => { y0s.push(y); y += h + spare; });
      }
      side.forEach((v, k) => {
        const y0 = G.web ? yc : y0s ? y0s[k] : op.top + per * k;
        if (APP.voiceNames !== false) body += `<text class="vnamehit" data-v="${v.idx}" x="${f(G.M)}" y="${f(y0 + 1.6)}" font-size="${f(ptU('vnamePt'))}" font-style="italic">${esc(v.name)}</text>`;
        const lines = buildLines([v], op.a, op.b, W, {raggedLast: true});
        let cy = y0 + 2.4;
        lines.forEach(line => {
          const sys = drawSystem([v], line, cy, {});
          body += `<g transform="translate(${f(G.M)} 0)">${sys.svg}</g>`;
          cy += sys.h + gapC;
        });
        yc = cy + 1.4;
      });
      return {body, yEnd: yc};
    });
    /* Web: both pages as long as the longer one */
    const Gp = G.web ? made.map((m, si) => webGeom(G, m.yEnd, oi === 0 && si === 0)).reduce((a, b) => (b.H > a.H ? b : a)) : G;
    made.forEach((m, si) => {
      pages.push({svg: pageSvg(Gp, m.body + footSvg(Gp, oi === 0 && si === 0, pages.length + 1)), side: si, opening: oi});
    });
  });
  return pages;
}

/* ------------------------------------------------------------------ */
/* Render                                                              */
/* ------------------------------------------------------------------ */
const pagesEl = $('#pages'), viewerEl = $('#viewer'), wrapEl = $('.viewwrap');
let defsDone = false;
function defs(){
  if (defsDone) return;
  const d = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
  d.setAttribute('width', '0'); d.setAttribute('height', '0'); d.style.position = 'absolute';
  d.innerHTML = '<defs>' + Object.entries(GLY).map(([k, v]) => `<path id="g-${k}" d="${v.d}"/>`).join('') + '</defs>';
  document.body.appendChild(d);
  defsDone = true;
}
let wideFx = null, wideLast = 0, wideCache = null;   /* Horizontal Web follow-along (see wideFollow) */
/* thickness: the shapes get an outline of their own colour (CSS, --thk); every line is drawn that much wider */
function applyThick(){
  const k = Math.max(0, +st.thick || 0), kl = Math.max(0, +st.thickL || 0);
  pagesEl.style.setProperty('--thk', String(k));
  /* the staff, barlines and ledger lines follow the staff slider; the other strokes (ties, signs) the note slider */
  pagesEl.querySelectorAll('[stroke-width]').forEach(el => {
    const b = el.dataset.sw !== undefined ? +el.dataset.sw : (el.dataset.sw = el.getAttribute('stroke-width'), +el.dataset.sw);
    const m = /\b(staff|barl|ledger)\b/.test(el.getAttribute('class') || '') ? kl : k;
    if (m > 0) el.style.strokeWidth = String(+(b + m).toFixed(3)); else el.style.strokeWidth = '';
  });
}
function render(){
  chDims();
  if (!piece) return;
  wideCache = null;
  defs();
  prepare();
  const G = pageGeom();
  document.getElementById('pagerule').textContent = `@page{size:${G.web ? (st.printPaper || 'A4') : st.paper} ${st.orient};margin:0}`;
  let html = '';
  const fs = wrapEl.classList.contains('fs');
  const horiz = isHoriz();
  document.querySelectorAll('#orientSeg button').forEach(b => { b.disabled = !!G.fit; });
  document.querySelectorAll('#flowSeg button').forEach(b => { b.disabled = !!(G.web || G.fit); });
  if ($('#flowLab')) $('#flowLab').hidden = $('#flowSeg').hidden = !!G.web;
  $('#scrollLab').hidden = $('#scrollSeg').hidden = !G.web;
  document.querySelectorAll('#scrollSeg button').forEach(b => { b.disabled = st.view !== 'score'; b.title = st.view !== 'score' ? 'Only in Score' : b.title; });
  const wide = !!G.web && st.webScroll === 'horizontal' && st.view === 'score';
  const Z = G.web || G.fit ? 1 : Math.max(0.5, Math.min(3, st.zoom || 1));
  const avail = ($('.viewwrap').clientWidth || window.innerWidth) - (horiz ? (window.innerWidth <= 700 ? 60 : 40) : window.innerWidth <= 700 ? 0 : 40);
  const pxmm = 96 / 25.4;
  /* side by side, a page (or an opening) fits the height of the window */
  const availH = Math.max(320, (fs ? window.innerHeight : parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--vh')) || 700) - 60);
  const fitH = horiz ? availH / (G.hmm * pxmm) : Infinity;
  if (st.view === 'choir') {
    const pages = layoutChoir(G);
    /* the opening fills the width of the window whatever its size (a page taller than the window scrolls up and down) */
    const sc = G.web || G.fit ? 1 : Math.min(2.5, avail / (2 * G.wmm * pxmm)) * Z;
    for (let i = 0; i < pages.length; i += 2) {
      html += `<div class="opening${G.web && 2 * G.wmm * pxmm > avail + 1 ? ' stack' : ''}">`;
      for (const p of pages.slice(i, i + 2)) html += pageDiv(p.svg, G, sc, '');
      html += `</div>`;
    }
    if (!pages.length) html = '<p class="msg">No voices are shown.</p>';
  } else {
    const pages = st.view === 'parts' ? layoutParts(G) : layoutScore(G);
    const sc = G.web ? 1 : Math.min(1.25, avail / (G.wmm * pxmm), fitH) * Z;
    pages.forEach(p => { html += pageDiv(p, G, sc, ''); });
    if (!pages.length) html = '<p class="msg">No voices are shown.</p>';
  }
  viewerEl.style.width = '';
  pagesEl.innerHTML = html;
  applyThick();
  try { prevSnap(); } catch (e) {}
  /* the frame is as wide as one page (one opening in the choir book), measured afresh for every view */
  const framed = !horiz && window.innerWidth > 700;
  viewerEl.classList.toggle('frame', framed); wrapEl.classList.toggle('framed', framed);
  viewerEl.classList.toggle('horiz', horiz); wrapEl.classList.toggle('horiz', horiz);
  viewerEl.classList.toggle('wide', wide || Z > 1.001);
  /* the frame is the whole window: as wide as the page area and as tall as the window, the music centred in it */
  viewerEl.style.width = '';
  if (typeof showSel === 'function' && (ed.sel || ed.ins || ed.range || ed.picks)) showSel();
  applyMark();
  if (!play) { handTop = -1; $('#handBox').style.top = ''; $('#pendBox').style.top = ''; if (st.view === 'choir') handMid(null); }
  syncNav(); ghostClefs();
  if (typeof drawEditGrid === 'function') drawEditGrid();
  if (H.afterRender) { try { H.afterRender(); } catch (e) {} }
  postHeight();
}
/* pages side by side: the arrows move one page (one opening in the choir book) left or right */
const navItems = () => [...pagesEl.children].filter(c => c.classList.contains('page') || c.classList.contains('opening'));
function navIndex(){
  const items = navItems(), mid = viewerEl.scrollLeft + viewerEl.clientWidth / 2;
  let best = 0, bd = Infinity;
  items.forEach((c, i) => { const d = Math.abs(c.offsetLeft + c.offsetWidth / 2 - mid); if (d < bd) { bd = d; best = i; } });
  return best;
}
function goPage(dir){
  const items = navItems(); if (!items.length) return;
  const i = Math.max(0, Math.min(items.length - 1, navIndex() + dir)), c = items[i];
  viewerEl.scrollTo({left: c.offsetLeft + c.offsetWidth / 2 - viewerEl.clientWidth / 2, behavior: webFit() ? 'auto' : 'smooth'});
}
function syncNav(){
  const horiz = isHoriz();
  const max = viewerEl.scrollWidth - viewerEl.clientWidth;
  $('#pgPrev').disabled = !horiz || viewerEl.scrollLeft <= 2;
  $('#pgNext').disabled = !horiz || viewerEl.scrollLeft >= max - 2;
}
$('#pgPrev').addEventListener('click', () => goPage(-1));
$('#pgNext').addEventListener('click', () => goPage(1));
viewerEl.addEventListener('scroll', () => { syncNav(); ghostLater(); }, {passive: true});
window.addEventListener('resize', () => ghostLater());
/* Horizontal Web: the clefs stay at the left edge as faded reminders once the real ones have scrolled away (like Dorico's
   sticky clefs); they carry no musical meaning, the clef does not change along the line */
let ghostRq = 0;
function ghostLater(){ if (!ghostRq) ghostRq = requestAnimationFrame(() => { ghostRq = 0; ghostClefs(); }); }
function ghostClefs(){
  let el = document.getElementById('ghostClefs');
  const on = piece && viewerEl.classList.contains('wide') && st.paper === 'web';
  const rects = on ? [...pagesEl.querySelectorAll('rect.stafhit')] : [];
  const real = on ? pagesEl.querySelector('.clefhit') : null;
  if (!rects.length || !real) { if (el) el.hidden = true; return; }
  if (!el) { el = document.createElement('div'); el.id = 'ghostClefs'; el.setAttribute('aria-hidden', 'true'); el.innerHTML = '<svg></svg>'; wrapEl.appendChild(el); }
  const wr = wrapEl.getBoundingClientRect(), vr = viewerEl.getBoundingClientRect();
  /* appears as the real clef leaves the left edge */
  const o = Math.max(0, Math.min(1, (vr.left + 10 - real.getBoundingClientRect().right) / 40));
  if (o <= 0) { el.hidden = true; return; }
  el.hidden = false; el.style.opacity = String(o * 0.6);
  const W = 64;
  el.style.left = (vr.left - wr.left) + 'px'; el.style.top = (vr.top - wr.top) + 'px'; el.style.width = W + 'px'; el.style.height = vr.height + 'px';
  let g = '';
  for (const r of rects) {
    const v = piece.voices[+r.dataset.v]; if (!v || !CLEFS[v.clef]) continue;
    const b = r.getBoundingClientRect(), sc = b.height / 9.2, y = b.top - vr.top + 2.6 * sc;
    if (y < -40 || y > vr.height + 40) continue;
    let lines = '';
    for (let k = 5 - staffLinesN(); k < 5; k++) lines += hl(-3, 7, k, 'staff', 0.12);
    g += `<g transform="translate(${f(3 * sc)} ${f(y)}) scale(${f(sc)})">${lines}${clefSvg(v.clef, 0.2, 0)}</g>`;
  }
  el.firstChild.setAttribute('width', W); el.firstChild.setAttribute('height', vr.height);
  el.firstChild.innerHTML = g;
}
viewerEl.addEventListener('wheel', e => {
  if (st.flow !== 'horizontal' || e.ctrlKey || Math.abs(e.deltaX) >= Math.abs(e.deltaY)) return;
  if (!e.target.closest('.page')) return;
  const max = viewerEl.scrollWidth - viewerEl.clientWidth;
  const d = e.deltaY * (e.deltaMode === 1 ? 16 : e.deltaMode === 2 ? viewerEl.clientWidth : 1);
  if ((d < 0 && viewerEl.scrollLeft <= 0) || (d > 0 && viewerEl.scrollLeft >= max - 1)) return;   /* at the end of the row the website scrolls on */
  e.preventDefault();
  viewerEl.scrollLeft += d;
}, {passive: false});
/* bring a note into sight: in the row of pages, and in the window (or the site page around the app) */
function bringIntoView(el, force){
  const r = el.getBoundingClientRect();
  let top = 0, bottom = window.innerHeight;
  if (EMBED) {
    try { const fr = window.frameElement.getBoundingClientRect(), H = window.top.innerHeight; top = -fr.top; bottom = H - fr.top; }
    catch (e) { top = 0; bottom = window.innerHeight; }
  }
  let vr = viewerEl.getBoundingClientRect();
  if (viewerEl.classList.contains('wide') && (r.left < vr.left + 40 || r.right > vr.right - 40)) viewerEl.scrollTo({left: viewerEl.scrollLeft + r.left - vr.left - vr.width / 3, behavior: force ? 'auto' : 'smooth'});
  if (viewerEl.classList.contains('frame') && (r.top < vr.top + 20 || r.bottom > vr.bottom - 20)) {
    viewerEl.scrollTo({top: viewerEl.scrollTop + r.top - vr.top - vr.height / 3, behavior: force ? 'auto' : 'smooth'});
    if (r.top >= Math.max(top, vr.top) - 2 && vr.bottom <= bottom + 2) return true;
    vr = viewerEl.getBoundingClientRect();
    if (vr.top >= top - 2 && vr.bottom <= bottom + 2) return true;
    const y = vr.top - top - 10;
    if (EMBED) { try { window.top.scrollBy({top: y, behavior: 'smooth'}); return true; } catch (e) {} }
    window.scrollBy({top: y, behavior: 'smooth'});
    return true;
  }
  const offX = st.flow === 'horizontal' && (r.left < vr.left + 50 || r.right > vr.right - 50);
  const offY = r.top < top + 20 || r.bottom > bottom - 20;
  if (!force && !offX && !offY) return false;
  if (offX) { const c = navItems().find(c => c.contains(el)); if (c) viewerEl.scrollTo({left: c.offsetLeft + c.offsetWidth / 2 - viewerEl.clientWidth / 2, behavior: webFit() ? 'auto' : 'smooth'}); }
  if (offY) {
    const y = r.top - top - (bottom - top) / 3;
    if (EMBED) { try { window.top.scrollBy({top: y, behavior: 'smooth'}); return true; } catch (e) {} }
    window.scrollBy({top: y, behavior: 'smooth'});
  }
  return true;
}
function pageDiv(svg, G, sc, extra){
  if (EXAMPLE_MODE) sc = 1;   /* true size: text drawn tiny on screen measures wrong */
  let hmm = G.hmm;
  let wmm = G.wmm;
  if (G.web) { const m = /viewBox="0 0 ([-\d.]+) ([\d.]+)"/.exec(svg); if (m) { hmm = +m[2] * G.sp; wmm = +m[1] * G.sp; } }
  return `<div class="page" style="width:${f(wmm * 96 / 25.4 * sc)}px;height:${f(hmm * 96 / 25.4 * sc)}px" data-w="${wmm}" data-h="${hmm}">${svg}${extra}</div>`;
}
/* print at true paper size */
let webPrint = false;
window.addEventListener('beforeprint', () => {
  if (st.paper === 'web') { webPrint = true; st.paper = 'A4'; render(); }
  document.querySelectorAll('.page').forEach(p => { p.dataset.sw = p.style.width; p.dataset.sh = p.style.height; p.style.width = p.dataset.w + 'mm'; p.style.height = p.dataset.h + 'mm'; });
});
window.addEventListener('afterprint', () => {
  document.querySelectorAll('.page').forEach(p => { p.style.width = p.dataset.sw; p.style.height = p.dataset.sh; });
  if (webPrint) { webPrint = false; st.paper = 'web'; render(); }
});

/* ------------------------------------------------------------------ */
/* Loading pieces                                                      */
/* ------------------------------------------------------------------ */
/* the full library: games/choirbook/catalogue.json (made from the ReDiX data by Ugo Bindini) */
let CAT = null, CATBY = {};
const APP_NAME = APP.name, APP_URL = 'samuelreidnavarro.github.io/' + APP.page;
const SRC_FROM = {jrp: 'the Josquin Research Project, josquin.stanford.edu', '1520': 'the 1520s Project, 1520s-project.org',
  pal: 'the music21 corpus, github.com/cuthbertLab/music21', uma: 'the Victoria website of Nancho Álvarez, victoria.uma.es',
  tmp: 'the Tasso in Music Project, tassomusic.org',
  ox: 'the transcriptions of Oxford 213 by Clemens Goldberg'};
/* what the first page says about where the score comes from, who made it and its copyright */
function creditText(){
  const m = (piece && piece.meta) || {};
  const e = CATBY[pieceKey];
  const s = e ? e.s : (m.jrpid || (APP.catalogue && pieceKey && PIECES.includes(pieceKey)) ? 'jrp' : null);
  const parts = [];
  const mine = pieceKey && pieceKey.startsWith('mine:');
  if (s && !mine) parts.push(`Score from ${SRC_FROM[s]}.`);
  else if (s && mine) parts.push(`Based on a score from ${SRC_FROM[s]}.`);
  if (m.SMS) parts.push(`Source: ${m.SMS}.`);
  if (m.YOR) parts.push(`After ${m.YOR.replace(/\.$/, '')}.`);
  /* who made it (Samuel 2026-12-05): one Editor, as the file says, and the names added after it; a change to the music by someone
     not named says "modified" */
  const E = edName(m), mods = credMods(m).filter(x => x !== E);
  if (E && mods.length) parts.push(`Editors: ${andList([E, ...mods])}.`);
  else if (E) parts.push(`Editor: ${E}${m.XMD ? ' (modified)' : ''}.`);
  if (m.YEC) parts.push(m.YEC.replace(/\.?$/, '.'));
  return {about: parts.join(' '), made: `Made with ${APP_NAME}, ${APP_URL}`};
}
function credMods(m){ return String((m && m.XMB) || '').split(';').map(x => x.trim()).filter(Boolean); }
function andList(a){ return a.length < 2 ? a.join('') : a.slice(0, -1).join(', ') + ' and ' + a[a.length - 1]; }
/* the music of a score changed by someone who is not its editor: their name goes on the list (XMB) and the score counts as
   modified (XMD), once per person; titles, credits and layout are not "the music" */
const ED_AT_OPEN = new Map();   /* the editor a score came with, per score: that name stays */
const edCut = x => String(x || '').replace(/\s+\d{1,4}[-\/.]\d{1,2}[-\/.]\d{1,4}\s*$/, '').replace(/\.$/, '').trim();
/* the one editor of a score: its own edition, else the file's Editor (a CMME file's Editor is read as both ENC and EED), else the encoder */
const edName = m => { m = m || {}; for (const x of [m.XED, m.EED, m.ENC]) if (x && !/^editor$/i.test(String(x).trim())) return edCut(x); return ''; };
const kernBody = t => String(t).split('\n').filter(l => !l.startsWith('!!!')).join('\n');
function markModified(before, after){
  const m = piece && piece.meta; if (!m || !(m.EED || m.ENC || m.XED)) return false;
  const me = String(st.userName || '').trim();
  if (m.XED && me && m.XED === me) return false;
  const list = credMods(m);
  if (me ? list.includes(me) && m.XMD : m.XMD) return false;
  if (kernBody(before) === kernBody(after)) return false;
  if (me && !list.includes(me)) { list.push(me); m.XMB = list.join('; '); }
  m.XMD = '1';
  if (!me && !ed.nameAsked) { ed.nameAsked = true; setTimeout(() => toast('The credits now say this transcription was modified. Add your name under Info → Editor, and they say by whom.'), 400); }
  return true;
}
const SRC_NAMES = {jrp: ['Josquin Research Project', 'https://josquin.stanford.edu', ''],
  '1520': ['The 1520s Project', 'https://1520s-project.org', ''],
  pal: ['music21 corpus (Palestrina, encoded by John Miller)', 'https://github.com/cuthbertLab/music21', ''],
  tmp: ['Tasso in Music Project (Emiliano Ricciardi, Craig Sapp and others)', 'https://www.tassomusic.org', ''],
  ox: ['Oxford, Bodleian Library, Canon. Misc. 213, transcribed by Clemens Goldberg', '', ''],
  uma: ['Tomás Luis de Victoria website (Nancho Álvarez, Universidad de Málaga)', 'https://victoria.uma.es/scores.html', '']};
/* the scores of victoria.uma.es are not copied here: choirbook/victoria.json only lists them (built from the site's data.json),
   and each piece is read from that site when opened, through a small Cloudflare Worker that adds the CORS header the site lacks */
const TMP_RAW = 'https://raw.githubusercontent.com/TassoInMusicProject/tasso-scores/HEAD/';
/* the Tasso scores carry "Copyright 2018 Emiliano Ricciardi, All Rights Reserved": until the project allows it, they are offered only
   on Samuel's own computer (localhost), not on the website. With permission: set TMP_ON = true (and drop the local-only mark in the
   Acknowledgments page) */
const TMP_ON = /^(localhost|127\.0\.0\.1)$/.test(location.hostname);
const UMA = 'https://victoria.uma.es/', UMA_PROXY = 'https://victoria-proxy.samreidn.workers.dev/f/';
const UMA_EXT = {msc: 'mscz', ly: 'ly', mid: 'mid'};
function umaPath(e){ const p = e.k.slice(4), i = p.lastIndexOf('/'); return (i >= 0 ? p.slice(0, i + 1) : '') + e.f + '/' + p.slice(i + 1) + '.' + UMA_EXT[e.f]; }
let catPromise = null;
function loadCatalogue(){
  if (!catPromise) catPromise = Promise.all([fetch('choirbook/catalogue.json').then(r => r.json()),
    fetch('choirbook/victoria.json').then(r => r.ok ? r.json() : []).catch(() => []),
    TMP_ON ? fetch('choirbook/tasso.json?v=1').then(r => r.ok ? r.json() : []).catch(() => []) : [],
    /* Oxford, Canon. Misc. 213 in the transcriptions of Clemens Goldberg, put online with his permission (Samuel 2026-12-05) */
    fetch('choirbook/oxford.json?v=1').then(r => r.ok ? r.json() : []).catch(() => [])]).then(([j, uma, tmp, ox]) => {
    /* the Tasso in Music Project: madrigals on Tasso's poems, read from its own GitHub repository when opened (choirbook/tasso.json lists them) */
    CAT = j; CAT.sources.tmp = TMP_RAW; CAT.sources.ox = 'choirbook/oxford/'; CAT.pieces = CAT.pieces.concat(uma, tmp, ox); CAT.pieces.forEach(e => { CATBY[e.k] = e; });
    return CAT;
  });
  return catPromise;
}
function catUrl(e){
  if (e.s === 'uma') return UMA + umaPath(e);
  if (e.h) return 'choirbook/redix-progressio/' + e.k + '.krn';
  return CAT.sources[e.s] + (e.u || (e.s === 'pal' ? e.k.slice(4) : e.k) + '.krn');
}
async function pieceUrl(key){
  if (PIECES.includes(key)) return 'choirbook/' + key;
  await loadCatalogue();
  const e = CATBY[key];
  if (!e) throw new Error('This piece is not in the library: ' + key);
  if (e.s === 'uma') return UMA_PROXY + umaPath(e);
  return catUrl(e);
}
function showSource(key){
  const e = CATBY[key];
  const info = $('#infoSrc');
  const own = H.sourceHtml ? H.sourceHtml(key) : '';
  if (own) { if (info) info.innerHTML = own; return; }
  if (info) {
    const c = creditText().about;
    info.innerHTML = e ? '' : esc(c || (key && key.startsWith('mine:') ? `Your own, kept in this browser (${L.mine}).` : key && key.startsWith('file:') ? 'A file from your computer: ' + key.slice(5) : ''));
  }
  if (!e) return;
  const [n, href] = SRC_NAMES[e.s] || ['', '', ''];
  const lic = piece && piece.meta && piece.meta.YEC;
  const html = `Score: <a href="${esc(href)}" target="_blank" rel="noopener">${esc(n)}</a>${lic ? '. ' + esc(lic) : ''} · <a href="${esc(catUrl(e))}" target="_blank" rel="noopener">source file</a>`;
  if (info) info.innerHTML = html;
}
/* the address shows the open piece, so it can be bookmarked or shared */
function setAddress(key, extra){
  const q = '?piece=' + encodeURIComponent(key).replace(/%2F/g, '/') + (extra || '');
  try { history.replaceState(null, '', location.pathname + q); } catch (e) {}
  if (EMBED) try { parent.postMessage({[APP.msg + 'Query']: q}, '*'); } catch (e) {}
}
/* a score of your own (a dropped or opened file, an edited or new score) has no address to share: the address is cleared, so that
   a reload opens that score again (it is kept in this browser) and not the piece the tab was first opened with (Samuel 2026-11-30) */
function clearAddress(){
  if (!new URLSearchParams(location.search).has('piece')) return;
  try { history.replaceState(null, '', location.pathname); } catch (e) {}
  if (EMBED) try { parent.postMessage({[APP.msg + 'Query']: '?'}, '*'); } catch (e) {}
}
/* marked bars (e.g. from a ReDiX Progressio search result) */
let mark = null;
function barTime(n){
  if (!piece || !piece.barNums) return null;
  const b = piece.barNums.find(x => x.n === n);
  if (b) return b.t;
  if (n <= 1) return 0;
  return null;
}
function applyMark(){
  const box = $('#markBar');
  if (!mark || mark.piece !== pieceKey || !piece) { if (box) box.hidden = true; return; }
  const t0 = barTime(mark.from);
  let t1 = barTime(mark.to + 1); if (t1 === null) t1 = piece.end;
  box.hidden = false;
  $('#markTxt').textContent = mark.from === mark.to ? `Bar ${mark.from} is marked in blue.` : `Bars ${mark.from}–${mark.to} are marked in blue.`;
  if (t0 === null) { $('#markTxt').textContent = `Bar ${mark.from} was not found in this score.`; return; }
  let first = null;
  for (const v of piece.voices) for (const q of (v.syms || [])) {
    if (q.t === undefined || q.t < t0 - EPS || q.t >= t1 - EPS) continue;
    document.querySelectorAll('#pages g.' + q.id).forEach(g => { g.classList.add('mark'); if (!first) first = g; });
  }
  if (first && !mark.scrolled) { mark.scrolled = true; setTimeout(() => { try { if (typeof bringIntoView === 'function') bringIntoView(first, true); else first.scrollIntoView({block: 'center'}); } catch (e) {} }, 60); }
}
/* My scores: new scores, and cantus firmi brought over from the CantusFirmus app, kept in this browser */
const MINE_KEY = APP.store + ':mine:v1';
let mineTouchT = 0, mineTouchArgs = null;
function mineTouchNow(){
  clearTimeout(mineTouchT); mineTouchT = 0;
  if (!mineTouchArgs) return;
  const [key, title] = mineTouchArgs; mineTouchArgs = null;
  const all = mineAll(); if (all[key]) { all[key].title = title; all[key].at = Date.now(); mineSave(all); }
  recentSync();
}
function mineTouchSoon(key, title){
  if (mineTouchArgs && mineTouchArgs[0] !== key) mineTouchNow();
  mineTouchArgs = [key, title]; clearTimeout(mineTouchT); mineTouchT = setTimeout(mineTouchNow, 1200);
}
window.addEventListener('pagehide', mineTouchNow);
document.addEventListener('visibilitychange', () => { if (document.hidden) mineTouchNow(); });
function mineAll(){ try { return JSON.parse(localStorage.getItem(MINE_KEY) || '{}'); } catch (e) { return {}; } }
function mineSave(all){ try { localStorage.setItem(MINE_KEY, JSON.stringify(all)); } catch (e) {} }
function mineAdd(title, text){
  const all = mineAll(), id = 'mine:' + Date.now().toString(36);
  all[id] = {title, text, at: Date.now()};
  mineSave(all);
  return id;
}
/* a score in My scores with no notes in it (a new score never written in) is not kept */
function mineEmpty(id, all){
  const m = (all || mineAll())[id]; if (!m) return false;
  let text = null; try { text = localStorage.getItem(EKEY(id)); } catch (e) {}
  try { return !parseKern(text || m.text).voices.some(v => v.events.some(e => !e.rest)); } catch (e) { return false; }
}
function mineDrop(id){
  const all = mineAll(); if (!all[id]) return;
  delete all[id]; mineSave(all); try { localStorage.removeItem(EKEY(id)); } catch (e) {}
  if (H.mineRemoved) H.mineRemoved(id);
}
/* empty scores go, except the one open now (it stays while it is being written in) */
function minePrune(keep){
  const all = mineAll();
  for (const id of Object.keys(all)) if (id !== keep && mineEmpty(id, all)) mineDrop(id);
}
/* the Trash (Samuel 2026-12-01): a score of your own taken off My scores (its ×) goes here at once, with no question. The Trash
   keeps the newest 20; when a 21st comes in, the one that went in first is deleted for good. Restore puts it back in My scores
   as it was (same score, same per-piece settings). */
const TRASH_KEY = APP.store + ':trash:v1', TRASH_MAX = 20;
function trashAll(){ try { const a = JSON.parse(localStorage.getItem(TRASH_KEY) || '[]'); return Array.isArray(a) ? a : []; } catch (e) { return []; } }
function trashSave(a){ try { localStorage.setItem(TRASH_KEY, JSON.stringify(a.slice(0, TRASH_MAX))); } catch (e) {} }
function mineTrash(id){
  const all = mineAll(), entry = all[id]; if (!entry) return null;
  let text = null; try { text = localStorage.getItem(EKEY(id)); } catch (e) {}
  const tr = trashAll().filter(x => x.id !== id);
  tr.unshift({id, entry, text, gone: Date.now()});
  trashSave(tr);
  delete all[id]; mineSave(all); try { localStorage.removeItem(EKEY(id)); } catch (e) {}
  if (H.mineRemoved) H.mineRemoved(id);
  return entry;
}
function trashRestore(id){
  const tr = trashAll(), x = tr.find(q => q.id === id); if (!x) return false;
  const all = mineAll(); all[id] = x.entry; mineSave(all);
  if (x.text !== null && x.text !== undefined) { try { localStorage.setItem(EKEY(id), x.text); } catch (e) {} }
  trashSave(tr.filter(q => q.id !== id));
  return true;
}
const whenEdited = at => { try { return new Date(at).toLocaleString([], {day: 'numeric', month: 'short', year: 'numeric', hour: 'numeric', minute: '2-digit'}); } catch (e) { return new Date(at).toLocaleDateString(); } };
async function loadPiece(file){
  if (typeof gabcPanel === 'function') gabcPanel(false);
  file = MOVED[file] || file;
  if (pieceKey && pieceKey !== file && pieceKey.startsWith('mine:') && mineEmpty(pieceKey)) { mineDrop(pieceKey); if (typeof refreshMine === 'function') setTimeout(refreshMine); }
  let text = cache[file];
  if (!text && file.startsWith('mine:')) {
    const m = mineAll()[file];
    if (!m) throw new Error('This score is no longer kept in this browser.');
    text = m.text;
  }
  if (!text && file.startsWith('uma/')) { await loadCatalogue(); if (CATBY[file]) text = cache[file] = await umaLoad(CATBY[file]); }
  if (!text && H.loadKey) { const k = await H.loadKey(file); if (k) text = cache[file] = k; }   /* an add-on's own pieces, e.g. gb:<id> from GregoBase */
  if (!text) {
    const r = await fetch(await pieceUrl(file));
    if (!r.ok) throw new Error('Could not load ' + file);
    text = await r.text();
    /* a CMME file (Oxford 213): read into **kern like an opened file */
    if (/<Piece\b[^>]*cmme/i.test(text.slice(0, 800))) text = cmmeToKernRich(text, file.split('/').pop() + '.cmme.xml') || text;
    cache[file] = text;
  }
  stopPlay(); heldAt = null;
  let saved = null; try { saved = localStorage.getItem(APP.store + ':edit:' + file); } catch (e) {}
  piece = null;
  if (saved && file.startsWith('mine:')) { try { piece = parseKern(saved); piece.text = saved; } catch (e) { piece = null; } }
  if (!piece) piece = parseKern(text);
  if (H.afterParse) { H.afterParse(piece); piece.text = writeKern(piece); }
  pieceKey = file;
  if (typeof ed !== 'undefined') { ed.sel = null; ed.undo = []; ed.redo = []; ed.warned = false; ed.colArm = false; ed.xf = "all"; ed.range = null; ed.picks = null; }
  st.piece = file; save();
  if (/^(mine|file):/.test(file)) clearAddress();
  st.verse = 0;
  if (H.afterLoad) H.afterLoad();
  showSource(file);
  syncUI();
  render();
  incipitSnap();
  try { syncEdit(); } catch (e) {}   /* the tools (Transform, ...) show what this piece allows */
}
/* a piece from victoria.uma.es: its MuseScore, LilyPond or MIDI file, fetched from that site and read like an opened file */
async function umaLoad(e){
  const get = async path => {
    const r = await fetch(UMA_PROXY + path);
    if (!r.ok) throw new Error('fetch');
    return ScoreImport.toKern(new File([await r.arrayBuffer()], path.split('/').pop()));
  };
  const spines = k => ((k.split('\n').find(l => l.startsWith('**')) || '').match(/\*\*kern/g) || []).length;
  if (!window.ScoreImport) throw new Error('This app cannot read this score.');
  let k = null;
  try { k = await get(umaPath(e)); } catch (x) {}
  /* a few of the oldest LilyPond files use a syntax this app cannot read: their MIDI file has the notes (without the words) */
  if (e.f === 'ly' && e.m !== 0 && (!k || spines(k) < Math.max(2, e.v || 0))) try { k = await get(umaPath(Object.assign({}, e, {f: 'mid'}))); } catch (x) {}
  if (!k) {
    const err = new Error('This score could not be fetched from victoria.uma.es just now.');
    err.html = `This score could not be fetched from victoria.uma.es just now. You can download it <a href="${esc(catUrl(e))}" target="_blank" rel="noopener">from their website</a> and open it here with Open file, or find it on <a href="${UMA}scores.html" target="_blank" rel="noopener">their score page</a>.`;
    throw err;
  }
  /* MuseScore and MIDI part names carry the instrument and a short voice name ("Electric Piano, 2s"): Cantus II */
  const VN = {s: 'Cantus', a: 'Altus', t: 'Tenor', b: 'Bassus'}, ROM = ['', ' I', ' II', ' III', ' IV'];
  k = k.replace(/\*I"(?:[^\t\n,]*, )?([1-4]?)([satb])(?=[\t\n])/g, (all, n, v) => '*I"' + VN[v] + (ROM[+n] || ''));
  k = k.replace(/\*I"[^\t\n,]*, ([^\t\n]+)/g, '*I"$1');
  if (!/^!!!OTL/m.test(k)) k = '!!!OTL: ' + e.t + '\n' + k;
  else k = k.replace(/^!!!OTL:.*$/m, '!!!OTL: ' + e.t);
  if (!/^!!!COM/m.test(k)) k = '!!!COM: ' + nameOf(e.c) + '\n' + k;
  return k;
}
/* a file opened from the computer stays open after a reload: its text is kept in this browser (the last one only) */
const FILE_KEY = APP.store + ':lastfile';
function fileKeep(name, text){ try { if (text.length < 3e6) localStorage.setItem(FILE_KEY, JSON.stringify({name, text})); } catch (e) {} }
function fileKept(){ try { return JSON.parse(localStorage.getItem(FILE_KEY) || 'null'); } catch (e) { return null; } }
function loadText(name, text){
  try {
    stopPlay(); heldAt = null;
    piece = parseKern(text);
    pieceKey = 'file:' + name; fileKeep(name, text); st.piece = pieceKey; save(); clearAddress();
    if (typeof ed !== 'undefined') { ed.sel = null; ed.undo = []; ed.redo = []; ed.warned = false; ed.colArm = false; ed.xf = "all"; ed.range = null; ed.picks = null; }
    if (H.afterLoad) H.afterLoad();
    syncUI(); render(); incipitSnap();
    try { syncEdit(); } catch (e) {}   /* the tools (Transform, ...) show what this piece allows */
  } catch (e) { pagesEl.innerHTML = `<p class="msg">${esc(e.message)}</p>`; }
}
const meta = {};
const lib = {q: '', comp: '', genre: '', voices: '', src: '', ed: '', sort: 'count', shown: 150};
/* a composer's time, for sorting by date: "1450?-1521" → 1450; "?-1418" or "fl. 1420-1430" → a little before */
const yearOf = d => { const m = String(d || '').match(/(\d{4})/); if (!m) return 9999; const y = +m[1]; return /^\s*\?/.test(d) ? y - 45 : /^\s*fl/i.test(d) ? y - 25 : y; };
let CAT_N = null, CAT_D = null;   /* pieces and dates per composer */
function catCounts(){ if (CAT_N) return; CAT_N = {}; CAT_D = {}; CAT.pieces.forEach(e => { CAT_N[e.c] = (CAT_N[e.c] || 0) + 1; if (e.d && !CAT_D[e.c]) CAT_D[e.c] = e.d; }); }
const isAnon = c => /^anon/i.test(c || '');
/* a piece's source: the collection it comes from, and the manuscript or print when the catalogue knows it (field m) */
const COLL_SHORT = {jrp: 'Josquin Research Project', '1520': 'The 1520s Project', pal: 'music21 corpus (Palestrina)', uma: 'Victoria website (victoria.uma.es)', tmp: 'Tasso in Music Project', ox: 'Oxford 213 (Clemens Goldberg)'};
/* who made the score (Samuel 2026-12-05): the catalogue's field e, or the one editor of a whole collection */
const EDITOR_OF = {pal: 'John Miller', uma: 'Nancho Álvarez', ox: 'Clemens Goldberg'};
const edOf = e => e.e || EDITOR_OF[e.s] || '';
/* "Jesse Rodin" → "J. Rodin" */
const edShort = n => { const w = String(n || '').trim().split(/\s+/); return w.length > 1 ? w.slice(0, -1).map(x => x[0] + '.').join(' ') + ' ' + w[w.length - 1] : w[0] || ''; };
const collOf = e => COLL_SHORT[e.s] || (SRC_NAMES[e.s] || [e.s || ''])[0];
const GENRES = {Mass: 'Mass movements', Motet: 'Motets', Song: 'Songs', Madrigal: 'Madrigals', Other: 'Other'};
function nameOf(c){ const i = c.indexOf(', '); return i > 0 ? c.slice(i + 2) + ' ' + c.slice(0, i) : c; }
function itemHtml(key, title, sub){
  return `<button class="pc" data-p="${esc(key)}" aria-current="${key === pieceKey}"><span class="t">${esc(title)}</span><span class="c">${esc(sub)}</span></button>`;
}
function fold(x){ return x.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase(); }
/* composers first, then the kinds of music of the one you open, then its pieces. Searching or filtering goes straight to the pieces. */
/* composers in the order chosen under Sort by: Quantity (most pieces first), Oldest first, Newest first, or A–Z (for Voices and Title too) */
function compSort(comps){
  const alpha = (a, b) => a.localeCompare(b), unk = (a, b) => (yearOf(comps[a].d) === 9999) - (yearOf(comps[b].d) === 9999);
  return lib.sort === 'count' ? (a, b) => isAnon(a) - isAnon(b) || comps[b].n - comps[a].n || alpha(a, b)
    : lib.sort === 'chrono' ? (a, b) => yearOf(comps[a].d) - yearOf(comps[b].d) || alpha(a, b)
    : lib.sort === 'chronoR' ? (a, b) => unk(a, b) || yearOf(comps[b].d) - yearOf(comps[a].d) || alpha(a, b) : alpha;
}
const compBtn = (c, o) => `<button class="pc cbtn" data-comp="${esc(c)}"><span class="t">${esc(nameOf(c))}</span><span class="c">${o.d ? esc(o.d.replace('-', '\u2013')) + ' \u00b7 ' : ''}${o.n} piece${o.n === 1 ? '' : 's'}</span></button>`;
function compsOf(list){ const comps = {}; list.forEach(e => { const o = comps[e.c] || (comps[e.c] = {n: 0, d: e.d || ''}); o.n++; if (!o.d && e.d) o.d = e.d; }); return comps; }
function libBrowse(box){
  const comps = compsOf(CAT.pieces);
  const names = Object.keys(comps).sort(compSort(comps));
  box.innerHTML = `<p class="libhint">${names.length} composers</p>` + names.map(c => `<button class="pc cbtn" data-comp="${esc(c)}"><span class="t">${esc(nameOf(c))}</span><span class="c">${comps[c].d ? esc(comps[c].d.replace('-', '\u2013')) + ' \u00b7 ' : ''}${comps[c].n} piece${comps[c].n === 1 ? '' : 's'}</span></button>`).join('');
}
function libGenres(box){
  const g = {};
  CAT.pieces.forEach(e => { if (e.c === lib.comp) g[e.g] = (g[e.g] || 0) + 1; });
  const keys = Object.keys(GENRES).filter(k => g[k]).concat(Object.keys(g).filter(k => !GENRES[k]));
  box.innerHTML = `<div class="libnav"><button class="libback" type="button" data-back="comps"><svg class="chev l" viewBox="0 0 12 12" aria-hidden="true"><path d="M7.8 2 3.6 6 7.8 10 8.9 8.9 5.9 6 8.9 3.1Z"/></svg>All composers</button></div>` +
    `<h2>${esc(nameOf(lib.comp))}</h2>` + keys.map(k => `<button class="pc cbtn" data-genre="${esc(k)}"><span class="t">${esc(GENRES[k] || k)}</span><span class="c">${g[k]} piece${g[k] === 1 ? '' : 's'}</span></button>`).join('');
}
/* one step back up (Samuel 2026-12-05): from the pieces of a kind to the kinds of the composer, then to all composers; from a search
   or filter to the start. The ‹ button beside the search, or Backspace in the empty search */
function libUp(){
  if (lib.comp) { const multi = new Set(CAT.pieces.filter(e => e.c === lib.comp).map(e => e.g)).size > 1;
    if (lib.genre && multi && !lib.q) lib.genre = ''; else { lib.comp = ''; lib.genre = ''; } }
  else { lib.q = ''; lib.genre = ''; lib.voices = ''; lib.src = ''; }
  const set = (id, v) => { const el = $(id); if (el) el.value = v; };
  set('#libQ', lib.q); set('#libComp', lib.comp); set('#libGenre', lib.genre); set('#libVoices', lib.voices); set('#libSrc', lib.src);
  lib.shown = 150; $('#libFeat').hidden = !!(lib.q || lib.comp || lib.genre || lib.voices || lib.src); libList(); libEl.scrollTop = 0;
}
function libList(){
  const box = $('#libList'); if (!box || !CAT) return;
  { const ub = $('#libUp'); if (ub) ub.hidden = !(lib.comp || lib.genre || lib.q || lib.voices || lib.src); }
  const filtering = !!(lib.q || lib.genre || lib.voices || lib.src || lib.ed);
  if (!filtering && !lib.comp) { libBrowse(box); return; }
  if (!filtering && lib.comp) {
    const gs = new Set(CAT.pieces.filter(e => e.c === lib.comp).map(e => e.g));
    if (gs.size > 1) { libGenres(box); return; }
    lib.genre = [...gs][0] || ''; const sel = $('#libGenre'); if (sel) sel.value = lib.genre;
  }
  const words = fold(lib.q).split(/\s+/).filter(Boolean);
  let list = CAT.pieces.filter(e => {
    if (lib.comp && e.c !== lib.comp) return false;
    if (lib.genre && e.g !== lib.genre) return false;
    if (lib.voices && (lib.voices === '6' ? e.v < 6 : String(e.v) !== lib.voices)) return false;
    if (lib.src && !(lib.src === 'c:' + e.s || lib.src === 'm:' + (e.m || ''))) return false;
    if (lib.ed && edOf(e) !== lib.ed) return false;
    if (words.length) { const h = e._f || (e._f = fold(e.t + ' ' + e.c + ' ' + nameOf(e.c) + ' ' + e.k + ' ' + (e.m || '') + ' ' + collOf(e) + ' ' + edOf(e) + ' ' + (e.a0 || '') + ' ' + (e.n || '') + ' ' + nameOf(e.c).replace(/\s+/g, '') + (e.f ? ' f. ' + e.f : ''))); if (!words.every(w => h.includes(w))) return false; }
    return true;
  });
  catCounts();
  const by = {composer: (a, b) => a.c.localeCompare(b.c) || a.t.localeCompare(b.t),
    count: (a, b) => isAnon(a.c) - isAnon(b.c) || CAT_N[b.c] - CAT_N[a.c] || a.c.localeCompare(b.c) || a.t.localeCompare(b.t),
    chrono: (a, b) => yearOf(a.d || CAT_D[a.c]) - yearOf(b.d || CAT_D[b.c]) || a.c.localeCompare(b.c) || a.t.localeCompare(b.t),
    chronoR: (a, b) => { const ya = yearOf(a.d || CAT_D[a.c]), yb = yearOf(b.d || CAT_D[b.c]); return (ya === 9999) - (yb === 9999) || yb - ya || a.c.localeCompare(b.c) || a.t.localeCompare(b.t); },
    title: (a, b) => a.t.localeCompare(b.t) || a.c.localeCompare(b.c),
    voices: (a, b) => a.v - b.v || a.c.localeCompare(b.c) || a.t.localeCompare(b.t)}[lib.sort] || ((a, b) => a.c.localeCompare(b.c));
  list.sort(by);
  const n = list.length, show = list.slice(0, lib.shown);
  let html = '';
  if (lib.comp && !lib.q) {
    const multi = new Set(CAT.pieces.filter(e => e.c === lib.comp).map(e => e.g)).size > 1;
    html += `<div class="libnav"><button class="libback" type="button" data-back="${multi ? 'genres' : 'comps'}"><svg class="chev l" viewBox="0 0 12 12" aria-hidden="true"><path d="M7.8 2 3.6 6 7.8 10 8.9 8.9 5.9 6 8.9 3.1Z"/></svg>${multi ? esc(nameOf(lib.comp)) : 'All composers'}</button></div><h2>${esc(nameOf(lib.comp))}${lib.genre && multi ? ' \u00b7 ' + esc(GENRES[lib.genre] || lib.genre) : ''}</h2>`;
  }
  /* a search lists the composers it finds first (Samuel 2026-12-05): "dufay" → Guillaume Du Fay, then his pieces */
  if (words.length && !lib.comp) {
    const all = compsOf(CAT.pieces), hit = Object.keys(all).filter(c => { const h = fold(c + ' ' + nameOf(c) + ' ' + nameOf(c).replace(/\s+/g, '') + ' ' + c.replace(/\s+/g, '')); return words.every(w => h.includes(w)); }).sort(compSort(all));
    if (hit.length) html += `<h2 class="libsub">Composer${hit.length === 1 ? '' : 's'}</h2>` + hit.slice(0, 12).map(c => compBtn(c, all[c])).join('') + `<h2 class="libsub">Pieces</h2>`;
  }
  html += `<p class="libhint">${n} piece${n === 1 ? '' : 's'}${n > show.length ? ` (showing ${show.length})` : ''}</p>`;
  const favs = favAll();
  html += show.map(e => `<div class="lrow">${prevSlot(e.k)}${itemHtml(e.k, e.t, `${e.n || nameOf(e.c)}${e.a ? ' (attributed)' : ''}${e.d ? ', ' + e.d : ''} · ${e.v} voices · ${(GENRES[e.g] || e.g).replace(/s$/, '')}${e.m || collOf(e) ? ' · ' + (e.m || collOf(e)) : ''}`.replace(' · 0 voices', ''))}${favBtn(e.k, !!favs[e.k], e.t)}</div>`).join('');
  if (n > show.length) html += `<button class="more" id="libMore">Show more</button>`;
  box.innerHTML = html;
  prevWatch(box);
}
/* pieces from the library starred into My scores: kept in this browser as links, the pieces themselves stay as they are */
const FAV_KEY = APP.store + ':fav:v1';
function favAll(){ try { return JSON.parse(localStorage.getItem(FAV_KEY) || '{}'); } catch (e) { return {}; } }
function favSave(all){ try { localStorage.setItem(FAV_KEY, JSON.stringify(all)); } catch (e) {} }
const STAR = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 2.8 14.7 9l6.7.6-5.1 4.5 1.5 6.6L12 17.2l-5.8 3.5 1.5-6.6-5.1-4.5L9.3 9Z"/></svg>';
function favBtn(key, on, title){
  return `<button class="fav" data-fav="${esc(key)}" aria-pressed="${on}" aria-label="${on ? 'Remove' : 'Add'} ${esc(title)} ${on ? 'from' : 'to'} My scores" title="${on ? 'Remove from My scores' : 'Add to My scores'}">${STAR}</button>`;
}
function mineRows(){
  const all = mineAll(), favs = favAll();
  return [
    ...Object.keys(all).filter(id => !mineEmpty(id, all)).map(id => ({key: id, own: true, title: all[id].title || 'Untitled', at: all[id].at, pc: itemHtml(id, all[id].title || 'Untitled', (L.mineSub ? L.mineSub + 'last edited ' : 'Last edited ') + whenEdited(all[id].at)), html: `<div class="mine">${prevSlot(id)}${itemHtml(id, all[id].title || 'Untitled', (L.mineSub ? L.mineSub + 'last edited ' : 'Last edited ') + whenEdited(all[id].at))}<button class="mdel" data-del="${esc(id)}" aria-label="Remove ${esc(all[id].title || 'this score')}" title="Move to the Trash">×</button></div>`})),
    ...Object.keys(favs).map(k => ({key: k, own: false, title: favs[k].t || k, at: favs[k].at, pc: itemHtml(k, favs[k].t, favs[k].c), html: `<div class="mine">${prevSlot(k)}${itemHtml(k, favs[k].t, favs[k].c)}${favBtn(k, true, favs[k].t)}</div>`}))
  ].sort((a, b) => b.at - a.at);
}
function mineHtml(){
  const rows = mineRows(), tr = [];
  if (!rows.length && !L.mineHint) return '';
  return `<h2>${esc(L.mine)}</h2>` + (rows.length + tr.length > 1 ? `<input type="search" id="mineQ" class="mineq" placeholder="Search ${esc(L.mine)}" aria-label="Search ${esc(L.mine)}" value="${esc(mineQ)}" autocomplete="off">` : '') + (rows.length ? rows.map(r => r.html).join('')
    : L.mineHint ? `<p class="libhint">${esc(L.mineHint)}</p>` : '') + trashHtml(tr);
}
/* Search in My scores (Samuel 2026-12-01): only what is kept here (your own scores, starred pieces, the Trash), apart from the
   Repertoire's search. It looks at the text each row shows (title, composer, dates), so scores from an online account, shown
   as rows of the same kind later, are searched the same way. */
let mineQ = '';
function mineFilter(){
  const box = $('#libMine'); if (!box) return;
  const words = fold(mineQ).split(/\s+/).filter(Boolean);
  let shown = 0;
  box.querySelectorAll('.mine').forEach(r => { const ok = words.every(w => fold(r.textContent).includes(w)); r.hidden = !ok; if (ok) shown++; });
  let none = box.querySelector('.mineNone');
  if (words.length && !shown) { if (!none) { none = document.createElement('p'); none.className = 'libhint mineNone'; box.appendChild(none); } none.textContent = 'Nothing kept here matches “' + mineQ + '”.'; }
  else if (none) none.remove();
  const th = box.querySelector('.trashh'); if (th) { const any = [...box.querySelectorAll('.mine.trashed')].some(r => !r.hidden); th.hidden = !any; if (th.nextElementSibling) th.nextElementSibling.hidden = !any; }
}
/* the Trash, its own choice in the Open menu (next to My scores), newest first, each with Restore */
function trashHtml(tr){
  if (!tr.length) return !APP.catalogue ? '' : '<h2 class="trashh">Trash</h2><p class="libhint">The Trash is empty. A score you delete with its × comes here.</p>';
  return `<h2 class="trashh">Trash</h2><p class="libhint">The last ${TRASH_MAX} scores you deleted. When another one comes in, the oldest is deleted for good.</p>` +
    tr.map(x => { const t = (x.entry && x.entry.title) || 'Untitled';
      return `<div class="mine trashed">${prevSlot(x.id)}<button class="pc" data-restore="${esc(x.id)}" title="Restore to ${esc(L.mine)}"><span class="t">${esc(t)}</span><span class="c">Deleted ${esc(whenEdited(x.gone))}</span></button><button class="tb mrest" data-restore="${esc(x.id)}">Restore</button></div>`; }).join('');
}
/* the five most recent scores, listed in the Open menu itself (ChoirBook) */
/* each with a small × that takes it off: a starred piece is unstarred; a score of your own is removed from My scores,
   with Undo in the message for a few seconds */
/* a small incipit of each piece (the first voice to come in, or the top one; five notes), kept when the piece is shown */
const PREV_KEY = APP.store + ':prev:v1';
let PREV_MEM = null;
function prevAll(){ if (PREV_MEM) return PREV_MEM; try { PREV_MEM = JSON.parse(localStorage.getItem(PREV_KEY) || '{}'); } catch (e) { PREV_MEM = {}; } return PREV_MEM; }
function prevPut(o){ PREV_MEM = o; try { const ks = Object.keys(o); if (ks.length > 3000) for (const k of ks.sort((a, b) => (o[a].at || 0) - (o[b].at || 0)).slice(0, ks.length - 3000)) delete o[k]; localStorage.setItem(PREV_KEY, JSON.stringify(o)); } catch (e) {} }
function prevSnap(){
  if (!piece || !pieceKey) return;
  let best = null, bt = Infinity;
  for (const v of piece.voices) {
    const q = (v.syms || []).find(x => !x.rest && !x.phantom);
    if (q && q.t < bt - EPS) { bt = q.t; best = v; }
  }
  if (!best || !CLEFS[best.clef]) return;
  const notes = best.syms.filter(x => !x.rest && !x.phantom && x.glyph && x.pos !== null && x.pos !== undefined).slice(0, 5).map(x => [x.glyph, x.pos]);
  const snap = {c: best.clef, n: notes};
  const all = prevAll(), was = all[pieceKey];
  if (was && JSON.stringify([was.c, was.n]) === JSON.stringify([snap.c, snap.n])) return;
  snap.at = Date.now(); all[pieceKey] = snap; prevPut(all);
  recentSync();
}
/* the Repertoire's rows get their incipit as they come into sight: the file is fetched and read (not drawn), a few at a time */
const PREV_GLY = [[4, 'L'], [2, 'B'], [1, 'S'], [0.5, 'M'], [0.25, 'Sm'], [0, 'F']];
function prevFromText(text){
  const P = parseKern(text);
  let best = null, bt = Infinity;
  for (const v of P.voices) { const e = v.events.find(x => !x.rest && x.step !== null && x.step !== undefined); if (e && e.t < bt - EPS) { bt = e.t; best = v; } }
  if (!best) return null;
  let c = null; try { c = chooseClef(best, st.clefs); } catch (e) {}
  if (!CLEFS[c]) c = KERN_CLEF[best.kclef] && CLEFS[KERN_CLEF[best.kclef]] ? KERN_CLEF[best.kclef] : 'treble';
  const n = best.events.filter(x => !x.rest && x.step !== null && x.step !== undefined && !x.tieEnd && !x.tieMid).slice(0, 5)
    .map(x => { let d = x.d; for (let j = best.events.indexOf(x) + 1; j < best.events.length && (best.events[j].tieMid || best.events[j].tieEnd); j++) d += best.events[j].d; return [(PREV_GLY.find(([v]) => d >= v * 0.99) || PREV_GLY[5])[1], x.step - CLEFS[c].bottom]; });
  return {c, n, at: Date.now()};
}
let prevIO = null; const prevQ = [], prevBusy = new Set();
function prevPump(){
  while (prevBusy.size < 3 && prevQ.length) {
    const el = prevQ.shift(), key = el.dataset.prev; if (!el.isConnected || prevBusy.has(key)) continue;
    prevBusy.add(key);
    (async () => {
      let text = cache[key];
      if (!text && key.startsWith('mine:')) { try { text = localStorage.getItem(EKEY(key)); } catch (e) {} if (!text) { const m = mineAll()[key]; text = m && m.text; } }
      else if (!text && key.startsWith('uma/')) { if (CATBY[key]) text = await umaLoad(CATBY[key]); }
      if (!text && !key.startsWith('mine:')) { const r = await fetch(await pieceUrl(key)); if (r.ok) text = await r.text(); }
      const snap = text ? prevFromText(text) : null;
      if (snap) { const all = prevAll(); all[key] = snap; prevPut(all); }
      document.querySelectorAll(`.lprev[data-prev="${CSS.escape(key)}"]`).forEach(x => { x.innerHTML = prevSvg(key); x.classList.add('done'); });
    })().catch(() => {}).finally(() => { prevBusy.delete(key); prevPump(); });
  }
}
function prevWatch(box){
  if (!('IntersectionObserver' in window)) return;
  if (!prevIO) prevIO = new IntersectionObserver(es => { for (const e of es) if (e.isIntersecting) { prevIO.unobserve(e.target); prevQ.unshift(e.target); } prevPump(); }, {root: libEl, rootMargin: '120px 0px'});
  box.querySelectorAll('.lprev:not(.done)').forEach(el => prevIO.observe(el));
}
const prevSlot = key => { const h = prevSvg(key); return `<span class="lprev${h ? ' done' : ''}" data-prev="${esc(key)}">${h}</span>`; };
function prevSvg(key){
  const p = prevAll()[key]; if (!p || !CLEFS[p.c] || !p.n || !p.n.length) return '';
  let o = '', x = 0.4 + clefW(p.c) + 1.0;
  const notes = p.n.map(([g, pos]) => { const h = ledgers(pos, x, gw(g), 0) + use(g, x, 4 - pos * 0.5); x += gw(g) + 1.1; return h; }).join('');
  const W = x + 0.3;
  for (let k = 0; k < 5; k++) o += hl(0, W, k, 'staff', 0.12);
  return `<svg class="rprev" viewBox="-0.2 -3.2 ${f(W + 0.4)} 10.4" aria-hidden="true">${o}${clefSvg(p.c, 0.4, 0)}${notes}</svg>`;
}
function recentSync(){
  const box = $('#openRecent'); if (!box) return;
  const rows = mineRows().slice(0, 5);
  box.innerHTML = rows.map(r => `<div class="rrow">${prevSvg(r.key)}${r.pc}<button class="rdel" data-del="${esc(r.key)}" aria-label="Remove ${esc(r.title)}" title="${r.own ? 'Move to the Trash' : 'Take it off My scores'}">×</button></div>`).join('');
  const hd = $('#recentHead'); if (hd) hd.hidden = !rows.length;
  const os = $('#openSearch'); if (os) os.hidden = !rows.length;
  openFind();
}
/* Search my scores, right in the Open menu under Recent scores (Samuel 2026-12-01): the matches show under the box, the same
   rows as Recent scores; only what is kept here is searched (not the Repertoire) */
function openFind(){
  const box = $('#openFound'), q = $('#openQ'); if (!box || !q) return;
  const words = fold(q.value).split(/\s+/).filter(Boolean);
  if (!words.length) { box.innerHTML = ''; return; }
  const rows = mineRows().filter(r => { const t = fold(r.title + ' ' + r.pc.replace(/<[^>]+>/g, ' ')); return words.every(w => t.includes(w)); });
  box.innerHTML = rows.length ? rows.slice(0, 12).map(r => `<div class="rrow">${prevSvg(r.key)}${r.pc}<button class="rdel" data-del="${esc(r.key)}" aria-label="Remove ${esc(r.title)}" title="${r.own ? 'Move to the Trash' : 'Take it off My scores'}">×</button></div>`).join('') + (rows.length > 12 ? `<p class="ofmore">${rows.length - 12} more in ${esc(L.mine)}</p>` : '')
    : `<p class="ofmore">Nothing in ${esc(L.mine)} matches.</p>`;
}
function refreshMine(){
  recentSync();
  const box = $('#libMine'); if (box) { box.innerHTML = mineHtml(); mineFilter(); prevWatch(box); }
  const tb = $('#libTrash'); if (tb) { tb.innerHTML = trashHtml(trashAll()); prevWatch(tb); }
  const ts = $('#trashSub'); if (ts) { const n = trashAll().length; ts.textContent = n ? `${n} deleted score${n > 1 ? 's' : ''} (the newest ${TRASH_MAX} are kept)` : 'Empty'; }
  const favs = favAll();
  document.querySelectorAll('#libList .fav').forEach(b => {
    const on = !!favs[b.dataset.fav], t = b.closest('.lrow').querySelector('.t').textContent;
    b.outerHTML = favBtn(b.dataset.fav, on, t);
  });
}
function toggleFav(key){
  const favs = favAll();
  if (favs[key]) delete favs[key];
  else {
    const e = CATBY[key];
    favs[key] = {t: e ? e.t : (piece && pieceKey === key ? piece.title : key), c: e ? `${nameOf(e.c)}${e.d ? ', ' + e.d : ''}` : (piece && pieceKey === key ? piece.composer || '' : ''), at: Date.now()};
  }
  favSave(favs); refreshMine();
}
async function buildPieceList(){
  if (H.buildPieceList) return H.buildPieceList();
  await Promise.all(PIECES.map(async p => {
    try {
      const t = cache[p] || (cache[p] = await (await fetch('choirbook/' + p)).text());
      const pc = parseKern(t); meta[p] = {title: pc.title, composer: pc.composer};
    } catch (e) { meta[p] = {title: p, composer: ''}; }
  }));
  try { await loadCatalogue(); } catch (e) { CAT = null; }
  if (!CAT) {
    libEl.innerHTML = PIECES.map(p => itemHtml(p, meta[p].title, meta[p].composer)).join('');
    return;
  }
  const comps = {};
  CAT.pieces.forEach(e => { comps[e.c] = (comps[e.c] || 0) + 1; });
  const compOpts = Object.keys(comps).sort((a, b) => a.localeCompare(b)).map(c => `<option value="${esc(c)}">${esc(c)} (${comps[c]})</option>`).join('');
  const cols = [...new Set(CAT.pieces.map(e => e.s))].filter(Boolean);
  const mss = {}; CAT.pieces.forEach(e => { if (e.m) mss[e.m] = (mss[e.m] || 0) + 1; });
  const srcOpts = cols.map(c => `<option value="c:${esc(c)}">${esc(collOf({s: c}))} (${CAT.pieces.filter(e => e.s === c).length})</option>`).join('') +
    (Object.keys(mss).length ? `<optgroup label="Manuscripts and prints">${Object.keys(mss).sort((a, b) => a.localeCompare(b)).map(m => `<option value="m:${esc(m)}">${esc(m)} (${mss[m]})</option>`).join('')}</optgroup>` : '');
  const eds = {}; CAT.pieces.forEach(e => { const n = edOf(e); if (n) eds[n] = (eds[n] || 0) + 1; });
  const edOpts = Object.keys(eds).sort((a, b) => a.split(' ').pop().localeCompare(b.split(' ').pop())).map(n => `<option value="${esc(n)}">${esc(n)} (${eds[n]})</option>`).join('');
  libEl.innerHTML = `<div class="libtools">
      <div class="libsearch"><button type="button" class="tb libexp" id="libUp" hidden aria-label="Back" title="Back (one step up)"><svg viewBox="0 0 12 12" aria-hidden="true"><path d="M7.8 2 3.6 6 7.8 10 8.9 8.9 5.9 6 8.9 3.1Z"/></svg></button><input type="search" id="libQ" placeholder="Search title, composer or source" aria-label="Search"><select id="libSort" aria-label="Sort by" title="Sort by"><option value="count">Quantity</option><option value="chrono">Oldest first</option><option value="chronoR">Newest first</option><option value="voices">Voices</option><option value="composer">Composer A–Z</option><option value="title">Title A–Z</option></select><button type="button" class="tb libexp" id="libExp" aria-expanded="false" aria-controls="libOpts" aria-label="Filter and sort" title="Filter and sort"><svg viewBox="0 0 16 16" aria-hidden="true"><path d="M1.5 3h13l-5 6v4.5l-3 1.5V9z"/></svg></button></div>
      <div class="libopts" id="libOpts" hidden>
      <select id="libComp" aria-label="Composer"><option value="">All composers</option>${compOpts}</select>
      <select id="libGenre" aria-label="Genre"><option value="">All genres</option>${Object.entries(GENRES).map(([k, v]) => `<option value="${k}">${v}</option>`).join('')}</select>
      <select id="libSrc" aria-label="Source"><option value="">All sources</option>${srcOpts}</select>
      <select id="libVoices" aria-label="Voices"><option value="">Any number of voices</option><option value="2">2 voices</option><option value="3">3 voices</option><option value="4">4 voices</option><option value="5">5 voices</option><option value="6">6 or more</option></select>
      </div>
    </div>
    <div id="libFeat"><div id="libMine">${mineHtml()}</div><div id="libTrash">${trashHtml(trashAll())}</div><div class="morelinks"><button type="button" class="tb linkplus" id="linkPlus" aria-expanded="false" aria-label="Links to websites with scores" title="Links to websites with scores">+</button><ul id="linkList" hidden><li><a href="https://gregobase.selapa.net/" target="_blank" rel="noopener">GregoBase</a> <span>Gregorian chant</span></li><li><a href="https://1520s-project.org/" target="_blank" rel="noopener">1520s Project</a> <span>Music of the 1520s</span></li><li><a href="https://victoria.uma.es/scores.html" target="_blank" rel="noopener">Victoria</a> <span>Victoria, Morales, Guerrero and others</span></li><li><a href="https://www.cpdl.org/" target="_blank" rel="noopener">CPDL</a> <span>Choral Public Domain Library</span></li><li><a href="https://www.tassomusic.org/" target="_blank" rel="noopener">Tasso</a> <span>Scores</span></li><li><a href="https://josquin.stanford.edu" target="_blank" rel="noopener">Josquin Research Project</a> <span>Josquin and his contemporaries</span></li></ul></div><h2>Library</h2>
    <p class="gnote">From the <a href="https://josquin.stanford.edu" target="_blank" rel="noopener">Josquin Research Project</a>, <a href="https://1520s-project.org" target="_blank" rel="noopener">the 1520s Project</a> and the <a href="https://github.com/cuthbertLab/music21" target="_blank" rel="noopener">music21</a> Palestrina masses, as collected by <a href="https://github.com/ugobindini/redix" target="_blank" rel="noopener">ReDiX</a> (Ugo Bindini), and the editions of Victoria, Morales, Guerrero and others by Nancho Álvarez on <a href="https://victoria.uma.es/scores.html" target="_blank" rel="noopener">victoria.uma.es</a>, read from that site when opened, the songs, motets and mass movements of the Oxford manuscript Canon. Misc. 213 in the transcriptions of Clemens Goldberg${TMP_ON ? ', and the madrigals on poems of Torquato Tasso of the <a href="https://www.tassomusic.org" target="_blank" rel="noopener">Tasso in Music Project</a>' : ''}. Search their sonorities with <a href="../redix-progressio.html" target="_top">ReDiX Progressio</a>.</p></div>
    <div id="libList"></div>`;
  const upd = () => { lib.shown = 150; $('#libFeat').hidden = !!(lib.q || lib.comp || lib.genre || lib.voices || lib.src || lib.ed); libList(); };
  $('#libSrc').addEventListener('change', e => { lib.src = e.target.value; upd(); });
  $('#libExp').addEventListener('click', e => { const o = $('#libOpts'), on = o.hidden; o.hidden = !on; e.currentTarget.setAttribute('aria-expanded', String(on)); e.currentTarget.setAttribute('aria-pressed', String(on)); });
  $('#linkPlus').addEventListener('click', e => { const l = $('#linkList'), on = l.hidden; l.hidden = !on; e.currentTarget.setAttribute('aria-expanded', String(on)); e.currentTarget.textContent = on ? '−' : '+'; });
  $('#libQ').addEventListener('input', e => { lib.q = e.target.value; upd(); });
  $('#libQ').addEventListener('keydown', e => { if (e.key === 'Backspace' && !e.target.value && !$('#libUp').hidden) { e.preventDefault(); libUp(); } });
  $('#libUp').addEventListener('click', e => { e.stopPropagation(); libUp(); });
  $('#libComp').addEventListener('change', e => { lib.comp = e.target.value; upd(); });
  $('#libGenre').addEventListener('change', e => { lib.genre = e.target.value; upd(); });
  $('#libVoices').addEventListener('change', e => { lib.voices = e.target.value; upd(); });
  $('#libSort').addEventListener('change', e => { lib.sort = e.target.value; upd(); });
  libList(); recentSync();
}

/* ------------------------------------------------------------------ */
/* Controls                                                            */
/* ------------------------------------------------------------------ */
const STAFF_COLORS = [['red', '#8E2A1E', 'Red'], ['black', '#2A2218', 'Black'], ['brown', '#5C3D22', 'Dark brown']];
const colorOf = (v, fb = '#2A2218') => { const c = STAFF_COLORS.find(x => x[0] === v); return c ? c[1] : (/^#[0-9a-f]{6}$/i.test(v) ? v : fb); };
const SWATCH_HTML = STAFF_COLORS.map(([k, c, n]) => `<button class="tb swatch" data-v="${k}" style="--c:${c}" aria-label="${n}" title="${n}"><i></i></button>`).join('');
$('#staffSeg').innerHTML = SWATCH_HTML + `<label class="tb swatch pick" id="staffPickL" title="Any colour" aria-label="Any colour"><i></i><input type="color" id="staffPick" value="#2a2218"></label>`;
$('#noteColSeg').innerHTML = SWATCH_HTML + `<label class="tb swatch pick" id="noteColPickL" title="Any colour" aria-label="Any colour"><i></i><input type="color" id="noteColPick" value="#2a2218"></label>`;
$('#lyrFontSel').innerHTML = LYR_FONTS.map(([k, n, css]) => `<option value="${k}" data-font="${esc(css)}">${esc(n)}</option>`).join('');
for (const [, sel] of TEXT_FONTS) $(sel).innerHTML = $('#lyrFontSel').innerHTML;
const LOCK_ON_SVG = '<svg viewBox="0 0 16 16" aria-hidden="true"><path d="M5 7V5.2a3 3 0 0 1 6 0V7h.8c.66 0 1.2.54 1.2 1.2v5.1c0 .66-.54 1.2-1.2 1.2H4.2c-.66 0-1.2-.54-1.2-1.2V8.2C3 7.54 3.54 7 4.2 7H5Zm1.4 0h3.2V5.2a1.6 1.6 0 0 0-3.2 0V7Z"/></svg>';
const LOCK_OFF_SVG = '<svg viewBox="0 0 16 16" aria-hidden="true"><path d="M10.4 4.8a1.6 1.6 0 0 0-3-.75l-1.3-.54A3 3 0 0 1 11.8 5v2h.2c.66 0 1.2.54 1.2 1.2v5.1c0 .66-.54 1.2-1.2 1.2H4.2c-.66 0-1.2-.54-1.2-1.2V8.2C3 7.54 3.54 7 4.2 7h6.2V4.8Z"/></svg>';
const RNG_DEF = {
  size: [1, 7, 0.05, 0.3, 20],
  noteSize: [1, 7, 0.05, 0.3, 20],
  thickL: [0, 0.16, 0.005, 0, 1],
  thick: [0, 0.16, 0.005, 0, 1],
  hs: [-0.4, 1.2, 0.01, -2, 10],
  vs: [0, 2, 0.02, 0, 10],
  ss: [0, 3, 0.05, 0, 10]
};
const rngFmt = v => String(+(+v).toFixed(3));
function rngSync(k){
  const wrap = document.querySelector(`.rng-wrap[data-for="${k}"]`); if (!wrap) return;
  const inp = wrap.querySelector('input[type="range"]'); if (!inp) return;
  const def = RNG_DEF[k] || [+inp.min, +inp.max, +inp.step || 0.05, -100, 100];
  const b = st.bounds && Array.isArray(st.bounds[k]) ? st.bounds[k] : null;
  const mn = b && isFinite(b[0]) ? b[0] : def[0];
  const mx = b && isFinite(b[1]) ? b[1] : def[1];
  inp.min = String(mn); inp.max = String(mx);
  const val = k === 'thick' || k === 'thickL' ? (st[k] || 0) : (st[k] !== undefined ? st[k] : +inp.value);
  inp.value = String(val);
  const bMin = wrap.querySelector('.rng-bound[data-end="min"]');
  const bMax = wrap.querySelector('.rng-bound[data-end="max"]');
  const vEl = wrap.querySelector('.rng-val');
  if (bMin) bMin.textContent = rngFmt(mn);
  if (bMax) bMax.textContent = rngFmt(mx);
  if (vEl) vEl.textContent = rngFmt(val);
}
function rngSyncAll(){ for (const k of Object.keys(RNG_DEF)) rngSync(k); }
const PAPER_COLORS = [['parchment', '#F3E8CE', 'Paper texture'], ['beige', '#F0E8D8', 'Beige'], ['white', '#FFFFFF', 'White']];
$('#paperColSeg').innerHTML = `<div class="texpop" id="texPop">` +
  `<button class="tb swatch" id="mainPaperSwatch" data-v="parchment" style="--c:#F3E8CE" aria-label="Paper texture" title="Paper texture (hover to choose)"><i style="background:#F3E8CE var(--paper);background-size:160px"></i></button>` +
  `<div class="texmenu" id="texMenu" role="group" aria-label="Paper textures">` +
    PAPER_TEXTURES.map(([tk, tc, tn]) => `<button type="button" class="tb texopt" data-tex="${tk}" title="${tn}"><i class="texsw" data-texsw="${tk}" style="background:${tc}"></i><span>${tn}</span></button>`).join('') +
  `</div></div>` +
  PAPER_COLORS.slice(1).map(([k, c, n]) => `<button class="tb swatch" data-v="${k}" style="--c:${c}" aria-label="${n}" title="${n}"><i></i></button>`).join('') +
  `<label class="tb swatch pick" id="paperPickL" title="Any colour" aria-label="Any colour"><i></i><input type="color" id="paperPick" value="#e8e0d0"></label>`;
function loadTexSwatches(){
  document.querySelectorAll('#texMenu [data-texsw]').forEach(el => {
    if (!el.dataset.ready) { el.dataset.ready = '1'; el.style.backgroundImage = makePaperUrl(el.dataset.texsw); el.style.backgroundSize = '120px'; }
  });
}
$('#texPop').addEventListener('pointerenter', loadTexSwatches);
document.addEventListener('pointerdown', e => { if (!e.target.closest('#texPop')) $('#texPop').classList.remove('open'); });
$('#paperColSeg').addEventListener('click', e => {
  const tb = e.target.closest('[data-tex]');
  if (tb) { e.stopPropagation(); st.paperCol = 'parchment'; st.paperTex = tb.dataset.tex; $('#texPop').classList.remove('open'); save(); syncUI(); return; }
  const b = e.target.closest('button[data-v]'); if (!b) return;
  if (b.id === 'mainPaperSwatch' && !canHover()) {
    loadTexSwatches();
    $('#texPop').classList.toggle('open');
  } else {
    $('#texPop').classList.remove('open');
  }
  st.paperCol = b.dataset.v; save(); syncUI();
});
$('#paperPick').addEventListener('input', e => { st.paperCol = e.target.value; save(); syncUI(); });
function applyPaper(){
  const texKey = PAPER_TEXTURES.some(t => t[0] === st.paperTex) ? st.paperTex : 'vellum-cream';
  const texEntry = PAPER_TEXTURES.find(t => t[0] === texKey) || PAPER_TEXTURES[0];
  const url = makePaperUrl(texKey);
  document.documentElement.style.setProperty('--paper', url);
  const named = PAPER_COLORS.find(c => c[0] === st.paperCol);
  const col = st.paperCol === 'parchment' ? texEntry[1] : named ? named[1] : (/^#[0-9a-f]{6}$/i.test(st.paperCol) ? st.paperCol : '#F3E8CE');
  document.documentElement.style.setProperty('--pagebg', col);
  document.documentElement.classList.toggle('flatpaper', st.paperCol !== 'parchment');
  const ms = $('#mainPaperSwatch');
  if (ms) { ms.title = `Paper: ${texEntry[2]}`; const mi = ms.querySelector('i'); if (mi) mi.style.backgroundColor = texEntry[1]; }
  $('#paperColSeg').querySelectorAll('button[data-v]').forEach(b => b.setAttribute('aria-pressed', String(b.dataset.v === st.paperCol)));
  $('#paperColSeg').querySelectorAll('button[data-tex]').forEach(b => b.setAttribute('aria-pressed', String(st.paperCol === 'parchment' && b.dataset.tex === texKey)));
  const custom = !named;
  $('#paperPickL').setAttribute('aria-pressed', String(custom));
  if (custom) { $('#paperPickL').style.setProperty('--c', col); $('#paperPick').value = col; }
}
const VIEW_NAMES = {score: 'Score', parts: 'Parts', choir: 'Choirbook'};
/* Engraving → Clefs: Modern or Original. Either one first gives every voice its file's own clef back (the clef chosen by hand
   is forgotten); a clef changed by hand afterwards leaves neither button lit */
function clefsTouched(){
  if (!piece) return false;
  const cfg = staffCfg();
  if (cfg && cfg.clefs && Object.keys(cfg.clefs).length) return true;
  return piece.voices.some((v, i) => !(v.subOf >= 0) && !!(vis(i).clef && CLEFS[vis(i).clef]));
}
function clefsRestore(){
  if (!piece) return;
  const cfg = staffCfg(); if (cfg && cfg.clefs) cfg.clefs = {};
  /* only a voice whose clef was chosen by hand is written back to its own clef (the music of the others stays untouched) */
  const back = piece.voices.filter((v, i) => !(v.subOf >= 0) && vis(i).clef && v.oclef && KERN_CLEF[v.oclef] && v.kclef !== v.oclef && writable(v));
  piece.voices.forEach((v, i) => { if (!(v.subOf >= 0)) vis(i).clef = null; });
  if (back.length) commit(() => { for (const v of back) {
    v.kclef = v.oclef;
    for (const m of v.clefs) if (KERN_CLEF[m.c]) m.c = v.oclef;
    if (!v.clefs.length || !eq(v.clefs[0].t, 0)) v.clefs.unshift({t: 0, c: v.oclef, ei: 0});
  } });
}
function clefSegSync(){
  const seg = $('#clefSeg'); if (!seg) return;
  const touched = clefsTouched();
  seg.querySelectorAll('button').forEach(b => b.setAttribute('aria-pressed', String(!touched && b.dataset.v === (st.clefMode === 'modern' ? 'modern' : 'orig'))));
  seg.title = touched ? 'A clef was changed by hand: Modern or Original sets all of them again' : '';
}
function clefSegInit(){
  const seg = $('#clefSeg'); if (!seg) return;
  if (IS_CAT) { seg.hidden = true; if (seg.previousElementSibling) seg.previousElementSibling.hidden = true; return; }
  seg.addEventListener('click', e => {
    const b = e.target.closest('button'); if (!b) return;
    st.clefMode = b.dataset.v === 'modern' ? 'modern' : 'orig';
    clefsRestore(); save(); syncUI(); render();
  });
}
function segInit(id, key, after){
  $(id).addEventListener('click', e => {
    const b = e.target.closest('button'); if (!b) return;
    st[key] = b.dataset.v; save(); syncUI(); render(); if (after) after();
  });
}
function syncUI(){
  try { sendList(); } catch (e) {}
  try { renderSections(); } catch (e) {}
  if (st.webWas) { st.webWas = false; if (st.paper === 'A4') st.paper = 'web'; save(); }   /* the old Web-to-A4 stand-in */
  const segs = {'#viewList': 'view', '#headSeg': 'heads', '#stemSeg': 'stems', '#accSeg': 'accStyle', '#barSeg': 'bars', '#orientSeg': 'orient', '#flowSeg': 'flow', '#staffSeg': 'staff', '#noteColSeg': 'noteCol', '#dashSeg': 'dashes', '#edSeg': 'ed', '#linesSeg': 'lines', '#darkSeg': 'dark', '#ligSeg': 'lig', '#hideEmptySeg': 'hideEmpty', '#tiesSeg': 'ties', '#restTimeSeg': 'restTime', '#scrollSeg': 'webScroll', '#eqSeg': 'eq', '#evenSeg': 'even', '#measSeg': 'measAcross', '#bposSeg': 'bpos', '#chAlignSeg': 'chAlign', '#chStyleSeg': 'chStyle', '#sysFontSeg': 'sysFont'};
  $('#bnumSel').value = st.bnum || 'off'; $('#bunitSel').value = st.bunit || 'bar';
  $('#lyrFontSel').value = st.lyrFont || 'fell';
  for (const sel of ['#lyrFontSel', ...TEXT_FONTS.map(x => x[1])]) { const o = $(sel).selectedOptions[0]; $(sel).style.fontFamily = o ? o.dataset.font : ''; }
  for (const [k, sel, v, def] of TEXT_FONTS) { $(sel).value = st[k] || def; document.documentElement.style.setProperty(v, fontCss(st[k], def)); }
  document.documentElement.classList.toggle('sysfont', st.sysFont === 'on');
  if ($('#idleSec') && document.activeElement !== $('#idleSec')) $('#idleSec').value = String(st.idleSec);
  clefSegSync();
  document.querySelectorAll('.txtpt').forEach(el => { if (document.activeElement !== el) el.value = String(+(+st[el.dataset.k]).toFixed(2)); });
  if ($('#lyrPt') && document.activeElement !== $('#lyrPt')) $('#lyrPt').value = String(+(+st.lyrPt || 8.5).toFixed(2));
  if ($('#linesNum') && document.activeElement !== $('#linesNum')) $('#linesNum').value = String(staffLinesN());
  document.querySelectorAll('.bnx').forEach(el => { el.hidden = !st.bnum || st.bnum === 'off'; });
  for (const [id, k] of Object.entries(segs)) $(id).querySelectorAll('button').forEach(b => b.setAttribute('aria-pressed', String(b.dataset.v === st[k])));
  $('#paperSeg').querySelectorAll('button').forEach(b => b.setAttribute('aria-pressed', String(b.dataset.v === st.paper)));
  /* orientation belongs to Page view (and the PDF); Web view has none, so it is not offered there */
  { const web = st.paper === 'web'; document.querySelectorAll('#popPage .pageonly').forEach(e => { e.hidden = web; }); }
  const sLocked = st.sizeLock !== 'off', cLocked = st.colLock !== 'off';
  if (sLocked) st.noteSize = st.size;
  const slBtn = $('#sizeLock'), clBtn = $('#colLock');
  if (slBtn) { slBtn.setAttribute('aria-pressed', String(sLocked)); slBtn.innerHTML = sLocked ? LOCK_ON_SVG : LOCK_OFF_SVG; slBtn.title = sLocked ? 'Locked to staff size — click to adjust independently' : 'Unlocked — click to lock note size to staff size'; }
  if (clBtn) { clBtn.setAttribute('aria-pressed', String(cLocked)); clBtn.innerHTML = cLocked ? LOCK_ON_SVG : LOCK_OFF_SVG; clBtn.title = cLocked ? 'Locked to staff colour — click to adjust independently' : 'Unlocked — click to lock note colour to staff colour'; }
  rngSyncAll();
  blackSync();
  Organ.sync();
  if ($('#audition')) $('#audition').checked = !!st.audition;
  const staffHex = colorOf(st.staff, '#2A2218');
  document.documentElement.style.setProperty('--staff', staffHex);
  const staffCustom = !STAFF_COLORS.some(c => c[0] === st.staff) && /^#[0-9a-f]{6}$/i.test(st.staff || '');
  $('#staffPickL').setAttribute('aria-pressed', String(staffCustom));
  if (staffCustom) { $('#staffPickL').style.setProperty('--c', staffHex); $('#staffPick').value = staffHex; }
  const noteHex = colorOf(st.noteCol, '#2A2218');
  if (st.noteCol && st.noteCol !== 'black') document.documentElement.style.setProperty('--note-ink', noteHex);
  else document.documentElement.style.removeProperty('--note-ink');
  const noteCustom = !STAFF_COLORS.some(c => c[0] === st.noteCol) && /^#[0-9a-f]{6}$/i.test(st.noteCol || '');
  $('#noteColPickL').setAttribute('aria-pressed', String(noteCustom));
  if (noteCustom) { $('#noteColPickL').style.setProperty('--c', noteHex); $('#noteColPick').value = noteHex; }
  document.documentElement.style.setProperty('--lyr-font', lyrFontCss());
  applyPaper(); if (typeof incSync === 'function') incSync(); if (typeof ambSync === 'function') ambSync();
  const horiz = isHoriz();
  viewerEl.classList.toggle('horiz', horiz); $('.viewwrap').classList.toggle('horiz', horiz);
  /* verses */
  const nv = piece ? Math.max(1, ...piece.voices.map(v => v.verses)) : 1;
  $('#verseLab').hidden = $('#verseSeg').hidden = nv < 2;
  $('#verseSeg').innerHTML = Array.from({length: nv}, (_, i) => `<button class="tb" data-v="${i}" aria-pressed="${i === st.verse}">${i + 1}</button>`).join('');
  /* voice table */
  if (piece) {
    if (H.voicePanel) H.voicePanel(); else {
    const row = (v) => {
      const s = vis(v.idx);
      const cb = (k, label) => `<td><input type="checkbox" data-i="${v.idx}" data-k="${k}" aria-label="${esc(v.name)}: ${label}"${s[k] ? ' checked' : ''}${(k === 'notes' || k === 'lyr') && !s.on ? ' disabled' : ''}></td>`;
      return `<tr data-i="${v.idx}"><td><span class="drag" data-i="${v.idx}" title="Drag to change the order" aria-hidden="true">⠿</span></td>` +
        `<td><input class="vname" data-i="${v.idx}" value="${esc(v.name)}" aria-label="Name of the voice" title="Click to rename"><input class="vabbr" data-i="${v.idx}" value="${esc(v.abbr || '')}" placeholder="${esc(autoAbbr(v.name))}" aria-label="Short name of ${esc(v.name)}" title="Short name, before the staves after the first system (empty: made from the name)"></td>${cb('on', 'shown')}${cb('notes', 'notes')}${cb('lyr', 'lyrics')}${playCell(v.idx, v.name)}` +
        `<td><button class="vbtn vdel" data-op="del" data-i="${v.idx}" aria-label="Remove ${esc(v.name)}" title="Remove this voice">×</button></td></tr>`;
    };
    const mainVoices = piece.voices.filter((v, i) => { v.idx = i; return !(v.subOf >= 0); });
    const visMain = mainVoices.filter(v => vis(v.idx).on);
    const grpN = mainVoices.length >= 2 ? staffGroups(visMain).length : 0;
    const isComb = mainVoices.length >= 2 && !!staffCfg() && grpN < visMain.length;
    const combBtn = mainVoices.length >= 2 ? ` <button data-op="combine" class="vcomb" title="Combine multiple voices onto shared staves (short score)">${isComb ? `Staves (${grpN})` : 'Combine on staves…'}</button>` : '';
    $('#voiceTable').innerHTML = `<thead><tr><th></th><th></th><th>Shown</th><th>Notes</th><th>Lyrics</th><th>Playback</th><th></th></tr></thead><tbody>` + mainVoices.map(v => row(v)).join('') +
      `</tbody><tfoot><tr><td colspan="7"><div class="vfoot"><button data-op="add">+ New voice</button>${combBtn}</div></td></tr></tfoot>`;
    if (!$('#staffCombine').hidden && typeof renderStaffCombine === 'function') { if (piece.voices.length < 2) openStaffCombine(false); else renderStaffCombine(); }
    }
    if (document.activeElement !== $('#metaTitle')) $('#metaTitle').value = (piece.meta.OTL || piece.title || '').replace(/\s*\.\.\.\s*/g, ' … ');
    if (document.activeElement !== $('#metaComp')) $('#metaComp').value = piece.meta.COM || piece.meta.COA || '';
    { const cr = ensureExt(piece).credits;
      /* Editor (Samuel 2026-12-05): a CMME file has one name, its Editor, and so has the score here: the name the score came with
         cannot be removed or replaced; others can only add theirs after it ("Clemens Goldberg + …", kept as the list XMB) */
      if (!ED_AT_OPEN.has(pieceKey)) ED_AT_OPEN.set(pieceKey, edName(piece.meta));
      const en = edName(piece.meta), locked = !!en && ED_AT_OPEN.get(pieceKey) === en;
      if ($('#metaEditor')) { const t = $('#metaEditor'), lk = $('#metaEdLock');
        if (lk) { lk.hidden = !locked; lk.textContent = locked ? en + ' +' : ''; lk.title = locked ? 'The edition of ' + en + ': the name stays. Add your name after it' : ''; }
        if (document.activeElement !== t) t.value = locked ? credMods(piece.meta).join('; ') : en || cr.editor || '';
        t.placeholder = locked ? 'Add your name' : 'Editor name'; }
      if ($('#metaSource') && document.activeElement !== $('#metaSource')) $('#metaSource').value = cr.source || piece.meta.SMS || '';
      if ($('#metaLicence') && document.activeElement !== $('#metaLicence')) $('#metaLicence').value = cr.licence || piece.meta.YEC || '';
      if ($('#metaNotes') && document.activeElement !== $('#metaNotes')) $('#metaNotes').value = cr.publicNotes || cr.notes || piece.meta.ONB || '';
    }
    if (typeof syncAdv === 'function') syncAdv();
  }
  document.querySelectorAll('#library .pc').forEach(b => b.setAttribute('aria-current', String(b.dataset.p === pieceKey)));
  mixBuild();
}
/* ---------------- Mixer ---------------- */
/* Sound > Mixer (Samuel 2026-11-14): every voice of the piece with its own sound and volume. A voice follows the Sound chosen for
   all until it is given one of its own; kept per piece with the voice's other switches (st.vis), so they follow the voice when
   voices are added, removed or moved. */
const mixGain = o => Math.pow(Math.max(0, Math.min(100, o.gain ?? 100)) / 100, 1.6);
const mixReg = o => o.reg && Organ.soundName(o.reg) ? o.reg : null;
let mixSig = '';
function mixOpts(){
  return Organ.soundGroups().map(([g, items]) => `<optgroup label="${esc(g)}">` + items.map(([k, n]) => `<option value="${esc(k)}">${esc(n)}</option>`).join('') + '</optgroup>').join('');
}
function mixBuild(){
  const box = $('#mixList'); if (!box) return;
  const vs = piece ? piece.voices : [];
  const sig = pieceKey + '|' + vs.map(v => v.name).join('|');
  if (sig !== mixSig) {
    mixSig = sig;
    const opts = mixOpts();
    box.innerHTML = vs.map((v, i) => { const name = v.name || 'Voice ' + (i + 1);
      return `<div class="mxr" data-i="${i}"><span class="mxn" title="${esc(name)}">${esc(name)}</span>` +
        `<button type="button" class="ptri mxp" data-i="${i}"></button>` +
        `<select class="mxs" data-i="${i}" aria-label="${esc(name)}: sound"><option value="">General</option>${opts}</select>` +
        `<input type="range" class="mxv" data-i="${i}" min="0" max="100" step="1" aria-label="${esc(name)}: volume"></div>`; }).join('');
  }
  mixSync();
}
function mixSync(){
  const box = $('#mixList'); if (!box || !piece) return;
  const all = Organ.soundName(st.reg);
  box.querySelectorAll('.mxr').forEach(r => {
    const i = +r.dataset.i; if (!piece.voices[i]) return;
    const o = vis(i), t = playState(o), name = piece.voices[i].name || 'Voice ' + (i + 1);
    const sel = r.querySelector('.mxs'), first = sel.options[0];
    first.textContent = 'General: ' + all;
    if (document.activeElement !== sel) sel.value = mixReg(o) || '';
    sel.classList.toggle('own', !!mixReg(o));
    const rg = r.querySelector('.mxv'); if (document.activeElement !== rg) rg.value = o.gain ?? 100;
    const b = r.querySelector('.mxp');
    if (b.dataset.s !== t) { b.dataset.s = t; b.innerHTML = PLAY_ICON[t]; }
    b.title = PLAY_TIP[t]; b.setAttribute('aria-label', `${name}: playback. ${PLAY_TIP[t]}`);
    r.classList.toggle('quiet', t !== 'on');
  });
}
{
  const box = $('#mixList');
  box.addEventListener('change', e => {
    const sel = e.target.closest('.mxs'); if (!sel || !piece) return;
    const i = +sel.dataset.i, o = vis(i);
    if (sel.value) o.reg = sel.value; else delete o.reg;
    save(); mixSync();
    if (play) { restartPlay(); return; }
    const r = mixReg(o) || st.reg;
    if (Organ.isSampled(r)) Organ.Sampler.prepare(r).then(ok => { if (ok && !play) Organ.testTone(r, mixGain(o)); });
    else Organ.testTone(r, mixGain(o));
  });
  box.addEventListener('input', e => {
    const rg = e.target.closest('.mxv'); if (!rg || !piece) return;
    const i = +rg.dataset.i, o = vis(i);
    o.gain = +rg.value; save();
    Organ.setChannelGain(i, mixGain(o));
  });
  box.addEventListener('change', e => {
    const rg = e.target.closest('.mxv'); if (!rg || !piece || play) return;
    const o = vis(+rg.dataset.i); Organ.testTone(mixReg(o) || st.reg, mixGain(o));
  });
  box.addEventListener('click', e => {
    const b = e.target.closest('.mxp'); if (!b || !piece) return;
    e.stopPropagation();
    const o = vis(+b.dataset.i), t = playState(o);
    o.play = t === 'on' ? 'mute' : t === 'mute' ? false : true;
    save(); syncUI(); render(); if (play) restartPlay();
  });
}
/* ---------------- Presets ---------------- */
function presetList(){
  const S = presetStore();
  const cur = !S.active ? `<div class="prow pcur"><span class="pchk"></span><span class="pname pcurl">Current settings</span></div>` : '';
  $('#presetList').innerHTML = cur + presetAll().map(p => `<div class="prow"><label class="pchk" title="Open all scores with this preset"><input type="checkbox" data-p="${esc(p.name)}"${p.name === S.active ? ' checked' : ''}><span class="plab">Open all scores with it</span></label><button class="tb pname" data-p="${esc(p.name)}" title="Use this preset now">${esc(p.name)}</button>${p.fixed ? '' : `<button class="vbtn pdel" data-d="${esc(p.name)}" aria-label="Delete ${esc(p.name)}" title="Delete this preset">×</button>`}</div>`).join('');
}
$('#presetList').addEventListener('click', e => {
  const d = e.target.closest('[data-d]'), n = e.target.closest('.pname'), c = e.target.closest('input[type=checkbox]');
  if (d) { const S = presetStore(); S.custom = S.custom.filter(q => q.name !== d.dataset.d); if (S.active === d.dataset.d) S.active = ''; presetPut(S); presetList(); }
  else if (n) { const p = presetAll().find(q => q.name === n.dataset.p); if (p) { presetApply(p); save(); syncUI(); render(); } }
  else if (c) { e.preventDefault(); const S = presetStore(); S.active = c.dataset.p; presetPut(S); presetList(); const p = presetAll().find(q => q.name === c.dataset.p); if (p) { presetApply(p); save(); syncUI(); render(); } }
});
$('#presetAdd').addEventListener('click', () => {
  const taken = new Set(presetAll().map(q => q.name)); let n = 3; while (taken.has('Preset ' + n)) n++;
  $('#presetName').value = 'Preset ' + n; $('#presetForm').hidden = false; $('#presetName').focus(); $('#presetName').select();
});
function presetSaveNow(){
  const name = $('#presetName').value.trim(); if (!name) return;
  const S = presetStore(), s = {}; for (const k of PRESET_KEYS) s[k] = st[k];
  if (BUILTIN.some(b => b.name === name) || name === 'Current settings') { toast('That name is taken'); return; }
  S.custom = S.custom.filter(q => q.name !== name); S.custom.push({name, s}); presetPut(S);
  $('#presetName').value = ''; $('#presetForm').hidden = true; presetList(); toast('Preset saved');
}
$('#presetOk').addEventListener('click', presetSaveNow);
$('#presetName').addEventListener('keydown', e => { e.stopPropagation(); if (e.key === 'Enter') presetSaveNow(); });
presetList();
segInit('#eqSeg', 'eq'); segInit('#viewList', 'view'); $('#notaSeg').addEventListener('click', e => {
  const b = e.target.closest('button'); if (!b) return;
  if (!st.black || typeof st.black !== 'object') st.black = {};
  if (b.dataset.v === 'fake') { if (st.nota !== 'fake') st.heads = 'modern'; st.nota = 'fake'; }   /* Modern notation starts with modern note heads (Old can still be chosen after) */
  else { st.nota = 'real'; if (pieceKey) { if (b.dataset.v === 'black') st.black[pieceKey] = 1; else delete st.black[pieceKey]; } }
  save(); syncUI(); render();
}); segInit('#headSeg', 'heads', () => { if (st.rests !== 'auto') { st.rests = 'auto'; save(); syncUI(); render(); } }); segInit('#stemSeg', 'stems'); clefSegInit(); segInit('#barSeg', 'bars'); segInit('#bposSeg', 'bpos'); segInit('#chAlignSeg', 'chAlign'); segInit('#chStyleSeg', 'chStyle');
[['#bnumSel', 'bnum'], ['#bunitSel', 'bunit'], ['#lyrFontSel', 'lyrFont'], ...TEXT_FONTS.map(([k, sel]) => [sel, k])].forEach(([id, k]) => $(id).addEventListener('change', e => { st[k] = e.target.value; save(); syncUI(); render(); }));
segInit('#sysFontSeg', 'sysFont');
/* View → Show unprintable (Samuel 2026-12-05): the marks that are on screen only (the red ×ratio over a mensuration sign with a
   custom speed) can be hidden, so the screen shows the page as it prints */
function unprintApply(){ const on = st.unprint !== 'off'; document.documentElement.classList.toggle('no-unprint', !on);
  document.querySelectorAll('#unprintSeg button').forEach(b => b.setAttribute('aria-pressed', String(b.dataset.v === (on ? 'on' : 'off')))); }
if ($('#unprintSeg')) $('#unprintSeg').addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; st.unprint = b.dataset.v; save(); unprintApply(); });
unprintApply();
$('#idleSec').addEventListener('change', e => { const v = Math.round(+e.target.value); st.idleSec = isFinite(v) && v >= 0 ? Math.min(600, v) : (TOUCH_DEV ? 0 : 3); st.idleOwn = 1; save(); syncUI(); document.dispatchEvent(new Event('idlesec')); });
/* Size: A3, A4, A5 (pages) or Web (the music fills the window); the last paper size is kept for the PDF */
$('#paperSeg').addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; if (b.dataset.v === 'web') { if (st.paper !== 'web') st.printPaper = st.paper; st.paper = 'web'; } else { st.printPaper = st.paper = b.dataset.v; } save(); syncUI(); render(); });
/* Engraving and View: each heading folds its section away (Samuel 2026-11-24; View's Interface 2026-12-05); which ones are open is remembered */
for (const [popId, okey, first] of [['#popLook', 'lookOpen', {Notation: true}], ['#popView', 'viewOpen', {'Critical apparatus': true}]]) {
  const box = $(popId + ' .staffset'); if (!box) continue; let sec = null;
  if (!st[okey] || typeof st[okey] !== 'object') st[okey] = first;
  const OPEN = st[okey];
  if (okey === 'lookOpen' && OPEN.Plainchant === undefined) OPEN.Plainchant = true;   /* a new section starts open, so it is found */
  for (const el of [...box.children]) {
    if (el.classList.contains('secline')) { sec = null; continue; }
    if (el.classList.contains('subhead')) {
      const name = el.textContent.trim(); sec = name;
      const b = document.createElement('button'); b.type = 'button'; b.className = 'subhead sectog'; b.dataset.sec = name;
      b.innerHTML = '<svg class="chev" viewBox="0 0 12 12" aria-hidden="true"><path d="M2 4.2 6 8.4 10 4.2 8.9 3.1 6 6.1 3.1 3.1Z"/></svg><span></span>';
      b.lastChild.textContent = name; el.replaceWith(b); continue;
    }
    if (sec) el.dataset.sec = sec;
  }
  const show = () => box.querySelectorAll('.sectog').forEach(b => {
    const on = !!OPEN[b.dataset.sec]; b.setAttribute('aria-expanded', String(on));
    box.querySelectorAll(`[data-sec="${CSS.escape(b.dataset.sec)}"]:not(.sectog)`).forEach(e => e.classList.toggle('sec-shut', !on));
  });
  box.addEventListener('click', e => { const b = e.target.closest('.sectog'); if (!b) return; OPEN[b.dataset.sec] = !OPEN[b.dataset.sec]; save(); show(); });
  show();
}
/* View offers Format, Size and Orientation too (Samuel 2026-11-24): copies of the Layout rows, kept in step with them; a click on a copy
   is a click on the original, so both places are two ways to change the same setting */
{
  const host = $('#viewMirror');
  ['viewList', 'paperSeg', 'orientSeg'].forEach(id => {
    const seg = $('#' + id), lab = seg.previousElementSibling;
    const l2 = lab.cloneNode(true), s2 = seg.cloneNode(true);
    l2.removeAttribute('id'); s2.id = id + 'V'; host.append(l2, s2);
    const copy = () => {
      s2.innerHTML = seg.innerHTML;
      for (const [a, b] of [[lab, l2], [seg, s2]]) { b.hidden = a.hidden; b.className = a.className; }
    };
    copy();
    const mo = new MutationObserver(copy);
    mo.observe(seg, {subtree: true, childList: true, attributes: true, characterData: true});
    mo.observe(lab, {attributes: true});
    s2.addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; const o = seg.querySelector(`button[data-v="${CSS.escape(b.dataset.v)}"]`); if (o) o.click(); });
  });
}
segInit('#evenSeg', 'even'); segInit('#hideEmptySeg', 'hideEmpty'); segInit('#tiesSeg', 'ties'); segInit('#restTimeSeg', 'restTime');
/* Rests: Modern or Old; until one is chosen they follow the note heads (Modern heads, modern rests) */
segInit('#restSeg', 'rests');
$('#stavesMore').addEventListener('click', e => { const set = $('#stavesMoreSet'), b = e.currentTarget; set.hidden = !set.hidden; b.setAttribute('aria-expanded', String(!set.hidden)); });
 segInit('#measSeg', 'measAcross'); segInit('#orientSeg', 'orient'); segInit('#flowSeg', 'flow', () => { viewerEl.scrollLeft = 0; syncNav(); });
$('#staffSeg').addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; st.staff = b.dataset.v; if (st.colLock !== 'off') st.noteCol = st.staff; save(); syncUI(); render(); });
$('#staffPick').addEventListener('input', e => { st.staff = e.target.value; if (st.colLock !== 'off') st.noteCol = st.staff; save(); syncUI(); });
$('#noteColSeg').addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; st.noteCol = b.dataset.v; if (st.colLock !== 'off') st.staff = st.noteCol; save(); syncUI(); render(); });
$('#noteColPick').addEventListener('input', e => { st.noteCol = e.target.value; if (st.colLock !== 'off') st.staff = st.noteCol; save(); syncUI(); });
$('#sizeLock').addEventListener('click', () => { st.sizeLock = st.sizeLock === 'off' ? 'on' : 'off'; if (st.sizeLock === 'on') st.noteSize = st.size; save(); syncUI(); render(); });
$('#colLock').addEventListener('click', () => { st.colLock = st.colLock === 'off' ? 'on' : 'off'; if (st.colLock === 'on') st.noteCol = st.staff; save(); syncUI(); render(); });
segInit('#dashSeg', 'dashes'); segInit('#linesSeg', 'lines');
$('#linesNum').addEventListener('input', e => { const n = parseInt(e.target.value, 10); if (isFinite(n) && n >= 1 && n <= 15) { st.lines = String(n); save(); syncUI(); later(); } });
$('#linesNum').addEventListener('change', e => { const n = Math.max(1, Math.min(15, parseInt(e.target.value, 10) || 5)); st.lines = String(n); e.target.value = String(n); save(); syncUI(); render(); });
$('#linesNum').addEventListener('keydown', e => { e.stopPropagation(); });
segInit('#darkSeg', 'dark', () => { if (H.dark) H.dark(); });
/* View → Interface → Background colour (Samuel 2026-12-05): the beige of the page round the music and of the menus, panels and
   buttons, as round swatches like Paper colour, with a picker for any colour. The red stays the red (no accent colour of one's own) */
const UI_BGS = [['', '#FBF7EF', 'Beige (the usual)'], ['#FFFFFF', '#FFFFFF', 'White'], ['#EEEEEA', '#EEEEEA', 'Grey'], ['#E9EEF2', '#E9EEF2', 'Blue-grey']];
const hexOk = c => /^#[0-9a-f]{6}$/i.test(c || '');
const rgbOf = c => { const n = parseInt(c.slice(1), 16); return [n >> 16, (n >> 8) & 255, n & 255]; };
const lumOf = c => { const [r, g, b] = rgbOf(c); return (.2126 * r + .7152 * g + .0722 * b) / 255; };
const mixHex = (a, b, f) => { const A = rgbOf(a), B = rgbOf(b); return '#' + A.map((x, i) => Math.round(x * (1 - f) + B[i] * f).toString(16).padStart(2, '0')).join(''); };
function uiSwatches(id, list, key){
  const seg = $('#' + id); if (!seg) return;
  seg.innerHTML = list.map(([v, c, n]) => `<button class="tb swatch" data-v="${v}" style="--c:${c}" aria-label="${n}" title="${n}"><i></i></button>`).join('') +
    `<label class="tb swatch pick" title="Any colour" aria-label="Any colour"><i></i><input type="color" aria-label="Background colour of your own" value="${list[0][1]}"></label>`;
  seg.addEventListener('click', e => { const b = e.target.closest('button[data-v]'); if (!b) return; st[key] = b.dataset.v; save(); uiColApply(); });
  const pk = seg.querySelector('input[type=color]');
  pk.addEventListener('input', () => { st[key] = pk.value; uiColApply(); });
  pk.addEventListener('change', () => { st[key] = pk.value; save(); uiColApply(); });
}
function uiColApply(){
  const root = document.documentElement, rs = root.style;
  /* the background: the page round the music, and a shade darker for buttons, panels and lines; dark mode keeps its own */
  const bg = hexOk(st.uiBg) && !root.classList.contains('dark') ? st.uiBg : '';
  const BGV = ['--ground', '--surface', '--line', '--text', '--muted'];
  if (!bg) BGV.forEach(k => rs.removeProperty(k));
  else {
    const dark = lumOf(bg) < .45, ink = dark ? '#F2EBDD' : '#2A2218';
    rs.setProperty('--ground', bg); rs.setProperty('--surface', mixHex(bg, ink, .045)); rs.setProperty('--line', mixHex(bg, ink, .2));
    rs.setProperty('--text', ink); rs.setProperty('--muted', mixHex(bg, ink, .58));
  }
  for (const [id, list, v] of [['uiBgSeg', UI_BGS, hexOk(st.uiBg) ? st.uiBg : '']]) {
    const seg = $('#' + id); if (!seg) continue;
    const named = list.some(x => x[0].toLowerCase() === v.toLowerCase());
    seg.querySelectorAll('button[data-v]').forEach(b => b.setAttribute('aria-pressed', String(b.dataset.v.toLowerCase() === v.toLowerCase())));
    const pl = seg.querySelector('.pick'), pk = pl.querySelector('input');
    pl.setAttribute('aria-pressed', String(!named));
    if (!named) { pl.style.setProperty('--c', v); if (document.activeElement !== pk) pk.value = v; }
  }
}
uiSwatches('uiBgSeg', UI_BGS, 'uiBg');
uiColApply();
{ let wasDark = document.documentElement.classList.contains('dark');   /* dark mode keeps its own background: follow it when it changes */
  new MutationObserver(() => { const d = document.documentElement.classList.contains('dark'); if (d !== wasDark) { wasDark = d; uiColApply(); } }).observe(document.documentElement, {attributes: true, attributeFilter: ['class']}); }
segInit('#edSeg', 'ed'); segInit('#accSeg', 'accStyle');
 segInit('#ligSeg', 'lig'); segInit('#scrollSeg', 'webScroll', () => { viewerEl.scrollLeft = 0; });
$('#verseSeg').addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; st.verse = +b.dataset.v; save(); syncUI(); render(); });
let rq = 0;
const later = () => { cancelAnimationFrame(rq); rq = requestAnimationFrame(render); };
$('#size').addEventListener('input', e => { st.size = +e.target.value; if (st.sizeLock !== 'off') { st.noteSize = st.size; rngSync('noteSize'); } rngSync('size'); save(); later(); });
$('#noteSize').addEventListener('input', e => { st.noteSize = +e.target.value; if (st.sizeLock !== 'off') { st.size = st.noteSize; rngSync('size'); } rngSync('noteSize'); save(); later(); });
for (const k of ['hs', 'vs', 'ss']) $('#' + k).addEventListener('input', e => { st[k] = +e.target.value; rngSync(k); save(); later(); });
$('#lyrPt').addEventListener('input', e => { const v = parseFloat(e.target.value); if (isFinite(v) && v >= 3 && v <= 48) { st.lyrPt = v; save(); later(); } });
$('#lyrPt').addEventListener('change', e => { const v = Math.max(4, Math.min(36, parseFloat(e.target.value) || 8.5)); st.lyrPt = v; e.target.value = String(+v.toFixed(2)); save(); render(); });
$('#lyrPt').addEventListener('keydown', e => { e.stopPropagation(); });
document.querySelectorAll('.txtpt').forEach(el => {
  const k = el.dataset.k, def = TEXT_PT.find(x => x[0] === k)[1];
  el.addEventListener('input', () => { const v = parseFloat(el.value); if (isFinite(v) && v >= 4 && v <= 48) { st[k] = v; save(); later(); } });
  el.addEventListener('change', () => { const v = Math.max(4, Math.min(48, parseFloat(el.value) || def)); st[k] = v; el.value = String(+v.toFixed(2)); save(); render(); });
  el.addEventListener('keydown', e => e.stopPropagation());
});
$('#thick').addEventListener('input', e => { st.thick = +e.target.value; rngSync('thick'); save(); applyThick(); });
$('#thickL').addEventListener('input', e => { st.thickL = +e.target.value; rngSync('thickL'); save(); applyThick(); });
document.addEventListener('pointerdown', e => {
  const w = e.target.closest('.rng-wrap');
  document.querySelectorAll('.rng-wrap.active').forEach(el => { if (el !== w) el.classList.remove('active'); });
  if (w) w.classList.add('active');
});
document.querySelectorAll('.rng-wrap .rng-bound').forEach(btn => {
  btn.addEventListener('click', e => {
    e.stopPropagation();
    const wrap = btn.closest('.rng-wrap'), k = wrap.dataset.for, end = btn.dataset.end;
    const inp = wrap.querySelector('input[type="range"]'), def = RNG_DEF[k];
    if (!inp || !def || btn.querySelector('input')) return;
    const ed = document.createElement('input');
    ed.type = 'number'; ed.step = 'any'; ed.className = 'rng-edit';
    ed.value = end === 'min' ? inp.min : inp.max;
    ed.setAttribute('aria-label', end === 'min' ? 'Minimum value' : 'Maximum value');
    btn.hidden = true;
    btn.parentNode.insertBefore(ed, btn);
    ed.focus(); ed.select();
    let done = false;
    const finish = commit => {
      if (done) return; done = true;
      const v = parseFloat(ed.value);
      ed.remove(); btn.hidden = false;
      if (!commit || !isFinite(v)) return;
      const curMin = +inp.min, curMax = +inp.max;
      let mn = end === 'min' ? v : curMin, mx = end === 'max' ? v : curMax;
      mn = Math.max(def[3], Math.min(def[4], mn));
      mx = Math.max(def[3], Math.min(def[4], mx));
      if (mx <= mn + 1e-6) return;
      if (!st.bounds || typeof st.bounds !== 'object') st.bounds = {};
      st.bounds[k] = [mn, mx];
      if ((k === 'size' || k === 'noteSize') && st.sizeLock !== 'off') st.bounds[k === 'size' ? 'noteSize' : 'size'] = [mn, mx];
      let changed = false;
      if (st[k] < mn) { st[k] = mn; changed = true; }
      else if (st[k] > mx) { st[k] = mx; changed = true; }
      if ((k === 'size' || k === 'noteSize') && st.sizeLock !== 'off') { st.size = st.noteSize = st[k]; rngSync('size'); rngSync('noteSize'); }
      else rngSync(k);
      save();
      if (changed) { if (k === 'thick' || k === 'thickL') applyThick(); else later(); }
    };
    ed.addEventListener('keydown', ev => { ev.stopPropagation(); if (ev.key === 'Enter') finish(true); else if (ev.key === 'Escape') finish(false); });
    ed.addEventListener('blur', () => finish(true));
  });
});
/* ---------------- Voices: name, clef, add, remove, open in CantusFirmus ---------------- */
/* the clefs, as CantusFirmus offers them (Samuel prefers its clef menu): short name and full name */
const CLEF_MENU = [['treble8', 'G2 8', 'G clef on line 2, octave lower (tenor)'], ['treble', 'G2', 'G clef on line 2'], ['g1', 'G1', 'G clef on line 1'],
  ['c1', 'C1', 'C clef on line 1'], ['c2', 'C2', 'C clef on line 2'], ['c3', 'C3', 'C clef on line 3'], ['c4', 'C4', 'C clef on line 4'], ['c5', 'C5', 'C clef on line 5'],
  ['f3', 'F3', 'F clef on line 3'], ['bass', 'F4', 'F clef on line 4'], ...(APP.noClef ? [['none', 'No clef', 'No clef: pitches are relative (search by intervals or contour)']] : [])];
const VCLEFS = [['', 'As written'], ...CLEF_MENU.map(c => [c[0], c[2]])];
const CLEF_KERN = {g1: 'G1', treble: 'G2', treble8: 'Gv2', bass: 'F4', f3: 'F3', c1: 'C1', c2: 'C2', c3: 'C3', c4: 'C4', c5: 'C5', none: 'none'};
/* a voice of rests as long as the piece, with the signs of the voice next to it */
function restVoice(name, clef, like){
  const v = {name, abbr: '', kclef: CLEF_KERN[clef], events: [], mets: [], keys: [], clefs: [{t: 0, c: CLEF_KERN[clef], ei: 0}], verses: 0, t: 0};
  const cuts = like ? [...new Set([0, ...like.mets.map(m => m.t), piece.end])].sort((a, b) => a - b) : [0, piece.end || 2];
  for (let k = 0; k + 1 < cuts.length; k++) {
    let r = rt(cuts[k + 1] - cuts[k]), t = cuts[k];
    const m = like && like.mets.find(x => eq(x.t, cuts[k]));
    if (m) v.mets.push(Object.assign({t, sign: m.sign, ei: v.events.length}, m.mod ? {mod: m.mod} : {}));
    while (r > EPS) { const d = r >= 2 - EPS ? 2 : r >= 1 - EPS ? 1 : r; v.events.push({d, kd: d, rest: true, t, syl: []}); t = rt(t + d); r = rt(r - d); }
  }
  if (!like || !like.mets.length) v.mets.push({t: 0, sign: 'C', ei: 0});
  if (like) for (const k of like.keys) if (eq(k.t, 0)) v.keys.push({t: 0, alts: Object.assign({}, k.alts), raw: k.raw, ei: 0});
  v.end = rt(v.events.reduce((a, e) => a + e.d, 0));
  return v;
}
/* the per-voice view switches follow their voice when voices are added or removed */
function shiftVis(at, by){
  const all = st.vis[pieceKey]; if (!all) return;
  const out = {};
  for (const [k, val] of Object.entries(all)) { const i = +k; if (by < 0 && i === at) continue; out[i >= at ? i + by : i] = val; }
  st.vis[pieceKey] = out; save();
}
const VOICE_OPS = {
  rename(i, name){ name = name.trim().slice(0, 40); if (piece.voices[i].name === name) return; commit(() => { piece.voices[i].name = name; }); },
  /* the short name: empty (or the same as the one made from the name) goes back to the automatic one */
  abbr(i, ab){ const v = piece.voices[i]; ab = String(ab || '').trim().slice(0, 12); if (ab === autoAbbr(v.name)) ab = ''; if ((v.abbr || '') === ab) { syncUI(); return; } commit(() => { v.abbr = ab; }); },
  clef(i, c){
    const v = piece.voices[i];
    if (v && v.sharedStaff && st.view === 'score') {
      const grp = staffGroups(visibleVoices()).find(g => g.voices.includes(v));
      if (grp && grp.voices.length > 1) {
        const cfg = ensureStaffCfg();
        if (c) cfg.clefs[grp.id] = c; else delete cfg.clefs[grp.id];
        save(); syncUI(); render(); return;
      }
    }
    const oldC = (vis(i).clef && CLEFS[vis(i).clef]) ? vis(i).clef : chooseClef(v, st.clefs);
    vis(i).clef = c || null; save();
    const newC = (c && CLEFS[c]) ? c : chooseClef(v, st.clefs);
    const dStep = (APP.noClef && (oldC === 'none' || newC === 'none') && oldC !== newC)
      ? ((CLEFS[newC] ? CLEFS[newC].bottom : 28) - (CLEFS[oldC] ? CLEFS[oldC].bottom : 28)) : 0;
    if (c && !writable(v)) { render(); return; }
    if (c) commit(() => {
      if (dStep) v.events.forEach(e => { if (!e.rest) e.step += dStep; });
      /* the new clef holds for the whole voice, in every section (Samuel 2026-12-01/02): the clefs written further on in the
         voice (a new section, a new staff in the source) take it too; a clef change added afterwards stays where it is put */
      for (const m of v.clefs) if (m.t > EPS && KERN_CLEF[m.c]) m.c = CLEF_KERN[c];
      if (!v.oclef && v.kclef && KERN_CLEF[v.kclef]) v.oclef = v.kclef;   /* the file's own clef stays known, for Engraving → Clefs → Original */
      v.kclef = CLEF_KERN[c];
      if (v.clefs.length && eq(v.clefs[0].t, 0)) v.clefs[0].c = CLEF_KERN[c]; else v.clefs.unshift({t: 0, c: CLEF_KERN[c], ei: 0});
    });
    else render();
  },
  /* B flat in the signature of a voice, on or off (from its beginning) */
  flat(i){
    if (!writable(piece.voices[i])) { refuse(); return; }
    commit(() => {
      const v = piece.voices[i];
      let k = v.keys.find(m => eq(m.t, 0));
      if (!k) { k = {t: 0, alts: {}, ei: 0}; v.keys.unshift(k); }
      const alts = Object.assign({}, k.alts);
      if (alts.b === -1) delete alts.b; else alts.b = -1;
      k.alts = alts; delete k.raw;
    });
  },
  /* a voice moved from place `from` to just before place `to` (0 .. number of voices) */
  move(from, to){
    const n = piece.voices.length;
    if (from === to || from + 1 === to || from < 0 || from >= n) return;
    const order = [...Array(n).keys()];
    const [x] = order.splice(from, 1); order.splice(to > from ? to - 1 : to, 0, x);
    const all = st.vis[pieceKey] || {}, nv = {};
    order.forEach((old, i) => { if (all[old]) nv[i] = all[old]; });
    st.vis[pieceKey] = nv; save();
    ed.sel = null;
    commit(() => { piece.voices = order.map(i => piece.voices[i]); });
  },
  add(where){
    const n = piece.voices.length;
    const ref = where === 'above' ? piece.voices[0] : piece.voices[n - 1];
    const clef = where === 'above' ? 'treble' : (ref && (ref.clef === 'bass' || ref.clef === 'f3') ? 'bass' : (ref && ref.clef === 'treble' ? 'treble8' : 'bass'));
    const v = restVoice('Voice ' + (n + 1), clef, ref);
    ed.sel = null;
    if (where === 'above') shiftVis(0, 1);
    vis(where === 'above' ? 0 : n).clef = clef; save();
    commit(() => { if (where === 'above') piece.voices.unshift(v); else piece.voices.push(v); });
    toast('A new voice at the top. Drag it by ⠿ to put it in its place; press N (note input), then click its staff to write.');
  },
  remove(i){
    if (piece.voices.length < 2) { toast('A score keeps at least one voice.'); return; }
    const name = piece.voices[i].name;
    if (ed.sel && ed.sel.vi >= i) ed.sel = null;
    shiftVis(i, -1);
    commit(() => { piece.voices.splice(i, 1); });
    toast(`${name} removed. Undo brings it back.`);
  }
};
function renderStaffCombine(){
  const box = $('#staffCombine'); if (!box || !piece) return;
  const vs = piece.voices.filter(v => !(v.subOf >= 0)), n = vs.length;
  const cfg = staffCfg() || {map: {}, clefs: {}};
  const getId = v => cfg.map[v.idx] !== undefined ? +cfg.map[v.idx] : vs.indexOf(v);
  const maxSt = Math.min(n, Math.max(2, n));
  const groups = staffGroups(vs);
  const shared = groups.filter(g => g.voices.length > 1);
  const clefOpts = (cur, auto) => `<option value=""${!cur ? ' selected' : ''}>Auto (${esc((CLEF_MENU.find(c => c[0] === auto) || [auto, auto])[1])})</option>` +
    CLEF_MENU.filter(c => c[0] !== 'none').map(([k, lbl]) => `<option value="${k}"${cur === k ? ' selected' : ''}>${esc(lbl)}</option>`).join('');
  box.innerHTML =
    `<div class="sc-head"><button type="button" class="tb sc-back" data-sc="back">← Voices</button><span class="sc-title">Voices per staff</span></div>` +
    `<div class="sc-presets"><button type="button" class="tb" data-sc="sep">Separate staves</button>` +
      (n >= 3 ? `<button type="button" class="tb" data-sc="short">${n === 4 ? 'Short score (SA / TB)' : 'Pair voices'}</button>` : '') + `</div>` +
    `<div class="sc-rows">` + vs.map(v => {
      const cur = getId(v);
      const pills = Array.from({length: maxSt}, (_, si) => `<button type="button" class="sc-pill" data-vi="${v.idx}" data-si="${si}" aria-pressed="${cur === si}">${si + 1}</button>`).join('');
      return `<div class="sc-row"><span class="sc-name">${esc(v.name)}</span><div class="sc-pills">${pills}</div></div>`;
    }).join('') + `</div>` +
    (shared.length ? `<div class="sc-staves"><div class="sc-sub">Shared staff clefs</div>` + shared.map((g, idx) => {
      const auto = chooseGroupClef(g.voices, -999);
      const cur = (cfg.clefs && cfg.clefs[g.id]) || '';
      return `<div class="sc-srow"><span class="sc-slbl">Staff ${g.id + 1}: ${esc(g.voices.map(v => v.name).join(' + '))}</span><select class="sc-clef" data-sid="${g.id}">${clefOpts(cur, auto)}</select></div>`;
    }).join('') + `</div>` : '');
}
function ensureStaffCfg(){
  if (!st.staves || typeof st.staves !== 'object') st.staves = {};
  if (!st.staves[pieceKey]) st.staves[pieceKey] = {map: {}, clefs: {}};
  if (!st.staves[pieceKey].map) st.staves[pieceKey].map = {};
  if (!st.staves[pieceKey].clefs) st.staves[pieceKey].clefs = {};
  return st.staves[pieceKey];
}
/* the Sections menu: where each section starts and ends, which voices it shows, how sections follow one another */
function secHere(){
  /* the section at the top of what is in view */
  const S = sectionsOf(); if (S.length < 2) return null;
  const vr = viewerEl.getBoundingClientRect();
  let t = null;
  for (const r of pagesEl.querySelectorAll('rect.stafhit')) {
    const b = r.getBoundingClientRect();
    if (b.bottom < vr.top + 10 || b.top > vr.bottom) continue;
    const tx = (r.dataset.tx || '').split(',').map(Number).filter(x => isFinite(x));
    if (tx.length) { t = tx[0]; break; }
  }
  if (t === null) return S[0];
  return S.filter(q => q.a <= t + EPS).pop() || S[0];
}
function renderSections(){
  const pod = $('#secPod'); if (!pod) return;
  const S = piece ? sectionsOf() : [];
  pod.hidden = S.length < 2;
  if (pod.hidden) return;
  const here = secHere();
  const seg = (v, lab, tip) => `<button type="button" class="tb${(st.secBreak || 'same') === v ? ' on' : ''}" data-sbreak="${v}" aria-pressed="${(st.secBreak || 'same') === v}" title="${tip}">${lab}</button>`;
  let h = `<div class="secopts"><span class="lab">Start each section on</span><div class="btns">${seg('same', 'The same system', 'Right after the previous section, on the same system (a section that shows other voices still starts a new system)')}${seg('system', 'A new system', 'Every section starts on a new system')}${seg('page', 'A new page', 'Every section starts on a new page')}</div>`
    + `<label class="secchk"><input type="checkbox" id="secAutoChk"${st.secAuto === 'on' ? ' checked' : ''}> Hide voices that have nothing to sing in a section</label></div><ul class="seclist">`;
  for (const sec of S) {
    const b0 = barNumAt(sec.a), b1 = Math.max(b0, barNumAt(Math.max(sec.a, sec.b - 0.01)));
    h += `<li class="secrow${here && here.key === sec.key ? ' here' : ''}" data-k="${sec.key}"><div class="sechd">`
      + `<button type="button" class="secgo" data-go="${sec.key}" title="Go to this section">${String.fromCharCode(65 + (sec.i % 26))}</button>`
      + `<input class="secname" data-k="${sec.key}" value="${esc(sec.label)}" placeholder="${esc(sec.name)}" aria-label="Name of this section" title="Name of this section (shown above its first system)">`
      + `<span class="secbars">${b0 === b1 ? 'bar ' + b0 : 'bars ' + b0 + '–' + b1}${here && here.key === sec.key ? ' · in view' : ''}</span><button type="button" class="secout" data-open="${sec.key}" title="Open this section in a new ChoirBook tab" aria-label="Open this section in a new ChoirBook tab"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 4h6v2H6v12h12v-5h2v6a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V5a1 1 0 0 1 1-1Zm9 0h6v6h-2V7.4l-6.3 6.3-1.4-1.4L16.6 6H14Z"/></svg></button></div><div class="secvoices">`;
    for (const v of piece.voices) {
      if (v.subOf >= 0) continue;
      const sil = secSilent(sec, v), on = secShown(sec, v);
      h += `<label class="secv${sil ? ' sil' : ''}"><input type="checkbox" data-sv="${sec.key}" data-vi="${v.idx}"${on ? ' checked' : ''}${vis(v.idx).on ? '' : ' disabled title="Hidden in Voices"'}> ${esc(v.name)}${sil ? ' <i>silent</i>' : ''}</label>`;
    }
    h += `</div></li>`;
  }
  $('#secBody').innerHTML = h + '</ul>';
  if (window.__fitMenus) window.__fitMenus();
}
/* a section as a score of its own: its music from bar 1, with the clefs, signs and keys in force where it starts */
function sectionPiece(sec){
  const P = parseKern(writeKern(piece));
  const keep = [];
  P.voices.forEach((v, i) => {
    const w = piece.voices[i];
    if (!w || w.subOf >= 0 || !secShown(sec, w) || !vis(w.idx).on) return;
    const ev = v.events;
    let i0 = ev.findIndex(e => e.t >= sec.a - EPS); if (i0 < 0) i0 = ev.length;
    let i1 = ev.findIndex(e => e.t >= sec.b - EPS); if (i1 < 0) i1 = ev.length;
    for (const k of ['mets', 'keys', 'clefs']) {
      const arr = v[k];
      let g = null; for (const q of arr) if (q.ei <= i0) g = q;
      const nw = arr.filter(q => q.ei >= i0 && q.ei < i1).map(q => Object.assign({}, q, {ei: q.ei - i0}));
      if (g && !nw.some(q => q.ei === 0)) nw.unshift(Object.assign({}, g, {ei: 0}));
      v[k] = nw;
    }
    v.events = ev.slice(i0, i1);
    if (v.events[0]) { v.events[0].tieEnd = false; if (v.events[0].tieMid) { v.events[0].tieMid = false; v.events[0].tieStart = true; } }
    const lst = v.events[v.events.length - 1]; if (lst) { lst.tieStart = false; if (lst.tieMid) { lst.tieMid = false; lst.tieEnd = true; } }
    retime(v);
    keep.push(v);
  });
  if (!keep.length) return null;
  P.voices = keep;
  P.end = Math.max(...keep.map(v => v.end));
  P.bars = P.bars.filter(b => b.t > sec.a + EPS && b.t < sec.b - EPS).map(b => Object.assign({}, b, {t: rt(b.t - sec.a)}));
  P.sections = P.sections.filter(q => q.t >= sec.a - EPS && q.t < sec.b - EPS).map(q => Object.assign({}, q, {t: rt(q.t - sec.a)}));
  P.ext = parseKern('**kern\n1c\n*-\n').ext;
  const nm = sec.label || sec.name;
  P.title = (piece.title || 'Untitled') + ' – ' + nm;
  if (P.meta) P.meta.OTL = P.title;
  return P;
}
$('#secBody').addEventListener('pointerdown', e => e.stopPropagation());
$('#secBody').addEventListener('click', e => {
  e.stopPropagation();
  const pop = $('#popSect'); if (pop && !canHover()) pop.classList.add('open');
  const sb = e.target.closest('[data-sbreak]');
  if (sb) { st.secBreak = sb.dataset.sbreak; save(); render(); renderSections(); return; }
  const go = e.target.closest('[data-go]');
  if (go) {
    const sec = sectionsOf().find(q => q.key === go.dataset.go); if (!sec) return;
    for (const r of pagesEl.querySelectorAll('rect.stafhit')) {
      const tx = (r.dataset.tx || '').split(',').map(Number).filter(x => isFinite(x));
      if (tx.some(t => t >= sec.a - EPS && t < sec.b - EPS)) { r.scrollIntoView({block: 'start', behavior: 'smooth'}); break; }
    }
    closePops(); return;
  }
  const op = e.target.closest('[data-open]');
  if (op) {
    const sec = sectionsOf().find(q => q.key === op.dataset.open); if (!sec) return;
    const P = sectionPiece(sec); if (!P) { toast('This section shows no voices.'); return; }
    closePops();
    /* handed to a new ChoirBook tab, which keeps it in My scores (takeHandoff) */
    try { localStorage.setItem(HANDOFF, JSON.stringify({to: 'choirbook', from: APP.name, title: P.title, kern: writeKern(P), at: Date.now()})); }
    catch (er) { toast('This browser would not pass the section on.'); return; }
    let base = location.href;
    try { if (EMBED && window.top.location.host === location.host) base = window.top.location.href; } catch (er) {}
    const ab = APPS.find(x => x.id === 'choirbook');
    const url = new URL(EMBED ? ab.page : 'choirbook.html', base).href;
    const w = window.open(url, '_blank');
    if (!w) toast('The browser blocked the new tab. Allow pop-ups for this site and try again.');
  }
});
$('#secBody').addEventListener('change', e => {
  const t = e.target;
  if (t.id === 'secAutoChk') { st.secAuto = t.checked ? 'on' : 'off'; save(); render(); renderSections(); return; }
  if (t.dataset.sv !== undefined) { setSecShown(t.dataset.sv, +t.dataset.vi, t.checked); save(); render(); renderSections(); return; }
  if (t.classList.contains('secname')) {
    const a = +t.dataset.k, val = t.value.trim();
    commit(() => {
      const q = piece.sections.find(x => eq(x.t, a));
      const kept = a < EPS || piece.bars.some(br => eq(br.t, a) && (br.type === 'double' || br.type === 'sec'));
      if (val) { if (q) q.label = val; else { piece.sections.push({t: a, label: val}); piece.sections.sort((x, y) => x.t - y.t); } }
      else if (q) { if (kept) piece.sections = piece.sections.filter(x => x !== q); else q.label = ''; }   /* a section made only by its name keeps its place */
    });
    renderSections();
  }
});
$('#secBody').addEventListener('keydown', e => { e.stopPropagation(); if (e.key === 'Enter' && e.target.classList.contains('secname')) e.target.blur(); });
$('#popSect').addEventListener('pointerenter', () => renderSections());
$('#popSect > button').addEventListener('click', () => renderSections());

function openStaffCombine(on){
  const pop = $('#popVoices');
  if (pop) {
    if (on) pop.classList.add('open');
    else if (canHover()) pop.classList.remove('open');
    const pb = pop.querySelector('button.popbtn'); if (pb) pb.setAttribute('aria-expanded', String(on || pop.classList.contains('open')));
  }
  $('#voiceTable').hidden = !!on;
  $('#staffCombine').hidden = !on;
  if (on) renderStaffCombine();
  if (window.__fitMenus) window.__fitMenus();
}
$('#staffCombine').addEventListener('pointerdown', e => e.stopPropagation());
$('#staffCombine').addEventListener('click', e => {
  e.stopPropagation();
  const pop = $('#popVoices'); if (pop) pop.classList.add('open');
  const act = e.target.closest('[data-sc]');
  if (act) {
    const a = act.dataset.sc;
    if (a === 'back') { openStaffCombine(false); return; }
    if (a === 'sep') { if (st.staves && pieceKey) delete st.staves[pieceKey]; save(); syncUI(); render(); renderStaffCombine(); return; }
    if (a === 'short' && piece) {
      const c = ensureStaffCfg();
      c.map = {}; c.clefs = {};
      piece.voices.forEach((v, i) => { c.map[i] = Math.floor(i / 2); });
      if (st.view !== 'score') st.view = 'score';
      save(); syncUI(); render(); renderStaffCombine();
      return;
    }
  }
  const pill = e.target.closest('.sc-pill');
  if (pill && piece) {
    const vi = +pill.dataset.vi, si = +pill.dataset.si;
    const c = ensureStaffCfg();
    piece.voices.forEach((v, i) => { if (c.map[i] === undefined) c.map[i] = i; });
    c.map[vi] = si;
    if (st.view !== 'score') st.view = 'score';
    save(); syncUI(); render(); renderStaffCombine();
  }
});
$('#staffCombine').addEventListener('change', e => {
  const sel = e.target.closest('.sc-clef'); if (!sel) return;
  e.stopPropagation();
  const c = ensureStaffCfg(), sid = +sel.dataset.sid;
  if (sel.value) c.clefs[sid] = sel.value; else delete c.clefs[sid];
  save(); syncUI(); render(); renderStaffCombine();
});
$('#voiceTable').addEventListener('click', e => {
  const b = e.target.closest('button[data-op]'); if (!b) return;
  e.stopPropagation();
  const i = +b.dataset.i;
  if (b.dataset.op === 'cf') sendTo('cantus-firmus', i);
  else if (b.dataset.op === 'del') VOICE_OPS.remove(i);
  else if (b.dataset.op === 'combine') openStaffCombine(true);
  else VOICE_OPS.add('above');
});
$('#voiceTable').addEventListener('change', e => {
  if (e.target.classList.contains('vname')) { VOICE_OPS.rename(+e.target.dataset.i, e.target.value); return; }
  if (e.target.classList.contains('vabbr')) { VOICE_OPS.abbr(+e.target.dataset.i, e.target.value); return; }
  if (e.target.classList.contains('vclef')) { VOICE_OPS.clef(+e.target.dataset.i, e.target.value); return; }
});
{
  let drag = null;
  const rowAt = (x, y) => { const el = document.elementFromPoint(x, y); return el && el.closest ? el.closest('#voiceTable tbody tr') : null; };
  const clearMarks = () => document.querySelectorAll('#voiceTable tr.dropbefore, #voiceTable tr.dropafter').forEach(r => r.classList.remove('dropbefore', 'dropafter'));
  $('#voiceTable').addEventListener('pointerdown', e => {
    const h = e.target.closest('.drag'); if (!h) return;
    e.preventDefault();
    const tr = h.closest('tr');
    drag = {from: +h.dataset.i, to: null, tr, id: e.pointerId};
    tr.classList.add('dragging');
    try { h.setPointerCapture(e.pointerId); } catch (err) {}
  });
  $('#voiceTable').addEventListener('pointermove', e => {
    if (!drag || e.pointerId !== drag.id) return;
    clearMarks();
    const tr = rowAt(e.clientX, e.clientY); if (!tr) { drag.to = null; return; }
    const r = tr.getBoundingClientRect(), i = +tr.dataset.i, after = e.clientY > r.top + r.height / 2;
    tr.classList.add(after ? 'dropafter' : 'dropbefore');
    drag.to = after ? i + 1 : i;
  });
  const end = e => {
    if (!drag || e.pointerId !== drag.id) return;
    const d = drag; drag = null;
    clearMarks(); d.tr.classList.remove('dragging');
    if (e.type === 'pointerup' && d.to !== null) VOICE_OPS.move(d.from, d.to);
  };
  $('#voiceTable').addEventListener('pointerup', end);
  $('#voiceTable').addEventListener('pointercancel', end);
}
$('#voiceTable').addEventListener('keydown', e => { if (e.key === 'Enter' && (e.target.classList.contains('vname') || e.target.classList.contains('vabbr'))) e.target.blur(); e.stopPropagation(); });
/* title and composer */
function setTitle(t){ t = String(t).trim(); if (!piece || !t) return; commit(() => { for (const k of Object.keys(piece.meta)) if (k.startsWith('OTL') || k === 'OPR') delete piece.meta[k]; piece.meta.OTL = t; }); }
function setComposer(c){ if (!piece) return; c = String(c).trim(); commit(() => { delete piece.meta.COA; if (c) piece.meta.COM = c; else delete piece.meta.COM; }); }
$('#metaTitle').addEventListener('change', e => setTitle(e.target.value));
$('#metaComp').addEventListener('change', e => setComposer(e.target.value));
function setCredit(field, metaKey, val){
  if (!piece) return;
  val = String(val || '').trim();
  commit(() => {
    const cr = ensureExt(piece).credits;
    const sameEd = false;   /* the editor is one name (Info → Editor) */
    if (val) { cr[field] = val; if (metaKey) piece.meta[metaKey] = val; if (sameEd) piece.meta.EED = val; }
    else { delete cr[field]; if (metaKey) delete piece.meta[metaKey]; if (sameEd) delete piece.meta.EED; }
  });
}
if ($('#metaEditor')) $('#metaEditor').addEventListener('change', e => {
  if (!piece) return; const v = e.target.value.trim(), lk = $('#metaEdLock');
  if (lk && !lk.hidden) {   /* names added after the editor's */
    const en = edName(piece.meta), list = [...new Set(v.split(/\s*[;,+]\s*|\s+and\s+/).map(x => x.trim()).filter(x => x && x !== en))];
    commit(() => { if (list.length) { piece.meta.XMB = list.join('; '); piece.meta.XMD = '1'; } else delete piece.meta.XMB; });
    return;
  }
  setCredit('editor', 'EED', v);
});
/* the person's own name (kept in this browser, for every score) and their own edition of this one */
if ($('#metaMe')) $('#metaMe').addEventListener('change', e => { st.userName = String(e.target.value || '').trim(); save(); syncUI(); });
if ($('#myEdBtn')) $('#myEdBtn').addEventListener('click', () => {
  if (!piece) return;
  const me = String(st.userName || '').trim(), m = piece.meta;
  if (m.XED && me && m.XED === me) {
    commit(() => { const pre = String(m.XPRE || '').split(';').map(x => x.trim()).filter(Boolean); delete m.XED; delete m.XPRE;
      const list = [...new Set([...pre, ...credMods(m)])]; if (list.length) m.XMB = list.join('; '); m.XMD = '1'; });
    toast('It is no longer your edition: the credits say who transcribed it and who changed it.'); return;
  }
  if (!me) { toast('Write your name under Your name first.'); const f = $('#metaMe'); if (f) f.focus(); return; }
  commit(() => { const list = credMods(m); if (list.length) m.XPRE = [...new Set([...String(m.XPRE || '').split(';').map(x => x.trim()).filter(Boolean), ...list])].join('; ');
    delete m.XMB; delete m.XMD; m.XED = me; });
  toast(`The credits now read “Edition: ${me}”, with the transcriber named before it.`);
});
if ($('#metaSource')) $('#metaSource').addEventListener('change', e => setCredit('source', 'SMS', e.target.value));
if ($('#metaLicence')) $('#metaLicence').addEventListener('change', e => setCredit('licence', 'YEC', e.target.value));
if ($('#metaNotes')) $('#metaNotes').addEventListener('change', e => setCredit('notes', 'ONB', e.target.value));
['#metaTitle', '#metaComp', '#metaEditor', '#metaSource', '#metaLicence', '#metaMe'].forEach(id => { const el = $(id); if (el) el.addEventListener('keydown', e => { e.stopPropagation(); if (e.key === 'Enter') e.target.blur(); }); });
if ($('#metaNotes')) $('#metaNotes').addEventListener('keydown', e => e.stopPropagation());

/* a new score: four empty voices, ready to write in */
function kernOf(title, voices){
  const vs = voices.slice().reverse();
  const L = [`!!!OTL: ${title}`, '!!!BARS: auto', '!!!MENS: rules', vs.map(() => '**kern').join('\t'), vs.map(v => `*I"${v[0]}`).join('\t'), vs.map(v => `*clef${v[1]}`).join('\t'),
    vs.map(() => '*met(C)').join('\t'), vs.map(() => '==').join('\t'), vs.map(() => '*-').join('\t')];
  return L.join('\n') + '\n';
}
async function newScore(){
  const id = mineAdd('New score', kernOf('New score', [['Superius', 'G2'], ['Altus', 'Gv2'], ['Tenor', 'Gv2'], ['Bassus', 'F4']]));
  await loadPiece(id);
  ['treble', 'treble8', 'treble8', 'bass'].forEach((c, i) => { vis(i).clef = c; });
  save(); render();
  refreshMine();
  ed.on = true; ed.sel = null; ed.ins = {vi: 0, ei: 0, off: 0, pad: 0}; syncEdit(); showSel(true);
  toast('A new score. Click on a staff to write a note where you point, or type the letters A to G. Notes written over rests take their place. Voices adds, names and orders the voices.');
}
/* New score opens in a new tab (Samuel 2026-11-29), so the score you are in stays open; the new tab finds NEW_TAB and writes the
   empty score there. CAT Melodia's "New melody" only clears its query staff, so it stays in place. */
const NEW_TAB = 'scriptorium:newtab:v1';
function appUrl(){
  let base = location.href;
  try { if (EMBED && window.top.location.host === location.host) base = window.top.location.href; } catch (e) {}
  const a = APPS.find(x => x.id === APP.id);
  return new URL(EMBED && a ? a.page : location.pathname.split('/').pop(), base).href.replace(/[?#].*$/, '');
}
$('#newBtn').addEventListener('click', () => {
  if (APP.id !== 'cat-melodia' && piece) {
    try { localStorage.setItem(NEW_TAB, JSON.stringify({app: APP.id, at: Date.now()})); } catch (e) {}
    closePops();
    const w = window.open(appUrl(), '_blank');
    if (w) return;
    try { localStorage.removeItem(NEW_TAB); } catch (e) {}
    toast('The browser blocked the new tab, so the new score opens here.');
  }
  (H.newScore || newScore)().catch(err => toast(err.message));
});

/* ---------------- between the apps: the square with the arrow opens the score (or one voice) in another one ---------------- */
const APPS = [{id: 'choirbook', name: 'ChoirBook', page: 'choirbook.html', whole: true},
  {id: 'cantus-firmus', name: 'CantusFirmus', page: 'cantus-firmus.html', whole: false},
  {id: 'cat-melodia', name: 'CAT Melodia', page: 'cat-melodia.html', whole: false},
  {id: 'cat-contrapunctus', name: 'CAT Contrapunctus', page: 'cat-contrapunctus.html', whole: true},
  {id: 'canon', name: 'Canon Maker', page: 'canon-maker.html', whole: false}];
/* Export > Open in: a score opens whole in an app that takes a whole score; an app that takes a melody asks which voice */
function sendList(){
  const box = $('#sendList'); if (!box || !piece) return;
  let h = '';
  for (const a of APPS) {
    if (a.id === APP.id) continue;
    /* Canon Maker is its own thing: nothing opens in it; what it makes can be opened in ChoirBook */
    if (a.id === 'canon' || (APP.id === 'canon' && a.id !== 'choirbook')) continue;
    if (a.whole || piece.voices.length < 2) { h += `<button class="tb" data-to="${a.id}"${a.whole ? '' : ' data-i="0"'}>${esc(a.name)}</button>`; continue; }
    h += `<button class="tb sendapp" data-app="${a.id}" data-keep aria-expanded="false" title="Open one voice in ${esc(a.name)}">${esc(a.name)}<span class="sendsub">one voice ▸</span></button>`;
    h += `<div class="sendvoices" data-for="${a.id}" hidden>` + piece.voices.map((v, i) => `<button class="tb" data-to="${a.id}" data-i="${i}" title="Open ${esc(v.name)} in ${esc(a.name)}">${esc(v.name)}</button>`).join('') + '</div>';
  }
  box.innerHTML = h;
}
function sendTo(to, i){
  const a = APPS.find(x => x.id === to); if (!a || !piece) return;
  let kern, title = piece.title || 'Score';
  if (i === undefined) kern = piece.text || writeKern(piece);
  else {
    const v = piece.voices[i]; if (!v) return;
    if (!v.events.some(e => !e.rest)) { toast(`${v.name} has no notes yet.`); return; }
    kern = writeKern(Object.assign({}, piece, {voices: [v], text: null}));
    title = `${title}: ${v.name}`;
  }
  try { localStorage.setItem(HANDOFF, JSON.stringify({to, from: APP.name, title, kern, at: Date.now()})); }
  catch (e) { toast('This browser would not pass the score on.'); return; }
  stopPlay();
  goTo(a.page);
}
$('#popExport').addEventListener('pointerenter', sendList);
$('#popExport > button').addEventListener('click', sendList);
$('#sendList').addEventListener('click', e => {
  const ap = e.target.closest('button[data-app]');
  if (ap) { const row = $('#sendList').querySelector(`.sendvoices[data-for="${ap.dataset.app}"]`); if (row) { const on = row.hidden; $('#sendList').querySelectorAll('.sendvoices').forEach(r => { r.hidden = true; }); $('#sendList').querySelectorAll('.sendapp').forEach(r => r.setAttribute('aria-expanded', 'false')); row.hidden = !on; ap.setAttribute('aria-expanded', String(on)); } return; }
  const b = e.target.closest('button[data-to]'); if (!b) return;
  closePops();
  sendTo(b.dataset.to, b.dataset.i === undefined ? undefined : +b.dataset.i);
});
/* ---------------- between the two apps ---------------- */
const HANDOFF = 'organ:handoff:v1';
const CF_CLEF = {treble: 'treble', treble8: 'treble8', bass: 'bass', f3: 'baritone', c1: 'c1', c2: 'c2', c3: 'c3', c4: 'c4', c5: 'c5'};
function goTo(page){
  try { if (EMBED && window.top.location.host === location.host) { window.top.location.href = new URL(page, window.top.location.href).href; return; } } catch (e) {}
  location.href = page;
}
/* one voice as a melody for the CantusFirmus app: sounding values in minims, pitches, accidentals as written */
function openInCantusFirmus(i){
  const v = piece.voices[i];
  const k0 = keyAt(v, 0), bflat = k0.b === -1;
  const items = [];
  for (let q = 0; q < v.events.length; q++) {
    const e = v.events[q];
    let d = e.d;
    if (!e.rest) { let j = q; while ((v.events[j].tieStart || v.events[j].tieMid) && v.events[j + 1] && !v.events[j + 1].rest && v.events[j + 1].step === e.step) { j++; d += v.events[j].d; } q = j; }
    if (e.rest) { const last = items[items.length - 1]; if (last && last.rest) { last.m += d * 2; continue; } items.push({rest: true, m: d * 2}); continue; }
    const letter = ((e.step % 7) + 7) % 7, sig = (bflat && letter === 6) ? -1 : 0;
    let alt = e.alt === null || e.alt === undefined ? 0 : e.alt;
    if (e.ed && st.ed === 'off') alt = sig;
    const a = alt === sig ? '' : alt < 0 ? 'b' : alt > 0 ? '#' : 'n';
    items.push({m: d * 2, s: e.step, a});
  }
  while (items.length && items[0].rest) items.shift();
  while (items.length && items[items.length - 1].rest) items.pop();
  if (!items.length) { toast(`${v.name} has no notes yet.`); return; }
  const tempus = mensInfo(metAt(v, 0)).T === 3 ? 'O' : 'C';
  const clef = CF_CLEF[vis(i).clef || KERN_CLEF[v.kclef] || 'treble8'] || 'treble8';
  try { localStorage.setItem(HANDOFF, JSON.stringify({to: 'cantus-firmus', title: `${piece.title}: ${v.name}`, clef, bflat, tempus, items, at: Date.now()})); }
  catch (e) { toast('This browser would not pass the voice on.'); return; }
  stopPlay();
  goTo('cantus-firmus.html');
}
/* a melody from the CantusFirmus app becomes a score of one voice, ready for voices to be added */
async function takeHandoff(){
  let h = null; try { h = JSON.parse(localStorage.getItem(HANDOFF) || 'null'); } catch (e) {}
  if (!h || h.to !== APP.id || Date.now() - (h.at || 0) > 10 * 60 * 1000) return false;
  if (typeof h.kern === 'string') {
    try { localStorage.removeItem(HANDOFF); } catch (e) {}
    if (H.fromHandoff) return H.fromHandoff(h);
    const id = mineAdd(h.title || 'Score', h.kern);
    await loadPiece(id); refreshMine();
    toast(`${h.title || 'The score'} came over from ${h.from || 'another app'}. It is kept in ${L.mine}.`);
    return true;
  }
  if (!Array.isArray(h.items)) return false;
  try { localStorage.removeItem(HANDOFF); } catch (e) {}
  const clef = ({treble: 'G2', treble8: 'Gv2', bass: 'F4', baritone: 'F3', g1: 'G1', c1: 'C1', c2: 'C2', c3: 'C3', c4: 'C4', c5: 'C5'})[h.clef] || 'Gv2';
  const title = h.title || 'Cantus firmus';
  const lines = [`!!!OTL: ${title}`, '**kern', '*I"Cantus firmus', `*clef${clef}`];
  if (h.bflat) lines.push('*k[b-]');
  lines.push(`*met(${h.tempus === 'O' ? 'O' : 'C'})`, '=1-');
  for (const it of h.items) {
    const d = recipOf(it.m / 2);
    if (it.rest) { lines.push(d + 'r'); continue; }
    const tok = pitchTok(it.s) + (it.alt === -1 ? '-' : it.alt === 1 ? '#' : it.alt === 0 && it.nat ? 'n' : '');
    lines.push(d + tok);
  }
  lines.push('==', '*-');
  /* barlines at every perfection (every brevis), with ties where a note runs over */
  const P = parseKern(lines.join('\n') + '\n');
  const per = h.tempus === 'O' ? 3 : 2;
  for (let t = per; t < P.end - EPS; t += per) P.bars.push({t: rt(t), type: 'single'});
  P.meta.OTL = title;
  const text = writeKern(P);
  const id = mineAdd(title, text);
  await loadPiece(id);
  vis(0).clef = KERN_CLEF[clef] || 'treble8'; save(); render();
  refreshMine();
  toast(`${title} came over from CantusFirmus. Voices adds voices above or below it.`);
  return true;
}
$('#voiceTable').addEventListener('click', e => {
  const b = e.target.closest('.ptri'); if (!b) return;
  e.stopPropagation();   /* the table is redrawn: the menu must not take the old button for a click outside it */
  const o = vis(+b.dataset.i), t = playState(o);
  o.play = t === 'on' ? 'mute' : t === 'mute' ? false : true;
  save(); syncUI(); render(); if (play) restartPlay();
});
$('#voiceTable').addEventListener('change', e => {
  const c = e.target; if (!c.dataset.k) return;
  vis(+c.dataset.i)[c.dataset.k] = c.checked; save(); syncUI(); render();
  if (play && (c.dataset.k === 'on' || c.dataset.k === 'play')) restartPlay();
});
/* pieces */
const libEl = $('#library'), libBtn = $('#libBtn');
/* Keep open: the Repertoire stands as a panel of its own beside the music (Samuel 2026-12-04), and stays while one opens
   pieces, moves the pointer away or clicks elsewhere, until Close (or Escape) */
let libPinned = false, libHome = null;
function pinLib(on){
  libPinned = !!on;
  if (!libHome) libHome = {parent: libEl.parentNode, next: libEl.nextSibling};
  if (on && libEl.parentNode !== document.body) document.body.appendChild(libEl);
  if (!on && libEl.parentNode === document.body) libHome.parent.insertBefore(libEl, libHome.next);
  libEl.classList.toggle('pinned', libPinned);
  const b = $('#libPin'); if (b) { b.setAttribute('aria-pressed', String(libPinned)); b.textContent = libPinned ? 'Close' : 'Keep open'; b.title = libPinned ? 'Close the Repertoire panel' : 'Keep the Repertoire open beside the music, also when the pointer leaves it'; }
  if (!on) setLib(false, undefined, true);
  else if (libEl.hidden) setLib(true);
}
function setLib(open, mode, force){ if (!open && libPinned && !force) return; if (mode !== undefined) libEl.dataset.mode = mode; if (open && libEl.hidden) libEl.dataset.entered = ''; libEl.hidden = !open; libBtn.setAttribute('aria-expanded', String(open)); postHeight(); if (open) { const q = $('#libQ'); if (q) setTimeout(() => q.focus(), 0); } }
$('#markClear').addEventListener('click', () => { mark = null; document.querySelectorAll('#pages g.mark').forEach(g => g.classList.remove('mark')); $('#markBar').hidden = true; setAddress(pieceKey); postHeight(); });
const libMode = () => APP.catalogue ? 'rep' : '';
libBtn.addEventListener('click', e => { e.stopPropagation(); const open = libEl.hidden || (libEl.dataset.mode || '') !== libMode(); closePops(); setLib(open, libMode()); if (open) shutPop($('#popOpen')); });
if ($('#trashBtn')) $('#trashBtn').addEventListener('click', e => { e.stopPropagation(); const open = libEl.hidden || (libEl.dataset.mode || '') !== 'trash'; closePops(); refreshMine(); setLib(open, 'trash'); if (open) shutPop($('#popOpen')); });
{ const ts = $('#trashSub'), n = trashAll().length; if (ts) ts.textContent = n ? `${n} deleted score${n > 1 ? 's' : ''} (the newest ${TRASH_MAX} are kept)` : 'Empty'; }
if ($('#myBtn')) $('#myBtn').addEventListener('click', e => { e.stopPropagation(); const open = libEl.hidden || (libEl.dataset.mode || '') !== 'mine'; closePops(); setLib(open, 'mine'); if (open) shutPop($('#popOpen')); });
/* Repertoire opens on click (not hover), and closes without delay once the pointer leaves it. */
{
  const mouse = () => window.matchMedia && matchMedia('(hover:hover) and (pointer:fine)').matches;
  const wrap = libEl.closest('.libwrap') || libEl.parentNode;
  let tShut = 0, libNavAt = 0;
  /* clicks inside the library (composer, genre, back, category) can resize its contents under a stationary pointer;
     ignore the synthetic mouseleave that fires right after such a click */
  libEl.addEventListener('pointerdown', e => { if (!e.target.closest('.pc:not(.cbtn)')) libNavAt = performance.now(); }, true);
  libEl.addEventListener('click', e => { if (!e.target.closest('.pc:not(.cbtn)')) libNavAt = performance.now(); }, true);
  /* passing over the other choices of the Open menu (New score, Open file) closes the panel */
  $('#openList').addEventListener('mouseover', e => {
    const b = e.target.closest('button'); if (!mouse() || !b || b === libBtn || b.id === 'myBtn' || b.id === 'trashBtn') return;
    if (!libEl.hidden) setLib(false);
  });
  const ssOpenHere = () => window.StyledSelect && StyledSelect.isOpen() && libEl.contains(StyledSelect.owner());
  const shutNow = () => {
    clearTimeout(tShut);
    if (libEl.hidden || !mouse()) return;
    if (performance.now() - libNavAt < 450) return;
    /* opened by a click: it stays until the pointer has been over it once (a short list may open away from the pointer) */
    if (!libEl.dataset.entered) return;
    if (wrap.matches(':hover') || ssOpenHere()) { if (ssOpenHere()) tShut = setTimeout(shutNow, 100); return; }
    setLib(false); if (libEl.contains(document.activeElement)) document.activeElement.blur();
  };
  wrap.addEventListener('mouseleave', () => { if (mouse()) shutNow(); });
  wrap.addEventListener('mouseenter', () => clearTimeout(tShut));
  libEl.addEventListener('mouseenter', () => { libEl.dataset.entered = '1'; });

}
/* a piece chosen in the recent list opens at once */
function recentClick(e){
  const x = e.target.closest('.rdel');
  if (x) {
    e.stopPropagation(); e.preventDefault();
    const id = x.dataset.del, all = mineAll();
    if (!all[id]) { toggleFav(id); return; }
    const entry = mineTrash(id);
    refreshMine();
    toast(`“${(entry && entry.title) || 'Untitled'}” moved to the Trash (Open → Trash).`, {label: 'Undo', fn: () => { trashRestore(id); refreshMine(); }});
    return;
  }
  const b = e.target.closest('.pc'); if (!b) return;
  mark = null; loadPiece(b.dataset.p).catch(err => { pagesEl.innerHTML = `<p class="msg">${err.html || esc(err.message)}</p>`; });
}
if ($('#openRecent')) $('#openRecent').addEventListener('click', recentClick);
if ($('#openFound')) $('#openFound').addEventListener('click', recentClick);
if ($('#openQ')) $('#openQ').addEventListener('input', openFind);
/* the Open menu closes once a choice is made */
$('#openList').addEventListener('click', e => { if (e.target.closest('button')) { closePops(); if (document.activeElement) document.activeElement.blur(); } });
libEl.addEventListener('input', e => { if (e.target.id === 'mineQ') { mineQ = e.target.value; mineFilter(); } });
libEl.addEventListener('click', e => {
  if (e.target.id === 'mineQ') { e.stopPropagation(); return; }
  const fv = e.target.closest('.fav');
  if (fv) { e.stopPropagation(); toggleFav(fv.dataset.fav); return; }
  const rs = e.target.closest('[data-restore]');
  if (rs) {
    e.stopPropagation();
    if (trashRestore(rs.dataset.restore)) { refreshMine(); toast(`Restored to ${L.mine}.`); }
    return;
  }
  const del = e.target.closest('.mdel');
  if (del) {
    e.stopPropagation();
    mineTrash(del.dataset.del);
    refreshMine();
    return;
  }
  e.stopPropagation();
  const nav = e.target.closest('[data-comp],[data-genre],[data-back]');
  if (nav) {
    if (nav.dataset.comp !== undefined) { lib.comp = nav.dataset.comp; lib.genre = ''; if (lib.q) { lib.q = ''; const qi = $('#libQ'); if (qi) qi.value = ''; } }
    else if (nav.dataset.genre !== undefined) lib.genre = nav.dataset.genre;
    else if (nav.dataset.back === 'genres') lib.genre = '';
    else { lib.comp = ''; lib.genre = ''; }
    const sc = $('#libComp'), sg = $('#libGenre'); if (sc) sc.value = lib.comp; if (sg) sg.value = lib.genre;
    lib.shown = 150; $('#libFeat').hidden = !!(lib.q || lib.comp || lib.genre || lib.voices); libList(); libEl.scrollTop = 0;
    return;
  }
  if (e.target.id === 'libMore') { lib.shown += 300; libList(); return; }
  const b = e.target.closest('.pc'); if (!b) return;
  setLib(false); mark = null;
  loadPiece(b.dataset.p).then(() => { if (!pieceKey.startsWith('mine:')) setAddress(pieceKey); }).catch(err => { pagesEl.innerHTML = `<p class="msg">${err.html || esc(err.message)}</p>`; });
});
/* the note-input tools (shared/note-input.js, the same as CantusFirmus) go in before the pop-overs are wired */
NoteInput.build($('#editBar'), {what: 'voice', whole: 'the whole voice'});
/* the Add menu belongs to the note input controls: it shows when note input is on */
{ const pod = $('#popAdd').parentNode; $('#editBar').appendChild(pod); }
/* pop-overs: hover, or click to keep open */
function closePops(except){ document.querySelectorAll('.pop.open, .pop.find-open').forEach(p => { if (p !== except) { p.classList.remove('open', 'find-open'); p.querySelector('button').setAttribute('aria-expanded', 'false'); } }); }
/* with a mouse a menu follows the pointer: nothing is pinned open by a click. Touch screens tap to open and close. */
const canHover = () => window.matchMedia && matchMedia('(hover:hover)').matches;
function shutPop(p){
  if (!canHover() || !p) return;
  p.classList.add('shut');
  p.addEventListener('mouseleave', () => p.classList.remove('shut'), {once: true});
  if (document.activeElement && document.activeElement.blur) document.activeElement.blur();
}
document.querySelectorAll('#openList, #exportList').forEach(l => l.addEventListener('click', e => { if (e.target.closest('button') && !e.target.closest('[data-keep]')) shutPop(l.closest('.pop')); }));
document.querySelectorAll('.pop > button:not(#mic):not(#recGo)').forEach(b => b.addEventListener('click', () => {
  if (canHover()) return;
  const p = b.parentNode, open = !p.classList.contains('open');
  closePops(p); setLib(false); p.classList.toggle('open', open); b.setAttribute('aria-expanded', String(open));
  postHeight();
}));
document.addEventListener('click', e => { if (!e.target.closest('.pop, #findPop')) closePops(); if (!e.target.closest('.libwrap')) { if (!libEl.hidden) setLib(false); } });
document.addEventListener('keydown', e => {
  if (e.key === 'Escape') { closePops(); if (libPinned && !libEl.contains(document.activeElement)) return; if (libPinned) pinLib(false); else setLib(false); }
});
/* open a file from the computer, or drop one on the page */
$('#openBtn').addEventListener('click', () => $('#fileIn').click());
$('#fileIn').addEventListener('change', e => {
  const file = e.target.files[0]; if (!file) return;
  openFile(file);
  e.target.value = '';
});
if (APP.drop !== false) {
document.addEventListener('dragover', e => { e.preventDefault(); document.body.classList.add('drop'); });
document.addEventListener('dragleave', e => { if (!e.relatedTarget) document.body.classList.remove('drop'); });
document.addEventListener('drop', e => {
  e.preventDefault(); document.body.classList.remove('drop');
  const file = e.dataTransfer.files[0]; if (file) openFile(file);
});
}
/* **kern is read as it is; MusicXML, MuseScore, MIDI, LilyPond, GABC and CMME are turned into **kern first (shared/score-import.js) */
/* Enhanced CMME reader (v2): reads all CMME 0.95 mensural information including TempoChange speed factors,
   mid-voice clefs & key signatures, ModusMinor/ModusMaior, MultiEvent chords, Stem Dir/Side, Rest shape,
   separate Corona vs Signum, Ligature kind, OriginalText, Custos, Lacuna, Annotation, VariantReadings,
   Plainchant sections, Credits, and unknown tag pass-through. */
function gcdInt(a, b){ a = Math.abs(Math.round(a)); b = Math.abs(Math.round(b)); while (b) { const t = a % b; a = b; b = t; } return a || 1; }
function toFrac(x, maxDen = 48){
  if (!isFinite(x) || x <= 0) return [1, 1];
  let bestN = Math.round(x), bestD = 1, bestErr = Math.abs(x - bestN);
  for (let d = 1; d <= maxDen; d++) {
    const n = Math.round(x * d), err = Math.abs(x - n / d);
    if (err < bestErr - 1e-7) { bestN = n; bestD = d; bestErr = err; if (err < 1e-6) break; }
  }
  const g = gcdInt(bestN, bestD);
  return [bestN / g, bestD / g];
}
function fracStr(x){ const [n, d] = toFrac(x); return d === 1 ? String(n) : n + '/' + d; }

function cmmeToKernRich(text, fileName){
  const doc = new DOMParser().parseFromString(text, 'application/xml'), root = doc.documentElement;
  if (!root || root.localName !== 'Piece') return null;
  const LET = 'CDEFGAB';
  const ch = (el, tag) => el ? [...el.children].filter(c => c.localName === tag) : [];
  const c1 = (el, tag) => ch(el, tag)[0] || null;
  const tx = (el, tag) => { const c = tag ? c1(el, tag) : el; return c ? c.textContent.trim() : ''; };
  const gd = c1(root, 'GeneralData');
  const title = tx(gd, 'Title') || (fileName || 'Untitled').replace(/\.cmme(\.xml)?$/i, '');
  const source = tx(gd, 'Section');
  const editor = tx(gd, 'Editor');
  const pubNotes = tx(gd, 'PublicNotes');
  const notes = tx(gd, 'Notes');
  let composer = tx(gd, 'Composer'), attributed = false;
  { const m = /^\((.*)\)$/.exec(composer); if (m) { composer = m[1].trim(); attributed = true; } }

  const ext = defaultExt();
  if (editor) ext.credits.editor = editor;
  if (source) ext.credits.source = source;
  if (pubNotes) ext.credits.publicNotes = pubNotes;
  if (notes) ext.credits.notes = notes;

  const vd = c1(root, 'VoiceData');
  const names = ch(vd, 'Voice').map(v => tx(v, 'Name'));
  const n = Math.max(+tx(vd, 'NumVoices') || 0, names.length);
  const voices = Array.from({length: n}, (_, i) => ({
    name: names[i] || (i === 0 && n > 1 ? 'Superius' : 'Voice ' + (i + 1)),
    abbr: '', kclef: null, oclef: null,
    events: [], mets: [], keys: [], clefs: [], verses: 0, t: 0
  }));

  const pitchOf = el => {
    const L = tx(el, 'LetterName').toUpperCase(), o = +tx(el, 'OctaveNum');
    if (!L || isNaN(o)) return null;
    const li = LET.indexOf(L);
    if (li < 0) return null;
    return 7 * (o + (L === 'A' || L === 'B' ? 0 : 1)) + li;
  };
  const len = el => { const l = c1(el, 'Length'); return l ? (+tx(l, 'Num') || 0) / (+tx(l, 'Den') || 1) : 0; };
  const TYPE_G = {Maxima: 'Mx', Longa: 'L', Brevis: 'B', Semibrevis: 'S', Minima: 'M', Semiminima: 'Sm', Fusa: 'F', Semifusa: 'Sf'};
  const KNOWN_EV = new Set(['MultiEvent','VariantReadings','Clef','Mensuration','Dot','Note','Rest','Custos','Lacuna','Annotation','LineEnd','Barline','ColorChange','ModernKeySignature','Proportion']);

  /* find base TempoChange from the first Mensuration in Voice 1 (default 1) */
  let baseTc = 1;
  {
    const firstMs = ch(root, 'MusicSection').map(ms => c1(ms, 'MensuralMusic')).find(Boolean);
    if (firstMs) {
      const v0 = ch(firstMs, 'Voice')[0];
      const m0 = v0 && ch(c1(v0, 'EventList') || v0, 'Mensuration')[0];
      const tcEl = m0 && c1(c1(m0, 'MensInfo'), 'TempoChange');
      if (tcEl) {
        const a = +tx(tcEl, 'Num') || 1, b = +tx(tcEl, 'Den') || 1;
        if (a > 0 && b > 0) baseTc = a / b;
      }
    }
  }

  const bars = [], sections = [];
  let t0 = 0;

  for (const ms of ch(root, 'MusicSection')) {
    /* Plainchant section: convert CMME plainchant notes/clefs/syllables into GABC so it renders as its own 4-line chant system */
    const pcSec = c1(ms, 'Plainchant');
    if (pcSec) {
      const pcTitle = tx(pcSec, 'Title') || tx(ms, 'Title') || 'Plainchant';
      let gabcParts = [];
      let clefStep = 28, clefLine = 4, hasClef = false; /* default c4: C4 on line 4 */
      const stepToGabc = stp => {
        const bottomStep = clefStep - 2 * (clefLine - 1);
        const pos = stp - bottomStep; /* 0 = line 1 = 'd' */
        const idx = Math.max(0, Math.min(12, pos + 3));
        return String.fromCharCode('a'.charCodeAt(0) + idx);
      };
      const pcVoices = ch(pcSec, 'Voice');
      const pcEvl = (pcVoices[0] && (c1(pcVoices[0], 'EventList') || pcVoices[0])) || c1(pcSec, 'EventList') || pcSec;
      let curSyl = '', curNotes = '';
      const flushSyl = () => {
        if (curSyl || curNotes) { gabcParts.push((curSyl || '') + '(' + curNotes + ')'); curSyl = ''; curNotes = ''; }
      };
      for (const el of [...pcEvl.children]) {
        const tg = el.localName;
        if (tg === 'Clef') {
          flushSyl();
          const app = tx(el, 'Appearance').toLowerCase(), loc = +tx(el, 'StaffLoc') || 7;
          if (app === 'c' || app === 'f') {
            clefLine = Math.max(1, Math.min(4, Math.round((loc + 1) / 2)));
            clefStep = app === 'f' ? 24 : 28;
            gabcParts.push(`(${app}${clefLine})`);
            hasClef = true;
          }
        } else if (tg === 'Note') {
          const stp = pitchOf(el);
          const mt = c1(el, 'ModernText');
          const syl = mt ? tx(mt, 'Syllable') : '';
          if (syl) { flushSyl(); curSyl = syl + (c1(mt, 'WordEnd') ? '' : '-'); }
          if (stp !== null) curNotes += stepToGabc(stp);
        } else if (tg === 'Dot') {
          curNotes += '.';
        } else if (tg === 'Barline') {
          flushSyl();
          gabcParts.push('(::)');
        }
      }
      flushSyl();
      if (!hasClef && gabcParts.length) gabcParts.unshift('(c4)');
      const gabc = gabcParts.length ? gabcParts.join(' ') : [...pcSec.getElementsByTagName('*')].filter(x => x.localName === 'Syllable' || x.localName === 'Text').map(x => x.textContent.trim()).filter(Boolean).join(' ');
      ext.chants.push({t: rt(t0), title: pcTitle, gabc});
      continue;
    }
    const mm = c1(ms, 'MensuralMusic');
    if (!mm) continue;
    let secEnd = t0;
    const msVoices = ch(mm, 'Voice');

    for (const vx of msVoices) {
      const vi = (+tx(vx, 'VoiceNum') || 1) - 1, V = voices[vi];
      if (!V) continue;
      /* a voice that was silent in the sections before (not written there at all) rests until this one starts */
      { const lastE = V.events[V.events.length - 1], end = lastE ? rt(lastE.t + lastE.d) : 0;
        if (t0 - end > EPS) V.events.push({t: end, d: rt(t0 - end), rest: true, syl: [], gap: true}); }
      let t = t0, effP = 1, curTc = baseTc, propF = 1, curInk = '', curSign = 'C', open = false;
      let sig = V.keys.length ? Object.assign({}, V.keys[V.keys.length - 1].alts) : {};
      let sigDirty = false;
      const pendingAcc = {};
      const evs = [];

      const parseNoteEl = e => {
        const lMin = len(e), d = rt((lMin / 2) / (effP * propF));
        if (d <= 0) return null;
        const ev = {t: rt(t), d, syl: []};
        if (e.localName === 'Rest') {
          ev.rest = true;
          const bot = +tx(e, 'BottomStaffLine'), sp = +tx(e, 'NumSpaces');
          if (bot > 0 && sp > 0) ext.rests[vi + ':' + ev.t] = {bot, sp};
          return ev;
        }
        ev.step = pitchOf(e);
        if (ev.step === null) { ev.rest = true; delete ev.step; return ev; }
        const L = tx(e, 'LetterName').toLowerCase(), ma = c1(e, 'ModernAccidental'), s0 = sig[L] || 0;
        const a = ma ? Math.max(-1, Math.min(1, Math.round(+tx(ma, 'PitchOffset') || 0))) : 0;
        if (L in pendingAcc) {
          ev.alt = pendingAcc[L];
          ev.ed = false;
          delete pendingAcc[L];
        } else {
          ev.alt = a === s0 ? null : a;
          ev.ed = a !== s0;
        }
        if (c1(e, 'Colored')) ev.colH = true;
        else if (curInk) ev.look = curInk;
        if (c1(e, 'Corona')) ev.ferm = true;
        if (c1(e, 'Signum')) ev.signum = true;
        const stemEl = c1(e, 'Stem');
        if (stemEl) {
          const dir = tx(stemEl, 'Dir').toLowerCase(), side = tx(stemEl, 'Side').toLowerCase();
          if (dir === 'up') ev.stemDirOvr = 'u';
          else if (dir === 'down') ev.stemDirOvr = 'd';
          else if (dir === 'none') ev.stemDirOvr = 'n';
          if (side === 'left') ev.stemSideOvr = 'l';
          else if (side === 'right') ev.stemSideOvr = 'r';
        }
        const ligEl = c1(e, 'Lig');
        if (ligEl) {
          ev.ligNext = true;
          const lk = tx(ligEl).toLowerCase();
          if (lk === 'recta' || lk === 'obliqua') ext.ligKind[vi + ':' + ev.t] = lk;
        }
        const tp = tx(e, 'Type'), g = TYPE_G[tp];
        if (tp === 'Longa' || tp === 'Maxima') ev.longa = true;
        if (g) {
          const mi = mensInfo(curSign), nomMin = (nomW(g, mi.T, mi.P, mi.M, mi.X) || 0) * 2;
          if (nomMin > 0) {
            if (!ev.colH && Math.abs(lMin - 2 * nomMin) < 1e-4) ev.altd = true;
            else if (!ev.colH && Math.abs(lMin - 1.5 * nomMin) < 1e-4) ev.isDottedAdd = true;
          }
        }
        const mt = c1(e, 'ModernText');
        if (mt && tx(mt, 'Syllable')) {
          const end = !!c1(mt, 'WordEnd');
          ev.syl = [(open ? '-' : '') + tx(mt, 'Syllable') + (end ? '' : '-')];
          V.verses = Math.max(V.verses, 1);
          open = !end;
        }
        const ot = c1(e, 'OriginalText');
        if (ot && (tx(ot, 'Text') || tx(ot))) ext.origText[vi + ':' + ev.t] = tx(ot, 'Text') || tx(ot);
        return ev;
      };

      const flushSig = () => {
        if (!sigDirty) return;
        const raw = Object.entries(sig).map(([l, a]) => l + (a < 0 ? '-' : '#')).join('');
        V.keys.push({t: rt(t), alts: Object.assign({}, sig), raw, ei: V.events.length + evs.length});
        sigDirty = false;
      };

      const walk = list => { for (const e of list) {
        const tag = e.localName;
        /* notes sounding together in one voice (a chord, divisi): one event with the others as its chord. Where some are
           coloured and others not, the colour only tells the supplementary note from the main one (Clemens Goldberg's
           editions): the chord takes the white note's value and the black note is shown black, for the eye only */
        if (tag === 'MultiEvent') {
          flushSig();
          const kids = [...e.children], noteEls = kids.filter(c => c.localName === 'Note');
          const otherEls = kids.filter(c => c.localName !== 'Note' && c.localName !== 'Rest');
          if (otherEls.length) walk(otherEls);
          if (!noteEls.length) { walk(kids.filter(c => c.localName === 'Rest')); continue; }
          const grp = noteEls.map(parseNoteEl).filter(q => q && !q.rest);
          if (!grp.length) continue;
          const mixed = grp.some(q => q.colH) && grp.some(q => !q.colH);
          const cand = mixed ? grp.filter(q => !q.colH) : grp;
          const main = cand.reduce((a, q) => q.d > a.d ? q : a, cand[0]);
          const others = grp.filter(q => q !== main && q.step !== main.step);
          const sylSrc = grp.find(q => q.syl && q.syl.length);
          if (sylSrc) main.syl = sylSrc.syl;
          if (grp.some(q => q.ligNext)) main.ligNext = true;
          if (grp.some(q => q.ferm)) main.ferm = true;
          if (grp.some(q => q.signum)) main.signum = true;
          if (others.length) {
            const seen = new Set([main.step]);
            const chord = [];
            for (const q of others) {
              if (seen.has(q.step)) continue;
              seen.add(q.step);
              const co = {step: q.step, alt: q.alt, ed: q.ed};
              if (mixed && q.colH) co.look = 'black';
              else if (q.look) co.look = q.look;
              chord.push(co);
            }
            if (chord.length) { chord.sort((a, b) => a.step - b.step); main.chord = chord; }
          }
          main.t = rt(t);
          evs.push(main); t = rt(t + main.d);
          continue;
        }
        if (tag === 'VariantReadings') {
          const rds = ch(e, 'Reading');
          const defRd = rds.find(r => ch(r, 'VariantVersionID').some(x => x.textContent.trim().toUpperCase() === 'DEFAULT')) || rds[0];
          const vStart = rt(t), evIdxBefore = evs.length;
          if (defRd) walk([...(c1(defRd, 'Music') || defRd).children]);
          const vEnd = rt(t);
          const defEvents = evs.slice(evIdxBefore).map(ev => ({d: ev.d, kd: ev.kd, step: ev.step, alt: ev.alt, rest: !!ev.rest, ed: !!ev.ed, look: ev.look || ''}));
          const altReadings = [];
          for (const r of rds) {
            const vids = ch(r, 'VariantVersionID').map(x => x.textContent.trim()).filter(Boolean);
            const ver = vids.join(', ') || 'Alt';
            const rMusic = c1(r, 'Music') || r;
            const isDef = r === defRd || ver.toUpperCase() === 'DEFAULT';
            let rEvents = [];
            if (isDef) {
              rEvents = defEvents.map(x => Object.assign({}, x));
            } else {
              for (const child of [...rMusic.children]) {
                if (child.localName === 'Note' || child.localName === 'Rest') {
                  const pe = parseNoteEl(child);
                  if (pe) rEvents.push({d: pe.d, kd: pe.kd, step: pe.step, alt: pe.alt, rest: !!pe.rest, ed: !!pe.ed, look: pe.look || ''});
                }
              }
            }
            const rNotes = rEvents.map(ev => ev.rest ? 'rest' : ('CDEFGAB'[((ev.step % 7) + 7) % 7] + (Math.floor(ev.step / 7) + 1) + (ev.alt === -1 ? '♭' : ev.alt === 1 ? '♯' : '')));
            altReadings.push({ver: isDef ? 'Default' : ver, summary: rNotes.join(' '), events: rEvents, xml: new XMLSerializer().serializeToString(r)});
          }
          if (altReadings.length > 1) {
            ext.variants.push({id: 'v' + (ext.variants.length + 1), vi, t: vStart, endT: vEnd, readings: altReadings});
          }
          continue;
        }
        if (tag === 'Clef') {
          const app = tx(e, 'Appearance'), loc = +tx(e, 'StaffLoc'), pc = c1(e, 'Pitch');
          if (c1(e, 'Signature') && pc) {
            const L = tx(pc, 'LetterName').toLowerCase();
            if (/^Bmol/i.test(app)) { sig[L] = -1; sigDirty = true; }
            else if (/^(Diesis|Sharp)/i.test(app)) { sig[L] = 1; sigDirty = true; }
          } else if (pc && /^(Bmol|Diesis|Sharp|Bqua|Natural)/i.test(app)) {
            /* CMME encodes inline source-written accidentals as <Clef> without <Signature/> */
            const L = tx(pc, 'LetterName').toLowerCase();
            pendingAcc[L] = /^Bmol/i.test(app) ? -1 : /^(Diesis|Sharp)/i.test(app) ? 1 : 0;
          } else if (/^[CFG]$/.test(app) && loc % 2) {
            const cName = app + ((loc + 1) / 2);
            if (!V.oclef && (t < EPS || !V.events.some(x => !x.rest) && !evs.some(x => !x.rest))) V.oclef = cName;   /* a voice that comes in later: its first clef */
            if (KERN_CLEF[cName]) V.clefs.push({t: rt(t), c: cName, ei: V.events.length + evs.length});
          }
          continue;
        }
        if (tag === 'Proportion') {
          const n1 = +tx(e, 'Num'), d1 = +tx(e, 'Den');
          if (n1 > 0 && d1 > 0) propF *= n1 / d1;
          continue;
        }
        if (tag === 'ColorChange') {
          const pc = c1(e, 'PrimaryColor') || e;
          const colTxt = (tx(pc, 'Color') || tx(pc) || '').toLowerCase();
          const fillTxt = (tx(pc, 'Fill') || '').toLowerCase();
          if (colTxt.includes('red')) curInk = 'red';
          else if (colTxt.includes('white') || fillTxt === 'void') curInk = 'white';
          else if (colTxt.includes('black') && fillTxt === 'full') curInk = 'black';
          else curInk = '';
          try { ext.pass.push(new XMLSerializer().serializeToString(e)); } catch (err) {}
          continue;
        }
        if (tag === 'Mensuration') {
          flushSig();
          propF = 1;
          const sg = c1(e, 'Sign'), num = c1(e, 'Number'), minf = c1(e, 'MensInfo');
          let sign = '';
          if (sg) {
            sign = tx(sg, 'MainSymbol') === 'O' ? 'O' : 'C';
            if (c1(sg, 'Dot')) sign += '.';
            if (+tx(sg, 'Strokes') > 0) sign += '|';
          }
          if (num && +tx(num, 'Num')) {
            const n1 = +tx(num, 'Num'), d1 = +tx(num, 'Den');
            sign += d1 > 0 && d1 !== 1 ? n1 + '/' + d1 : String(n1);
          }
          if (!sign && minf) {
            const tp = +tx(minf, 'Tempus') || 2, pr = +tx(minf, 'Prolatio') || 2;
            sign = (tp === 3 ? 'O' : 'C') + (pr === 3 ? '.' : '');
          }
          if (!sign) continue;
          /* In CMME, each <Mensuration> resets TempoChange to 1/1 unless explicitly specified in <MensInfo><TempoChange> */
          curTc = 1;
          if (minf) {
            if (+tx(minf, 'ModusMinor') === 3) sign += ';mp';
            if (+tx(minf, 'ModusMaior') === 3) sign += ';xp';
            const tcEl = c1(minf, 'TempoChange');
            if (tcEl) {
              const a = +tx(tcEl, 'Num') || 1, b = +tx(tcEl, 'Den') || 1;
              if (a > 0 && b > 0) curTc = a / b;
            }
          }
          {
            const targetP = curTc / baseTc;
            const baseP = mensInfo(sign).baseP;
            const sfVal = targetP / baseP;
            if (Math.abs(sfVal - 1) > 1e-5) sign += ';sf=' + fracStr(sfVal);
          }
          curSign = sign;
          effP = mensInfo(sign).p;
          V.mets.push({t: rt(t), sign, ei: V.events.length + evs.length});
          continue;
        }
        if (tag === 'Dot') {
          const prev = evs[evs.length - 1];
          if (prev && !prev.rest && !prev.isDottedAdd) prev.dd = true;
          continue;
        }
        if (tag === 'Custos') {
          const stp = pitchOf(e);
          if (stp !== null) ext.custos.push({vi, t: rt(t), step: stp});
          continue;
        }
        if (tag === 'Lacuna') {
          const ld = len(e) ? rt((len(e) / 2) / effP) : 2;
          ext.lacunae.push({vi, t: rt(t), d: ld, label: tx(e, 'Text') || '[lacuna]'});
          continue;
        }
        if (tag === 'Annotation') {
          const atx = tx(e, 'Text') || tx(e);
          if (atx) ext.ann.push({id: 'a' + (ext.ann.length + 1), vi, t: rt(t), text: atx});
          continue;
        }
        if (tag === 'Note' || tag === 'Rest') {
          flushSig();
          const ev = parseNoteEl(e);
          if (ev) { evs.push(ev); t = rt(t + ev.d); }
          continue;
        }
        if (!KNOWN_EV.has(tag)) {
          try { ext.pass.push(new XMLSerializer().serializeToString(e)); } catch (err) {}
        }
      } };

      walk([...(c1(vx, 'EventList') || vx).children]);
      flushSig();
      let lig = 0, lid = 0;
      for (let k = 0; k < evs.length; k++) {
        const e = evs[k];
        if (e.rest) { lig = 0; continue; }
        if (!lig && e.ligNext) lig = ++lid + vi * 1000;
        if (lig) e.lig = lig;
        if (!e.ligNext) lig = 0;
        delete e.ligNext;
      }
      V.events.push(...evs);
      V.end = rt(t);
      secEnd = Math.max(secEnd, t);
    }

    secEnd = rt(secEnd);
    let fin = secEnd;
    for (const V of voices) {
      const last = [...V.events].reverse().find(e => e.t >= t0 - EPS && !e.rest);
      if (last && last.longa) { last.long = true; fin = Math.min(fin, last.t); }
    }
    const ref = voices.find(V => V.mets.some(m => m.t >= t0 - EPS)) || voices[0];
    const ms0 = ref ? ref.mets.filter(m => m.t >= t0 - EPS && m.t < secEnd - EPS) : [];
    ms0.forEach((m, k) => {
      const mi = mensInfo(m.sign);
      const br = rt(mi.T * (mi.P === 3 ? 1.5 : 1) / mi.p), to = k + 1 < ms0.length ? ms0[k + 1].t : secEnd;
      if (br > EPS) {
        for (let b = rt(m.t + br); b < to - EPS; b = rt(b + br)) if (b <= fin + EPS) bars.push({t: b, type: 'single'});
      }
      if (to < secEnd - EPS) bars.push({t: rt(to), type: 'single'});
    });
    if (t0 > EPS) bars.push({t: rt(t0), type: 'double'});
    t0 = secEnd;
  }

  for (const V of voices) {
    /* and one silent in the last sections rests to the end */
    { const lastE = V.events[V.events.length - 1], end = lastE ? rt(lastE.t + lastE.d) : 0;
      if (lastE && t0 - end > EPS && !(lastE.long && t0 - lastE.t < 2 * lastE.d + EPS)) V.events.push({t: end, d: rt(t0 - end), rest: true, syl: [], gap: true}); }
    V.events.forEach(e => { delete e.longa; delete e.isDottedAdd; delete e.gap; });
    if (!V.clefs.length || V.clefs[0].t > EPS) {
      const c0 = !V.oclef ? 'G2' : /^F/.test(V.oclef) ? 'F4' : /^(G|C1|C2)/.test(V.oclef) ? 'G2' : 'Gv2';
      V.clefs.unshift({t: 0, c: c0, ei: 0});
    }
    V.kclef = V.clefs[0].c;
  }
  const activeVoices = voices.filter(v => v.events.length);
  if (!activeVoices.length) return null;
  const meta = {OTL: title};
  if (composer) meta[attributed ? 'COA' : 'COM'] = composer;
  if (editor && !/^editor$/i.test(editor.trim())) { meta.ENC = editor; meta.EED = editor; }   /* CMME's one name: transcription and edition ("Editor" is CMME's empty placeholder) */
  if (source) meta.SMS = source;
  if (pubNotes || notes) meta.ONB = [pubNotes, notes].filter(Boolean).join(' | ');
  meta['RDF**kern'] = '@ = coloured (black) note; N = shown black only (no effect on the value)';

  const P = {
    title, composer, attributed,
    voices: activeVoices,
    bars: bars.filter((b, idx, arr) => b.t > EPS && b.t < t0 - EPS && arr.findIndex(q => eq(q.t, b.t)) === idx).sort((a, b) => a.t - b.t),
    sections, end: rt(t0), meta, barNums: [], ext
  };
  return writeKern(P);
}

/* Full CMME 0.95 XML exporter: writes back all mensural information, credits, extensions, and pass-through */
function exportCMME(P){
  const xe = s => String(s || '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  const ext = ensureExt(P);
  const LET = 'CDEFGAB';
  const G_TYPE = {Mx: 'Maxima', L: 'Longa', B: 'Brevis', S: 'Semibrevis', M: 'Minima', Sm: 'Semiminima', F: 'Fusa', Sf: 'Semifusa'};
  const stepToLO = step => {
    const L = LET[((step % 7) + 7) % 7];
    const oct = Math.floor(step / 7) - (L === 'A' || L === 'B' ? 0 : 1);
    return [L, oct];
  };
  const out = [];
  out.push('<?xml version="1.0" encoding="UTF-8"?>');
  out.push('<Piece xmlns="http://www.cmme.org" CMMEversion="0.95">');
  out.push('  <GeneralData>');
  out.push(`    <Title>${xe(P.title || 'Untitled')}</Title>`);
  if (ext.credits.source) out.push(`    <Section>${xe(ext.credits.source)}</Section>`);
  if (P.composer) out.push(`    <Composer>${xe(P.attributed ? '(' + P.composer + ')' : P.composer)}</Composer>`);
  if (ext.credits.editor) out.push(`    <Editor>${xe(ext.credits.editor)}</Editor>`);
  if (ext.credits.publicNotes || ext.credits.notes) out.push(`    <PublicNotes>${xe(ext.credits.publicNotes || ext.credits.notes)}</PublicNotes>`);
  if (ext.credits.licence) out.push(`    <Notes>${xe(ext.credits.licence)}</Notes>`);
  out.push('  </GeneralData>');
  out.push('  <VoiceData>');
  out.push(`    <NumVoices>${P.voices.length}</NumVoices>`);
  P.voices.forEach(v => {
    out.push(`    <Voice><Name>${xe(v.name || 'Voice')}</Name></Voice>`);
  });
  out.push('  </VoiceData>');

  if (ext.variants.length) {
    const vers = [...new Set(ext.variants.flatMap(vr => (vr.readings || []).map(r => r.ver)).filter(Boolean))];
    if (vers.length) {
      out.push('  <VariantVersionData>');
      vers.forEach(ver => out.push(`    <VariantVersion><ID>${xe(ver)}</ID></VariantVersion>`));
      out.push('  </VariantVersionData>');
    }
  }

  out.push('  <MusicSection>');
  out.push('    <MensuralMusic>');
  out.push(`      <NumVoices>${P.voices.length}</NumVoices>`);
  P.voices.forEach((v, vi) => {
    out.push('      <Voice>');
    out.push(`        <VoiceNum>${vi + 1}</VoiceNum>`);
    out.push('        <EventList>');
    const emitClef = c => {
      const m = String(c || 'G2').match(/^([CFG])v?(\d)$/);
      if (!m) return;
      out.push(`          <Clef><Appearance>${m[1]}</Appearance><StaffLoc>${(+m[2]) * 2 - 1}</StaffLoc></Clef>`);
    };
    const emitKey = alts => {
      for (const [l, a] of Object.entries(alts || {})) {
        if (!a) continue;
        const app = a < 0 ? 'Bmol' : 'Diesis';
        out.push(`          <Clef><Appearance>${app}</Appearance><StaffLoc>3</StaffLoc><Pitch><LetterName>${l.toUpperCase()}</LetterName><OctaveNum>3</OctaveNum></Pitch><Signature/></Clef>`);
      }
    };
    const emitMens = sign => {
      const mi = mensInfo(sign), s = mensBase(sign);
      const main = /O/.test(s) ? 'O' : 'C', dot = /\./.test(s), strokes = /\|/.test(s) ? 1 : 0;
      const [tn, td] = toFrac(mi.p);
      out.push('          <Mensuration>');
      out.push(`            <Sign><MainSymbol>${main}</MainSymbol>${dot ? '<Dot/>' : ''}${strokes ? '<Strokes>1</Strokes>' : ''}</Sign>`);
      const fr = s.match(/(\d+)\s*\/\s*(\d+)/), nm = fr ? '' : (s.match(/\d+/) || [''])[0];
      if (fr) out.push(`            <Number><Num>${fr[1]}</Num><Den>${fr[2]}</Den></Number>`);
      else if (nm) out.push(`            <Number><Num>${nm}</Num><Den>1</Den></Number>`);
      out.push(`            <MensInfo><Prolatio>${mi.P}</Prolatio><Tempus>${mi.T}</Tempus><ModusMinor>${mi.M}</ModusMinor><ModusMaior>${mi.X}</ModusMaior><TempoChange><Num>${tn}</Num><Den>${td}</Den></TempoChange></MensInfo>`);
      out.push('          </Mensuration>');
    };

    const c0 = v.oclef || v.kclef || (v.clefs[0] && v.clefs[0].c) || 'G2';
    emitClef(c0);
    if (v.keys[0] && v.keys[0].t < EPS) emitKey(v.keys[0].alts);
    if (v.mets[0] && v.mets[0].t < EPS) emitMens(v.mets[0].sign);

    const syms = notate(P, v, 'real');
    for (let k = 0; k < syms.length; k++) {
      const s = syms[k], ek = vi + ':' + rt(s.t);
      if (s.t > EPS) {
        const cf = v.clefs.find(q => q.t > EPS && eq(q.t, s.t));
        if (cf) emitClef(cf.c);
        const kf = v.keys.find(q => q.t > EPS && eq(q.t, s.t));
        if (kf) emitKey(kf.alts);
        const mf = v.mets.find(q => q.t > EPS && eq(q.t, s.t));
        if (mf) emitMens(mf.sign);
      }
      for (const cu of ext.custos) {
        if (cu.vi === vi && eq(cu.t, s.t)) {
          const [L, oc] = stepToLO(cu.step);
          out.push(`          <Custos><LetterName>${L}</LetterName><OctaveNum>${oc}</OctaveNum></Custos>`);
        }
      }
      for (const lac of ext.lacunae) {
        if (lac.vi === vi && eq(lac.t, s.t)) {
          const [ln, ld] = toFrac((lac.d || 2) * 2);
          out.push(`          <Lacuna><Length><Num>${ln}</Num><Den>${ld}</Den></Length><Text>${xe(lac.label || '[lacuna]')}</Text></Lacuna>`);
        }
      }
      for (const an of ext.ann) {
        if (an.vi === vi && eq(an.t, s.t)) {
          out.push(`          <Annotation><Text>${xe(an.text)}</Text></Annotation>`);
        }
      }
      const mi = mensInfo(s.sign || metAt(v, s.t));
      const lMin = rt(s.d * mi.p * 2);
      const [ln, ld] = toFrac(lMin, 64);
      const tp = G_TYPE[s.g] || 'Semibrevis';
      if (s.rest) {
        const ro = ext.rests[ek];
        out.push(`          <Rest><Type>${tp}</Type><Length><Num>${ln}</Num><Den>${ld}</Den></Length>${ro ? `<BottomStaffLine>${ro.bot}</BottomStaffLine><NumSpaces>${ro.sp}</NumSpaces>` : ''}</Rest>`);
        continue;
      }
      const emitNote = (step, alt, isMain, ind) => {
        const [L, oc] = stepToLO(step);
        let nx = `${ind}<Note><Type>${tp}</Type><Length><Num>${ln}</Num><Den>${ld}</Den></Length><LetterName>${L}</LetterName><OctaveNum>${oc}</OctaveNum>`;
        if (isMain && (s.col || s.look === 'black' || s.look === 'red')) nx += '<Colored/>';
        if (isMain && s.lig && k + 1 < syms.length && syms[k + 1].lig === s.lig && !syms[k + 1].rest) {
          const lk = ext.ligKind[ek] === 'obliqua' ? 'Obliqua' : 'Recta';
          nx += `<Lig>${lk}</Lig>`;
        }
        if (isMain && (s.stemDirOvr || s.stemSideOvr)) {
          const dMap = {u: 'Up', d: 'Down', n: 'None'}, sMap = {l: 'Left', r: 'Right'};
          nx += `<Stem>${s.stemDirOvr ? `<Dir>${dMap[s.stemDirOvr]}</Dir>` : ''}${s.stemSideOvr ? `<Side>${sMap[s.stemSideOvr]}</Side>` : ''}</Stem>`;
        }
        if (alt !== null && alt !== undefined) nx += `<ModernAccidental><PitchOffset>${alt}</PitchOffset></ModernAccidental>`;
        if (isMain && s.ferm) nx += '<Corona/>';
        if (isMain && s.signum) nx += '<Signum/>';
        if (isMain && s.syl && s.syl[0] && s.syl[0] !== '.') {
          const raw = s.syl[0], wEnd = !/-$/.test(raw);
          const clean = raw.replace(/^-|-$/g, '');
          nx += `<ModernText><Syllable>${xe(clean)}</Syllable>${wEnd ? '<WordEnd/>' : ''}</ModernText>`;
        }
        if (isMain && ext.origText[ek]) nx += `<OriginalText><Text>${xe(ext.origText[ek])}</Text></OriginalText>`;
        nx += '</Note>';
        out.push(nx);
      };
      if (s.chord && s.chord.length) {
        out.push('          <MultiEvent>');
        emitNote(s.step, s.alt, true, '            ');
        for (const c of s.chord) emitNote(c.step, c.alt, false, '            ');
        out.push('          </MultiEvent>');
      } else {
        emitNote(s.step, s.alt, true, '          ');
      }
      if (s.dot || s.dd || s.pa) out.push('          <Dot/>');
    }
    out.push('        </EventList>');
    out.push('      </Voice>');
  });
  out.push('    </MensuralMusic>');
  out.push('  </MusicSection>');
  for (const ch of ext.chants) {
    out.push(`  <MusicSection><Plainchant><Title>${xe(ch.title || 'Plainchant')}</Title><Text>${xe(ch.gabc || '')}</Text></Plainchant></MusicSection>`);
  }
  out.push('</Piece>');
  return out.join('\n') + '\n';
}
/* MEI (.mei) importer: supports both CMN (measure-based) and Mensural MEI (CRIM, Verovio, Measuring Polyphony, etc.) */
function meiToKern(txt, fileName){
  const doc = new DOMParser().parseFromString(txt, 'application/xml');
  if (doc.querySelector('parsererror')) throw new Error('This MEI file could not be parsed as XML.');
  const byLocal = (root, name) => {
    const out = [];
    const walk = el => { for (const c of el.children) { if (c.localName === name) out.push(c); walk(c); } };
    if (root) walk(root);
    return out;
  };
  const firstLocal = (root, name) => byLocal(root, name)[0] || null;
  const attr = (el, k) => el && el.getAttribute(k);
  const titleEl = firstLocal(firstLocal(doc, 'meiHead'), 'title');
  const title = (titleEl && titleEl.textContent.trim()) || (fileName || 'Untitled').replace(/\.mei(\.xml)?$/i, '');
  let composer = '';
  const compEl = firstLocal(firstLocal(doc, 'meiHead'), 'composer') || byLocal(firstLocal(doc, 'meiHead'), 'persName').find(e => /comp/i.test(attr(e, 'role') || ''));
  if (compEl) composer = compEl.textContent.trim();

  const clefMap = (shape, line, dis, disPlace) => {
    const sh = (shape || 'G').toUpperCase(), ln = line || (sh === 'F' ? '4' : sh === 'C' ? '3' : '2');
    if (sh === 'G' && ln === '2' && dis === '8' && disPlace === 'below') return 'Gv2';
    const k = sh + ln;
    return KERN_CLEF[k] ? k : (sh === 'F' ? 'F4' : sh === 'C' ? 'C3' : 'G2');
  };
  const keySigAlts = sig => {
    const m = /^(\d+)([fs])$/i.exec(String(sig || '').trim());
    if (!m) return {};
    const n = Math.min(7, +m[1]), sharp = m[2].toLowerCase() === 's';
    const ord = sharp ? 'fcgdaeb' : 'beadgcf';
    const alts = {};
    for (let i = 0; i < n; i++) alts[ord[i]] = sharp ? 1 : -1;
    return alts;
  };
  const mensFromEl = el => {
    if (!el) return null;
    const sign = attr(el, 'mensur.sign') || attr(el, 'sign');
    const slash = attr(el, 'mensur.slash') || attr(el, 'slash');
    const dot = attr(el, 'mensur.dot') || attr(el, 'dot');
    const T = +(attr(el, 'mensur.tempus') || attr(el, 'tempus') || 0);
    const P = +(attr(el, 'mensur.prolatio') || attr(el, 'prolatio') || 0);
    if (sign) {
      let s = sign.toUpperCase() === 'O' ? 'O' : 'C';
      if (dot === 'true' || dot === '1' || P === 3) s += '.';
      if (slash && slash !== '0' && slash !== 'false') s += '|';
      return s;
    }
    if (T || P) return (T === 3 ? 'O' : 'C') + (P === 3 ? '.' : '');
    const mc = attr(el, 'meter.count') || attr(el, 'count'), mu = attr(el, 'meter.unit') || attr(el, 'unit');
    const ms = attr(el, 'meter.sym') || attr(el, 'sym');
    if (ms === 'cut') return 'C|';
    if (ms === 'common') return 'C';
    if (mc && mu) {
      const len = +mc / +mu;
      return eq(len, 1.5) || (+mc === 3 && +mu <= 2) ? 'O' : 'C';
    }
    return null;
  };

  /* Collect staffDefs from the first scoreDef */
  const sdefs = new Map();
  const sdefOrder = [];
  const scoreDef = firstLocal(doc, 'scoreDef');
  const globKey = scoreDef ? (attr(scoreDef, 'key.sig') || attr(scoreDef, 'keysig') || '') : '';
  const globMens = mensFromEl(scoreDef);
  const globMeterLen = scoreDef && attr(scoreDef, 'meter.count') && attr(scoreDef, 'meter.unit') ? (+attr(scoreDef, 'meter.count') / +attr(scoreDef, 'meter.unit')) : 2;
  for (const sd of byLocal(doc, 'staffDef')) {
    const n = attr(sd, 'n') || String(sdefOrder.length + 1);
    if (sdefs.has(n)) continue;
    const lblEl = firstLocal(sd, 'label');
    const name = attr(sd, 'label') || (lblEl && lblEl.textContent.trim()) || ('Voice ' + n);
    const clefEl = firstLocal(sd, 'clef');
    const cShape = attr(sd, 'clef.shape') || (clefEl && attr(clefEl, 'shape')) || 'G';
    const cLine = attr(sd, 'clef.line') || (clefEl && attr(clefEl, 'line')) || '2';
    const cDis = attr(sd, 'clef.dis') || (clefEl && attr(clefEl, 'dis')) || '';
    const cDisP = attr(sd, 'clef.dis.place') || (clefEl && attr(clefEl, 'dis.place')) || '';
    const kSig = attr(sd, 'key.sig') || attr(sd, 'keysig') || globKey;
    const mens = mensFromEl(sd) || mensFromEl(firstLocal(sd, 'mensur')) || globMens || 'C';
    const mc = attr(sd, 'meter.count'), mu = attr(sd, 'meter.unit');
    const meterLen = mc && mu ? (+mc / +mu) : globMeterLen;
    sdefs.set(n, {n, name, clef: clefMap(cShape, cLine, cDis, cDisP), alts: keySigAlts(kSig), mens, meterLen});
    sdefOrder.push(n);
  }
  if (!sdefOrder.length) {
    const seen = new Set();
    for (const stEl of byLocal(doc, 'staff')) { const n = attr(stEl, 'n') || '1'; if (!seen.has(n)) { seen.add(n); sdefs.set(n, {n, name: 'Voice ' + n, clef: 'G2', alts: {}, mens: 'C', meterLen: 2}); sdefOrder.push(n); } }
  }
  if (!sdefOrder.length) throw new Error('No music staves found in this MEI file.');

  /* Collect tie and fermata control events referenced by xml:id */
  const tieStarts = new Set(), tieEnds = new Set(), fermIds = new Set();
  for (const t of byLocal(doc, 'tie')) {
    const s = (attr(t, 'startid') || '').replace(/^#/, ''), e = (attr(t, 'endid') || '').replace(/^#/, '');
    if (s) tieStarts.add(s);
    if (e) tieEnds.add(e);
  }
  for (const fm of byLocal(doc, 'fermata')) {
    const s = (attr(fm, 'startid') || '').replace(/^#/, '');
    if (s) fermIds.add(s);
  }

  /* Create voices per (staff n, layer n); layer > 1 becomes a *divisi sub-voice */
  const voiceMap = new Map(); /* key "staffN:layerN" -> voice */
  const getVoice = (sn, ln) => {
    const key = sn + ':' + ln;
    if (voiceMap.has(key)) return voiceMap.get(key);
    const sd = sdefs.get(sn) || {name: 'Voice ' + sn, clef: 'G2', alts: {}, mens: 'C', meterLen: 2};
    const v = {
      name: ln === '1' ? sd.name : sd.name + ' ' + ln, abbr: '', kclef: sd.clef,
      events: [], mets: [{t: 0, sign: sd.mens, ei: 0}],
      keys: Object.keys(sd.alts).length ? [{t: 0, alts: Object.assign({}, sd.alts), ei: 0}] : [],
      clefs: [{t: 0, c: sd.clef, ei: 0}], verses: 0, t: 0, _sn: sn, _ln: ln, _meterLen: sd.meterLen, _ligN: 0, _prop: 1
    };
    voiceMap.set(key, v);
    return v;
  };
  for (const sn of sdefOrder) getVoice(sn, '1');

  const DUR_BASE = {maxima: 8, long: 4, longa: 4, breve: 2, brevis: 2, semibrevis: 1, '1': 1, minima: 0.5, '2': 0.5, semiminima: 0.25, '4': 0.25, fusa: 0.125, '8': 0.125, semifusa: 0.0625, '16': 0.0625, '32': 0.03125, '64': 0.015625, '128': 0.0078125};
  const accVal = a => !a ? null : (a === 's' || a === 'xs' ? 1 : a === 'ss' || a === 'x' ? 2 : a === 'f' ? -1 : a === 'ff' ? -2 : a === 'n' ? 0 : null);
  const parseMeiPitch = el => {
    const pn = (attr(el, 'pname') || '').toLowerCase(), oc = parseInt(attr(el, 'oct'), 10);
    const li = LETTERS.indexOf(pn);
    if (li < 0 || !isFinite(oc)) return null;
    const step = 7 * oc + li;
    let alt = accVal(attr(el, 'accid')), ed = false;
    const accEl = Array.from(el.children).find(c => c.localName === 'accid');
    if (accEl) {
      const a2 = accVal(attr(accEl, 'accid'));
      if (a2 !== null) alt = a2;
      if (attr(accEl, 'func') === 'edit') ed = true;
    }
    if (alt === null) { const ag = accVal(attr(el, 'accid.ges')); if (ag !== null) alt = ag; }
    return {step, alt, ed};
  };
  const calcDur = (el, v, tupScale) => {
    const raw = (attr(el, 'dur') || '4').toLowerCase();
    const curSign = v.mets.length ? v.mets[v.mets.length - 1].sign : 'C';
    const mi = mensInfo(curSign);
    let d = DUR_BASE[raw];
    if (d === undefined) d = 0.25;
    if (raw === 'semibrevis' && mi.P === 3) d = 1.5;
    else if (raw === 'brevis') d = mi.T * (mi.P === 3 ? 1.5 : 1);
    else if (raw === 'longa') d = mi.M * mi.T * (mi.P === 3 ? 1.5 : 1);
    else if (raw === 'maxima') d = mi.X * mi.M * mi.T * (mi.P === 3 ? 1.5 : 1);
    const num = parseFloat(attr(el, 'num')), numbase = parseFloat(attr(el, 'numbase'));
    if (num > 0 && numbase > 0) d = d * numbase / num;
    else if (attr(el, 'colored') === 'true') d = d * 2 / 3;
    const dots = parseInt(attr(el, 'dots') || '0', 10);
    if (dots > 0) d *= 2 - Math.pow(0.5, dots);
    return rt(d * tupScale / (v._prop || 1));
  };

  const bars = [], sections = [];
  const addBar = (t, type) => { if (t > EPS && !bars.some(b => eq(b.t, t))) bars.push({t: rt(t), type}); };
  const walkLayer = (node, v, tupScale, ligId) => {
    const ch = Array.from(node.children);
    for (let i = 0; i < ch.length; i++) {
      const el = ch[i], tag = el.localName;
      if (tag === 'beam' || tag === 'bTrem' || tag === 'fTrem') { walkLayer(el, v, tupScale, ligId); continue; }
      if (tag === 'ligature') { v._ligN++; walkLayer(el, v, tupScale, v._ligN); continue; }
      if (tag === 'tuplet') {
        const num = parseFloat(attr(el, 'num')) || 3, nb = parseFloat(attr(el, 'numbase')) || 2;
        walkLayer(el, v, tupScale * nb / num, ligId);
        continue;
      }
      if (tag === 'clef') {
        const c = clefMap(attr(el, 'shape'), attr(el, 'line'), attr(el, 'dis'), attr(el, 'dis.place'));
        if (v.t < EPS && v.clefs.length) v.clefs[0].c = c;
        else v.clefs.push({t: rt(v.t), c, ei: v.events.length});
        continue;
      }
      if (tag === 'mensur') {
        const ms = mensFromEl(el);
        if (ms) {
          if (v.t < EPS && v.mets.length) v.mets[0].sign = ms;
          else v.mets.push({t: rt(v.t), sign: ms, ei: v.events.length});
        }
        continue;
      }
      if (tag === 'proport') {
        const num = parseFloat(attr(el, 'num')), nb = parseFloat(attr(el, 'numbase'));
        if (num > 0 && nb > 0) v._prop = num / nb;
        continue;
      }
      if (tag === 'barLine') {
        const fm = attr(el, 'form') || 'single';
        if (fm === 'dbl' || fm === 'rptend') addBar(v.t, 'double');
        else if (fm !== 'invis') addBar(v.t, 'single');
        continue;
      }
      if (tag === 'dot') {
        const prev = v.events[v.events.length - 1];
        if (prev && !prev.rest) {
          if (attr(el, 'form') === 'div') prev.dd = true;
          else { const add = rt(prev.d * 0.5); prev.d = rt(prev.d + add); prev.kd = prev.d; v.t = rt(v.t + add); }
        }
        continue;
      }
      if (tag === 'rest' || tag === 'space') {
        const d = calcDur(el, v, tupScale);
        v.events.push({t: rt(v.t), d, kd: d, rest: true, syl: []});
        v.t = rt(v.t + d);
        continue;
      }
      if (tag === 'mRest' || tag === 'mSpace') {
        const d = rt(v._meterLen || 2);
        v.events.push({t: rt(v.t), d, kd: d, rest: true, syl: []});
        v.t = rt(v.t + d);
        continue;
      }
      if (tag === 'multiRest') {
        const cnt = Math.max(1, parseInt(attr(el, 'num') || '1', 10));
        const d = rt((v._meterLen || 2) * cnt);
        v.events.push({t: rt(v.t), d, kd: d, rest: true, syl: []});
        v.t = rt(v.t + d);
        continue;
      }
      if (tag === 'chord') {
        const notes = Array.from(el.children).filter(c => c.localName === 'note');
        const ps = notes.map(parseMeiPitch).filter(Boolean);
        if (!ps.length) continue;
        const d = calcDur(el, v, tupScale);
        const ev = {t: rt(v.t), d, kd: d, rest: false, step: ps[0].step, alt: ps[0].alt, ed: ps[0].ed, syl: []};
        if (ps.length > 1) ev.chord = ps.slice(1).sort((a, b) => a.step - b.step);
        if (attr(el, 'colored') === 'true') ev.colH = true;
        if (attr(el, 'fermata')) ev.ferm = true;
        v.events.push(ev); v.t = rt(v.t + d);
        continue;
      }
      if (tag === 'note') {
        const p = parseMeiPitch(el); if (!p) continue;
        const d = calcDur(el, v, tupScale);
        const id = attr(el, 'xml:id') || attr(el, 'id') || '';
        const tieAttr = attr(el, 'tie') || '';
        const ev = {t: rt(v.t), d, kd: d, rest: false, step: p.step, alt: p.alt, ed: p.ed, syl: []};
        if (tieAttr === 'i' || (id && tieStarts.has(id))) ev.tieStart = true;
        if (tieAttr === 't' || (id && tieEnds.has(id))) ev.tieEnd = true;
        if (tieAttr === 'm' || (ev.tieStart && ev.tieEnd)) { ev.tieMid = true; ev.tieStart = ev.tieEnd = false; }
        if (attr(el, 'colored') === 'true') ev.colH = true;
        if (attr(el, 'fermata') || (id && fermIds.has(id))) ev.ferm = true;
        if (ligId) ev.lig = ligId;
        for (const ve of Array.from(el.children).filter(c => c.localName === 'verse')) {
          const vn = Math.max(0, parseInt(attr(ve, 'n') || '1', 10) - 1);
          const sy = firstLocal(ve, 'syl');
          if (sy) {
            let tx = sy.textContent.trim().replace(/\s+/g, '_');
            const wp = attr(sy, 'wordpos') || '';
            if (wp === 'i') tx = tx + '-';
            else if (wp === 'm') tx = '-' + tx + '-';
            else if (wp === 't') tx = '-' + tx;
            if (tx) { ev.syl[vn] = tx; v.verses = Math.max(v.verses, vn + 1); }
          }
        }
        v.events.push(ev); v.t = rt(v.t + d);
      }
    }
  };

  /* Walk <section>s (handles both <measure>-wrapped CMN and unmeasured Mensural MEI) */
  const measures = byLocal(doc, 'measure');
  if (measures.length) {
    for (const ms of measures) {
      let mStart = 0;
      for (const v of voiceMap.values()) mStart = Math.max(mStart, v.t);
      for (const v of voiceMap.values()) {
        if (v.t < mStart - EPS) { const pad = rt(mStart - v.t); v.events.push({t: rt(v.t), d: pad, kd: pad, rest: true, syl: []}); v.t = mStart; }
      }
      const reh = firstLocal(ms, 'reh');
      if (reh && reh.textContent.trim()) sections.push({t: rt(mStart), label: reh.textContent.trim()});
      for (const stEl of Array.from(ms.children).filter(c => c.localName === 'staff')) {
        const sn = attr(stEl, 'n') || '1';
        const layers = Array.from(stEl.children).filter(c => c.localName === 'layer');
        layers.forEach((ly, li) => {
          const ln = attr(ly, 'n') || String(li + 1);
          const v = getVoice(sn, ln);
          if (v.t < mStart - EPS) { const pad = rt(mStart - v.t); v.events.push({t: rt(v.t), d: pad, kd: pad, rest: true, syl: []}); v.t = mStart; }
          walkLayer(ly, v, 1, 0);
        });
      }
      let mEnd = mStart;
      for (const v of voiceMap.values()) mEnd = Math.max(mEnd, v.t);
      const rBar = attr(ms, 'right') || 'single';
      if (rBar === 'dbl' || rBar === 'rptend') addBar(mEnd, 'double');
      else if (rBar !== 'invis' && rBar !== 'end') addBar(mEnd, 'single');
    }
  } else {
    for (const stEl of byLocal(doc, 'staff')) {
      const sn = attr(stEl, 'n') || '1';
      const layers = Array.from(stEl.children).filter(c => c.localName === 'layer');
      layers.forEach((ly, li) => {
        const ln = attr(ly, 'n') || String(li + 1);
        walkLayer(ly, getVoice(sn, ln), 1, 0);
      });
    }
  }

  /* Order voices by staffDef order, attaching layer > 1 right after layer 1 as *divisi sub-voices */
  const voices = [];
  for (const sn of sdefOrder) {
    const group = [...voiceMap.values()].filter(v => v._sn === sn).sort((a, b) => (+a._ln || 1) - (+b._ln || 1));
    if (!group.length) continue;
    const pIdx = voices.length;
    group.forEach((v, idx) => {
      if (idx > 0 && !v.events.some(e => !e.rest)) return; /* drop empty extra layers */
      v.end = v.t;
      if (idx > 0) v.subOf = pIdx;
      voices.push(v);
    });
  }
  const end = Math.max(0, ...voices.map(v => v.end));
  if (!voices.length || end <= EPS) throw new Error('No playable notes found in this MEI file.');
  const meta = {OTL: title};
  if (composer) meta.COM = composer;
  const P = {title, composer, voices, bars: bars.filter(b => b.t > EPS && b.t < end - EPS), sections, end, meta, barNums: []};
  return writeKern(P);
}
/* ------------------------------------------------------------------ */
/* The ChoirBook file (.choirbook.xml): everything about one piece in one file                */
/* ------------------------------------------------------------------ */
/* What it holds: the music exactly as the **kern text of the piece (which carries the words, the credits and all that came from CMME, MEI and the
   other formats), the layout and look settings, and what belongs to this piece alone (which voices show, their clefs, the staves they share,
   the incipit and its clefs, black notation).
   Compatibility, for ever: files only ever GROW. Nothing is renamed or taken away; a new setting is added to CB_SETTINGS (or a new piece
   item to CB_PIECE_ITEMS) and a file without it simply leaves it as the person has it. A reader ignores what it does not know and warns when
   a file is newer than itself. A change that cannot be only an addition raises CB_VERSION and adds a step to CB_MIGRATE, which turns a file
   of the old version into the new one before it is read. */
const CB_VERSION = 1;
/* the settings of the layout and look that go into the file (not personal choices such as dark mode, window transparency, volume or tempo) */
const CB_SETTINGS = ['clefMode', 'even', 'hideEmpty', 'ties', 'rests', 'restTime', 'chAlign', 'chStyle', 'secBreak', 'secAuto', 'size', 'noteSize', 'sizeLock', 'thick', 'thickL', 'eq', 'nota', 'heads', 'stems', 'accStyle', 'clefs', 'bars', 'mens', 'bnum', 'bunit', 'bpos', 'staff', 'noteCol', 'colLock', 'dashes', 'ed', 'lig', 'lines', 'paperCol', 'lyrFont', 'lyrPt', 'titleFont', 'vnameFont', 'stextFont', 'titlePt', 'vnamePt', 'stextPt', 'hs', 'vs', 'ss', 'measAcross', 'origText', 'ann', 'ossia', 'verse', 'view', 'paper', 'printPaper', 'orient', 'flow', 'webScroll'];
/* what belongs to one piece: kept in st under the key of the piece */
const CB_PIECE_ITEMS = ['vis', 'inc', 'incClef', 'staves', 'black', 'bounds', 'amb', 'secVis'];
/* from an older version of the file to the next: {from: object} where the object is {settings, items} (nothing yet: this is version 1) */
const CB_MIGRATE = {};
const xmlEsc = t => String(t).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const cdata = t => '<![CDATA[' + String(t).replace(/]]>/g, ']]]]><![CDATA[>') + ']]>';
function exportChoirbook(P){
  const kern = P.text || writeKern(P);
  const o = ['<?xml version="1.0" encoding="UTF-8"?>',
    `<choirbook version="${CB_VERSION}" app="${xmlEsc(APP.name || 'ChoirBook')}" saved="${new Date().toISOString()}">`,
    '  <piece>', `    <title>${xmlEsc(P.title || '')}</title>`, `    <music format="humdrum-kern">${cdata(kern)}</music>`, '  </piece>', '  <layout>'];
  for (const k of CB_SETTINGS) {
    const v = st[k]; if (v === undefined || v === null) continue;
    const t = typeof v === 'number' ? 'number' : typeof v === 'boolean' ? 'boolean' : 'string';
    o.push(`    <setting name="${k}" type="${t}">${xmlEsc(v)}</setting>`);
  }
  o.push('  </layout>', '  <pieceState>');
  for (const k of CB_PIECE_ITEMS) {
    const v = st[k] && typeof st[k] === 'object' ? st[k][pieceKey] : undefined;
    if (v === undefined) continue;
    o.push(`    <item name="${k}">${cdata(JSON.stringify(v))}</item>`);
  }
  o.push('  </pieceState>', '</choirbook>', '');
  return o.join('\n');
}
/* reads the file into {kern, settings, items}; throws a plain message when it is not one */
function readChoirbook(txt){
  const doc = new DOMParser().parseFromString(txt, 'application/xml');
  if (doc.querySelector('parsererror')) throw new Error('This .choirbook.xml file cannot be read: it is not valid XML.');
  const root = doc.documentElement;
  if (!root || root.localName !== 'choirbook') throw new Error('This is not a ChoirBook file.');
  const kids = (el, name) => [...el.children].filter(c => c.localName === name);
  const first = (el, name) => (el ? kids(el, name)[0] : null) || null;
  let ver = parseInt(root.getAttribute('version'), 10); if (!(ver >= 1)) ver = 1;
  const piece = first(root, 'piece'), music = first(piece, 'music');
  const kern = music ? music.textContent : '';
  if (!/\*\*(kern|mens)/.test(kern)) throw new Error('This ChoirBook file has no music in it.');
  const settings = {}, items = {};
  const lay = first(root, 'layout');
  if (lay) for (const el of kids(lay, 'setting')) {
    const k = el.getAttribute('name'), t = el.getAttribute('type'), raw = el.textContent;
    if (!k) continue;
    settings[k] = t === 'number' ? parseFloat(raw) : t === 'boolean' ? raw === 'true' : raw;
  }
  const ps = first(root, 'pieceState');
  if (ps) for (const el of kids(ps, 'item')) { const k = el.getAttribute('name'); if (!k) continue; try { items[k] = JSON.parse(el.textContent); } catch (e) {} }
  let obj = {settings, items};
  for (let v = ver; v < CB_VERSION; v++) if (CB_MIGRATE[v]) obj = CB_MIGRATE[v](obj) || obj;
  return {kern, settings: obj.settings, items: obj.items, newer: ver > CB_VERSION};
}
/* opens it: the music first, then the layout and the things of this piece, each only when the file has it and it is of the right kind */
function openChoirbook(name, txt){
  const r = readChoirbook(txt);
  loadText(name, r.kern);
  if (!piece) return;
  for (const k of CB_SETTINGS) {
    if (!(k in r.settings)) continue;
    const v = r.settings[k];
    if (typeof v === 'number' && !isFinite(v)) continue;
    if (st[k] !== undefined && typeof st[k] !== typeof v) continue;
    st[k] = v;
  }
  for (const k of CB_PIECE_ITEMS) {
    const v = r.items[k];
    if (v === undefined || v === null) continue;
    if (!st[k] || typeof st[k] !== 'object') st[k] = {};
    st[k][pieceKey] = v;
  }
  save();
  for (const k of ['size', 'noteSize', 'hs', 'vs', 'ss']) { const el = document.getElementById(k); if (el) el.value = st[k]; }
  try { rngSyncAll(); } catch (e) {}
  syncUI(); render(); incipitSnap(); incSync(); ambSync();
  toast(r.newer ? 'This file was saved by a newer version of ' + APP.name + '. It is opened as far as this version understands it.' : 'Opened with the layout saved in the file.');
}
window.__cmme = {toKern: (t, n) => cmmeToKernRich(t, n), write: P => exportCMME(P)};   /* for checking the CMME reading and writing from outside */
window.__choirbook = {write: exportChoirbook, read: readChoirbook, open: openChoirbook, version: CB_VERSION};
function openFile(file){
  const fail = err => { stopPlay(); pagesEl.innerHTML = `<p class="msg">${esc(err.message)}</p>`; };
  const imp = f => f.text().then(txt => {
    if (/<choirbook\b/.test(txt.slice(0, 1500))) { openChoirbook(file.name, txt); return; }
    if (/\.mei(\.xml)?$/i.test(file.name) || /<mei\b/i.test(txt.slice(0, 1200))) {
      loadText(file.name, meiToKern(txt, file.name));
      return;
    }
    if (/\.cmme(\.xml)?$/i.test(file.name) || /<Piece\b[^>]*cmme/i.test(txt.slice(0, 800))) {
      const k = cmmeToKernRich(txt, file.name);
      if (k) { loadText(file.name, k); return; }
    }
    return ScoreImport.toKern(f).then(k => loadText(file.name, k));
  }).catch(fail);
  if (/\.mei(\.xml)?$/i.test(file.name)) { imp(file); return; }
  if (window.ScoreImport && ScoreImport.accepts(file.name)) { imp(file); return; }
  /* any other name: a zip, MIDI or XML score is still read as one (renamed or saved without its extension); plain text as **kern */
  file.arrayBuffer().then(buf => {
    const b = new Uint8Array(buf, 0, Math.min(buf.byteLength, 600));
    const head = new TextDecoder().decode(b).replace(/^\uFEFF/, '').trimStart();
    const ext = (/\.([^.]+)$/.exec(file.name) || [, ''])[1].toLowerCase();
    if (window.ScoreImport && b[0] === 0x50 && b[1] === 0x4B) imp(new File([buf], file.name + '.zip'));
    else if (window.ScoreImport && b[0] === 0x4D && b[1] === 0x54 && b[2] === 0x68 && b[3] === 0x64) imp(new File([buf], file.name + '.mid'));
    else if (/^<(\?xml|!DOCTYPE |mei\b|museScore|score-partwise|score-timewise)\b/i.test(head)) imp(new File([buf], /<mei\b/i.test(head) ? file.name + '.mei' : file.name + '.xml'));
    else if (/\*\*(kern|mens)/.test(new TextDecoder().decode(buf)) || /^(krn|kern|txt)$/.test(ext)) loadText(file.name, new TextDecoder().decode(buf));
    else fail(new Error(unreadable(ext)));
  }, fail);
}
/* the message for a file the app cannot read: what it is, and what to do */
function unreadable(ext){
  const FMT = {pdf: 'a PDF (a picture of the music, not its notes)', sib: 'a Sibelius file', musx: 'a Finale file', mus: 'a Finale file', dorico: 'a Dorico file', mscs: 'a MuseScore 4 folder file', abc: 'an ABC file',
    png: 'an image', jpg: 'an image', jpeg: 'an image', heic: 'an image', mp3: 'a recording', wav: 'a recording', m4a: 'a recording', doc: 'a Word document', docx: 'a Word document'};
  const what = FMT[ext] ? 'This is ' + FMT[ext] + ', which ' + APP.name + ' cannot read.' : APP.name + ' cannot read ' + (ext ? '.' + ext + ' files.' : 'this file.');
  const fix = /^(sib|musx|mus|dorico|mscs|abc)$/.test(ext) ? ' Please export it from that program as MusicXML (.musicxml or .mxl) and open that.' : '';
  return what + fix + ' ' + APP.name + ' opens MuseScore (.mscz, .mscx), MusicXML (.musicxml, .mxl, .xml), MEI (.mei), MIDI (.mid), LilyPond (.ly), GABC (.gabc), CMME (.cmme.xml) and **kern (.krn).';
}
$('#printBtn').addEventListener('click', () => {
  /* Download PDF: a PDF file at once, at the paper size chosen in View (no print window) */
  if (window.__share && window.__share.pdf) { window.__share.pdf(); return; }
  if (EMBED && !pieceKey.startsWith('file:')) { window.open(APP.page + '?print=1', '_blank'); return; }
  window.print();
});
/* ------------------------------------------------------------------ */
/* the name of a saved or exported file (Samuel 2026-12-01): "Title - Composer", from the piece itself; only the title, or the
   app's name, when the rest is missing; characters a file name cannot hold are left out */
function fileBase(){
  if (H.fileName) return H.fileName();
  const clean = x => String(x || '').replace(/[\\/:*?"<>|\u0000-\u001f]+/g, ' ').replace(/\s*\.\.\.\s*/g, ' … ').replace(/\s+/g, ' ').trim().replace(/^[.\s]+|[.\s]+$/g, '');
  const t = clean(piece && (piece.title || (piece.meta && piece.meta.OTL))), c = clean(piece && piece.composer);
  const name = t && c ? t + ' - ' + c : t || c;
  return (name || APP.store).slice(0, 150);
}
/* Writing **kern back out (for edits, and to download)                */
/* ------------------------------------------------------------------ */
function recipOf(d){
  for (let dots = 0; dots <= 2; dots++) {
    const base = d / (2 - Math.pow(0.5, dots));
    const k = Math.log2(base);
    if (Math.abs(k - Math.round(k)) < 1e-6 && k >= -7 && k <= 3) {
      const r = Math.round(k) >= 1 ? '0'.repeat(Math.round(k)) : String(Math.round(1 / base));
      return r + '.'.repeat(dots);
    }
  }
  /* rational value M/N of a whole note: N%M */
  for (let n = 1; n <= 48; n++) { const m = Math.round(d * n); if (m > 0 && Math.abs(d - m / n) < 5e-5) return n + '%' + m; }
  for (let n = 49; n <= 96; n++) { const m = Math.round(d * n); if (m > 0 && Math.abs(d - m / n) < 2e-5) return n + '%' + m; }
  return '1';
}
function pitchTok(step){
  const oct = Math.floor(step / 7), L = LETTERS[((step % 7) + 7) % 7];
  return oct >= 4 ? L.repeat(oct - 3) : L.toUpperCase().repeat(4 - oct);
}
function singleNoteTok(e, tie){
  let s = recipOf(e.d);
  if (e.rest) s += 'r';
  else {
    s = (tie === 'start' ? '[' : '') + s + pitchTok(e.step);
    if (e.alt !== null && e.alt !== undefined) s += e.alt < 0 ? '-'.repeat(-e.alt) : e.alt > 0 ? '#'.repeat(e.alt) : 'n';
    if (e.ed) s += 'i';
    if (e.sg && e.alt !== null && e.alt !== undefined) s += 'X' + e.sg;   /* the sign as it stands on the page, when that is not just what the note sounds as */
    if (tie === 'mid') s += '_';
    if (tie === 'end') s += ']';
  }
  if (e.long) s += 'l';
  if (e.ferm) s += ';';
  if (e.signum) s += '$';
  if (e.colH && !e.rest) s += '@';
  if (e.colH && e.cdot && !e.rest) s += 'Z';
  if (e.altd && !e.rest) s += '~';
  if (e.dd && !e.rest) s += 'Y';
  if (e.pa && !e.rest) s += 'W';
  if (e.look && !e.rest && LOOK_SIG[e.look]) s += LOOK_SIG[e.look];
  if (!e.rest && e.stemDirOvr === 'u') s += 'U';
  else if (!e.rest && e.stemDirOvr === 'd') s += 'J';
  else if (!e.rest && e.stemDirOvr === 'n') s += 'Q';
  if (!e.rest && e.stemSideOvr === 'l') s += 'K';
  else if (!e.rest && e.stemSideOvr === 'r') s += 'R';
  return s;
}
function noteTok(e, tie){
  if (!e.rest && e.chord && e.chord.length) {
    return [singleNoteTok(e, tie), ...e.chord.map(c => singleNoteTok({...e, step: c.step, alt: c.alt, ed: c.ed, sg: c.sg, look: c.look, ferm: false}, tie))].join(' ');
  }
  return singleNoteTok(e, tie);
}
function retime(v){
  let t = 0;
  for (const e of v.events) { e.t = rt(t); t = rt(t + e.d); }
  v.end = t;
  const at = ei => ei < v.events.length ? v.events[ei].t : v.end;
  for (const arr of [v.mets, v.keys, v.clefs]) for (const m of arr) m.t = at(m.ei);
}
/* The modern equivalent of a mensuration sign (Samuel 2026-11-15): two numbers typed in the sign's menu, e.g. 3/1 or 3/4,
   kept as *mod(3/1) after the *met. Modern notation prints it as a time signature, and from that sign on the barlines
   fall every so many whole notes (as written in Modern notation, so a proportion sign's values count as written). Where
   no sign has one, the barlines stay exactly as the file has them. */
function modLen(mod, sign){
  const m = String(mod || '').match(/^\s*(\d+(?:\s*\+\s*\d+)*)\s*\/\s*(\d+)\s*$/);
  if (!m) return 0;
  const n = m[1].split('+').reduce((a, x) => a + (+x || 0), 0), d = +m[2];
  return n > 0 && d > 0 ? n / d / mensInfo(sign).p : 0;
}
/* a sign written again without a modern equivalent of its own (the same O again a few bars on) keeps the one it had before in that voice
   (Samuel 2026-11-30, Dufay's Ave maris stella: a second O at bar 7 had stopped the barlines) */
function modOf(v, m){
  if (m.mod) return m.mod;
  for (let i = v.mets.indexOf(m) - 1; i >= 0; i--) { const q = v.mets[i]; if (q.sign !== m.sign) return ''; if (q.mod) return q.mod; }
  return '';
}
/* Barlines where the file has none (Samuel 2026-11-30: "the barlines should be generated by the mensuration sign"): a stretch with no
   barline that is much longer than a measure of its sign (the file's barlines stop part way, or never start after a change of sign) gets
   them from the sign, every modern equivalent if it has one, else every perfection, counted on from the last barline. */
/* where a run of the same sign written again begins: the count of the barlines goes on from there, it does not start over at each repeat
   (Samuel 2026-11-30: a short sixth bar and a second O made the piece end half a bar off the downbeat) */
function originOf(v, m){
  let i = v.mets.indexOf(m);
  while (i > 0 && v.mets[i - 1].sign === m.sign && !v.mets[i - 1].mod === !m.mod || (i > 0 && v.mets[i - 1].sign === m.sign && m.mod === undefined)) i--;
  return i >= 0 && v.mets[i] ? v.mets[i].t : m.t;
}
function fillBars(P){
  if (!P.voices.some(v => v.mets.length) || P.end < EPS) return;
  const signAt = t => { for (const v of P.voices) { let m = null; for (const q of v.mets) if (q.t <= t + EPS && q.sign) m = q; if (m) return {v, m}; } return null; };
  const lenAt = t => {
    const x = signAt(t); if (!x) return 0;
    const ml = modLen(modOf(x.v, x.m), x.m.sign); if (ml) return ml;
    const mi = mensInfo(x.m.sign); return rt(mi.T * (mi.P === 3 ? 1.5 : 1) / mi.p);
  };
  const cuts = P.voices.flatMap(v => v.mets.map(m => rt(m.t)));
  const stops = [0, ...P.bars.map(b => b.t), P.end].sort((a, b) => a - b);
  const add = [], drop = [];
  for (let k = 1; k < stops.length; k++) {
    let a = stops[k - 1]; const b = stops[k];
    const len = lenAt(a); if (!(len > EPS) || b - a <= 2.5 * len + EPS) continue;
    /* a change of sign inside the stretch starts its own count */
    const inner = cuts.filter(t => t > a + EPS && t < b - EPS).sort((x, y) => x - y);
    for (const c of [...inner, b]) {
      const L = lenAt(a), x = signAt(a);
      if (L > EPS && x) {
        const O = originOf(x.v, x.m);
        /* a short measure before this stretch, made only by a barline off the sign's own count, is dropped: the count goes on from the run's start */
        let lo = a;
        if (a > EPS && a === stops[k - 1] && ((a - O) / L) % 1 > 1e-6 && Math.abs(((a - O) / L) % 1 - 1) > 1e-6) {
          const prev = stops[k - 2] !== undefined ? stops[k - 2] : 0;
          if (a - prev < L - EPS && prev >= O - EPS) { drop.push(a); lo = prev; }
        }
        for (let t = rt(O + Math.max(1, Math.ceil((lo - O) / L + 1e-6)) * L); t < c - EPS; t = rt(t + L)) if (t > lo + EPS) add.push(t);
      }
      if (c < b - EPS) add.push(c);
      a = c;
    }
  }
  if (!add.length) return;
  if (drop.length) P.bars = P.bars.filter(br => br.type !== 'single' || !drop.some(t => eq(t, br.t)));
  for (const t of add) if (t > EPS && t < P.end - EPS && !P.bars.some(br => eq(br.t, t))) P.bars.push({t, type: 'single'});
  P.bars.sort((a, b) => a.t - b.t);
}
/* the stretches of the piece where a modern equivalent rules the barlines: [{a, b, len, at}] (at: where its sign starts), or null */
function modZones(P){
  if (!P.voices.some(v => v.mets.some(m => modLen(m.mod, m.sign)))) return null;
  const cuts = [...new Set([0, ...P.voices.flatMap(v => v.mets.map(m => rt(m.t)))])].filter(t => t < P.end - EPS).sort((a, b) => a - b);
  const Z = [];
  cuts.forEach((a, i) => {
    const b = i + 1 < cuts.length ? cuts[i + 1] : P.end;
    /* the highest voice whose sign there has a modern equivalent */
    for (const v of P.voices) {
      let m = null; for (const q of v.mets) if (q.t <= a + EPS) m = q;
      const len = m && modLen(modOf(v, m), m.sign);
      if (len) { Z.push({a, b, len, at: originOf(v, m)}); break; }
    }
  });
  return Z.length ? Z : null;
}
/* Scores written here (New score) keep their barlines by themselves (Samuel 2026-11-15): one at every perfection of the
   mensuration sign, as in the repertoire (a breve under C, three semibreves under O). A section line or a double bar
   put in by hand stays; the single barlines are laid again from the signs each time the score is written. */
function autoRebar(P, force, endT){
  if (!force && (!P.meta || P.meta.BARS !== 'auto')) return;
  const END = endT !== undefined ? endT : P.end;
  const cuts = [...new Set([0, ...P.voices.flatMap(v => v.mets.map(m => rt(m.t)))])].filter(t => t < END - EPS).sort((a, b) => a - b);
  const grid = [];
  cuts.forEach((a, i) => {
    const b = i + 1 < cuts.length ? cuts[i + 1] : END;
    /* the highest voice that has a sign there */
    let m = null;
    for (const v of P.voices) { for (const q of v.mets) if (q.t <= a + EPS && q.sign) m = q; if (m) break; }
    if (!m) return;
    const mi = mensInfo(m.sign), len = rt(mi.T * (mi.P === 3 ? 1.5 : 1) / mi.p);
    if (!(len > EPS)) return;
    if (a > EPS && eq(m.t, a)) grid.push(rt(a));
    for (let k = Math.max(1, Math.ceil((a - m.t) / len - 1e-6)); ; k++) { const t = rt(m.t + k * len); if (t >= b - EPS) break; if (t > a - EPS) grid.push(t); }
  });
  const bars = P.bars.filter(br => br.type !== 'single');
  for (const t of grid) if (t > EPS && t < END - EPS && !bars.some(br => eq(br.t, t))) bars.push({t, type: 'single'});
  P.bars = bars.sort((a, b) => a.t - b.t);
}
function modRebar(P){
  const Z = modZones(P); if (!Z) return;
  const inZ = t => Z.some(z => t >= z.a - EPS && t < z.b - EPS);
  const grid = [];
  for (const z of Z) {
    if (z.a > EPS && eq(z.at, z.a)) grid.push(rt(z.a));   /* a barline before the new time signature */
    const k0 = Math.ceil((z.a - z.at) / z.len - 1e-6);
    for (let k = Math.max(1, k0); ; k++) { const t = rt(z.at + k * z.len); if (t >= z.b - EPS) break; if (t > z.a - EPS) grid.push(t); }
    if (z.b < P.end - EPS && !inZ(z.b)) grid.push(rt(z.b));
  }
  const onGrid = t => grid.some(g => eq(g, t));
  /* notes tied over a barline that is no longer there become one note again (the writer ties them anew at the new barlines) */
  for (const v of P.voices) {
    const ev = v.events, marks = [...v.mets, ...v.keys, ...v.clefs];
    for (let i = ev.length - 1; i > 0; i--) {
      const a = ev[i - 1], b = ev[i];
      if (a.rest || b.rest || a.step !== b.step || !(a.tieStart || a.tieMid) || !(b.tieEnd || b.tieMid) || !eq(a.t + a.d, b.t)) continue;
      if (!inZ(b.t) || onGrid(b.t) || marks.some(m => m.ei === i)) continue;
      const inc = !!((a.tieEnd && !a.tieStart) || a.tieMid), out = !!((b.tieStart && !b.tieEnd) || b.tieMid);
      a.d = rt(a.d + b.d); a.ferm = a.ferm || b.ferm;
      a.tieStart = !inc && out; a.tieEnd = inc && !out; a.tieMid = inc && out;
      ev.splice(i, 1);
      for (const m of marks) if (m.ei > i) m.ei--;
    }
    retime(v);
  }
  const bars = P.bars.filter(br => br.type !== 'single' || !inZ(br.t));
  for (const t of grid) if (!bars.some(br => eq(br.t, t))) bars.push({t, type: 'single'});
  P.bars = bars.filter(br => br.t > EPS && br.t < P.end - EPS).sort((a, b) => a.t - b.t);
}
function writeKern(P){
  const vs = P.voices.slice().reverse();          /* file order: lowest voice first */
  P.voices.forEach(retime);
  P.end = Math.max(...P.voices.map(v => v.end));
  autoRebar(P);
  modRebar(P);
  fillBars(P);
  const out = [];
  const hasExt = extHasData(P.ext);
  if (hasExt && !P.meta.SCRIPTORIUM) out.push('!!!SCRIPTORIUM: 2');
  for (const [k, val] of Object.entries(P.meta)) out.push(`!!!${k}: ${val}`);
  const cols = [];
  /* a voice whose notes got syllables (plainchant from GABC) gets its text column even if it had none */
  vs.forEach(v => { const nv = Math.max(v.verses || 0, ...v.events.map(e => e.syl && e.syl.some(Boolean) ? e.syl.length : 0)); v.verses = nv; cols.push({v, text: -1}); for (let k = 0; k < nv; k++) cols.push({v, text: k}); });
  const line = f2 => cols.map(c => f2(c)).join('\t');
  out.push(line(c => c.text < 0 ? '**kern' : '**text'));
  out.push(line(c => c.text < 0 ? `*I"${c.v.name}` : '*'));
  if (vs.some(v => v.subOf >= 0)) out.push(line(c => c.text < 0 && c.v.subOf >= 0 ? '*divisi' : '*'));
  if (vs.some(v => v.abbr)) out.push(line(c => c.text < 0 && c.v.abbr ? `*I'${c.v.abbr}` : '*'));
  if (vs.some(v => v.oclef)) out.push(line(c => c.text < 0 && c.v.oclef ? `*oclef${c.v.oclef}` : '*'));
  /* every event split at the barlines, with ties */
  const barT = P.bars.map(b => b.t);
  const pieces = new Map();
  vs.forEach(v => {
    const list = [];
    v.events.forEach((e, ei) => {
      let a = e.t; const b = rt(e.t + e.d);
      const cuts = barT.filter(t => t > a + EPS && t < b - EPS);
      const ts = [a, ...cuts, b];
      for (let q = 0; q + 1 < ts.length; q++) {
        const part = Object.assign({}, e, {d: rt(ts[q + 1] - ts[q]), t: ts[q]});
        let tie = null;
        if (!e.rest && ts.length > 2) tie = q === 0 ? (e.tieEnd || e.tieMid ? 'mid' : 'start') : q === ts.length - 2 ? (e.tieStart || e.tieMid ? 'mid' : 'end') : 'mid';
        else if (!e.rest) tie = e.tieStart && !e.tieEnd ? 'start' : e.tieMid ? 'mid' : e.tieEnd && !e.tieStart ? 'end' : null;
        if (q) part.syl = [], part.ferm = false, part.chClef = '', part.neu = '';
        if (q < ts.length - 2) part.long = false, part.div = '';
        list.push({t: rt(part.t), e: part, tie, ei, first: q === 0});
      }
    });
    pieces.set(v, list);
  });
  const markersAt = (v, t) => ({
    clef: v.clefs.filter(m => eq(m.t, t)), key: v.keys.filter(m => eq(m.t, t)), met: v.mets.filter(m => eq(m.t, t))
  });
  const times = new Set([0]);
  vs.forEach(v => pieces.get(v).forEach(p => times.add(p.t)));
  barT.forEach(t => times.add(t));
  vs.forEach(v => [...v.mets, ...v.keys, ...v.clefs].forEach(m => times.add(rt(m.t))));
  /* ligatures: *lig before a ligature's first note, *Xlig after its last */
  const ligS = new Map(), ligE = new Map();
  vs.forEach(v => {
    const S = new Set(), E = new Set(), ev = v.events;
    ev.forEach((e, i) => {
      if (!e.lig || e.rest) return;
      if (!i || ev[i - 1].lig !== e.lig || ev[i - 1].rest) S.add(rt(e.t));
      if (i === ev.length - 1 || ev[i + 1].lig !== e.lig || ev[i + 1].rest) { const te = rt(e.t + e.d); E.add(te); times.add(te); }
    });
    ligS.set(v, S); ligE.set(v, E);
  });
  /* plainchant: *chant before a passage's first event, *Xchant after its last; *div(x) after a note with a division mark */
  const chS = new Map(), chE = new Map(), divE = new Map();
  vs.forEach(v => {
    const S = new Set(), E = new Set(), D = new Map(), ev = v.events;
    ev.forEach((e, i) => {
      const te = rt(e.t + e.d);
      if (e.div && DIV_MARKS.includes(e.div)) { D.set(te, e.div); times.add(te); }
      if (!e.ch) return;
      if (!i || !ev[i - 1].ch) S.add(rt(e.t));
      if (i === ev.length - 1 || !ev[i + 1].ch) { E.add(te); times.add(te); }
    });
    chS.set(v, S); chE.set(v, E); divE.set(v, D);
  });
  const hasAt = (M, v, t) => [...M.get(v)].some(x => eq(x, t));
  const divAt = (v, t) => { for (const [x, d] of divE.get(v)) if (eq(x, t)) return d; return ''; };
  const sortedRaw = [...times].sort((a, b) => a - b);
  const sorted = [];
  for (const t of sortedRaw) if (!sorted.length || !eq(t, sorted[sorted.length - 1])) sorted.push(t);
  const ptr = new Map(vs.map(v => [v, 0]));
  out.push(line(() => '=1-'));
  for (const t of sorted) {
    if (vs.some(v => [...ligE.get(v)].some(x => eq(x, t)))) out.push(line(c => c.text < 0 && [...ligE.get(c.v)].some(x => eq(x, t)) ? '*Xlig' : '*'));
    if (vs.some(v => divAt(v, t))) out.push(line(c => { const d = c.text < 0 && divAt(c.v, t); return d ? `*div(${d})` : '*'; }));
    if (vs.some(v => hasAt(chE, v, t))) out.push(line(c => c.text < 0 && hasAt(chE, c.v, t) ? '*Xchant' : '*'));
    const bar = P.bars.find(b => eq(b.t, t) && !eq(t, P.end));
    if (bar) out.push(line(() => bar.type === 'double' ? '=||' : bar.type === 'sec' ? '=!' : '='));
    for (const kind of ['clef', 'key', 'met', 'mod']) {
      if (kind === 'mod') {
        if (vs.some(v => markersAt(v, t).met.some(m => m.mod))) out.push(line(c => { const m = c.text < 0 && markersAt(c.v, t).met.find(q => q.mod); return m ? `*mod(${m.mod})` : '*'; }));
        continue;
      }
      const any = vs.some(v => markersAt(v, t)[kind].length);
      if (!any) continue;
      out.push(line(c => {
        if (c.text >= 0) return '*';
        const m = markersAt(c.v, t)[kind][0];
        if (!m) return '*';
        return kind === 'clef' ? `*clef${m.c}` : kind === 'key' ? `*k[${m.raw ?? Object.entries(m.alts).map(([l, a]) => l + (a < 0 ? '-' : '#')).join('')}]` : `*met(${m.sign})`;
      }));
    }
    const sec = P.sections.find(x => eq(x.t, t));
    if (sec) out.push('!!section: ' + sec.label);
    if (vs.some(v => [...ligS.get(v)].some(x => eq(x, t)))) out.push(line(c => c.text < 0 && [...ligS.get(c.v)].some(x => eq(x, t)) ? '*lig' : '*'));
    const row = new Map();
    vs.forEach(v => { const L = pieces.get(v); let i = ptr.get(v); if (i < L.length && eq(L[i].t, t)) { row.set(v, L[i]); ptr.set(v, i + 1); } });
    if (!row.size) continue;
    if (vs.some(v => hasAt(chS, v, t))) out.push(line(c => c.text < 0 && hasAt(chS, c.v, t) ? '*chant' : '*'));
    if ([...row.values()].some(p => p.first && p.e.ch && p.e.chClef)) out.push(line(c => { const p = c.text < 0 && row.get(c.v); return p && p.first && p.e.ch && p.e.chClef ? `*chclef(${p.e.chClef})` : '*'; }));
    if ([...row.values()].some(p => p.first && !p.e.rest && p.e.neu)) out.push(line(c => { const p = c.text < 0 && row.get(c.v); return p && p.first && !p.e.rest && p.e.neu ? `*neu(${p.e.neu})` : '*'; }));
    out.push(line(c => {
      const p = row.get(c.v);
      if (!p) return '.';
      if (c.text < 0) return noteTok(p.e, p.tie);
      const sy = p.first && p.e.syl && p.e.syl[c.text];
      return sy ? sy : '.';
    }));
  }
  out.push(line(() => '=='));
  out.push(line(() => '*-'));
  if (hasExt) out.push('!!!EXT: ' + JSON.stringify(P.ext));
  return out.join('\n') + '\n';
}

/* ------------------------------------------------------------------ */
/* Editing                                                             */
/* ------------------------------------------------------------------ */
/* As in CantusFirmus: after a note is entered nothing stays selected; the cursor (ins) moves on to where the next
   note goes, and the arrows, accidentals, dot and Delete act on the selected note or else on the note just entered. */
const ed = {on: false, sel: null, ins: null, inRest: false, undo: [], redo: [], val: 'S', accArm: null, accEd: false, dotArm: false};   /* sel, ins: {vi, ei}; val: the value to enter */
const EKEY = k => APP.store + ':edit:' + k;
/* Overwrite (default) or Insert, kept per app */
try { ed.ovr = localStorage.getItem(APP.store + ':ovr2') !== '0'; } catch (e) { ed.ovr = true; }
try { ed.nav = localStorage.getItem(APP.store + ':nav') || 'M'; } catch (e) { ed.nav = 'M'; }
/* the Grid is its own value (Samuel 2026-11-15): the number keys and the note value no longer change it; 'Same as note value' is gone */
if (ed.nav === 'follow') ed.nav = 'M';
/* the editing tools row is shown or hidden by the arrow beside the pen, apart from note input itself; until the arrow
   has been used it comes and goes with note input */
try { const b = localStorage.getItem(APP.store + ':edbar'); ed.bar = b === null ? undefined : b === '1'; } catch (e) { ed.bar = undefined; }
const barOpen = () => ed.bar === undefined ? !!(ed.on || ed.sel || ed.range || ed.picks) : ed.bar;
const VALS = [['Mx', 8], ['L', 4], ['B', 2], ['S', 1], ['M', 0.5], ['Sm', 0.25], ['F', 0.125], ['Sf', 0.0625]];
/* A rest drawn on its own may be only part of an event (a rest of three breves is drawn as a long and a breve): the event is cut
   where the drawing is cut, so that rest can be selected, resized or deleted alone. Nothing is heard or seen to change.
   Returns true when events were cut. */
function isolateRest(v, s){
  if (!v || !s || !s.rest) return false;
  let cut = false;
  for (const at of [s.t, rt(s.t + s.d)]) {
    const i = v.events.findIndex(e => e.rest && e.t < at - EPS && e.t + e.d > at + EPS);
    if (i < 0) continue;
    const e = v.events[i], d1 = rt(at - e.t), d2 = rt(e.d - d1);
    const b = Object.assign({}, e, {t: at, d: d2, kd: d2, syl: []});
    e.d = d1; e.kd = d1; e.ferm = false;
    v.events.splice(i + 1, 0, b);
    for (const arr of [v.mets, v.keys, v.clefs]) for (const m of arr) if (m.ei > i) m.ei++;
    cut = true;
  }
  return cut;
}
/* select a rest drawn on its own (cutting the events under it first, if need be) */
function pickRest(vi, s){
  const v = piece.voices[vi];
  if (isolateRest(v, s)) {
    render();
    s = v.syms.find(q => q.rest && eq(q.t, s.t) && eq(q.d, s.d)) || v.syms.find(q => q.rest && eq(q.t, s.t)) || s;
  }
  return s;
}
function selSym(){
  if (!ed.sel || !piece) return null;
  const v = piece.voices[ed.sel.vi];
  if (!v || !v.syms) return null;
  return v.syms.find(s => s.src && s.src.includes(ed.sel.ei)) || null;
}
function commit(mutate, noAlign){
  const before = piece.text || writeKern(piece);
  const hc = H.commitStart ? H.commitStart() : null;
  const cal = noAlign ? null : chantAlignStart();   /* a plainchant passage that grows or shrinks moves the other voices with it */
  mutate();
  chantAlignEnd(cal);
  if (H.commitEnd) H.commitEnd(hc);
  /* a score with the mensural rules: every note is counted again from its shape (tied parts joined first) */
  const maps = mensurateAll();
  if (maps) {
    if (ed.sel && maps[ed.sel.vi]) ed.sel = {vi: ed.sel.vi, ei: Math.min(maps[ed.sel.vi][Math.min(ed.sel.ei, maps[ed.sel.vi].length - 1)], Math.max(0, piece.voices[ed.sel.vi].events.length - 1))};
    if (ed.ins && maps[ed.ins.vi]) ed.ins = Object.assign({}, ed.ins, {ei: maps[ed.ins.vi][Math.min(ed.ins.ei, maps[ed.ins.vi].length - 1)]});
  }
  let text = writeKern(piece);
  if (markModified(before, text)) text = writeKern(piece);
  /* writing cuts a note that crosses a barline into two tied notes: what is selected, and the caret, move on by those */
  const cut = (vi, ei) => {
    const v = piece.voices[vi]; if (!v) return ei;
    const bt = piece.bars.map(b => b.t); let n = 0;
    for (let j = 0; j < ei && j < v.events.length; j++) { const e = v.events[j], z = rt(e.t + e.d); n += bt.filter(t => t > e.t + EPS && t < z - EPS).length; }
    return ei + n;
  };
  if (ed.sel) ed.sel = {vi: ed.sel.vi, ei: cut(ed.sel.vi, ed.sel.ei)};
  if (ed.ins) ed.ins = Object.assign({}, ed.ins, {ei: cut(ed.ins.vi, ed.ins.ei)});
  ed.undo.push(before); ed.redo = [];
  applyText(text);
}
/* a piece from the Repertoire (or an opened file) that is changed is kept at once, as a copy in My scores, so a reload
   opens the edited version and it stands in Recent scores (Samuel 2026-11-25); its per-piece settings go with it */
function adoptPiece(text){
  const old = pieceKey;
  if (old.startsWith('file:')) fileKeep(old.slice(5), text);
  const all = mineAll(), id = 'mine:' + Date.now().toString(36);
  all[id] = {title: piece.title, text, at: Date.now(), from: old};
  mineSave(all);
  try { localStorage.setItem(EKEY(id), text); } catch (e) {}
  for (const k of CB_PIECE_ITEMS) if (st[k] && typeof st[k] === 'object' && st[k][old] !== undefined) st[k][id] = JSON.parse(JSON.stringify(st[k][old]));
  const prev = prevAll(); if (prev[old]) { prev[id] = prev[old]; prevPut(prev); }
  if (INC.key === old) INC.key = id;
  pieceKey = id; st.piece = id; save(); clearAddress();
  if (typeof refreshMine === 'function') refreshMine();
  if (!ed.warned) { ed.warned = true; toast('Your changes are kept: the edited piece is in Recent scores and opens again after a reload.'); }
}
function applyText(text){
  const sel = ed.sel;
  const keep = piece;
  const ha = H.applyStart ? H.applyStart() : null;
  try { piece = parseKern(text); } catch (e) { piece = keep; return; }
  piece.text = text;
  if (pieceKey && pieceKey.startsWith('mine:')) { try { localStorage.setItem(EKEY(pieceKey), text); } catch (e) {} }
  else if (pieceKey) adoptPiece(text);
  /* the list of my scores (its title, date and the Recent rows with their pictures) is brought up to date a moment after
     the last change, not after every note: reading and rewriting every kept score on each edit made editing slow on an iPad */
  if (pieceKey && pieceKey.startsWith('mine:')) mineTouchSoon(pieceKey, piece.title);
  if (sel) { const v = piece.voices[sel.vi]; if (!v || sel.ei >= v.events.length) ed.sel = v && v.events.length ? {vi: sel.vi, ei: v.events.length - 1} : null; }
  if (ed.ins) { const v = piece.voices[ed.ins.vi]; if (!v) ed.ins = null; else ed.ins.ei = Math.min(ed.ins.ei, v.events.length); }
  if (H.applyEnd) H.applyEnd(ha);
  syncEdit(); syncUI(); render();
}
const SG_ALT = {'#': 1, '-': -1, n: 0}, sgOfKey = k => k === 'b' ? '-' : k,   /* the keys call a flat 'b', the file calls it '-' */
   signOfAlt = a => a > 0 ? '#' : a < 0 ? '-' : 'n';
/* What a sign means on a note in this music (musica ficta): a sharp raises the note a semitone, a flat lowers it, a natural
   makes it natural. There are no double signs, no B sharp or E sharp (a sharp over them leaves them natural, or makes a flat
   one natural) and no C flat or F flat (a flat over them leaves them natural, or makes a sharp one natural). */
function fictaAlt(step, cur, sign){
  const L = LETTERS[((step % 7) + 7) % 7];
  if (sign === 'n') return 0;
  if (sign === '#') { const c = Math.min(1, cur + 1); return L === 'b' || L === 'e' ? Math.min(c, 0) : c; }
  const c = Math.max(-1, cur - 1); return L === 'c' || L === 'f' ? Math.max(c, 0) : c;
}
/* the sounding alter and the sign to keep on the page for a sign put on a note: the sign is kept (sg) whenever it is not
   simply what the note sounds as, or when it only repeats the key signature (a flat over a B that is flat already) */
function signedAlt(step, cur, sign, sig){
  const alt = fictaAlt(step, cur, sign);
  return {alt, sg: signOfAlt(alt) !== sign || alt === sig ? sign : undefined};
}
/* the sign standing on a note's page: the one written over it, or none */
function writtenSign(v, e){
  if (e.alt === null || e.alt === undefined) return null;
  if (e.sg) return e.sg;
  return e.alt !== (implied(v, e.step, e.t) || 0) ? signOfAlt(e.alt) : null;
}
/* a note moved to another step: a sign written on it goes with it, still editorial if it was; with none it follows the signature */
function stepCarry(v, e, ns){
  const w = writtenSign(v, e), was = !!e.ed;
  e.step = ns;
  const sig = implied(v, ns, e.t);
  if (w) { const r = signedAlt(ns, sig || 0, w, sig || 0); e.alt = r.alt; e.sg = r.sg; e.ed = was; }
  else { e.alt = sig; e.sg = undefined; e.ed = false; }
}
function implied(v, step, t){
  const k = keyAt(v, t), L = LETTERS[((step % 7) + 7) % 7];
  return k[L] ? k[L] : null;
}
function anyVoice(){ return !piece ? null : ed.sel ? piece.voices[ed.sel.vi] : ed.ins ? piece.voices[ed.ins.vi] || null : null; }
function xfTarget(){ return piece && typeof ed.xf === 'number' && ed.xf < piece.voices.length && piece.voices.length > 1 ? ed.xf : 'all'; }
function xfVoices(){
  if (!piece) return [];
  /* one voice: that voice, also with nothing selected and no caret (Samuel 2026-12-04: with nothing selected Transform had
     fewer choices than with everything selected) */
  if (piece.voices.length < 2) return piece.voices.filter(v => writable(v));
  const t = xfTarget();
  return (t === 'all' ? piece.voices : [piece.voices[t]]).filter(v => v && writable(v));
}
function curVoice(){ const v = anyVoice(); return v && writable(v) ? v : null; }
function srcOf(){ const s = selSym(); return s ? s.src : ed.sel ? [ed.sel.ei] : []; }
/* written value of the selection under its sign, for the value buttons */
function propAt(v, t){ return mensInfo(metAt(v, t)).p; }
/* a note (or rest) of the chosen value written into voice vi before event `at`; written into rests, it takes their time */
const writable = v => !H.writable || H.writable(v);
const refuse = () => { if (H.refuse) H.refuse(); };
/* A note (or rest) goes in at the caret. The caret stands between two notes, or inside one (ed.ins.off, moved there on
   the grid with Alt and the arrows): that note is then cut where the caret is.
   Insert: the music after the new note moves along (rests right after a new note still make room for it, as before).
   Overwrite: the new note takes the place of what stood there for its length; a note it covers only partly keeps
   what is left as a rest, so the other voices stay where they are. */
function shiftMarks(v, from, by){ for (const arr of [v.mets, v.keys, v.clefs]) for (const m of arr) if (m.ei > from || (by > 0 && m.ei === from && from > 0)) m.ei += by; }
/* Plainchant stays in its own system (Samuel 2026-11-25): chant passages as time spans [a, b), and what may be written or walked into them */
let CTX_CH = null;   /* set by a click: true on a chant staff, false on a polyphony staff */
function chantPassages(){
  const out = [];
  for (const v of piece.voices) {
    let cur = null;
    for (const e of v.events) {
      if (e.ch) { if (cur && Math.abs(cur.b - e.t) < EPS) cur.b = rt(e.t + e.d); else { cur = {a: e.t, b: rt(e.t + e.d)}; out.push(cur); } }
      else cur = null;
    }
  }
  out.sort((x, y) => x.a - y.a);
  const m = [];
  for (const o of out) { const l = m[m.length - 1]; if (l && o.a <= l.b + EPS) l.b = Math.max(l.b, o.b); else m.push({a: o.a, b: o.b}); }
  return m;
}
/* the caret or the selection as chant (true) or polyphony (false); undefined when nothing says */
function chantCtx(){
  if (ed.sel) { const v = piece.voices[ed.sel.vi], e = v && v.events[ed.sel.ei]; if (e) return !!e.ch; }
  return ed.ins ? ed.ins.ch : undefined;
}
function insertEvent(vi, at, step, isRest, pad = 0, alt){
  const v = piece.voices[vi]; if (!v) return;
  if (!writable(v)) { refuse(); return; }
  const val = VALS.find(x => x[0] === ed.val)[1];
  const selEv = ed.sel && ed.sel.vi === vi ? v.events[ed.sel.ei] : null;
  const cctx = CTX_CH !== null ? CTX_CH : (selEv ? !!selEv.ch : (ed.ins && ed.ins.vi === vi ? ed.ins.ch : undefined));
  CTX_CH = null;
  let off = 0;
  if (!ed.sel && ed.ins && ed.ins.vi === vi && ed.ins.ei === at && at < v.events.length && ed.ins.off > EPS && ed.ins.off < v.events[at].d - EPS) off = ed.ins.off;
  const t = at < v.events.length ? rt(v.events[at].t + off) : rt(v.end + (pad > EPS ? pad : 0));
  /* alt: a sharp, flat or natural of its own (the keyboard's black and white keys); otherwise the signature's */
  /* polyphony never goes into a chant passage (and chant never into the polyphony) */
  {
    const hasCh = v.events.some(x => x.ch);
    const ps = chantPassages();
    const inside = ps.some(q => hasCh ? (t > q.a + EPS && t < q.b - EPS) : (t > q.a - EPS && t < q.b - EPS));
    if (inside && cctx !== true && !(selEv && selEv.ch)) { toast('That is a plainchant passage: it is a system of its own. Click on its staff to write in it.'); return; }
  }
  const imp = isRest ? null : implied(v, step, t);
  /* a flat, sharp, natural or dot pressed before the note: this note takes it (once) */
  let altU = alt, armedAcc = false, sgNew;
  if (!isRest && alt === undefined && ed.accArm) {
    const r = signedAlt(step, imp || 0, sgOfKey(ed.accArm), imp || 0);
    altU = r.alt; sgNew = r.sg;
    armedAcc = true;
  }
  let alt0 = isRest ? null : altU === undefined ? imp : altU === 0 && !imp && !sgNew ? null : altU, inheritEd = false;
  /* a note repeated straight after a note of the same pitch keeps that note's accidental */
  if (!isRest && alt === undefined && !armedAcc && off === 0 && at > 0 && at <= v.events.length) {
    const pv = v.events[at - 1];
    if (pv && !pv.rest && pv.step === step && pv.alt !== null && pv.alt !== undefined && pv.alt !== (imp || 0)) { alt0 = pv.alt; inheritEd = !!pv.ed; }
  }
  const edAcc = (armedAcc && !!ed.accEd && alt0 !== null) || inheritEd;
  let dotted = !isRest && (ed.dotArm === true || ed.dotArm === 'add'), divDot = !isRest && ed.dotArm === 'div', perfAdd = false;
  if (dotted && perfectShape(v, t, ed.val)) { dotted = false; perfAdd = true; }
  if (!isRest) { ed.accArm = null; ed.accEd = false; ed.dotArm = false; }
  const d = mensRulesOn() ? rt(nomD(v, t, ed.val) * (ed.colArm ? 2 / 3 : 1) * (dotted ? 1.5 : 1)) : rt(val / propAt(v, t) * (ed.colArm ? 2 / 3 : 1) * (dotted ? 1.5 : 1));
  commit(() => {
    const e = {d, rest: !!isRest, step, alt: alt0, ed: edAcc, syl: [], t};
    if (sgNew) e.sg = sgNew;
    if (!isRest && ed.colArm) { e.colH = true; if (dotted) e.cdot = true; }   /* black and dotted: the dot stays, and it sounds two thirds of the dotted value */
    if (divDot || perfAdd) { if (divDot) e.dd = true; else e.pa = true; if (!mensRulesOn()) { const mi = mensInfo(metAt(v, t)); e.d = rt(nomW(ed.val, mi.T, mi.P, mi.M, mi.X) / mi.p); } }
    /* past the end: a rest up to the place clicked */
    if (pad > EPS && at >= v.events.length) { v.events.push({d: rt(pad), rest: true, alt: null, ed: false, syl: [], t: v.end}); at = v.events.length; }
    let k = at;
    if (off > EPS) {
      /* the note the caret is in is cut in two at the caret */
      const a = v.events[at];
      const b = Object.assign({}, a, {d: rt(a.d - off), t: rt(a.t + off), syl: [], ferm: false});
      b.tieEnd = false; b.tieMid = false; b.tieStart = !!(a.tieStart || a.tieMid);
      a.d = rt(off); a.long = false; a.ferm = false;
      if (a.tieMid) { a.tieMid = false; a.tieEnd = true; } else a.tieStart = false;
      if (b.tieStart && !a.rest) b.tieMid = false;
      v.events.splice(at + 1, 0, b);
      for (const arr of [v.mets, v.keys, v.clefs]) for (const m of arr) if (m.ei > at) m.ei++;
      k = at + 1;
    }
    /* a note put between two notes of a ligature belongs to it */
    const pv = v.events[k - 1], nx = v.events[k];
    if (!e.rest && pv && nx && pv.lig && pv.lig === nx.lig && !pv.rest && !nx.rest) e.lig = pv.lig;
    /* in a plainchant passage (or right after one) the note is chant: one semibreve, or held with the mora; it never writes over
       the music after the passage, it goes in before it */
    if (cctx !== undefined ? cctx : (pv && pv.ch) || (!pv && nx && nx.ch)) {
      e.ch = true; e.d = dotted || perfAdd ? rt(CH_UNIT * 1.5) : CH_UNIT; delete e.colH; delete e.cdot; delete e.dd; delete e.pa;
    }
    v.events.splice(k, 0, e);
    shiftMarks(v, k, 1);
    if (ed.ovr && (!e.ch || (v.events[k + 1] && v.events[k + 1].ch))) {
      /* Overwrite: the new note covers a stretch of time. What it covers entirely goes; a note it covers only in part is cut,
         and what is left of it stays the same note (pitch, accidental ...) after the new one. Words stay at their place in
         time: the note that starts where an old one started takes its syllable. A rest is made only where a rest was. */
      let need = e.d, j = k + 1, took = false;
      while (need > EPS && v.events[j]) {
        const r = v.events[j];
        if (j === k + 1 && off < EPS && !e.rest && r.syl && r.syl.some(Boolean)) { e.syl = r.syl; took = true; }
        /* a sign, clef or key where the new note starts stays with the new note */
        if (j === k + 1 && off < EPS) for (const arr of [v.mets, v.keys, v.clefs]) for (const m of arr) if (m.ei === j) m.ei = k;
        if (r.d <= need + EPS) {
          need = rt(need - r.d); v.events.splice(j, 1);
          for (const arr of [v.mets, v.keys, v.clefs]) for (const m of arr) if (m.ei > j) m.ei--;
        } else {
          r.d = rt(r.d - need); r.kd = r.d; need = 0;
          /* what is left starts later: it is the note's tail, cut from the front */
          if (!r.rest) { r.tieStart = !!(r.tieStart || r.tieMid); r.tieEnd = r.tieMid = false; r.long = false; r.ferm = false; if (took) r.syl = []; }
        }
      }
    } else if (!e.rest && !e.ch) {
      let need = e.d, j = k + 1;
      while (need > EPS && v.events[j] && v.events[j].rest) {
        const r = v.events[j];
        if (r.d <= need + EPS) {
          need = rt(need - r.d); v.events.splice(j, 1);
          for (const arr of [v.mets, v.keys, v.clefs]) for (const m of arr) if (m.ei > j) m.ei--;
        } else { r.d = rt(r.d - need); r.kd = r.d; need = 0; }
      }
    }
    ed.sel = null; ed.ins = {vi, ei: k + 1};
  });
  render(); syncEdit();
  if (!isRest) hear(step, alt0);
}
/* the time of the caret, in its voice */
function caretTime(v){
  const s = selSym();
  if (s) return v.events[s.src[0]].t;
  if (!ed.ins) return v.end;
  const ei = Math.min(ed.ins.ei, v.events.length);
  return ei < v.events.length ? rt(v.events[ei].t + (ed.ins.off || 0)) : rt(v.end + (ed.ins.pad || 0));
}
/* the caret's own step (Caret step in the edit bar): a value of its own, or the note value being entered */
const NAV_KEYS = ['Mx', 'L', 'B', 'S', 'M', 'Sm', 'F', 'Sf'];
function navVal(){ return ed.nav && ed.nav !== 'follow' && VALS.some(x => x[0] === ed.nav) ? ed.nav : ed.val; }
function navGrid(v, T){ return rt(VALS.find(x => x[0] === navVal())[1] / propAt(v, Math.min(T, v.end))); }
/* Alt with the arrows: the caret moves on a grid of the value chosen for entering, also into the middle of a note */
function moveCaret(dir){
  if (!piece) return;
  let vi = ed.sel ? ed.sel.vi : ed.ins ? ed.ins.vi : null;
  if (vi === null) { const vs = visibleVoices(); if (!vs.length) return; vi = vs[0].idx; }
  const v = piece.voices[vi]; if (!v) return;
  /* inside a chant passage the arrows go one chant note at a time and stop at its ends: they never walk on into the polyphony */
  {
    const evs = v.events, isCh = i => !!(evs[i] && evs[i].ch);
    const pos = ed.sel ? ed.sel.ei : ed.ins ? ed.ins.ei : -1;
    const onNote = !!ed.sel;
    const cx = ed.ins ? ed.ins.ch : undefined;
    const nextCh = onNote ? isCh(pos) : cx === false ? false : cx === true ? (isCh(pos) || isCh(pos - 1)) : (isCh(pos) || isCh(pos - 1));
    if (pos >= 0 && nextCh) {
      const pick = ei => { ed.sel = {vi, ei}; ed.ins = {vi, ei: ei + 1, off: 0, pad: 0}; showSel(true); syncEdit(); };
      const caretAt = ei => { ed.sel = null; ed.ins = {vi, ei, off: 0, pad: 0, ch: true}; showSel(true); syncEdit(); };
      if (dir > 0) {
        if (onNote) { if (isCh(pos + 1)) pick(pos + 1); else caretAt(pos + 1); }
        else if (isCh(pos)) pick(pos);
      } else {
        if (onNote) { if (isCh(pos - 1)) pick(pos - 1); }
        else if (isCh(pos - 1)) pick(pos - 1);
      }
      return;
    }
  }
  const T = caretTime(v);
  const g = navGrid(v, T);
  const q = T / g;
  let nt = dir > 0 ? (Math.floor(q + 1e-6) + 1) * g : (Math.ceil(q - 1e-6) - 1) * g;
  /* the polyphony does not walk into a chant passage, nor out of it */
  for (const q of chantPassages()) {
    if (dir > 0 && T < q.a + EPS && nt > q.a + EPS) nt = q.a;
    else if (dir < 0 && T > q.b - EPS && nt < q.b - EPS) nt = q.b;
    else if (dir > 0 && T > q.a + EPS && T < q.b - EPS) return;
    else if (dir < 0 && T > q.a + EPS && T < q.b - EPS && !v.events.some(x => x.ch)) return;
  }
  nt = rt(Math.max(0, Math.min(v.end + 32, nt)));     /* on past the last note, into empty space, where a new note can be written */
  let ei = v.events.length, off = 0, pad = 0;
  for (let i = 0; i < v.events.length; i++) {
    const e = v.events[i];
    if (nt < e.t + e.d - EPS) { ei = i; off = rt(nt - e.t); if (off < EPS) off = 0; break; }
  }
  if (ei >= v.events.length && nt > v.end + EPS) pad = rt(nt - v.end);
  ed.sel = null; ed.ins = {vi, ei, off, pad, ch: false};
  showSel(true); syncEdit();
}
const OPS = {
  step(dir){
    const v = curVoice(); if (!v) return;
    commit(() => { for (const i of srcOf()) { const e = v.events[i]; if (e.rest) continue; stepCarry(v, e, e.step + dir); } });
  },
  acc(a){
    const v = curVoice(); if (!v) return;
    commit(() => { for (const i of srcOf()) { const e = v.events[i]; if (e.rest) continue; const imp = implied(v, e.step, e.t) || 0; e.alt = (e.alt ?? imp) === a && a !== imp ? (imp || null) : a; e.ed = false; } });
  },
  value(g){
    const v = curVoice(); if (!v) return;
    const src = srcOf(); if (!src.length) return;
    const val = VALS.find(x => x[0] === g)[1];
    commit(() => {
      const e = v.events[src[0]], was = src.reduce((a, i) => a + v.events[i].d, 0);
      e.d = mensRulesOn() ? nomD(v, e.t, g) : rt(val / propAt(v, e.t)); e.altd = false; e.tieStart = e.tieEnd = e.tieMid = false; e.long = g === 'L' && e.long;
      dropEvents(v, src.slice(1));
      if (ed.ovr) ovrResize(v, src[0], was);
    });
    ed.val = g; syncEdit();
  },
  dot(){
    const v = curVoice(), s = selSym(); if (!v || !s) return;
    const src = srcOf();
    commit(() => {
      const e = v.events[src[0]];
      const total = src.reduce((a, i) => a + v.events[i].d, 0);
      e.d = rt(s.dot ? total / 1.5 : total * 1.5); e.tieStart = e.tieEnd = e.tieMid = false;
      dropEvents(v, src.slice(1));
      if (ed.ovr) ovrResize(v, src[0], total);
    });
  },
  rest(){
    const v = curVoice(); if (!v) return;
    const src = srcOf();
    commit(() => {
      for (const i of src) {
        const e = v.events[i];
        if (e.rest) {
          let j = i - 1; while (j >= 0 && v.events[j].rest) j--;
          e.rest = false; e.step = j >= 0 ? v.events[j].step : CLEFS[clefAt(v, e.t) || 'c3'].bottom + 4; e.alt = implied(v, e.step, e.t); e.ed = false; e.sg = undefined;
        } else { e.rest = true; e.tieStart = e.tieEnd = e.tieMid = false; }
      }
    });
  },
  del(){
    const v = curVoice(); if (!v) return;
    const src = srcOf();
    /* a note becomes a rest of the same length so the other voices stay aligned; a rest is removed */
    if (src.some(i => !v.events[i].rest)) { commit(() => { for (const i of src) { const e = v.events[i]; e.rest = true; delete e.chord; e.tieStart = e.tieEnd = e.tieMid = false; const nx = v.events[i + 1]; if (e.syl && e.syl.some(Boolean) && nx && !nx.rest && !(nx.syl || []).some(Boolean)) nx.syl = e.syl; e.syl = []; } }); return; }
    commit(() => dropEvents(v, src));
    if (ed.sel) ed.sel.ei = Math.max(0, Math.min(src[0], piece.voices[ed.sel.vi].events.length - 1));
    render();
  },
  insert(letter){
    const v = curVoice(); if (!v) return;
    const src = srcOf();
    /* on a selected rest, the note goes where the rest begins */
    const onRest = src.length && v.events[src[0]] && v.events[src[0]].rest && letter !== 'r';
    const at = onRest ? src[0] : src.length ? src[src.length - 1] + 1 : v.events.length;
    let ref = null; for (let j = at - 1; j >= 0; j--) if (!v.events[j].rest) { ref = v.events[j].step; break; }
    if (ref === null) ref = CLEFS[v.clef || 'c3'].bottom + 4;
    const idx = LETTERS.indexOf(letter);
    let step = Math.round((ref - idx) / 7) * 7 + idx;
    insertEvent(ed.sel.vi, at, step, letter === 'r');
  },
  /* move the selection a minim later (+1) or earlier (-1): the rests around it give and take the time */
  shift(dir){
    const v = curVoice(); if (!v || !ed.sel) return;
    const src = srcOf(); if (!src.length) return;
    const a = src[0], b = src[src.length - 1];
    const m = rt(0.5 / propAt(v, v.events[a].t));
    const before = v.events[a - 1], after = v.events[b + 1];
    const give = dir > 0 ? after : before;
    /* the neighbour gives up a minim: a rest of any length, or a note longer than a minim */
    if (!give || give.d < m - EPS || (!give.rest && give.d < m + m / 2 - EPS)) {
      toast(!give ? (dir > 0 ? 'Nothing comes after it to make room.' : 'Nothing comes before it to make room.') : (dir > 0 ? 'The next note is too short to make room.' : 'The note before is too short to make room.'));
      return;
    }
    let first = a;
    commit(() => {
      const fix = (at, by) => { for (const arr of [v.mets, v.keys, v.clefs]) for (const mk of arr) if (mk.ei > at) mk.ei += by; };
      const shrink = (i) => { const r = v.events[i]; if (r.d <= m + EPS) { v.events.splice(i, 1); fix(i, -1); return true; } r.d = rt(r.d - m); r.kd = r.d; return false; };
      /* a sign standing at `place` stays with the new rest when it comes before the note, and with the next note when it comes after */
      const grow = (i, place, keepSign) => {
        const r = v.events[i];
        if (r && r.rest) { r.d = rt(r.d + m); r.kd = r.d; return false; }
        v.events.splice(place, 0, {d: m, kd: m, rest: true, t: 0, syl: []}); fix(keepSign ? place : place - 1, 1); return true;
      };
      if (dir > 0) {
        shrink(b + 1);
        if (grow(a - 1, a, true)) first = a + 1;
      } else {
        if (shrink(a - 1)) first = a - 1;
        const nb = b - (first < a ? 1 : 0);
        grow(nb + 1, nb + 1, false);
      }
    });
    ed.sel = {vi: ed.sel.vi, ei: first}; showSel(); syncEdit();
  },
  move(dir){
    if (!ed.sel) return;
    const v = curVoice(), s = selSym();
    const k = v.syms.indexOf(s) + dir;
    if (k >= 0 && k < v.syms.length) { const t = v.syms[k].rest ? pickRest(ed.sel.vi, v.syms[k]) : v.syms[k]; ed.sel = {vi: ed.sel.vi, ei: t.src[0]}; }
    showSel(true);
  },
  xform(kind){
    const v = curVoice(); if (!v) return;
    commit(() => {
      for (const e of v.events) {
        if (kind === 'octup' || kind === 'octdn') { if (!e.rest) e.step += kind === 'octup' ? 7 : -7; }
        else if (kind === 'tonup' || kind === 'tondn') { if (!e.rest) stepCarry(v, e, e.step + (kind === 'tonup' ? 1 : -1)); }
        else if (kind === 'dbl') e.d = rt(e.d * 2);
        else if (kind === 'hlv') e.d = rt(e.d / 2);
      }
    });
  }
};
/* Overwrite, when a note changes its length (Samuel 2026-11-14): longer, it takes the time of what follows (notes and
   rests it covers go, one it covers in part keeps the rest of its time as a rest); shorter, a rest fills the time it
   gave up. Either way what comes after stays where it was. Insert pushes or pulls the music instead. */
function ovrResize(v, k, was){
  const e = v.events[k], delta = rt(e.d - was);
  const fix = (at, by) => { for (const arr of [v.mets, v.keys, v.clefs]) for (const m of arr) if (m.ei > at) m.ei += by; };
  if (delta < -EPS) {
    v.events.splice(k + 1, 0, {d: rt(-delta), rest: true, alt: null, ed: false, syl: [], t: rt(e.t + e.d)});
    fix(k, 1);
    return;
  }
  let need = delta, j = k + 1;
  while (need > EPS && v.events[j]) {
    const r = v.events[j];
    if (r.d <= need + EPS) {
      need = rt(need - r.d); v.events.splice(j, 1); fix(j, -1);
    } else {
      /* the note that is only partly covered is shortened, and stays the same note (its pitch, accidental and words): the rhythm moves along, no note is lost */
      r.d = rt(r.d - need); r.kd = r.d; r.t = rt(r.t + need); need = 0;
      if (!r.rest) { r.tieStart = r.tieEnd = r.tieMid = false; r.lig = 0; r.long = false; r.colH = false; r.cdot = false; r.dd = false; r.pa = false; r.altd = false; }
    }
  }
}
function dropEvents(v, list){
  const sorted = list.slice().sort((a, b) => b - a);
  for (const i of sorted) {
    const e = v.events[i];
    /* keep the syllable on the next note */
    if (e.syl && e.syl.some(Boolean) && v.events[i + 1] && !(v.events[i + 1].syl || []).some(Boolean)) v.events[i + 1].syl = e.syl;
    /* a chant clef goes on to the next chant note, a division mark back to the note before */
    if (e.chClef && v.events[i + 1] && v.events[i + 1].ch && !v.events[i + 1].chClef) v.events[i + 1].chClef = e.chClef;
    if (e.div && v.events[i - 1] && !v.events[i - 1].div && !sorted.includes(i - 1)) v.events[i - 1].div = e.div;
    v.events.splice(i, 1);
    for (const arr of [v.mets, v.keys, v.clefs]) for (const m of arr) if (m.ei > i) m.ei--;
  }
}
function undo(){
  if (!ed.undo.length) return;
  const top = ed.undo.pop();
  if (typeof top === 'object') { ed.redo.push({style: JSON.parse(styleLast)}); styleApply(top.style); syncEdit(); return; }
  ed.redo.push(piece.text || writeKern(piece)); applyText(top);
}
function redo(){
  if (!ed.redo.length) return;
  const top = ed.redo.pop();
  if (typeof top === 'object') { ed.undo.push({style: JSON.parse(styleLast)}); styleApply(top.style); syncEdit(); return; }
  ed.undo.push(piece.text || writeKern(piece)); applyText(top);
}
function showSel(scroll){
  if (typeof syncLayer2UI === 'function') syncLayer2UI();
  gabcSync();
  if (typeof syncAdv === 'function') syncAdv();
  document.querySelectorAll('#pages g.sel').forEach(g => g.classList.remove('sel'));
  document.querySelectorAll('#pages .caret').forEach(c => c.remove());
  if ((ed.range || ed.picks) && piece) {
    let first = null;
    const hit = ed.range ? (v, q) => inRange(q.t) : (v, q) => ed.picks.some(p => p.vi === v.idx && Math.abs(p.t - q.t) < EPS);
    const vs = ed.range ? rangeVoices() : piece.voices;
    for (const v of vs) for (const q of v.syms || []) if (q.src && hit(v, q)) document.querySelectorAll('#pages g.' + q.id).forEach(g => { g.classList.add('sel'); first = first || g; });
    if (scroll && first) bringIntoView(first);
    syncEdit(); return;
  }
  const s = selSym();
  if (!s) { if (ed.on && ed.ins) drawCaret(scroll); syncEdit(); return; }
  let first = null;
  piece.voices[ed.sel.vi].syms.filter(q => q.src && q.src[0] === s.src[0]).forEach(q => document.querySelectorAll('#pages g.' + q.id).forEach(g => { g.classList.add('sel'); first = first || g; }));
  if (scroll && first) bringIntoView(first);
  syncEdit();
}
/* clicking a note selects it (in any view); with note input off it only marks where Play starts */
pagesEl.addEventListener('click', e => {
  const g = e.target.closest('g[class^="n"]');
  if (!g || !piece) { if ((ed.sel || ed.range || ed.picks) && !ed.on) { ed.sel = null; ed.range = null; ed.picks = null; showSel(); } return; }
  const id = g.classList[0], m = id.match(/^n(\d+)-(\d+)$/);
  if (!m) return;
  const s = piece.voices[+m[1]].syms[+m[2]];
  if (e.shiftKey && (ed.sel || ed.range || ed.picks)) { extendRange(+m[1], s); return; }
  if ((e.ctrlKey || e.metaKey) && (ed.sel || ed.range || ed.picks)) { togglePick(+m[1], s); return; }
  ed.range = null; ed.picks = null;
  ed.sel = {vi: +m[1], ei: s.src[0]}; ed.ins = {vi: +m[1], ei: s.src[s.src.length - 1] + 1};
  if (!s.rest) hear(s.step, s.alt);
  showSel();
});
/* the clef menu, from a click on a clef in the score */
/* The clef menu, opened by clicking a clef on the staff: CantusFirmus's grid of clefs, with "As written"
   and the B flat in the signature. Arrow keys move, Enter chooses, Escape closes. */
const clefPick = $('#clefPick');
clefPick.id = 'clefMenu'; clefPick.setAttribute('role', 'listbox'); clefPick.tabIndex = -1;
const CLEF_KEYS = [...CLEF_MENU.map(c => c[0]), ''];
let clefActive = 0;
function clefIcon(k){
  let lines = '';
  for (let i = 0; i < 5; i++) lines += `<line x1="-0.3" x2="3.3" y1="${i}" y2="${i}" stroke="currentColor" stroke-opacity=".5" stroke-width="0.1"/>`;
  if (k === 'flat') return `<svg viewBox="-0.3 0.4 3.6 4.2" aria-hidden="true">${lines}${use('fl', 1.3, 2)}</svg>`;
  if (!k) return `<svg viewBox="-0.3 -1.9 3.6 8.8" aria-hidden="true">${lines}<text x="1.5" y="2.9" text-anchor="middle" font-size="2.6" font-style="italic" fill="currentColor" font-family="IM Fell English,Georgia,serif">?</text></svg>`;
  return `<svg viewBox="-0.3 -1.9 3.6 8.8" aria-hidden="true">${lines}${clefSvg(k, 0.25, 0)}</svg>`;
}
clefPick.innerHTML = CLEF_KEYS.map(k => {
  const c = CLEF_MENU.find(x => x[0] === k);
  const short = k === 'flat' ? 'B♭ in the signature' : k ? c[1] : 'As written', label = k === 'flat' ? 'B flat in the signature' : k ? c[2] : 'The clef the piece has (or the old clef that fits, with Old clefs)';
  return `<li role="option" id="clefopt-${k || 'asis'}" data-c="${k}" title="${esc(label)}"${k === 'flat' ? ' class="flatopt"' : !k ? ' class="flatopt asis"' : ''}>${clefIcon(k)}<span>${esc(short)}</span></li>`;
}).join('');
/* the clef menu belongs to the start of a voice, or to one clef change in it (dataset.t) */
const pickT = () => clefPick.dataset.t === undefined || clefPick.dataset.t === '' ? null : +clefPick.dataset.t;
function markClef(){
  const vi = +clefPick.dataset.v, v = piece && piece.voices[vi], mt = pickT();
  const cm = v && mt !== null ? v.clefs.find(m => m.t > EPS && eq(m.t, mt)) : null;
  const inc = !!clefPick.dataset.inc;
  const cur = cm ? KERN_CLEF[cm.c] || '' : inc ? (((st.incClef || {})[pieceKey] || {})[vi] || '') : v ? vis(vi).clef || '' : '', fl = v && keyAt(v, 0).b === -1;
  clefPick.querySelectorAll('li').forEach((li, i) => {
    li.classList.toggle('active', i === clefActive);
    li.setAttribute('aria-selected', String(li.dataset.c === 'flat' ? !!fl : li.dataset.c === cur));
  });
  clefPick.setAttribute('aria-activedescendant', clefPick.children[clefActive].id);
}
function openClefPick(vi, e, t, inc){
  const wr = $('.viewwrap').getBoundingClientRect();
  clefPick.dataset.v = vi; clefPick.dataset.t = t === undefined ? '' : t; clefPick.dataset.inc = inc ? '1' : ''; clefPick.hidden = false;
  const mid = t !== undefined, cm = mid ? piece.voices[vi].clefs.find(m => m.t > EPS && eq(m.t, t)) : null;
  /* at a clef change the last choice takes the change away again */
  const asis = clefPick.querySelector('.asis');
  if (asis) { asis.querySelector('span').textContent = mid ? 'Remove clef' : inc ? 'As in the source' : 'As written'; asis.title = mid ? 'No clef change here: the clef before it goes on' : inc ? 'The clef the voice had in the source' : 'The clef the piece has (or the old clef that fits, with Old clefs)'; }
  clefPick.querySelectorAll('li[data-c="flat"]').forEach(li => { li.hidden = !!inc; });
  clefActive = Math.max(0, CLEF_KEYS.indexOf(mid ? (cm && KERN_CLEF[cm.c]) || '' : inc ? (((st.incClef || {})[pieceKey] || {})[vi] || '') : vis(vi).clef || ''));
  markClef();
  clefPick.style.left = Math.max(4, Math.min(wr.width - clefPick.offsetWidth - 4, e.clientX - wr.left)) + 'px';
  clefPick.style.top = (e.clientY - wr.top + 10) + 'px';
  clefPick.focus({preventScroll: true});
}
function pickClef(k){
  clefPick.hidden = true;
  const vi = +clefPick.dataset.v, mt = pickT();
  if (clefPick.dataset.inc) {
    /* an incipit's clef: only the clef, not the music; "as in the source" takes the choice away */
    if (k === 'flat') return;
    st.incClef = st.incClef && typeof st.incClef === 'object' ? st.incClef : {};
    const all = st.incClef[pieceKey] = st.incClef[pieceKey] || {};
    if (k && CLEFS[k]) all[vi] = k; else delete all[vi];
    save(); render();
    return;
  }
  if (mt !== null) {
    const v = piece.voices[vi];
    if (!writable(v)) { refuse(); return; }
    commit(() => {
      const i = v.clefs.findIndex(m => m.t > EPS && eq(m.t, mt)); if (i < 0) return;
      if (!k || k === 'flat') v.clefs.splice(i, 1); else v.clefs[i].c = CLEF_KERN[k];
    });
    return;
  }
  if (k === 'flat') VOICE_OPS.flat(vi); else VOICE_OPS.clef(vi, k);
  clefSegSync();
}
clefPick.addEventListener('click', e => { const li = e.target.closest('li'); if (li) pickClef(li.dataset.c); });
clefPick.addEventListener('keydown', e => {
  e.stopPropagation();
  const mv = {ArrowDown: 5, ArrowUp: -5, ArrowRight: 1, ArrowLeft: -1}[e.key];
  if (mv) {
    e.preventDefault(); clefActive = Math.max(0, Math.min(CLEF_KEYS.length - 1, clefActive + mv));
    if (clefPick.dataset.inc && CLEF_KEYS[clefActive] === 'flat') clefActive = Math.max(0, Math.min(CLEF_KEYS.length - 1, clefActive + (mv > 0 ? 1 : -1)));
    markClef();
  }
  else if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); pickClef(CLEF_KEYS[clefActive]); }
  else if (e.key === 'Escape' || e.key === 'Tab') clefPick.hidden = true;
});
document.addEventListener('pointerdown', e => { if (!clefPick.hidden && !e.target.closest('#clefMenu') && !e.target.closest('.clefhit') && !e.target.closest('.incclefhit')) clefPick.hidden = true; });
document.addEventListener('keydown', e => { if (e.key === 'Escape') clefPick.hidden = true; });
/* where a click on a staff would write: the pitch under the pointer, and the place among the voice's notes */
function staffTarget(rect, e){
  const ctm = rect.getScreenCTM(); if (!ctm) return null;
  const p = new DOMPoint(e.clientX, e.clientY).matrixTransform(ctm.inverse());
  let vi = +rect.dataset.v, top = +rect.dataset.top, v = piece.voices[vi];
  if (!v) return null;
  if (ed.on && ed.layer2) { const sub = subVoiceOf(vi); if (sub) { vi = sub.idx; v = sub; } }
  const pos = Math.max(-8, Math.min(16, Math.round((top + 4 - p.y) * 2)));
  let mode = 'end', k = null;
  if (rect.dataset.k0 !== '') {
    const k0 = +rect.dataset.k0, k1 = +rect.dataset.k1, g = rect.parentNode;
    mode = 'before'; k = k0;
    for (let q = k0; q <= k1; q++) {
      const s = v.syms[q]; if (!s || !s.src || !s.src.length) continue;
      const el = g.querySelector('g.n' + vi + '-' + q); if (!el) continue;
      const bb = el.getBBox();
      if (s.rest && p.x >= bb.x - 0.5 && p.x <= bb.x + Math.max(bb.width, 0.5) + 0.8) { mode = 'on'; k = q; break; }
      if (bb.x + bb.width / 2 <= p.x) { mode = 'after'; k = q; }
    }
  }
  /* the place of a first note in an empty voice stands for no event: a note goes to the end, which is the start */
  if (k !== null && v.syms[k] && !(v.syms[k].src && v.syms[k].src.length)) { mode = 'end'; k = null; }
  /* the clef the new note is written in: the one in force at that place */
  const ref = k !== null ? v.syms[k] : null;
  /* on a plainchant staff, its chant clef */
  const lastS = v.syms && v.syms[v.syms.length - 1];
  const cl = rect.dataset.chant ? (ref ? ref.clef : lastS && lastS.chant ? lastS.clef : clefAt(v, 1e9)) : !ref ? clefAt(v, 1e9) : mode === 'before' ? clefAt(v, Math.max(0, ref.t - 0.01)) : ref.clef;
  const step = CLEFS[cl || v.clef].bottom + pos;
  return {vi, v, top, pos, step, mode, k, x: p.x, end: +rect.dataset.end, g: rect.parentNode};
}
/* The staff a note stands on, and whether the pointer is at another pitch than the note's own: there (with a mouse) a click writes a
   note at that pitch, next to this one, instead of selecting it (a second above or below it, say); on the note's own pitch it selects. */
function staffOfNote(n){
  const m = /^n(\d+)-(\d+)/.exec(n.g.getAttribute('class') || ''); if (!m) return null;
  const k = +m[2]; let r = null;
  for (const r2 of n.g.parentNode.querySelectorAll('rect.stafhit[data-v="' + n.vi + '"]')) if (r2.dataset.k0 !== '' && +r2.dataset.k0 <= k && k <= +r2.dataset.k1) r = r2;
  return r;
}
function offPitch(n, e){
  if (!n || n.s.rest || n.s.pos === null || n.s.pos === undefined || !window.matchMedia('(hover:hover) and (pointer:fine)').matches) return null;
  const rect = staffOfNote(n); if (!rect) return null;
  const tg = staffTarget(rect, e);
  return tg && tg.pos !== n.s.pos ? {rect, tg} : null;
}
/* the writing area under the pointer: the staff itself, or, while editing, a rest on it (a note written there takes the rest's place) */
function stafFor(el){
  if (!el || !el.closest || !piece) return null;
  const r = el.closest('rect.stafhit'); if (r) return r;
  if (!ed.on) return null;
  const g = el.closest('g[class^="n"]'); if (!g) return null;
  const m = /^n(\d+)-(\d+)/.exec(g.getAttribute('class') || ''); if (!m) return null;
  const vi = +m[1], k = +m[2], v = piece.voices[vi], sy = v && v.syms[k];
  if (!sy || !sy.rest) return null;
  for (const r2 of g.parentNode.querySelectorAll('rect.stafhit[data-v="' + vi + '"]'))
    if (r2.dataset.k0 !== '' && +r2.dataset.k0 <= k && k <= +r2.dataset.k1) return r2;
  return null;
}
/* Which staff the pointer writes on. The staves of a system lie close together, so a pointer between two of them could belong to either
   (to the notes below the upper staff, or above the lower one). It stays with the staff it came from, out into that staff's ledger
   lines, until it is really on the next staff: coming down from the alto it writes low alto notes, coming up from the tenor it writes
   high tenor notes. With no earlier place (a touch, a first click) it takes the nearer staff. */
let ptrStaff = null;   /* the voice and the system the pointer was last on */
const sysKey = r => (r.dataset.tx || '') + '|' + r.getAttribute('x') + '|' + r.getAttribute('width');
function staffUnder(e, remember){
  const base = stafFor(e.target);
  if (!base || !base.matches || !base.matches('rect.stafhit')) return base;
  const peers = systemOf(base);
  if (peers.length < 2) return base;
  const ctm = base.getScreenCTM(); if (!ctm) return base;
  const y = new DOMPoint(e.clientX, e.clientY).matrixTransform(ctm.inverse()).y;
  const near = list => list.reduce((b, r) => { const d = Math.abs(y - (+r.dataset.top + 2)); return !b || d < b.d ? {r, d} : b; }, null).r;
  const own = peers.filter(r => y >= +r.dataset.top - 0.6 && y <= +r.dataset.top + 4.6);   /* on the staff itself, with the space just above and below it */
  let pick;
  if (own.length) pick = own.length === 1 ? own[0] : near(own);
  else {
    const reach = peers.filter(r => y >= +r.dataset.top - 4.25 && y <= +r.dataset.top + 8.25);   /* as far as the ledger lines go */
    const key = sysKey(base), last = ptrStaff && ptrStaff.key === key ? reach.find(r => r.dataset.v === ptrStaff.v) : null;
    pick = reach.length === 0 ? base : reach.length === 1 ? reach[0] : last || near(reach);
  }
  if (remember) ptrStaff = {v: pick.dataset.v, key: sysKey(base)};
  return pick;
}
window.__staffUnder = staffUnder;   /* for checking from outside */
function eventIndexFor(tg){
  const s = tg.k !== null ? tg.v.syms[tg.k] : null;
  if (tg.mode === 'on') return {at: s.src[0], onRest: true};
  if (tg.mode === 'after') return {at: s.src[s.src.length - 1] + 1, onRest: false};
  if (tg.mode === 'before') return {at: s.src[0], onRest: false};
  return {at: tg.v.events.length, onRest: false};
}
/* Over a rest, or past the end of the voice, a click writes at the time under the pointer (on the grid of the chosen
   value), not after the last note: the time comes from where the line's columns stand. Over notes it goes between
   them, as before. Returns {T, x} or null. */
const slotW = () => gw(navVal()) + 1.6;   /* the Grid selector's value, never the note value or rest mode */
const slotT = (v, t) => VALS.find(q => q[0] === navVal())[1] / propAt(v, t);
/* Single shared coordinate map between musical time T and staff x on a line (used by the rhythmic grid, the caret,
   and click-snapping so all three align pixel-for-pixel). */
/* the (time, x) points of one voice on one staff line: the middle of each of its symbols, and the place after the last one */
function staffPtsOf(rect, v){
  const par = rect.parentNode, vi = +rect.dataset.v;
  const w = gw(navVal());   /* the grid is the Grid selector's alone: neither the note value nor the rest key changes it */
  const bg = q => { const e = q >= 0 && par.querySelector('g.n' + vi + '-' + q + '>rect.selbg'); return e ? {x: +e.getAttribute('x'), w: +e.getAttribute('width')} : null; };
  const mid = q => { const b = bg(q); return b ? b.x + b.w / 2 : null; };
  const after = q => { const b = bg(q); return b ? b.x + b.w + 0.5 + w / 2 : null; };
  const pts = [];
  if (rect.dataset.k0 !== '') {
    const k0 = +rect.dataset.k0, k1 = +rect.dataset.k1;
    let lastQ = -1;
    for (let q = k0; q <= k1; q++) {
      const s = v.syms && v.syms[q];
      if (!s || !s.src || !s.src.length) continue;
      const mx = mid(q);
      if (mx !== null) { pts.push([s.t, mx]); lastQ = q; }
    }
    if (lastQ >= 0) {
      const ax = after(lastQ), ls = v.syms[lastQ];
      if (ax !== null && ls) pts.push([rt(ls.t + ls.d), ax]);
    }
  }
  return pts;
}
/* One grid for the whole system: the voices of a system stand in the same columns of time, so the points of every voice
   (that moves at the same speed) are put together. A voice with no notes on the line takes the grid of the others, and the
   grid, the caret and the click snapping of every voice stand in the same places. */
function staffGridMap(rect, v){
  const pairs = (rect.dataset.tx || '').split(',').filter(Boolean).map(p => p.split(':').map(Number));
  if (!pairs.length) return null;
  const par = rect.parentNode;
  let pts = staffPtsOf(rect, v);
  const T0 = pairs[0][0];
  const peers = [...par.querySelectorAll('rect.stafhit')].filter(r => r !== rect && r.dataset.tx === rect.dataset.tx && r.dataset.v !== rect.dataset.v && r.getAttribute('x') === rect.getAttribute('x'));
  if (peers.length) {
    const acc = new Map();
    const add = (T, x) => { const k = rt(T).toFixed(4); const a = acc.get(k) || {T: rt(T), xs: []}; a.xs.push(x); acc.set(k, a); };
    /* each voice's own end (the place just after its last note) is not a column of the others: a note held on to the next line ends
       far to the right of where the other voices' notes stand. The end of the system is the latest end, just after the rightmost note. */
    const fins = [];
    const take = pp => { if (pp.length < 2) return; fins.push(pp[pp.length - 1]); pp.slice(0, -1).forEach(([T, x]) => add(T, x)); };
    take(pts);
    for (const pr of peers) {
      const pv = piece.voices[+pr.dataset.v];
      if (!pv || Math.abs(propAt(pv, T0) - propAt(v, T0)) > 1e-9) continue;
      take(staffPtsOf(pr, pv));
    }
    const merged = [...acc.values()].sort((a, b) => a.T - b.T).map(a => [a.T, a.xs.reduce((p, q) => p + q, 0) / a.xs.length]);
    if (fins.length) {
      const Te = Math.max(...fins.map(q => q[0])), last = merged[merged.length - 1];
      const xe = Math.max(...fins.map(q => q[1]), last ? last[1] + 0.5 : 0);
      if (!last || Te > last[0] + EPS) merged.push([rt(Te), xe]);
    }
    /* the columns of time must run left to right; if they do not, the voice keeps its own */
    if (merged.length >= 2 && merged.every((m, i) => i === 0 || m[1] >= merged[i - 1][1] - 0.02)) pts = merged;
  }
  if (pts.length < 2) {
    /* fallback for empty staff or lines without symbols */
    pts = pairs.map(([t, x]) => [t, x + 0.6]);
  }
  const [tb, xb] = pts[pts.length - 1];
  const g = navGrid(v, Math.min(tb, v.end));
  const sw = evenOn() ? Math.max(spring(g), gw(navVal()) + 0.9) : slotW();   /* one grid step past the last note: as much room as a note of that length takes */
  const xOf = T => {
    if (T <= pts[0][0] + EPS) return pts[0][1];
    for (let i = 0; i + 1 < pts.length; i++) {
      const [ta, xa] = pts[i], [t2, x2] = pts[i + 1];
      if (T >= ta - EPS && T <= t2 + EPS && t2 > ta) return xa + (T - ta) / (t2 - ta) * (x2 - xa);
    }
    return xb + ((T - tb) / g) * sw;
  };
  const tOf = x => {
    if (x <= pts[0][1]) return pts[0][0];
    for (let i = 0; i + 1 < pts.length; i++) {
      const [ta, xa] = pts[i], [t2, x2] = pts[i + 1];
      if (x <= x2) return ta + (x2 > xa ? (x - xa) / (x2 - xa) : 0) * (t2 - ta);
    }
    /* past xb: centered on each grid tick xb + s*sw so clicking near tick 0 (caret at end) never jumps to +1 rest */
    return tb + Math.max(0, Math.round((x - xb) / sw)) * g;
  };
  return {pts, tMin: pts[0][0], tb, xb, g, sw, xOf, tOf};
}
window.__staffGridMap = staffGridMap;
window.__notate = (pc, v, mode) => notate(pc, v, mode || 'real');   /* for checking the notation from outside */   /* for checking the grid from outside */
/* The grid of one system, as one list of lines: where a note of the Grid selector's size can be written, in every voice of the system.
   The same list is drawn, and is what a click or the pointer snaps to, so every click has a place and the place is a line you can see. */
function systemOf(rect){
  return [rect, ...[...rect.parentNode.querySelectorAll('rect.stafhit')].filter(r => r !== rect && r.dataset.tx === rect.dataset.tx && r.getAttribute('x') === rect.getAttribute('x') && r.getAttribute('width') === rect.getAttribute('width'))];
}
function gridOfSystem(rect){
  if (!piece) return null;
  const all = [...rect.parentNode.querySelectorAll('rect.stafhit')];
  const group = systemOf(rect).sort((p, q) => all.indexOf(p) - all.indexOf(q));
  const curVi = ed.sel ? ed.sel.vi : ed.ins ? ed.ins.vi : -1;
  const ref = group.find(r => +r.dataset.v === curVi) || group[0];
  const v = piece.voices[+ref.dataset.v];
  if (!v) return null;
  const M = staffGridMap(ref, v.subOf >= 0 ? piece.voices[v.subOf] : v);
  if (!M || !(M.g > 0)) return null;
  const {tMin, tb, xb, g, sw, xOf} = M;
  const rx1 = +ref.getAttribute('x') + +ref.getAttribute('width');
  const lines = [];
  const major = T => Math.abs(T - Math.round(T)) < 1e-3;
  /* across the music of the system: every step of the grid */
  const stepCount = Math.min(400, Math.floor((tb - tMin) / g) + 1);
  const stepInc = stepCount >= 400 ? g * Math.ceil(((tb - tMin) / g) / 380) : g;
  let t0 = Math.ceil((tMin - EPS) / stepInc) * stepInc;
  if (t0 < tMin - EPS) t0 += stepInc;
  for (let T = t0; T <= tb + EPS; T = rt(T + stepInc)) lines.push({T, x: xOf(T), major: major(T), tail: false});
  /* where a note begins that is not on the grid (after black notes, say, or a triplet): a line of its own, so every note stands on a line you can click */
  M.pts.slice(0, -1).forEach(([T, x]) => { const q = T / g; if (Math.abs(q - Math.round(q)) > 1e-4 && T >= tMin - EPS && T <= tb + EPS) lines.push({T: rt(T), x, major: false, tail: false, onset: true}); });
  lines.sort((p, q) => p.x - q.x || (p.onset ? 1 : 0) - (q.onset ? 1 : 0));
  /* past the end of the music: one line a step, to the end of the staff */
  if (rx1 > xb + 0.6) for (let k = 1; k <= 60; k++) {
    const x = xb + k * sw;
    if (x > rx1 - 0.5) break;
    const T = rt(tb + k * g);
    lines.push({T, x, major: major(T), tail: true});
  }
  /* the last notes of the line, held on to the next one, have almost no room on this line: only the lines that still stand a notehead
     apart are drawn inside them (the rest of the grid is whole) */
  const lastOn = Math.max(...M.pts.slice(0, -1).map(q => q[0]));
  const spans = lines.filter(L => !L.tail && L.T > lastOn + EPS);
  let lastX = lines.filter(L => !L.tail && L.T <= lastOn + EPS).reduce((m, L) => Math.max(m, L.x), -Infinity);
  for (const L of spans) { if (L.x - lastX >= 0.9) lastX = L.x; else L.hide = true; }
  for (let i = lines.length - 1; i >= 0; i--) if (lines[i].hide) lines.splice(i, 1);
  /* two lines on the very same spot (two notes the page puts in one column) are one */
  const one = [];
  for (const L of lines) { const last = one[one.length - 1]; if (last && Math.abs(last.x - L.x) < 0.15) { if ((last.onset && !L.onset) || (L.major && !last.major && !!L.onset === !!last.onset)) one[one.length - 1] = L; } else one.push(L); }
  one.forEach((L, i) => { const gap = Math.min(i ? L.x - one[i - 1].x : 99, i + 1 < one.length ? one[i + 1].x - L.x : 99); L.crowd = gap < 0.9; });
  const tops = group.map(r => +r.dataset.top);
  return {lines: one, M, group, ref, yTop: Math.min(...tops), yBot: Math.max(...tops) + 4};
}
function timePlace(rect, tg){
  const v = tg.v, G = gridOfSystem(rect);
  if (!G) return null;
  /* the nearest line you can see */
  let best = G.lines[0], bd = Infinity;
  for (const L of G.lines) { const d = Math.abs(L.x - tg.x); if (d < bd) { bd = d; best = L; } }
  const T = rt(Math.max(0, best.T));
  /* over rests or past the end; in Overwrite also over a note, on the grid, inside it too (the note is cut, see insertEvent) */
  const ei = v.events.findIndex(e => T >= e.t - EPS && T < e.t + e.d - EPS);
  if (ei >= 0 && !v.events[ei].rest && !ed.ovr) return null;
  if (ei < 0 && T < v.end - EPS) return null;
  return {T, ei, x: best.x};
}
let ghostEl = null;
function clearGhost(){ if (ghostEl) { ghostEl.remove(); ghostEl = null; } }
/* Rhythmic grid overlay in Note Input mode: follows the Grid dropdown (navVal) and aligns pixel-for-pixel with the caret. */
function drawEditGrid(){
  document.querySelectorAll('#pages .ed-grid').forEach(el => el.remove());
  if (!ed.on || !piece) return;
  const done = new Set();
  pagesEl.querySelectorAll('rect.stafhit').forEach(rect => {
    if (done.has(rect) || rect.dataset.chant) return;   /* plainchant has no grid: its notes have no values */
    const G = gridOfSystem(rect);
    systemOf(rect).forEach(r => done.add(r));
    if (!G) return;
    const {lines, yTop, yBot, group} = G;
    let out = '';
    for (const L of lines) {
      const cls = (L.tail ? ' tail' : '') + (L.major ? ' maj' : '') + (L.crowd ? ' crowd' : '') + (L.onset ? ' onset' : '');
      out += `<line data-t="${L.T}" class="eg-tick${cls}" x1="${f(L.x)}" x2="${f(L.x)}" y1="${f(yTop - (L.major ? 1.05 : 0.72))}" y2="${f(yTop - 0.18)}"/>`;
      out += `<line data-t="${L.T}" class="eg-line${cls}" x1="${f(L.x)}" x2="${f(L.x)}" y1="${f(yTop)}" y2="${f(yBot)}"/>`;
    }
    if (!out) return;
    const grp = document.createElementNS('http://www.w3.org/2000/svg', 'g');
    grp.setAttribute('class', 'ed-grid');
    grp.innerHTML = out;
    group[0].parentNode.insertBefore(grp, group[0]);
  });
}
pagesEl.addEventListener('pointermove', e => {
  if (!ed.on || e.pointerType !== 'mouse' || !piece) { clearGhost(); return; }
  const on = noteAt(e);
  const off = on && !on.s.rest ? offPitch(on, e) : null;
  if (on && !on.s.rest && !off) { clearGhost(); return; }   /* over a note, at its own pitch: it is clicked, dragged or right-clicked */
  const rect = off ? off.rect : staffUnder(e, true);
  if (!rect) { clearGhost(); return; }
  const tg = off ? off.tg : staffTarget(rect, e); if (!tg) { clearGhost(); return; }
  if (ed.divisi) {
    const dt = divisiTarget(rect, e);
    if (dt && dt.sym) {
      const sg = rect.ownerSVGElement && rect.ownerSVGElement.querySelector('g.' + dt.sym.id + ' rect.hit');
      if (sg) {
        const sx = +sg.getAttribute('x') + 0.3, w = dt.sym.hw, y = tg.top + 4 - tg.pos * 0.5;
        const html = ledgers(tg.pos, sx, w, tg.top) + chordHeadSvg(dt.sym, sx, y);
        if (!ghostEl || ghostEl.parentNode !== tg.g) { clearGhost(); ghostEl = document.createElementNS('http://www.w3.org/2000/svg', 'g'); ghostEl.setAttribute('class', 'ghost'); tg.g.appendChild(ghostEl); }
        ghostEl.innerHTML = html;
        return;
      }
    }
  }
  const tp = timePlace(rect, tg); if (tp) tg.x = tp.x;
  const g = ed.val, w = ed.inRest ? 0.42 : gw(g), x = tg.x - w / 2, y = tg.top + 4 - tg.pos * 0.5;
  const flip = st.stems === 'strict' ? false : (STEMMED[g] && tg.pos >= 7) || (TAILED[g] && tg.pos <= -1);
  let html = ed.inRest ? restSvg({g, glyph: RESTMOD ? MOD_REST[g] : SHAPE_REST[g]}, tg.x, tg.top) : ledgers(tg.pos, x, w, tg.top) + (flip ? useT(g, x, y, 1, -1) : use(g, x, y));
  /* on a plainchant staff the note to come is a square */
  if (rect.dataset.chant && !ed.inRest) html = `<rect class="ink" x="${f(tg.x - CH_PW / 2)}" y="${f(y - CH_PH / 2)}" width="${f(CH_PW)}" height="${f(CH_PH)}" rx="0.06" style="fill:var(--accent)"/>`;
  /* past the end of the music: a faint piece of staff for the note to stand on, plus a rest-gap cue if clicking here adds a rest first */
  if (tg.x > tg.end) {
    for (let q = 5 - staffLinesN(rect.dataset.chant); q < 5; q++) html += `<line class="ledger" x1="${f(tg.end)}" x2="${f(x + w + 1)}" y1="${f(tg.top + q)}" y2="${f(tg.top + q)}" stroke-width="0.1" opacity="0.5"/>`;
    if (tp && tp.T > tg.v.end + EPS) {
      const gx0 = tg.end + 0.3, gx1 = x - 0.35;
      if (gx1 > gx0 + 0.4) {
        html += `<line x1="${f(gx0)}" x2="${f(gx1)}" y1="${f(tg.top + 2)}" y2="${f(tg.top + 2)}" stroke="var(--sel)" stroke-width="0.12" stroke-dasharray="0.3 0.25" opacity="0.65"/>`;
        html += `<text x="${f((gx0 + gx1) / 2)}" y="${f(tg.top - 0.4)}" text-anchor="middle" font-size="0.95" font-style="italic" fill="var(--sel)" opacity="0.85" font-family="IM Fell English,Georgia,serif">+ rest</text>`;
      }
    }
  }
  if (!ghostEl || ghostEl.parentNode !== tg.g) { clearGhost(); ghostEl = document.createElementNS('http://www.w3.org/2000/svg', 'g'); ghostEl.setAttribute('class', 'ghost'); tg.g.appendChild(ghostEl); }
  ghostEl.innerHTML = html;
});
pagesEl.addEventListener('pointerleave', () => { ptrStaff = null; clearGhost(); });

/* a voice's name in the score: click it to rename the voice (the same name as in Voices) */
/* Text in the score is edited where it stands: click a voice name, the title or the composer, type, Enter */
function editInPlace(el, value, label, commitFn, opts = {}){
  const wr = $('.viewwrap').getBoundingClientRect(), r = el.getBoundingClientRect();
  const inp = document.createElement('input');
  inp.className = 'vrename'; inp.value = value; inp.setAttribute('aria-label', label);
  const w = Math.max(opts.min || 140, r.width + 30);
  inp.style.width = w + 'px';
  inp.style.left = Math.max(2, (opts.align === 'center' ? r.left + r.width / 2 - w / 2 : r.right - w) - wr.left) + 'px';
  inp.style.top = (r.top - wr.top - 6) + 'px';
  if (opts.font) { inp.style.fontSize = opts.font + 'px'; inp.style.height = Math.round(opts.font * 1.9) + 'px'; }
  inp.style.textAlign = opts.align === 'center' ? 'center' : 'right'; inp.style.fontStyle = opts.italic === false ? 'normal' : 'italic';
  $('.viewwrap').appendChild(inp);
  inp.focus(); inp.select();
  let done = false;
  const finish = keep => { if (done) return; done = true; const val = inp.value; inp.remove(); if (keep) commitFn(val); };
  inp.addEventListener('keydown', e => { e.stopPropagation(); if (e.key === 'Enter') finish(true); else if (e.key === 'Escape') finish(false); });
  inp.addEventListener('blur', () => finish(true));
}
function renameInPlace(el){
  const vi = +el.dataset.v, v = piece && piece.voices[vi]; if (!v) return;
  if (el.dataset.short) { editInPlace(el, shortName(v), 'Short name of the voice', val => VOICE_OPS.abbr(vi, val)); return; }
  editInPlace(el, v.name, 'Name of the voice', val => VOICE_OPS.rename(vi, val));
}
pagesEl.addEventListener('click', e => {
  const t = e.target.closest && e.target.closest('.vnamehit, .texthit');
  if (!t || !piece) return;
  e.stopImmediatePropagation(); e.preventDefault();
  if (t.classList.contains('vnamehit')) { renameInPlace(t); return; }
  const rect = t.getBoundingClientRect(), sc = rect.height / (+t.getAttribute('font-size') * 1.2 || 1);
  if (t.dataset.f === 'title') editInPlace(t, (piece.meta.OTL || piece.title || '').replace(/\s*\.\.\.\s*/g, ' … '), 'Title', setTitle, {align: 'center', min: 320, font: 22, italic: false});
  else editInPlace(t, piece.meta.COM || piece.meta.COA || piece.composer || '', 'Composer', setComposer, {align: 'right', min: 220, font: 16, italic: false});
}, true);

/* The mensuration menu, opened by clicking a mensuration sign: the signs as a grid, like the clefs. The change goes to
   every voice that has a sign there, or with "Different mensuration" ticked, to this voice only. */
const MENS_MENU = [['O', 'Tempus perfectum'], ['C', 'Tempus imperfectum'], ['O.', 'Tempus perfectum, prolatio maior'], ['C.', 'Tempus imperfectum, prolatio maior'],
  ['O|', 'Tempus perfectum diminutum'], ['C|', 'Tempus imperfectum diminutum (alla breve)'], ['Cr', 'Reversed C: half the values'], ['3', 'Proportio sesquialtera, 3'],
  ['O3', 'O with 3'], ['C3', 'C with 3'], ['C|3', 'C with stroke and 3'], ['C2', 'C with 2: proportio dupla'],
  ['O2', 'O with 2: proportio dupla in tempus perfectum'], ['O|3', 'O with stroke and 3'], ['3/2', 'Proportio sesquialtera, 3 over 2'],
  ['O3/2', 'O with 3 over 2'], ['C3/2', 'C with 3 over 2'], ['4/3', 'Proportio sesquitertia, 4 over 3']];
const mensMenu = document.createElement('ul');
mensMenu.id = 'mensMenu'; mensMenu.className = 'menu'; mensMenu.setAttribute('role', 'listbox'); mensMenu.tabIndex = -1; mensMenu.hidden = true;
mensMenu.setAttribute('aria-label', 'Mensuration');
$('.viewwrap').appendChild(mensMenu);
function mensIcon(sg){
  let lines = '';
  for (let i = 0; i < 5; i++) lines += `<line x1="-0.3" x2="4.6" y1="${i}" y2="${i}" stroke="currentColor" stroke-opacity=".5" stroke-width="0.1"/>`;
  return `<svg viewBox="-0.3 -1.9 4.9 8.8" aria-hidden="true">${lines}<g fill="currentColor" stroke="none">${mensSvg(sg, 0.2, 0)}</g></svg>`;
}
/* The menu is calm: the usual signs first, the proportions and the finer settings folded away (opened when the sign in use needs them) */
const MENS_COMMON = ['O', 'C', 'O.', 'C.', 'O|', 'C|', 'Cr', '3'];
const mensSignHtml = ([sg, name]) => `<div class="msign" role="option" data-m="${esc(sg)}" title="${esc(name)}">${mensIcon(sg)}<span>${esc(sg.replace('r', ' rev.'))}</span></div>`;
const mensRow = (lab, tip, inner) => `<div class="mlev" title="${esc(tip)}"><span class="mslab">${lab}</span><span class="seg">${inner}</span></div>`;
mensMenu.innerHTML = `<li class="flatopt mscope" data-m="" role="presentation"><span class="mslab">Change</span><span class="seg" role="group" aria-label="Which voices the sign changes in"><button type="button" class="tb" data-scope="all" aria-pressed="true">All voices</button><button type="button" class="tb" data-scope="one" aria-pressed="false">Only <span class="mvn">this voice</span></button></span><input type="checkbox" id="mensDiff" hidden></li>` +
  `<li class="mgrp" role="presentation"><div class="mgrid" role="group" aria-label="Signs">${MENS_MENU.filter(x => MENS_COMMON.includes(x[0])).map(mensSignHtml).join('')}</div></li>` +
  `<li class="mgrp meq" role="presentation">` +
    mensRow('Equivalent', 'Which note value keeps the same speed across the change of mensuration', `<button type="button" class="tb" data-eq="M" title="Minima = minima">Minima</button><button type="button" class="tb" data-eq="S" title="Semibrevis = semibrevis">Semibrevis</button><button type="button" class="tb" data-eq="B" title="Brevis = brevis">Brevis</button><button type="button" class="tb" data-eq="L" title="Longa = longa">Longa</button>`) +
    mensRow('Voice speed', 'Independent speed multiplier for this voice (e.g. augmentation ×½ or diminution ×2) without changing the written note shapes', `<button type="button" class="tb" data-sf="1">×1</button><button type="button" class="tb" data-sf="2">×2</button><button type="button" class="tb" data-sf="1/2">×½</button><button type="button" class="tb" data-sf="3/2">×3/2</button>`) +
    `<div class="mlev" title="Custom voice speed ratio (e.g. 2/3, 4/3, 1/2, 3)"><span class="mslab">Custom ratio</span><span class="mmodf"><input id="sfIn" type="text" maxlength="8" autocomplete="off" placeholder="1" aria-label="Voice speed ratio" style="width:4.5em"><button type="button" class="tb" id="sfOk">Set</button></span></div>` +
    `<div class="mlev"><button type="button" class="tb" data-recalc="1" style="width:100%;justify-content:center" title="Recalculate note durations from their written shapes, dots and mensuration signs (perfection, imperfection and alteration)">Recalculate durations</button></div>` +
  `</li>` +
  `<li class="mgrp" role="presentation"><details id="mensMore"><summary>Proportions</summary><div class="mgrid" role="group" aria-label="Proportion signs">${MENS_MENU.filter(x => !MENS_COMMON.includes(x[0])).map(mensSignHtml).join('')}</div></details></li>` +
  `<li class="mgrp" role="presentation"><details id="mensOpts"><summary>Modus, rules and modern equivalent</summary>` +
    mensRow('Modus', 'How many breves a longa holds. No sign shows it; the music (and the long rests) tell', `<button type="button" class="tb" data-lev="m" data-val="2">2</button><button type="button" class="tb" data-lev="m" data-val="3">3 perfect</button>`) +
    mensRow('Maximodus', 'How many longae a maxima holds', `<button type="button" class="tb" data-lev="x" data-val="2">2</button><button type="button" class="tb" data-lev="x" data-val="3">3 perfect</button>`) +
    mensRow('Rules', "On: each note's length follows from its shape, the signs and its neighbours (perfection, imperfection, alteration). Off: the lengths stay as written in the file", `<button type="button" class="tb" data-rules="on">On</button><button type="button" class="tb" data-rules="off">Off</button>`) +
    mensRow('One between', 'Where scholars differ: a single smaller note between two perfect notes imperfects the one before it (a parte post, the usual reading) or the one after it (a parte ante)', `<button type="button" class="tb" data-opt="app">note before</button><button type="button" class="tb" data-opt="apa">note after</button>`) +
    mensRow('Two between', 'Where scholars differ: two smaller notes before a perfect note. Alteration (the usual reading): the second is doubled. Or: both perfect notes around them are imperfected', `<button type="button" class="tb" data-opt="alt">alter the 2nd</button><button type="button" class="tb" data-opt="imp2">both imperfect</button>`) +
    `<div class="mlev mmod" title="What Modern notation prints for this sign, as a time signature; from here on the barlines fall where it says. Leave both empty for none (the barlines then stay as the file has them)."><span class="mslab">Modern equivalent</span><span class="mmodf"><input id="modN" type="text" inputmode="numeric" maxlength="6" autocomplete="off" aria-label="Modern equivalent: upper number"><span class="mmsl">/</span><input id="modD" type="text" inputmode="numeric" maxlength="3" autocomplete="off" aria-label="Modern equivalent: lower number"></span><button type="button" class="tb" id="modOk">Set</button></div>` +
  `</details></li>` +
  `<li class="flatopt mdel" data-m="-" role="option" title="Remove this mensuration sign (or press Delete)"><span>Delete the sign</span></li>`;
/* All voices | Only this voice, at the top of the menu (Samuel 2026-11-14: one voice's sign must be easy to change) */
function mensScope(one){ $('#mensDiff').checked = one; mensMenu.querySelectorAll('[data-scope]').forEach(b => b.setAttribute('aria-pressed', String((b.dataset.scope === 'one') === one))); }
let mensAt = null;
/* a mensuration sign is selected while its menu is open: the trash button then takes away that sign */
const mensOpen = () => { try { return !mensMenu.hidden && !!mensAt; } catch (err) { return false; } };
function openMensMenu(vi, t, e){
  const wr = $('.viewwrap').getBoundingClientRect();
  const v = piece.voices[vi]; if (!v) return;
  mensAt = {vi, t};
  const cur = metAt(v, t);
  mensScope(false);
  mensMenu.querySelector('.mvn').textContent = v.name || 'this voice';
  mensMenu.querySelectorAll('.msign').forEach(li => li.setAttribute('aria-selected', String(!!li.dataset.m && li.dataset.m === mensBase(cur))));
  /* the folded parts open when the sign in use belongs to them */
  { const more = mensMenu.querySelector('#mensMore'); if (more) more.open = !MENS_COMMON.includes(mensBase(cur)) && !!cur; }
  modFill(v, t); levFill(v, t);
  mensMenu.hidden = false; clefPick.hidden = true;
  mensMenu.style.left = Math.max(4, Math.min(wr.width - mensMenu.offsetWidth - 4, e.clientX - wr.left)) + 'px';
  mensMenu.style.top = (e.clientY - wr.top + 10) + 'px';
  syncEdit();
}
function setMens(sign, justThis){
  if (!mensAt || !piece) return;
  const {vi, t} = mensAt, only = justThis || $('#mensDiff').checked;
  mensMenu.hidden = true;
  const del = sign === '-';
  const targets = only ? [vi] : piece.voices.map((v, i) => i).filter(i => i === vi || piece.voices[i].mets.some(m => eq(m.t, t)) || piece.voices[i].events.some(e => eq(e.t, t)));
  if (targets.some(i => !writable(piece.voices[i])) && only) { refuse(); return; }
  commit(() => {
    /* with the mensural rules the notes are shapes: they keep theirs under the new sign and are counted again */
    if (mensRulesOn()) for (const i of targets) stashShapes(piece.voices[i]);
    for (const i of targets) {
      const v = piece.voices[i];
      if (!writable(v)) continue;
      if (del) { v.mets = v.mets.filter(x => !eq(x.t, t)); continue; }
      const m = v.mets.find(x => eq(x.t, t));
      /* the same sign as the one already in effect from earlier in the piece: no override at all (Samuel 2026-11-14) */
      let prev = null; for (const q of v.mets) if (q.t < t - EPS) prev = q.sign;
      if (prev !== null && mensBase(prev) === sign) { if (m) v.mets = v.mets.filter(x => x !== m); continue; }
      if (m) {
        /* the modern equivalent follows the sign, unless one was typed by hand (Samuel 2026-11-25): the barlines then follow too */
        const was = mensBase(m.sign);
        m.sign = sign + m.sign.slice(was.length);   /* modus, maximodus and equivalence stay */
        if (!m.mod || m.mod === modFor(was)) { const md = modFor(sign); if (md) m.mod = md; else delete m.mod; }
        continue;
      }
      /* in a voice with no notes yet the sign stands at the start, before the first note to come */
      let k = v.events.findIndex(e => eq(e.t, t));
      if (k < 0 && t < EPS && !v.events.length) k = 0;
      if (k >= 0) { const md = modFor(sign); v.mets.push(md ? {t, sign, ei: k, mod: md} : {t, sign, ei: k}); v.mets.sort((a, b) => a.t - b.t); }
    }
  });
}
/* the modern equivalent's two fields: filled from the sign, with the usual equivalent shown faintly as a hint */
const MOD_HINT = {'O': '3/1', 'C': '2/1', 'O|': '6/2', 'C|': '2/1', 'O.': '9/2', 'C.': '6/2', 'Cr': '2/1', '3': '3/1', 'O3': '3/1', 'C3': '3/1', 'C|3': '3/1', 'C2': '2/1'};
/* modus, maximodus, the rules and the two editorial choices: their buttons show what is in force */
/* the usual modern equivalent of a sign, counted in the values as written (a minim is a half note): one bar = one breve of the sign.
   O 3/1, C 2/1, O. 9/2, C. 6/2; a stroke (O|, C|) leaves the count as it is (it is about speed); 3 and O3/C3 3/1, 2 2/1 */
function modFor(sign){
  const b = mensBase(sign || ''); if (!b) return '';
  if (MOD_HINT[b]) return MOD_HINT[b];
  const mi = mensInfo(b);
  return mi.P === 3 ? `${mi.T * 3}/2` : `${mi.T}/1`;
}
function mensOpt(k){ const o = String(piece && piece.meta && piece.meta.MENSOPT || ''); return o.split(',').includes(k); }
function defaultEquiv(v, m){
  const mi = mensInfo(m ? m.sign : null);
  if (mi.eq) return mi.eq;
  if (!v || !m) return 'M';
  let prev = null; for (const q of v.mets) if (q.t < m.t - EPS) prev = q;
  if (!prev) return 'M';
  const pm = mensInfo(prev.sign);
  for (const k of ['M', 'S', 'B', 'L']) {
    const d1 = (nomW(k, pm.T, pm.P, pm.M, pm.X) || 1) / pm.p, d2 = (nomW(k, mi.T, mi.P, mi.M, mi.X) || 1) / mi.p;
    if (Math.abs(d1 - d2) < 1e-6) return k;
  }
  return 'M';
}
function levFill(v, t){
  let m = null; for (const q of v.mets) if (q.t <= t + EPS) m = q;
  const mi = mensInfo(m ? m.sign : null), eqCur = defaultEquiv(v, m);
  mensMenu.querySelectorAll('[data-eq]').forEach(b => b.setAttribute('aria-pressed', String(b.dataset.eq === eqCur)));
  mensMenu.querySelectorAll('[data-sf]').forEach(b => b.setAttribute('aria-pressed', String(Math.abs(parseSpeedFactor(b.dataset.sf) - mi.sf) < 1e-4)));
  { const sfi = $('#sfIn'); if (sfi) sfi.value = mi.sfRaw || (Math.abs(mi.sf - 1) < 1e-4 ? '' : fracStr(mi.sf)); }
  mensMenu.querySelectorAll('[data-lev]').forEach(b => b.setAttribute('aria-pressed', String(+b.dataset.val === (b.dataset.lev === 'm' ? mi.M : mi.X))));
  mensMenu.querySelectorAll('[data-rules]').forEach(b => b.setAttribute('aria-pressed', String((b.dataset.rules === 'on') === mensRulesOn())));
  mensMenu.querySelectorAll('[data-opt]').forEach(b => { const k = b.dataset.opt, on = k === 'apa' ? mensOpt('apa') : k === 'app' ? !mensOpt('apa') : k === 'imp2' ? mensOpt('imp2') : !mensOpt('imp2'); b.setAttribute('aria-pressed', String(on)); });
}
function setEquiv(eqVal){
  if (!mensAt || !piece) return;
  const {vi, t} = mensAt, only = $('#mensDiff').checked;
  const targets = only ? [vi] : piece.voices.map((v, i) => i).filter(i => i === vi || piece.voices[i].mets.some(m => eq(m.t, t)));
  commit(() => {
    for (const i of targets) {
      const v = piece.voices[i]; if (!writable(v)) continue;
      let m = null; for (const q of v.mets) if (q.t <= t + EPS) m = q;
      if (!m) continue;
      const base = mensBase(m.sign), ext = m.sign.slice(base.length).split(';').filter(x => x && !/^eq=|^p=/.test(x));
      ext.push('eq=' + eqVal);
      m.sign = base + ext.map(x => ';' + x).join('');
    }
  });
  levFill(piece.voices[vi], t);
  if (play) restartPlay();
  const nm = {M: 'Minima = minima', S: 'Semibrevis = semibrevis', B: 'Brevis = brevis', L: 'Longa = longa'}[eqVal];
  if (nm) toast(nm + '.');
}
function setLevel(kind, val){
  if (!mensAt || !piece) return;
  const {vi, t} = mensAt, only = $('#mensDiff').checked;
  const targets = only ? [vi] : piece.voices.map((v, i) => i).filter(i => i === vi || piece.voices[i].mets.some(m => eq(m.t, t)));
  commit(() => {
    if (mensRulesOn()) for (const i of targets) stashShapes(piece.voices[i]);
    for (const i of targets) {
      const v = piece.voices[i]; if (!writable(v)) continue;
      let m = null; for (const q of v.mets) if (q.t <= t + EPS) m = q;
      if (!m) continue;
      const base = mensBase(m.sign), ext = m.sign.slice(base.length).split(';').filter(x => x && x !== kind + 'p');
      if (val === 3) ext.push(kind + 'p');
      ext.sort();
      m.sign = base + ext.map(x => ';' + x).join('');
    }
  });
  levFill(piece.voices[vi], t);
}
function recalcDurations(){
  if (!piece) return;
  const only = $('#mensDiff') && $('#mensDiff').checked && mensAt;
  const targets = only ? [mensAt.vi] : piece.voices.map((_, i) => i);
  let changed = 0;
  commit(() => {
    for (const i of targets) {
      const v = piece.voices[i]; if (!v || !writable(v)) continue;
      const before = logicalNotes(v).map(it => it.d);
      mensurate(v); retime(v);
      before.forEach((d, k) => { if (v.events[k] && Math.abs(v.events[k].d - d) > 1e-6) changed++; });
    }
  });
  toast(changed ? `Recalculated durations from mensural shapes (${changed} note${changed === 1 ? '' : 's'} adjusted; Undo restores the file's original lengths).` : 'All note durations already match the mensural rules.');
}
function setRules(on){
  if (!piece) return;
  commit(() => { piece.meta.MENS = on ? 'rules' : 'off'; });
  toast(on ? 'Mensural rules on: every note is counted from its shape, the signs and its neighbours.' : 'Mensural rules off: the lengths stay as they are.');
  if (mensAt) levFill(piece.voices[mensAt.vi], mensAt.t);
}
function setMensOpt(k){
  if (!piece) return;
  const pair = {app: 'apa', apa: 'apa', alt: 'imp2', imp2: 'imp2'}[k], on = k === 'apa' || k === 'imp2';
  commit(() => {
    const o = String(piece.meta.MENSOPT || '').split(',').filter(x => x && x !== pair);
    if (on) o.push(pair);
    if (o.length) piece.meta.MENSOPT = o.join(','); else delete piece.meta.MENSOPT;
  });
  if (mensAt) levFill(piece.voices[mensAt.vi], mensAt.t);
}
function modFill(v, t){
  let m = null; for (const q of v.mets) if (q.t <= t + EPS) m = q;
  const [n, d] = String(m && m.mod || '').split('/');
  const [hn, hd] = (MOD_HINT[m ? mensBase(m.sign) : 'C'] || '2/1').split('/');
  $('#modN').value = n || ''; $('#modD').value = d || '';
  $('#modN').placeholder = hn; $('#modD').placeholder = hd;
}
function setMod(){
  if (!mensAt || !piece) return;
  const n = $('#modN').value.trim(), d = $('#modD').value.trim();
  if (!!n !== !!d) { toast('Type both numbers (for example 3 and 1), or leave both empty for none.'); ($('#' + (n ? 'modD' : 'modN'))).focus(); return; }
  if (n && !modLen(n + '/' + d, 'C')) toast('Printed as typed. The barlines follow it only when both are numbers (the upper may be a sum, like 3+2).');
  const mod = n ? n.replace(/\s+/g, '') + '/' + d.replace(/\s+/g, '') : '';
  const {vi, t} = mensAt, only = $('#mensDiff').checked;
  const targets = only ? [vi] : piece.voices.map((v, i) => i).filter(i => i === vi || piece.voices[i].mets.some(m => eq(m.t, t)));
  if (targets.some(i => !writable(piece.voices[i])) && only) { refuse(); return; }
  mensMenu.hidden = true;
  commit(() => {
    for (const i of targets) {
      const v = piece.voices[i]; if (!writable(v)) continue;
      const m = v.mets.find(x => eq(x.t, t)); if (!m) continue;
      if (mod) m.mod = mod; else delete m.mod;
    }
  });
}
$('#modOk').addEventListener('click', setMod);
['#modN', '#modD'].forEach(id => $(id).addEventListener('keydown', e => {
  e.stopPropagation();
  if (e.key === 'Enter') { e.preventDefault(); setMod(); }
  else if (e.key === 'Escape') mensMenu.hidden = true;
  else if (e.key === '/' && id === '#modN') { e.preventDefault(); $('#modD').focus(); $('#modD').select(); }
}));
function setVoiceSpeed(raw){
  if (!mensAt || !piece) return;
  const {vi, t} = mensAt, only = $('#mensDiff').checked;
  const newSf = parseSpeedFactor(raw || '1');
  if (!(newSf > 0 && isFinite(newSf))) { toast('Enter a positive ratio such as 2, 1/2, 3/2 or 4/3.'); return; }
  const cleanRaw = Math.abs(newSf - 1) < 1e-5 ? '' : fracStr(newSf);
  const targets = only ? [vi] : piece.voices.map((v, i) => i).filter(i => i === vi || piece.voices[i].mets.some(m => eq(m.t, t)));
  commit(() => {
    for (const i of targets) {
      const v = piece.voices[i]; if (!writable(v)) continue;
      let mIdx = -1; for (let k = 0; k < v.mets.length; k++) if (v.mets[k].t <= t + EPS) mIdx = k;
      if (mIdx < 0) continue;
      const m = v.mets[mIdx], oldSf = mensInfo(m.sign).sf || 1;
      const nextT = mIdx + 1 < v.mets.length ? v.mets[mIdx + 1].t : Infinity;
      const base = mensBase(m.sign), extParts = m.sign.slice(base.length).split(';').filter(x => x && !/^sf=/.test(x));
      if (cleanRaw) extParts.push('sf=' + cleanRaw);
      m.sign = base + extParts.map(x => ';' + x).join('');
      const ratio = oldSf / newSf;
      if (Math.abs(ratio - 1) > 1e-6) {
        for (const e of v.events) {
          if (e.t >= m.t - EPS && e.t < nextT - EPS) e.d = rt(e.d * ratio);
        }
        retime(v);
      }
    }
  });
  levFill(piece.voices[vi], t);
  if (play) restartPlay();
  toast(cleanRaw ? `Voice speed set to ×${cleanRaw}.` : 'Voice speed reset to ×1.');
}
$('#sfOk').addEventListener('click', () => setVoiceSpeed($('#sfIn').value.trim() || '1'));
$('#sfIn').addEventListener('keydown', e => { e.stopPropagation(); if (e.key === 'Enter') { e.preventDefault(); setVoiceSpeed($('#sfIn').value.trim() || '1'); } else if (e.key === 'Escape') mensMenu.hidden = true; });
mensMenu.addEventListener('click', e => {
  const sc = e.target.closest('[data-scope]'); if (sc) { mensScope(sc.dataset.scope === 'one'); return; }
  const eqb = e.target.closest('[data-eq]'); if (eqb) { setEquiv(eqb.dataset.eq); return; }
  const sfb = e.target.closest('[data-sf]'); if (sfb) { setVoiceSpeed(sfb.dataset.sf); return; }
  const rc = e.target.closest('[data-recalc]'); if (rc) { recalcDurations(); return; }
  const lv = e.target.closest('[data-lev]'); if (lv) { setLevel(lv.dataset.lev, +lv.dataset.val); return; }
  const ru = e.target.closest('[data-rules]'); if (ru) { setRules(ru.dataset.rules === 'on'); return; }
  const op = e.target.closest('[data-opt]'); if (op) { setMensOpt(op.dataset.opt); return; }
  if (e.target.closest('.mlev') || e.target.closest('summary') || e.target.closest('details') && !e.target.closest('.msign')) return;
  if (e.target.closest('.mscope') || e.target.closest('.mmod')) return;
  const li = e.target.closest('.msign, li.mdel'); if (li && li.dataset.m) setMens(li.dataset.m);
});
document.addEventListener('pointerdown', e => { if (!mensMenu.hidden && !e.target.closest('#mensMenu') && !e.target.closest('.menshit') && !e.target.closest('#del')) mensMenu.hidden = true; });
/* the trash button, while a sign is selected (its menu open), takes away that one sign, in its voice only */
document.addEventListener('click', e => {
  if (!e.target.closest || !e.target.closest('#del') || mensMenu.hidden || !mensAt) return;
  e.preventDefault(); e.stopImmediatePropagation(); setMens('-', true);
}, true);
document.addEventListener('keydown', e => {
  if (e.key === 'Escape') mensMenu.hidden = true;
  else if ((e.key === 'Delete' || e.key === 'Backspace') && !mensMenu.hidden && mensAt && !(e.target && e.target.closest && e.target.closest('input'))) { e.preventDefault(); e.stopPropagation(); setMens('-', true); }
}, true);
/* Add > Add mensuration sign: at the selected note of the selected voice(s) only; Add incipit: before the staves */
function mensTargets(){
  const out = new Map(), add = (vi, t) => { if (!out.has(vi) || t < out.get(vi)) out.set(vi, t); };
  if (ed.range || ed.picks) for (const {v, e} of selItems()) add(v.idx, e.t);
  else if (ed.sel) { const v = piece.voices[ed.sel.vi], e = v && v.events[ed.sel.ei]; if (e) add(v.idx, e.t); }
  else if (ed.ins) { const v = piece.voices[ed.ins.vi], e = v && v.events[ed.ins.ei]; if (e) add(v.idx, e.t); }
  return out;
}
$('#addMens').addEventListener('click', () => {
  if (!piece) return;
  const T = mensTargets();
  if (!T.size) { toast('Select a note first (click it, or put the caret before it); the sign goes there, in that voice.'); return; }
  if ([...T.keys()].some(vi => !writable(piece.voices[vi]))) { refuse(); return; }
  let first = null;
  commit(() => {
    for (const [vi, t] of T) {
      const v = piece.voices[vi], k = v.events.findIndex(e => eq(e.t, t));
      if (k < 0 || v.mets.some(m => eq(m.t, t))) continue;
      v.mets.push({t, sign: 'C', ei: k}); v.mets.sort((a, b) => a.t - b.t);
      if (!first) first = {vi, t, k};
    }
  });
  if (!first) { toast('There is a sign there already: click it to change it.'); return; }
  setTimeout(() => {
    const el = pagesEl.querySelector(`g.n${first.vi}-${first.k} .menshit`);
    if (el) { const r = el.getBoundingClientRect(); openMensMenu(first.vi, first.t, {clientX: r.left, clientY: r.bottom}); mensTargetOnly(); }
  }, 60);
});
/* a sign added by hand belongs to the selected voice(s) only: the menu opens with "this voice only" on */
function mensTargetOnly(){ mensScope(true); }
/* Add > Signum: a fermata on the selected note(s) */
function selEvents(){
  if (ed.range || ed.picks) return selItems();
  if (ed.sel) { const v = piece.voices[ed.sel.vi], e = v && v.events[ed.sel.ei]; return e ? [{v, e}] : []; }
  if (ed.ins) { const v = piece.voices[ed.ins.vi], e = v && v.events[ed.ins.ei]; return e ? [{v, e}] : []; }
  return [];
}
$('#addFerm').addEventListener('click', () => {
  if (!piece) return;
  const it = selEvents();
  if (!it.length) { toast('Select a note first.'); return; }
  if (it.some(x => !writable(x.v))) { refuse(); return; }
  const all = it.every(x => x.e.ferm);
  commit(() => { for (const {e} of it) e.ferm = !all; });
});
$('#addSignum').addEventListener('click', () => {
  if (!piece) return;
  const it = selEvents();
  if (!it.length) { toast('Select a note first.'); return; }
  if (it.some(x => !writable(x.v))) { refuse(); return; }
  const all = it.every(x => x.e.signum);
  commit(() => { for (const {e} of it) e.signum = !all; });
});
$('#addCustos').addEventListener('click', () => {
  if (!piece) return;
  const it = selEvents();
  if (!it.length) { toast('Select a note first.'); return; }
  const {v, e} = it[0], vi = piece.voices.indexOf(v);
  if (!writable(v)) { refuse(); return; }
  const ext = ensureExt(piece);
  const idx = ext.custos.findIndex(c => c.vi === vi && eq(c.t, e.t));
  commit(() => {
    if (idx >= 0) ext.custos.splice(idx, 1);
    else {
      const nextNote = v.events.find(q => q.t > e.t + EPS && !q.rest);
      const step = !e.rest ? e.step : (nextNote ? nextNote.step : 28);
      ext.custos.push({vi, t: rt(e.t), step});
    }
  });
  toast(idx >= 0 ? 'Custos removed.' : 'Explicit custos added.');
});
$('#addLacuna').addEventListener('click', () => {
  if (!piece) return;
  const it = selEvents();
  if (!it.length) { toast('Select a note or rest first.'); return; }
  const {v, e} = it[0], vi = piece.voices.indexOf(v);
  if (!writable(v)) { refuse(); return; }
  const ext = ensureExt(piece);
  const idx = ext.lacunae.findIndex(l => l.vi === vi && eq(l.t, e.t));
  if (idx >= 0) {
    commit(() => { ext.lacunae.splice(idx, 1); });
    toast('Lacuna removed.');
    return;
  }
  const last = it[it.length - 1].e;
  const d = Math.max(1, rt((last.t + last.d) - e.t));
  const label = prompt('Lacuna label (leave default for [lacuna]):', '[lacuna]');
  if (label === null) return;
  commit(() => { ext.lacunae.push({vi, t: rt(e.t), d, label: label.trim() || '[lacuna]'}); });
  toast('Lacuna marked.');
});
/* Add > Clef change: at the selected note, in the selected voice(s) only, any clef; click it to choose. Again takes it off */
$('#addClef').addEventListener('click', () => {
  if (!piece) return;
  const T = mensTargets();
  if (!T.size) { toast('Select a note first (click it, or put the caret before it); the clef goes there, in that voice.'); return; }
  if ([...T.keys()].some(vi => !writable(piece.voices[vi]))) { refuse(); return; }
  if ([...T.values()].some(t => t < EPS)) { toast('At the very start, click the clef itself to change it.'); return; }
  commit(() => {
    for (const [vi, t] of T) {
      const v = piece.voices[vi], k = v.events.findIndex(e => eq(e.t, t));
      if (k < 0) continue;
      const had = v.clefs.findIndex(m => m.t > EPS && eq(m.t, t));
      if (had >= 0) { v.clefs.splice(had, 1); continue; }
      /* any clef but the one already there; a click on it chooses the right one */
      const cur = clefAt(v, t - 0.01), opts = ['c1', 'c2', 'c3', 'c4', 'f3', 'bass', 'treble', 'treble8'].filter(c => c !== cur);
      v.clefs.push({t, c: CLEF_KERN[opts[Math.floor(Math.random() * opts.length)]], ei: k}); v.clefs.sort((a, b) => a.t - b.t);
    }
  });
});
/* Add > Key signature change: at the selected note, in the selected voice(s) only, one flat more than before (then use the arrows) */
$('#addKey').addEventListener('click', () => {
  if (!piece) return;
  const T = mensTargets();
  if (!T.size) { toast('Select a note first (click it, or put the caret before it); the change goes there, in that voice.'); return; }
  if ([...T.keys()].some(vi => !writable(piece.voices[vi]))) { refuse(); return; }
  if ([...T.values()].some(t => t < EPS)) { toast('At the very start the key signature is the one after the clef: hover it (tap it on a phone) for the arrows.'); return; }
  commit(() => {
    for (const [vi, t] of T) {
      const v = piece.voices[vi], k = v.events.findIndex(e => eq(e.t, t));
      if (k < 0) continue;
      const had = v.keys.findIndex(m => eq(m.t, t));
      if (had >= 0) { v.keys.splice(had, 1); continue; }
      const prev = keyAt(v, t - 0.01), n = fifthsOfAlts(prev);
      v.keys.push({t, alts: altsOfFifths(n > -7 ? n - 1 : n + 1), ei: k}); v.keys.sort((a, b) => a.t - b.t);
    }
  });
});
/* Add > Rehearsal mark: [A], [B], ... over the selected note (a score-wide mark, written as a section line) */
$('#addMark').addEventListener('click', () => {
  if (!piece) return;
  const T = mensTargets(), it = selEvents();
  const t = T.size ? Math.min(...T.values()) : null;
  if (t === null) { toast('Select a note first.'); return; }
  const had = piece.sections.findIndex(x => eq(x.t, t));
  commit(() => {
    if (had >= 0) { piece.sections.splice(had, 1); return; }
    const used = new Set(piece.sections.map(x => x.label));
    let L = ''; for (let i = 0; i < 26 && !L; i++) { const c = String.fromCharCode(65 + i); if (!used.has(c)) L = c; }
    if (!L) L = String(piece.sections.length + 1);
    piece.sections.push({t, label: L}); piece.sections.sort((a, b) => a.t - b.t);
  });
});
/* Add > Staff text: italic text above the staff at time t (e.g. "Prima pars", "Patrem omnipotentem"); stored in piece.sections (!!section:) */
function openStaffText(t, anchorEl){
  if (!piece) return;
  document.querySelectorAll('.sec-ed').forEach(el => el.remove());
  const existing = piece.sections.find(x => eq(x.t, t));
  let target = anchorEl || null;
  if (!target) {
    target = pagesEl.querySelector(`.seclab[data-t="${t}"]`) || pagesEl.querySelector('g.sel') || pagesEl.querySelector('.caret') || pagesEl.querySelector('svg .staff');
  }
  const page = target && target.closest('.page') || pagesEl.querySelector('.page');
  if (!page) return;
  const pr = page.getBoundingClientRect();
  const tr = target ? target.getBoundingClientRect() : pr;
  const x = Math.max(12, Math.min(pr.width - 170, tr.left - pr.left));
  const y = Math.max(8, (anchorEl ? tr.top : tr.top - 30) - pr.top);
  const inp = document.createElement('input');
  inp.type = 'text'; inp.className = 'sec-ed'; inp.autocomplete = 'off';
  inp.placeholder = 'Staff text…';
  inp.value = existing ? existing.label : '';
  inp.style.left = x + 'px'; inp.style.top = y + 'px';
  page.appendChild(inp);
  inp.focus(); inp.select();
  let done = false;
  const close = saveIt => {
    if (done) return; done = true;
    const val = inp.value.replace(/[\r\n\t]+/g, ' ').trim();
    inp.remove();
    if (!saveIt) return;
    const prev = existing ? existing.label : '';
    if (val === prev) return;
    commit(() => {
      const idx = piece.sections.findIndex(x => eq(x.t, t));
      if (!val) { if (idx >= 0) piece.sections.splice(idx, 1); }
      else if (idx >= 0) piece.sections[idx].label = val;
      else { piece.sections.push({t: rt(t), label: val}); piece.sections.sort((a, b) => a.t - b.t); }
    });
  };
  inp.addEventListener('keydown', e => { e.stopPropagation(); if (e.key === 'Enter') { e.preventDefault(); close(true); } else if (e.key === 'Escape') { e.preventDefault(); close(false); } });
  inp.addEventListener('pointerdown', e => e.stopPropagation());
  inp.addEventListener('click', e => e.stopPropagation());
  inp.addEventListener('blur', () => close(true));
}
$('#addText').addEventListener('click', () => {
  if (!piece) return;
  const t = secTime();
  if (t === null) { toast('Select a note first, or put the caret where the text goes.'); return; }
  openStaffText(t, null);
});
pagesEl.addEventListener('click', e => {
  const el = e.target.closest('.seclab');
  if (!el || !piece) return;
  e.preventDefault(); e.stopPropagation();
  const t = parseFloat(el.dataset.t);
  if (isFinite(t)) openStaffText(t, el);
}, true);
/* Add > Section line (Samuel 2026-11-14): a line through all the staves at a time, independent of the metric
   barlines and of the barline style; stored as a kern barline (=! single, =|| double). Click it: Single, Double, Remove. */
function secTime(){
  const T = mensTargets();
  if (T.size) return Math.min(...T.values());
  if (ed.ins && piece) { const v = piece.voices[ed.ins.vi]; if (v) return caretTime(v); }
  return null;
}
$('#addSec').addEventListener('click', () => {
  if (!piece) return;
  const t = secTime();
  if (t === null) { toast('Select a note first, or put the caret where the line goes.'); return; }
  if (t < EPS || t > piece.end - EPS) { toast('A section line goes between notes, not at the very start or end.'); return; }
  const had = piece.bars.find(b => eq(b.t, t));
  if (had && had.type !== 'single') { toast('There is a section line there already: click it to change it.'); return; }
  commit(() => { if (had) had.type = 'sec'; else { piece.bars.push({t: rt(t), type: 'sec'}); piece.bars.sort((a, b) => a.t - b.t); } });
});
/* Add > Double barline: the same, double straight away (it starts a new section in the Sections menu) */
$('#addDbl').addEventListener('click', () => {
  if (!piece) return;
  const t = secTime();
  if (t === null) { toast('Select a note first (in one voice or several), or put the caret where the line goes.'); return; }
  if (t < EPS || t > piece.end - EPS) { toast('A double barline goes between notes, not at the very start or end.'); return; }
  const had = piece.bars.find(b => eq(b.t, t));
  if (had && had.type === 'double') { toast('There is a double barline there already.'); return; }
  commit(() => { if (had) had.type = 'double'; else { piece.bars.push({t: rt(t), type: 'double'}); piece.bars.sort((a, b) => a.t - b.t); } });
  toast('Double barline added through all the staves.');
});
const secMenu = document.createElement('ul');
secMenu.id = 'secMenu'; secMenu.className = 'menu'; secMenu.setAttribute('role', 'listbox'); secMenu.hidden = true;
secMenu.setAttribute('aria-label', 'Section line');
secMenu.innerHTML = '<li role="option" data-s="sec"><svg viewBox="0 0 12 20" aria-hidden="true"><path d="M5.3 1h1.4v18H5.3Z"/></svg><span>Single</span></li>' +
  '<li role="option" data-s="double"><svg viewBox="0 0 12 20" aria-hidden="true"><path d="M3.3 1h1.4v18H3.3ZM7.3 1h1.4v18H7.3Z"/></svg><span>Double</span></li>' +
  '<li role="option" data-s="-" class="mdel"><span>Remove</span></li>';
$('.viewwrap').appendChild(secMenu);
let secAt = null;
pagesEl.addEventListener('click', e => {
  const h = e.target.closest && e.target.closest('.sechit');
  if (!h || !piece) return;
  e.stopImmediatePropagation(); e.preventDefault();
  secAt = +h.dataset.t;
  const br = piece.bars.find(b => eq(b.t, secAt));
  secMenu.querySelectorAll('li[data-s]').forEach(li => li.setAttribute('aria-selected', String(!!br && li.dataset.s === br.type)));
  const wr = $('.viewwrap').getBoundingClientRect();
  secMenu.hidden = false;
  secMenu.style.left = Math.max(4, Math.min(wr.width - secMenu.offsetWidth - 4, e.clientX - wr.left)) + 'px';
  secMenu.style.top = (e.clientY - wr.top + 10) + 'px';
}, true);
secMenu.addEventListener('click', e => {
  const li = e.target.closest('li[data-s]'); if (!li || secAt === null || !piece) return;
  secMenu.hidden = true;
  const t = secAt, k = li.dataset.s;
  if (!piece.voices.every(writable)) { refuse(); return; }
  commit(() => {
    const i = piece.bars.findIndex(b => eq(b.t, t)); if (i < 0) return;
    if (k === '-') piece.bars.splice(i, 1); else piece.bars[i].type = k;
  });
});
document.addEventListener('pointerdown', e => { if (!secMenu.hidden && !e.target.closest('#secMenu') && !e.target.closest('.sechit')) secMenu.hidden = true; });
document.addEventListener('keydown', e => { if (e.key === 'Escape') secMenu.hidden = true; }, true);
function incSync(){ const on = !!(st.inc || {})[pieceKey]; addLabel('#addInc', on ? 'Remove incipit' : 'Incipit'); }
/* Add menu: a small fixed picture beside every entry, so it shows what each thing is (Samuel 2026-12-04). Drawn once, with
   the app's own glyphs, and the same for every piece */
/* addPvKit.put(id, svg) also gives the add-ons' own entries (Lyrics, ...) their picture */
const addPvKit = (function addPreviews(){
  const L5 = (x0, x1, top, n = 5) => Array.from({length: n}, (_, i) => `<rect class="pvl" x="${x0}" y="${f(top + i)}" width="${f(x1 - x0)}" height="0.09"/>`).join('');
  const note = (g, x, pos, top = 0) => use(g, x, top + 4 - pos * 0.5);
  const T = (x, y, txt, o = '') => `<text x="${f(x)}" y="${f(y)}" ${o} font-family="IM Fell English,Georgia,serif" fill="currentColor">${txt}</text>`;
  const W = 11;
  /* a small staff (scale k) at y with semibreves at [x, pos], for the entries that also show words */
  const mini = (y, k, ns, w = W) => `<g transform="translate(0 ${f(y)}) scale(${k})">${L5(0, w / k, 0)}${ns.map(([x, p]) => note('S', x / k, p)).join('')}</g>`;
  const PV = {
    addInc: L5(0, 6.5, 0) + clefSvg('c3', 0.3, 0) + mensSvg('O', 2.5, 0) + note('S', 5, 6) + `<rect class="pvl" x="7.4" y="-0.5" width="0.1" height="5"/>` + L5(8, W, 0),
    addAmb: L5(0, W, 0) + clefSvg('c3', 0.3, 0) + ambPair(3.6, 4 - 1 * 0.5, 8.6, 4 - 8 * 0.5),
    addChantBtn: L5(0, W, 0.5, 4) + use('c4', 0.4, 2.5) + `<rect class="pvn" x="3.4" y="2.1" width="0.95" height="0.8"/><rect class="pvn" x="5" y="1.6" width="0.95" height="0.8"/><rect class="pvn" x="6.6" y="2.6" width="0.95" height="0.8"/><rect class="pvn" x="8.2" y="1.1" width="0.95" height="0.8"/>`,
    gabcTextBtn: T(0, 1.4, '(c4) Al(f)', 'font-size="1.75" font-family="ui-monospace,Menlo,monospace"') + T(0, 4, 'le(gh)lu(g)', 'font-size="1.75" font-family="ui-monospace,Menlo,monospace"'),
    addDivRow: L5(0, W, 0) + note('S', 1.3, 4) + `<rect class="pvn" x="3.6" y="-0.3" width="0.14" height="1.6"/>` + note('S', 4.6, 5) + `<rect class="pvn" x="6.8" y="1" width="0.14" height="2"/>` + note('S', 7.7, 3) + `<rect class="pvn" x="10" y="0" width="0.14" height="4"/>`,
    addMens: L5(0, W, 0) + note('S', 1.2, 4) + mensSvg('O', 3.6, 0) + note('S', 7, 5) + note('S', 9, 6),
    addClef: L5(0, W, 0) + note('S', 1, 4) + clefSvg('c1', 3.4, 0) + note('S', 6.6, 2) + note('S', 8.6, 3),
    addKey: L5(0, W, 0) + note('S', 1, 4) + use('fl', 4, 4 - 4 * 0.5) + note('S', 6.4, 3) + note('S', 8.6, 4),
    addFerm: `<g transform="translate(5.5 3.2) scale(2.6)">${fermata(0, 0)}</g>`,
    addSignum: `<g transform="translate(5.5 3.3) scale(2.2)">${signumSvg(0, 0)}</g>`,
    addCustos: L5(0, W, 0) + use('cu', 4.3, 4 - 5 * 0.5 + 0.4),
    addLacuna: L5(0, W, 0) + note('S', 0.8, 4) + T(5.5, 3, '[ … ]', 'font-size="2.6" text-anchor="middle" font-style="italic"') + note('S', 9.4, 3),
    addSec: L5(0, W, 0) + note('S', 1.6, 4) + note('S', 3.8, 5) + `<rect class="pvn" x="6" y="-0.4" width="0.16" height="4.8"/>` + note('S', 8, 4),
    addDbl: L5(0, W, 0) + note('S', 1.6, 4) + note('S', 3.8, 5) + `<rect class="pvn" x="6" y="0" width="0.14" height="4"/><rect class="pvn" x="6.55" y="0" width="0.4" height="4"/>` + note('S', 8.4, 4),
    addMark: L5(0, W, 1.2) + `<rect x="3.6" y="-1.6" width="3.4" height="2.4" fill="none" stroke="currentColor" stroke-width="0.14"/>` + T(5.3, 0.3, 'A', 'font-size="2" text-anchor="middle"') + note('S', 4.6, 4, 1.2),
    addText: T(0.2, -0.3, 'Prima pars', 'font-size="1.9" font-style="italic"') + L5(0, W, 0.6) + note('S', 1, 4, 0.6) + note('S', 4, 5, 0.6) + note('S', 7, 3, 0.6),
    addOrigBtn: mini(-2, 0.6, [[1.4, 4], [5.4, 5], [9, 3]]) + T(1.2, 2.5, 'Ky', 'font-size="1.7"') + T(5.2, 2.5, 'ri', 'font-size="1.7"') + T(8.8, 2.5, 'e', 'font-size="1.7"') + T(1.2, 4.9, 'Ki', 'font-size="1.6" font-style="italic" opacity=".7"') + T(5.2, 4.9, 'ry', 'font-size="1.6" font-style="italic" opacity=".7"') + T(8.8, 4.9, 'e', 'font-size="1.6" font-style="italic" opacity=".7"'),
    addAnnBtn: L5(0, W, 0) + note('S', 3, 4) + `<path d="M5.6 -1.6h4.6v2.6h-3l-1 1v-1h-.6z" fill="none" stroke="currentColor" stroke-width="0.15"/>` + T(7.9, 0.3, '*', 'font-size="2" text-anchor="middle"'),
    addVarBtn: `<g transform="translate(5.2 -2.3) scale(0.5)">${L5(0, 11, 0)}${note('S', 2, 6)}${note('S', 5, 4)}${note('S', 8, 5)}</g>` + L5(0, W, 1.4) + note('S', 1.6, 4, 1.4) + note('S', 7, 5, 1.4),
  };
  function put(id, svg){
    const b = document.getElementById(id);
    if (!b || b.querySelector('.addpv')) return;
    const pv = `<svg class="addpv" viewBox="-0.3 -2.2 ${W + 0.6} 8" aria-hidden="true">${svg}</svg>`;
    if (id === 'addDivRow') { const sp = b.querySelector('span'); if (sp) sp.insertAdjacentHTML('beforebegin', pv); return; }
    const txt = b.textContent;
    b.innerHTML = pv + `<span class="addlab">${esc(txt)}</span>`;
  }
  for (const [id, svg] of Object.entries(PV)) put(id, svg);
  return {L5, note, T, W, put, mini};
})();
$('#addInc').addEventListener('click', () => {
  if (!piece || !INC.snap || INC.key !== pieceKey) { toast('Open a score first.'); return; }
  st.inc = st.inc || {}; if (st.inc[pieceKey]) delete st.inc[pieceKey]; else st.inc[pieceKey] = true;
  save(); incSync(); render();
  if (st.inc[pieceKey] && st.view !== 'score') toast('The incipit shows in the Score view.');
});
/* On a touch screen nothing waits for a hover: a tap on the key signature (or on the place for a mensuration sign) shows its arrows or outline, a second tap uses them */
const touchOnly = () => window.matchMedia('(hover:none)').matches;
/* the key signature that showed its arrows when the finger came down (a tap beside it, on the clef, still counts as on it) */
let ksWasOn = null;
document.addEventListener('pointerdown', e => { ksWasOn = pagesEl.querySelector('.keyhit.ks-on'); }, true);
document.addEventListener('pointerdown', e => { if (!e.target.closest || !e.target.closest('.keyhit,.mensadd')) pagesEl.querySelectorAll('.ks-on,.mensadd.on').forEach(g => g.classList.remove('ks-on', 'on')); });
pagesEl.addEventListener('click', e => {
  if (touchOnly() && piece && e.target.closest) {
    let kh = e.target.closest('.keyhit');
    /* the key signature is a small target next to the clef and the mensuration sign: a finger lands on whichever is nearer, so look for a key signature just under the finger */
    if (!kh && !e.target.closest('.ksarr,.mensadd')) for (const q of pagesEl.querySelectorAll('.keyhit')) { const r = q.querySelector('rect').getBoundingClientRect(); if (e.clientX >= r.left - 3 && e.clientX <= r.right + 3 && e.clientY >= r.top && e.clientY <= r.bottom) { kh = q; break; } }
    if (kh && !e.target.closest('.ksarr') && (kh.classList.contains('ks-on') || kh === ksWasOn)) { e.stopImmediatePropagation(); e.preventDefault(); openKeyMenu(+kh.dataset.v, kh.dataset.t !== undefined ? +kh.dataset.t : 0, e); return; }
    if (kh && !e.target.closest('.ksarr')) { const was = kh.classList.contains('ks-on'); pagesEl.querySelectorAll('.ks-on,.mensadd.on').forEach(g => g.classList.remove('ks-on', 'on')); if (!was) kh.classList.add('ks-on'); e.stopImmediatePropagation(); e.preventDefault(); return; }
    const mq = e.target.closest('.mensadd');
    if (mq && !mq.classList.contains('on')) { pagesEl.querySelectorAll('.ks-on,.mensadd.on').forEach(g => g.classList.remove('ks-on', 'on')); mq.classList.add('on'); e.stopImmediatePropagation(); e.preventDefault(); return; }
    const ar = e.target.closest('.ksarr');
    if (ar && !ar.closest('.keyhit').classList.contains('ks-on')) { ar.closest('.keyhit').classList.add('ks-on'); e.stopImmediatePropagation(); e.preventDefault(); return; }
  }
  const ma = e.target.closest && e.target.closest('.mensadd');
  if (ma && piece) { e.stopImmediatePropagation(); e.preventDefault(); if (!writable(piece.voices[+ma.dataset.v])) { refuse(); return; } openMensMenu(+ma.dataset.v, 0, e); return; }
  const mh = e.target.closest && e.target.closest('.menshit');
  if (!mh || !piece) return;
  const g = mh.closest('g[class^="n"]'); const m = g && g.classList[0].match(/^n(\d+)-(\d+)$/);
  if (!m) return;
  e.stopImmediatePropagation(); e.preventDefault();
  openMensMenu(+m[1], mh.dataset.mt !== undefined ? +mh.dataset.mt : +mh.dataset.t, e);
}, true);

/* key signature: one step up (towards sharps) or down (towards flats), in every voice that can be written */
const FLATS = 'beadgcf', SHARPS = 'fcgdaeb';
const fifthsOfAlts = a => { const n = Object.values(a).filter(x => x > 0).length, m = Object.values(a).filter(x => x < 0).length; return n || -m; };
function altsOfFifths(n){ const o = {}; if (n > 0) SHARPS.slice(0, n).split('').forEach(l => { o[l] = 1; }); if (n < 0) FLATS.slice(0, -n).split('').forEach(l => { o[l] = -1; }); return o; }
/* The key signature menu (Samuel 2026-11-14: per voice, like the mensuration sign): a click on a key signature (a
   second tap on a phone) opens it, with All voices | Only this voice on top, then the signatures. The choice of
   scope stays for the arrows too. */
let keyOnly = false;
try { keyOnly = localStorage.getItem(APP.store + ':keyonly') === '1'; } catch (e) {}
const keyMenu = document.createElement('ul');
keyMenu.id = 'keyMenu'; keyMenu.className = 'menu'; keyMenu.setAttribute('role', 'listbox'); keyMenu.hidden = true;
keyMenu.setAttribute('aria-label', 'Key signature');
const KEY_OPTS = [-4, -3, -2, -1, 0, 1, 2, 3, 4];
const keyName = n => n === 0 ? 'None' : Math.abs(n) + (n < 0 ? ' ♭' : ' ♯');
keyMenu.innerHTML = `<li class="flatopt mscope" data-n="" role="presentation"><span class="mslab">Change</span><span class="seg" role="group" aria-label="Which voices the signature changes in"><button type="button" class="tb" data-kscope="all">All voices</button><button type="button" class="tb" data-kscope="one">Only <span class="kvn">this voice</span></button></span></li>` +
  KEY_OPTS.map(n => `<li role="option" data-n="${n}" title="${n === 0 ? 'No sharps or flats' : Math.abs(n) + (n < 0 ? ' flat' : ' sharp') + (Math.abs(n) > 1 ? 's' : '')}"><span>${keyName(n)}</span></li>`).join('');
$('.viewwrap').appendChild(keyMenu);
let keyAtMenu = null;
function keyScopeSync(){ keyMenu.querySelectorAll('[data-kscope]').forEach(b => b.setAttribute('aria-pressed', String((b.dataset.kscope === 'one') === keyOnly))); }
function openKeyMenu(vi, t, e){
  const v = piece.voices[vi]; if (!v) return;
  keyAtMenu = {vi, t};
  const mid = t > EPS, cur = fifthsOfAlts(keyAt(v, mid ? t : 0));
  keyMenu.querySelector('.kvn').textContent = v.name || 'this voice';
  /* a change in the middle of the piece belongs to its voice: no scope there */
  keyMenu.querySelector('.mscope').hidden = mid;
  keyScopeSync();
  keyMenu.querySelectorAll('li[data-n]').forEach(li => li.setAttribute('aria-selected', String(li.dataset.n !== '' && +li.dataset.n === cur)));
  const wr = $('.viewwrap').getBoundingClientRect();
  keyMenu.hidden = false; mensMenu.hidden = true; clefPick.hidden = true;
  keyMenu.style.left = Math.max(4, Math.min(wr.width - keyMenu.offsetWidth - 4, e.clientX - wr.left)) + 'px';
  keyMenu.style.top = (e.clientY - wr.top + 10) + 'px';
}
keyMenu.addEventListener('click', e => {
  const sc = e.target.closest('[data-kscope]');
  if (sc) { keyOnly = sc.dataset.kscope === 'one'; try { localStorage.setItem(APP.store + ':keyonly', keyOnly ? '1' : '0'); } catch (err) {} keyScopeSync(); return; }
  const li = e.target.closest('li[data-n]'); if (!li || li.dataset.n === '' || !keyAtMenu || !piece) return;
  keyMenu.hidden = true;
  const {vi, t} = keyAtMenu, v = piece.voices[vi]; if (!v) return;
  const cur = fifthsOfAlts(keyAt(v, t > EPS ? t : 0)), n = +li.dataset.n;
  if (n !== cur) keyStep(vi, n - cur, t > EPS ? t : undefined);
});
document.addEventListener('pointerdown', e => { if (!keyMenu.hidden && !e.target.closest('#keyMenu') && !e.target.closest('.keyhit')) keyMenu.hidden = true; });
document.addEventListener('keydown', e => { if (e.key === 'Escape') keyMenu.hidden = true; }, true);
function keyStep(vi, dir, t){
  const v = piece.voices[vi]; if (!v) return;
  if (!writable(v)) { refuse(); return; }
  const mid = t !== undefined && t > EPS;
  const cur = fifthsOfAlts(keyAt(v, mid ? t : 0));
  const n = Math.max(-7, Math.min(7, cur + dir));
  if (n === cur) return;
  commit(() => {
    if (mid) {
      /* a change in the middle: this voice only; back to what went before, it is no change at all */
      const k = v.keys.find(m => eq(m.t, t));
      if (!k) return;
      k.alts = altsOfFifths(n); delete k.raw;
      const prevAlts = keyAt({keys: v.keys.filter(m => m !== k)}, t - 0.01);
      if (JSON.stringify(prevAlts) === JSON.stringify(k.alts)) v.keys.splice(v.keys.indexOf(k), 1);
      return;
    }
    for (const q of keyOnly ? [v] : piece.voices) {
      if (!writable(q)) continue;
      let k = q.keys.find(m => eq(m.t, 0));
      if (!k) { k = {t: 0, alts: {}, ei: 0}; q.keys.unshift(k); }
      k.alts = altsOfFifths(n); delete k.raw;
    }
  });
  toast((n === 0 ? 'No sharps or flats in the signature' : Math.abs(n) + (n < 0 ? ' flat' : ' sharp') + (Math.abs(n) > 1 ? 's' : '') + ' in the signature') + (mid ? '' : keyOnly ? ', in ' + (v.name || 'this voice') + ' only.' : ', in all voices. Click the signature to change one voice only.'));
}
function divisiTarget(rect, e){
  const tg = staffTarget(rect, e); if (!tg) return null;
  const v = tg.v; if (!v || !v.syms) return null;
  const svg = rect.ownerSVGElement; if (!svg) return null;
  let best = null, bestDx = Infinity;
  const k0 = rect.dataset.k0 !== undefined && rect.dataset.k0 !== '' ? +rect.dataset.k0 : 0;
  const k1 = rect.dataset.k1 !== undefined && rect.dataset.k1 !== '' ? +rect.dataset.k1 : v.syms.length - 1;
  for (let k = k0; k <= k1 && k < v.syms.length; k++) {
    const sym = v.syms[k];
    if (!sym || sym.rest || sym.phantom) continue;
    const g = svg.querySelector('g.' + sym.id);
    if (!g) continue;
    const r = g.getBoundingClientRect();
    const cx = (r.left + r.right) / 2;
    const dx = Math.abs(e.clientX - cx);
    if (dx < bestDx) { bestDx = dx; best = sym; }
  }
  if (best && bestDx <= 46) return {vi: tg.vi, ei: best.src[0], step: tg.step, sym: best};
  if (ed.sel && ed.sel.vi === tg.vi && v.events[ed.sel.ei] && !v.events[ed.sel.ei].rest) {
    return {vi: tg.vi, ei: ed.sel.ei, step: tg.step, sym: selSym()};
  }
  return null;
}
function toggleDivisiNote(vi, ei, step){
  const v0 = piece && piece.voices[vi];
  if (!v0 || !v0.events[ei] || v0.events[ei].rest) return false;
  clearGhost(); ed.range = null; ed.picks = null;
  const arm = ed.accArm, armEd = !!ed.accEd;
  commit(() => {
    const ev = piece.voices[vi].events[ei];
    if (!ev || ev.rest) return;
    if (!Array.isArray(ev.chord)) ev.chord = [];
    if (step === ev.step) {
      if (ev.chord.length) { const nxt = ev.chord.shift(); ev.step = nxt.step; ev.alt = nxt.alt; ev.ed = nxt.ed; ev.sg = nxt.sg; }
    } else {
      const idx = ev.chord.findIndex(c => c.step === step);
      if (idx >= 0) ev.chord.splice(idx, 1);
      else {
        const sig = implied(piece.voices[vi], step, ev.t) || 0, r = arm ? signedAlt(step, sig, sgOfKey(arm), sig) : null;
        ev.chord.push(r ? {step, alt: r.alt, ed: armEd, sg: r.sg} : {step, alt: null, ed: false}); ev.chord.sort((a, b) => a.step - b.step);
      }
    }
    if (!ev.chord.length) delete ev.chord;
  });
  ed.accArm = null; ed.accEd = false;
  ed.sel = {vi, ei}; ed.ins = {vi, ei: ei + 1};
  hear(step, arm ? fictaAlt(step, implied(v0, step, v0.events[ei].t) || 0, sgOfKey(arm)) : implied(v0, step, v0.events[ei].t) || 0);
  showSel(); syncEdit();
  return true;
}
pagesEl.addEventListener('click', e => {
  const ka = e.target.closest && e.target.closest('.ksarr');
  if (ka && piece && window.matchMedia('(hover:none)').matches && !ka.closest('.keyhit').classList.contains('ks-on')) { e.stopImmediatePropagation(); e.preventDefault(); pagesEl.querySelectorAll('.ks-on,.mensadd.on').forEach(g => g.classList.remove('ks-on', 'on')); ka.closest('.keyhit').classList.add('ks-on'); return; }
  if (ka && piece) { e.stopImmediatePropagation(); e.preventDefault(); const kh = ka.closest('.keyhit'); keyStep(+kh.dataset.v, +ka.dataset.ks, kh.dataset.t !== undefined ? +kh.dataset.t : undefined); return; }
  const kh = e.target.closest && e.target.closest('.keyhit');
  if (kh && piece) { e.stopImmediatePropagation(); e.preventDefault(); openKeyMenu(+kh.dataset.v, kh.dataset.t !== undefined ? +kh.dataset.t : 0, e); return; }
  const ich = e.target.closest && e.target.closest('.incclefhit');
  if (ich && piece) { e.stopImmediatePropagation(); e.preventDefault(); openClefPick(+ich.dataset.v, e, undefined, true); return; }
  const ch = e.target.closest && e.target.closest('.clefhit');
  if (ch && piece && ch.dataset.chant !== undefined) { e.stopImmediatePropagation(); e.preventDefault(); clefPick.hidden = true; if (ch.dataset.chant !== '') openChantClef(+ch.dataset.v, +ch.dataset.chant, e); return; }
  const dh = e.target.closest && e.target.closest('.divhit');
  if (dh && piece) { e.stopImmediatePropagation(); e.preventDefault(); openDivPick(+dh.dataset.v, +dh.dataset.ei, e); return; }
  if (ch && piece) { e.stopImmediatePropagation(); openClefPick(+ch.dataset.v, e, ch.dataset.t !== undefined ? +ch.dataset.t : undefined); return; }
  /* Divisi mode: clicking anywhere in the horizontal zone of a note (or on the selected note's staff) stacks/toggles that pitch */
  if (ed.on && ed.divisi && piece && !e.shiftKey && !e.ctrlKey && !e.metaKey && !e.altKey) {
    const rDiv = stafFor(e.target) || (e.target.closest && e.target.closest('svg') && [...e.target.closest('svg').querySelectorAll('rect.stafhit')].find(r => { const b = r.getBoundingClientRect(); return e.clientY >= b.top - 24 && e.clientY <= b.bottom + 24 && e.clientX >= b.left && e.clientX <= b.right; }));
    if (rDiv) {
      const dt = divisiTarget(rDiv, e);
      if (dt) { e.stopImmediatePropagation(); toggleDivisiNote(dt.vi, dt.ei, dt.step); return; }
    }
  }
  /* a click on a note selects it, in any mode (the staff's writing area lies over the notes: look underneath it too) */
  if (typeof noteAt === 'function') {
    const n = noteAt(e);
    if (n && e.shiftKey && (ed.sel || ed.range || ed.picks)) { e.stopImmediatePropagation(); e.preventDefault(); focusScoreSurface(); extendRange(n.vi, n.s); return; }
    if (!n && e.shiftKey && (ed.sel || ed.range || ed.picks) && piece) {
      const rSh = e.target.closest && e.target.closest('rect.stafhit');
      if (rSh) {
        const tg = staffTarget(rSh, e);
        if (tg && tg.v && tg.v.syms && tg.v.syms.length) {
          const syms = tg.v.syms.filter(q => q.src);
          const {at} = eventIndexFor(tg);
          const targetEi = Math.max(0, Math.min(tg.v.events.length - 1, at));
          const sHit = syms.find(q => q.src.includes(targetEi)) || syms[syms.length - 1];
          if (sHit) { e.stopImmediatePropagation(); e.preventDefault(); focusScoreSurface(); extendRange(tg.vi, sHit); return; }
        }
      }
    }
    if (n && (e.ctrlKey || e.metaKey) && (ed.sel || ed.range || ed.picks)) { e.stopImmediatePropagation(); focusScoreSurface(); togglePick(n.vi, n.s); return; }
    /* Alt-click: what was copied is pasted there */
    if (n && e.altKey && ed.on) { e.stopImmediatePropagation(); ed.range = null; ed.picks = null; ed.sel = {vi: n.vi, ei: n.s.src[0]}; ed.ins = {vi: n.vi, ei: n.s.src[n.s.src.length - 1] + 1}; rangePaste(); return; }
    const off = ed.on && n && !e.shiftKey ? offPitch(n, e) : null;
    if (n && (!ed.on || !n.s.rest || e.shiftKey) && !off && !(ed.on && ed.divisi && !e.shiftKey && !n.s.rest && n.s.chord && n.s.chord.length)) {
      e.stopImmediatePropagation();
      focusScoreSurface();
      ed.range = null; ed.picks = null;
      if (n.s.rest) n.s = pickRest(n.vi, n.s);
      ed.sel = {vi: n.vi, ei: n.s.src[0]}; ed.ins = {vi: n.vi, ei: n.s.src[n.s.src.length - 1] + 1};
      ed.clicked = {vi: n.vi, ei: n.s.src[0]};   /* chosen by a click: in note input the number keys change this note (see setDur) */
      if (!n.s.rest) hear(n.s.step, n.s.alt);
      showSel(); return;
    }
  }
  /* outside note input a click on a staff selects it, even an empty one: the keyboard (its pitch dot and its notes) then goes to that staff */
  if (!ed.on && !e.shiftKey && !e.ctrlKey && !e.metaKey && !e.altKey && piece) {
    const r0 = e.target.closest && e.target.closest('rect.stafhit');
    if (r0) {
      const tg = staffTarget(r0, e);
      if (tg) {
        const {at} = eventIndexFor(tg);
        ed.range = null; ed.picks = null; ed.sel = null; ed.ins = {vi: tg.vi, ei: at, off: 0, pad: 0, ch: !!r0.dataset.chant};
        showSel(); syncEdit();
      }
    }
  }
  const offN = ed.on && !e.shiftKey && !e.ctrlKey && !e.metaKey && !e.altKey ? offPitch(noteAt(e), e) : null;
  const rect = offN ? offN.rect : ed.on && !e.shiftKey ? staffUnder(e, false) : null;
  if (rect) {
    e.stopImmediatePropagation();
    if (ed.layer2) {
      const pvi = parentOf(+rect.dataset.v);
      if (!subVoiceOf(pvi)) ensureSubVoice(pvi);
    }
    const tg = offN ? offN.tg : staffTarget(rect, e); if (!tg) return;
    if (ed.layer2 && !isLayer2Voice(tg.vi)) {
      const sub = subVoiceOf(parentOf(tg.vi));
      if (sub) { tg.vi = sub.idx; tg.v = sub; }
    }
    clearGhost(); ed.range = null; ed.picks = null;
    const tp = timePlace(rect, tg);
    if (tp) {
      const v = tg.v;
      const chRect = !!rect.dataset.chant;
      CTX_CH = chRect;
      /* a click on a chant staff stays in its passage: past the last note it adds to the end of the passage, never to the polyphony after it */
      if (chRect) {
        const s0 = v.syms && v.syms[+rect.dataset.k0], tq = s0 ? s0.t : tp.T;
        const q = chantPassages().find(q2 => tq > q2.a - EPS && tq < q2.b - EPS);
        if (q && tp.T > q.b - EPS) {
          let ei = v.events.findIndex(e => e.t > q.b - EPS); if (ei < 0) ei = v.events.length;
          ed.sel = null; ed.ins = {vi: tg.vi, ei, off: 0, pad: 0, ch: true};
          insertEvent(tg.vi, ei, tg.step, ed.inRest); CTX_CH = null;
          return;
        }
      }
      if (tp.ei >= 0) { ed.sel = null; ed.ins = {vi: tg.vi, ei: tp.ei, off: rt(tp.T - v.events[tp.ei].t), ch: chRect}; insertEvent(tg.vi, tp.ei, tg.step, ed.inRest); }
      else { ed.ins = {vi: tg.vi, ei: v.events.length, off: 0, pad: 0, ch: chRect}; insertEvent(tg.vi, v.events.length, tg.step, ed.inRest, rt(tp.T - v.end)); }
      CTX_CH = null;
      return;
    }
    const {at} = eventIndexFor(tg);
    insertEvent(tg.vi, at, tg.step, ed.inRest);
  }
}, true);
const STEP_MIN = 7, STEP_MAX = 55;
const clampStep = s => Math.max(STEP_MIN, Math.min(STEP_MAX, Math.round(s)));
const ACC_ALT = {b: -1, n: 0, '#': 1}, ACC_OF = {fl: 'b', na: 'n', sh: '#'};
const valKey = s => VALS.some(x => x[0] === s.g) ? s.g : 'S';
const accOf = s => ACC_OF[s.acc] || ACC_OF[s.edAcc] || '';
/* is this note coloured: as the white notation would draw it, whichever notation is on (Modern draws no coloration) */
function isColoured(s){
  if (!s || s.rest || !piece) return false;
  if (st.nota === 'real') return !!s.col;
  const v = piece.voices.find(q => q.syms && q.syms.includes(s)); if (!v) return !!s.col;
  const e = v.events[s.src[0]]; if (!e) return false;
  if (e.colH) return true;
  const total = s.src.reduce((a, i) => a + v.events[i].d, 0), mi = mensInfo(metAt(v, e.t)), sh = shapeReal(rt(total * mi.p), mi.T, mi.P, mi.M, mi.X);
  return !!(sh && sh.col);
}
function hear(step, alt){
  if (st.audition === false || play || step === null || step === undefined) return;
  if (alt === null || alt === undefined) { const v = anyVoice() || (piece && piece.voices[0]); alt = v ? implied(v, step, 0) : 0; }   /* as the key signature has it */
  const at = ed.sel || ed.ins, o = at && piece && piece.voices[at.vi] ? vis(at.vi) : null;
  Organ.audition(midiOf({step, alt}), undefined, o ? mixReg(o) : undefined);
}
function symAt(vi, ei){
  const v = piece && piece.voices[vi];
  return v && v.syms ? v.syms.find(q => q.src && q.src.includes(ei)) || null : null;
}
/* the note the arrows, accidentals, dot and Delete act on: the selected one, or else the one just entered */
function targetSym(){
  if (ed.sel) return selSym();
  if (ed.ins && ed.ins.off > EPS) return symAt(ed.ins.vi, ed.ins.ei);
  if (ed.ins && ed.ins.ei > 0) return symAt(ed.ins.vi, ed.ins.ei - 1);
  return null;
}
/* what a flat, sharp, natural, dot or Ed. acts on (as in Dorico): the selected note; with note input and no selection, the note
   under the caret (a rest does not count); else nothing, and the next note written takes it */
function accTarget(){
  if (ed.sel) return selSym();
  if (ed.on && ed.ins && !ed.range && !ed.picks) {
    const v = piece && piece.voices[ed.ins.vi];
    if (v && ed.ins.ei < v.events.length) { const q = symAt(ed.ins.vi, ed.ins.ei); return q && !q.rest ? q : null; }
  }
  return null;
}
/* the value a note or rest can take, one shape each (no ties), in the mensuration where it stands: [d ...] from the shortest up.
   A note: plain values, and dotted ones where the sign allows (minima, dotted minima, semibrevis, dotted semibrevis, brevis ...);
   a rest has no dot. Coloration is its own button, so coloured shapes are not on the ladder. */
function valueLadder(v, t, rest){
  const out = new Set();
  if (mensRulesOn()) {
    /* the shapes (how long each sounds is counted by the rules): a dot only where the level is imperfect */
    const mi = mensInfo(metAt(v, t));
    for (const [g, w] of valueTable(mi.T, mi.P, mi.M, mi.X)) {
      out.add(rt(w / mi.p));
      const perfectLevel = (g === 'B' && mi.T === 3) || (g === 'S' && mi.P === 3);
      if (!rest && !perfectLevel) out.add(rt(w * 1.5 / mi.p));
    }
  } else if (notaNow() === 'fake') {
    const mi = mensInfo(metAt(v, t));
    for (const [, val] of VALS) { out.add(rt(val / mi.p)); if (!rest) out.add(rt(val * 1.5 / mi.p)); }
  } else {
    const mi = mensInfo(metAt(v, t)), tab = valueTable(mi.T, mi.P, mi.M, mi.X), S = tab[3][1];
    const cand = [];
    for (const [, val] of tab) { cand.push(val); if (!rest) cand.push(val * 1.5); }
    if (!rest) { if (mi.T === 3) cand.push(2 * S); if (mi.P === 3) cand.push(1); }
    for (const w of cand) { const sh = shapeReal(rt(w), mi.T, mi.P, mi.M, mi.X); if (sh && !sh.col) out.add(rt(w / mi.p)); }
  }
  return [...out].sort((a, b) => a - b);
}
/* Cmd+Shift+Right and Left: the selected note or rest (or the one under the caret) takes the next longer or shorter value */
function stretch(dir){
  if (!piece) return;
  const s = ed.sel ? selSym() : (ed.on && ed.ins && !ed.range && !ed.picks ? symAt(ed.ins.vi, ed.ins.ei) : null);
  if (!s) return;
  const vi = ed.sel ? ed.sel.vi : ed.ins.vi, v = piece.voices[vi];
  if (!v || !writable(v)) { refuse(); return; }
  const src = s.src, first = src[0];
  let total = rt(src.reduce((a, i) => a + v.events[i].d, 0));
  /* under the rules the note is its shape (an imperfect breve is a breve): the steps start from the shape's own length */
  if (mensRulesOn()) { const mi = mensInfo(metAt(v, v.events[first].t)), sh = shapeOfEvent(Object.assign({}, v.events[first], {d: total}), mi); if (sh) total = rt(nomW(sh.g, mi.T, mi.P, mi.M, mi.X) * (sh.dot ? 1.5 : 1) / mi.p); }
  const ladder = valueLadder(v, v.events[first].t, s.rest);
  const nx = dir > 0 ? ladder.find(d => d > total + EPS) : ladder.slice().reverse().find(d => d < total - EPS);
  if (nx === undefined) { toast(dir > 0 ? 'That is the longest value there is.' : 'That is the shortest value there is.'); return; }
  commit(() => {
    const e = v.events[first];
    e.d = nx; e.tieStart = e.tieEnd = e.tieMid = false; e.long = false; e.colH = false; e.cdot = false; e.altd = false;
    dropEvents(v, src.slice(1));
    if (ed.ovr) ovrResize(v, first, total);
  });
  const q = ed.sel ? selSym() : null;
  if (q) ed.val = valKey(q);
  showSel(true); syncEdit();
}
function insertionIndex(v){
  const s = selSym();
  /* Overwrite starts on the selected note, Insert after it */
  if (s) return ed.ovr ? s.src[0] : s.src[s.src.length - 1] + 1;
  return ed.ins ? Math.min(ed.ins.ei, v.events.length) : v.events.length;
}
/* empty space the caret stands in, past the end of the voice: a rest fills up to it */
function caretPad(v, idx){ return !ed.sel && ed.ins && ed.ins.vi === v.idx && idx >= v.events.length && ed.ins.pad > EPS ? ed.ins.pad : 0; }
function refStepBefore(v, idx){
  for (let i = Math.min(idx, v.events.length) - 1; i >= 0; i--) if (!v.events[i].rest) return v.events[i].step;
  for (let i = idx; i < v.events.length; i++) if (!v.events[i].rest) return v.events[i].step;
  return CLEFS[v.clef || 'c3'].bottom + 4;
}
/* a pitch change keeps a written sharp or flat, and follows the signature otherwise */
function moveStep(v, e, s){ stepCarry(v, e, s); }
function toRestOrRemove(vi, s){
  const v = piece.voices[vi];
  if (s.rest) commit(() => { dropEvents(v, s.src); ed.sel = null; ed.ins = {vi, ei: s.src[0]}; });
  else commit(() => { for (const i of s.src) { const e = v.events[i]; e.rest = true; e.tieStart = e.tieEnd = e.tieMid = false; } ed.sel = null; ed.ins = {vi, ei: s.src[s.src.length - 1] + 1}; });
}
/* A range: Shift-click a second note while one is selected and everything between the two is selected, in all the
   voices between them, from the earlier start to the later end (ed.range {v0, v1, t0, t1, a: the anchor}). The
   arrows, Delete, Transform, dragging and copy/cut/paste then act on the whole range. */
function rangeVoices(){ const R = ed.range; if (!R || !piece) return []; const o = []; for (let i = R.v0; i <= R.v1; i++) if (piece.voices[i]) o.push(piece.voices[i]); return o; }
const inRange = (t) => t >= ed.range.t0 - EPS && t < ed.range.t1 - EPS;
function rangeEvents(v){ return ed.range ? v.events.filter(e => inRange(e.t)) : []; }
function extendRange(vi, s){
  if (ed.picks) pickToRange();
  let a = ed.range ? ed.range.a : null;
  if (!a) { const q = selSym(); if (!q) return; a = {vi: ed.sel.vi, t: q.t, te: rt(q.t + q.d)}; }
  const te = rt(s.t + s.d);
  if (vi === a.vi && Math.abs(s.t - a.t) < EPS && Math.abs(te - a.te) < EPS && s.src && s.src.length) {
    ed.range = null; ed.picks = null;
    ed.sel = {vi, ei: s.src[0]}; ed.ins = {vi, ei: s.src[s.src.length - 1] + 1};
    showSel(true);
    return;
  }
  ed.range = {a, v0: Math.min(a.vi, vi), v1: Math.max(a.vi, vi), t0: Math.min(a.t, s.t), t1: Math.max(a.te, te), f: {vi, t: s.t, te}};
  ed.sel = null; ed.ins = null; ed.picks = null;
  showSel(true);
}
function inSel(vi, q){
  if (ed.range) return vi >= ed.range.v0 && vi <= ed.range.v1 && inRange(q.t);
  if (ed.picks) return ed.picks.some(p => p.vi === vi && Math.abs(p.t - q.t) < EPS);
  return false;
}
function clearRange(){ if (ed.range) { ed.range = null; return true; } return false; }
/* Ctrl/Cmd-click adds single notes to the selection (ed.picks [{vi, t}], not a range); copying or moving them takes
   the passage from the first to the last */
function selItems(){
  if (!piece) return [];
  if (ed.range) return rangeVoices().flatMap(v => rangeEvents(v).map(e => ({v, e})));
  /* a picked note or rest is everything written for it (a long rest can be several rests in the file) */
  if (ed.picks) return ed.picks.flatMap(p => {
    const v = piece.voices[p.vi]; if (!v) return [];
    const q = (v.syms || []).find(q => q.src && Math.abs(q.t - p.t) < EPS);
    if (q) return q.src.map(i => v.events[i]).filter(Boolean).map(e => ({v, e}));
    const e = v.events.find(q => Math.abs(q.t - p.t) < EPS); return e ? [{v, e}] : [];
  });
  return [];
}
function pickToRange(){
  if (!ed.picks || !piece) return;
  const it = selItems(); ed.picks = null;
  if (!it.length) return;
  const sorted = it.slice().sort((x, y) => x.e.t - y.e.t || x.v.idx - y.v.idx);
  const first = sorted[0], last = sorted[sorted.length - 1];
  const vis = it.map(x => x.v.idx), t0 = Math.min(...it.map(x => x.e.t)), t1 = Math.max(...it.map(x => rt(x.e.t + x.e.d)));
  ed.range = {
    a: {vi: first.v.idx, t: first.e.t, te: rt(first.e.t + first.e.d)},
    f: {vi: last.v.idx, t: last.e.t, te: rt(last.e.t + last.e.d)},
    v0: Math.min(...vis), v1: Math.max(...vis), t0, t1
  };
}
function togglePick(vi, s){
  const cur = ed.picks ? ed.picks.slice() : ed.range ? selItems().map(x => ({vi: x.v.idx, t: x.e.t})) : [];
  if (!ed.picks && !ed.range && ed.sel) { const q = selSym(); if (q) cur.push({vi: ed.sel.vi, t: q.t}); }
  const k = cur.findIndex(p => p.vi === vi && Math.abs(p.t - s.t) < EPS);
  if (k >= 0) cur.splice(k, 1); else cur.push({vi, t: s.t});
  ed.range = null; ed.sel = null; ed.ins = null;
  ed.picks = cur.length ? cur : null;
  if (!s.rest && k < 0) hear(s.step, s.alt);
  showSel();
}
/* the selection as a span: a range, the picked notes' passage, or the one selected note */
function selSpan(){
  if (ed.range) return ed.range;
  if (ed.picks) { pickToRange(); return ed.range; }
  const q = selSym(); if (!q) return null;
  return {a: {vi: ed.sel.vi, t: q.t, te: rt(q.t + q.d)}, v0: ed.sel.vi, v1: ed.sel.vi, t0: q.t, t1: rt(q.t + q.d), one: true};
}
/* Alt (or Ctrl/Cmd) with Left/Right: the selection moves on the grid of the chosen value; what it leaves becomes rest,
   what it lands on is written over (as Dorico does) */
function moveSelection(dir){
  const R = selSpan(); if (!R) return;
  const vs = []; for (let i = R.v0; i <= R.v1; i++) if (piece.voices[i]) vs.push(piece.voices[i]);
  if (!vs.every(writable)) { refuse(); return; }
  const g = navGrid(vs[0], R.t0);
  const len = rt(R.t1 - R.t0), T = rt(R.t0 + dir * g);
  if (T < -EPS) return;
  const vi0 = R.one ? ed.sel.vi : null;
  commit(() => {
    for (const v of vs) {
      const list = spanCopy(v, R.t0, R.t1);
      overwriteSpan(v, R.t0, len, []);
      overwriteSpan(v, T, len, list);
    }
  });
  if (R.one) {
    const v = piece.voices[vi0], ei = v.events.findIndex(e => Math.abs(e.t - T) < EPS);
    if (ei >= 0) { ed.sel = {vi: vi0, ei}; ed.ins = {vi: vi0, ei: ei + 1}; }
    ed.range = null;
  } else ed.range = Object.assign({}, R, {a: {vi: R.a.vi, t: rt(R.a.t + dir * g), te: rt(R.a.te + dir * g)}, t0: T, t1: rt(T + len), f: R.f && {vi: R.f.vi, t: rt(R.f.t + dir * g), te: rt(R.f.te + dir * g)}});
  showSel(true);
  const q = selSym(); if (q && !q.rest) hear(q.step, q.alt);
}
/* Shift with the arrows: the selection grows (or shrinks) from its far end, by a note, or to the staff above or below */
function extendBy(key){
  if (!piece) return false;
  pickToRange();
  let f;
  if (ed.range) f = ed.range.f || {vi: ed.range.a.vi === ed.range.v0 ? ed.range.v1 : ed.range.v0, t: ed.range.a.t <= ed.range.t0 + EPS ? ed.range.t1 : ed.range.t0, te: ed.range.t1};
  else { const q = selSym(); if (!q) return false; f = {vi: ed.sel.vi, t: q.t, te: rt(q.t + q.d)}; }
  const symsOf = vi => (piece.voices[vi] && piece.voices[vi].syms || []).filter(q => q.src);
  let vi = f.vi, s = null;
  if (key === 'ArrowRight') s = symsOf(vi).find(q => q.t >= f.te - EPS);
  else if (key === 'ArrowLeft') s = symsOf(vi).filter(q => q.t < f.t - EPS).pop();
  else {
    vi += key === 'ArrowDown' ? 1 : -1;
    if (vi < 0 || vi >= piece.voices.length) return true;
    const L = symsOf(vi); s = L.find(q => f.t >= q.t - EPS && f.t < q.t + q.d - EPS) || L[L.length - 1];
  }
  if (!s) return true;
  extendRange(vi, s);
  return true;
}
/* Ctrl/Cmd with Up/Down and only the cursor: the cursor goes to the staff above or below, at the same time */
function caretStaff(dir){
  if (!piece || !ed.ins) return false;
  const v = piece.voices[ed.ins.vi], w = piece.voices[ed.ins.vi + dir]; if (!v || !w) return true;
  const T = caretTime(v);
  let ei = w.events.length, off = 0;
  for (let i = 0; i < w.events.length; i++) { const e = w.events[i]; if (T < e.t + e.d - EPS) { ei = i; off = rt(T - e.t); if (off < EPS) off = 0; break; } }
  ed.ins = {vi: w.idx, ei, off};
  showSel(true);
  return true;
}
function rangeStep(d){
  const it = selItems().filter(x => writable(x.v) && !x.e.rest); if (!it.length) { if (selItems().length) refuse(); return; }
  if (it.some(x => x.e.step + d < STEP_MIN || x.e.step + d > STEP_MAX)) return;
  commit(() => { for (const x of it) moveStep(x.v, x.e, x.e.step + d); });
  if (it.length && ed.picks) hear(it[0].e.step, it[0].e.alt);
}
/* Delete (and cut): the notes become rests, so the voices stay in step */
/* Delete on a selection of several notes and rests (a range, or Ctrl/Cmd-clicked ones, in any voices): the notes
   become rests first, so the voices stay in step; when only rests are selected they are removed, and in each voice
   the music after them moves up (Samuel 2026-11-14). One undo step either way. */
function rangeClear(cut){
  const it = selItems().filter(x => writable(x.v)); if (!it.length) { refuse(); return; }
  if (!cut && it.every(x => x.e.rest)) {
    const by = new Map();
    for (const {v, e} of it) { const i = v.events.indexOf(e); if (i >= 0) { if (!by.has(v)) by.set(v, []); by.get(v).push(i); } }
    const first = it.reduce((a, x) => !a || x.e.t < a.e.t ? x : a, null), vi = first.v.idx, ei = first.v.events.indexOf(first.e);
    commit(() => { for (const [v, list] of by) dropEvents(v, list); ed.range = null; ed.picks = null; ed.sel = null; ed.ins = {vi, ei, off: 0, pad: 0}; });
    showSel();
    return;
  }
  commit(() => { for (const {e} of it) { e.rest = true; e.tieStart = e.tieEnd = e.tieMid = false; e.syl = []; e.lig = 0; e.alt = null; e.ed = false; e.long = false; } });
}
/* the clipboard: per voice, the events from the start of the range (times relative), kept in localStorage so a passage
   can be pasted into another score or another of the apps */
const CLIP_KEY = 'scriptorium:clip';
/* the events of [t0, t1) of voice v, times from t0 */
function spanCopy(v, t0, t1){
  const list = v.events.filter(e => e.t >= t0 - EPS && e.t < t1 - EPS).map(e => {
    const c = JSON.parse(JSON.stringify(e)); c.t = rt(e.t - t0);
    /* a note that runs past the end of the span is cut there */
    if (e.t + e.d > t1 + EPS) { c.d = rt(t1 - e.t); c.tieStart = c.tieMid = false; }
    c.kd = c.d; return c;
  });
  /* a voice whose note began before the span starts it with a rest; ties don't reach out of the passage */
  if (list.length && list[0].t > EPS) list.unshift({d: list[0].t, kd: list[0].t, rest: true, alt: null, ed: false, syl: [], t: 0});
  const a = list[0], z = list[list.length - 1];
  if (a) { if (a.tieMid) { a.tieMid = false; a.tieStart = true; } a.tieEnd = false; }
  if (z) { if (z.tieMid) { z.tieMid = false; z.tieEnd = true; } z.tieStart = false; }
  return list;
}
function rangeCopy(){
  pickToRange();
  const R = ed.range; if (!R) return false;
  const voices = rangeVoices().map(v => spanCopy(v, R.t0, R.t1));
  const clip = {voices, len: rt(R.t1 - R.t0)};
  try { localStorage.setItem(CLIP_KEY, JSON.stringify(clip)); } catch (e) {}
  ed.clip = clip;
  toast('Copied ' + (voices.length > 1 ? voices.length + ' voices' : 'the passage') + '. Select a note (or put the cursor) where it should go and press ' + (/Mac|iP/.test(navigator.platform) ? '⌘' : 'Ctrl') + '+V.');
  return true;
}
/* write the events `list` (times from 0, length len) over [T, T + len) of voice v: what stood there goes; a note that
   began before T is cut at T, the part of a note after T + len becomes a rest */
function overwriteSpan(v, T, len, list){
  const T2 = rt(T + len);
  const fix = arr => { for (const m of arr) m.ei = Math.min(m.ei, v.events.length); };
  /* pad the voice with rests up to T */
  if (v.end < T - EPS) { v.events.push({d: rt(T - v.end), kd: rt(T - v.end), rest: true, alt: null, ed: false, syl: [], t: v.end}); retime(v); }
  const split = (at) => {
    const i = v.events.findIndex(e => at > e.t + EPS && at < e.t + e.d - EPS);
    if (i < 0) return null;
    const a = v.events[i], off = rt(at - a.t);
    const b = Object.assign({}, a, {d: rt(a.d - off), kd: rt(a.d - off), t: rt(at), syl: [], ferm: false});
    b.tieEnd = b.tieMid = false; b.tieStart = !!(a.tieStart || a.tieMid);
    a.d = rt(off); a.kd = a.d; a.long = false; a.ferm = false;
    if (a.tieMid) { a.tieMid = false; a.tieEnd = true; } else a.tieStart = false;
    v.events.splice(i + 1, 0, b);
    for (const arr of [v.mets, v.keys, v.clefs]) for (const m of arr) if (m.ei > i) m.ei++;
    return b;
  };
  split(T);
  const cut = split(T2);
  let i0 = v.events.findIndex(e => e.t >= T - EPS); if (i0 < 0) i0 = v.events.length;
  let i1 = i0; while (i1 < v.events.length && v.events[i1].t < T2 - EPS) i1++;
  /* after the span: the rest of a note cut at its end becomes a rest; a tie coming in from the span is gone */
  const after = v.events[i1];
  if (after && after === cut && !after.rest) {
    const nx = v.events[i1 + 1];
    if (after.tieStart && nx) { if (nx.tieMid) { nx.tieMid = false; nx.tieStart = true; } nx.tieEnd = false; }
    after.rest = true; after.tieStart = after.tieEnd = after.tieMid = false; after.alt = null; after.ed = false; after.lig = 0; }
  else if (after) { if (after.tieMid) { after.tieMid = false; after.tieStart = true; } after.tieEnd = false; }
  if (i0 > 0) { const p = v.events[i0 - 1]; if (p.tieStart || p.tieMid) { if (p.tieMid) { p.tieMid = false; p.tieEnd = true; } else p.tieStart = false; } }
  /* ligature numbers of the pasted notes: new ones, so they don't join this voice's */
  const base = Math.max(0, ...v.events.map(e => e.lig || 0)), map = {};
  const ins = list.map(e => { const c = JSON.parse(JSON.stringify(e)); if (c.lig) c.lig = map[c.lig] || (map[c.lig] = base + Object.keys(map).length + 1); return c; });
  const covered = ins.reduce((a, e) => rt(a + e.d), 0);
  if (covered < len - EPS) ins.push({d: rt(len - covered), kd: rt(len - covered), rest: true, alt: null, ed: false, syl: []});
  v.events.splice(i0, i1 - i0, ...ins);
  const dn = ins.length - (i1 - i0);
  for (const arr of [v.mets, v.keys, v.clefs]) for (const m of arr) if (m.ei >= i1) m.ei += dn; else if (m.ei > i0) m.ei = i0;
  fix(v.mets); fix(v.keys); fix(v.clefs);
  retime(v);
}
function rangePaste(){
  if (!ed.range && typeof chantPaste === 'function' && chantPaste()) return;   /* into plainchant: the pitches and text only */
  pickToRange();
  let clip = ed.clip;
  try { const c = JSON.parse(localStorage.getItem(CLIP_KEY) || 'null'); if (c && c.voices) clip = c; } catch (e) {}
  if (!clip || !clip.voices || !clip.voices.length || !piece) { toast('Nothing copied yet: Shift-click to select a passage, then ' + (/Mac|iP/.test(navigator.platform) ? '⌘' : 'Ctrl') + '+C.'); return; }
  /* where: the start of the range, the selected note, or the cursor */
  let vi, T;
  if (ed.range) { vi = ed.range.v0; T = ed.range.t0; }
  else if (ed.sel) { const q = selSym(); if (!q) return; vi = ed.sel.vi; T = q.t; }
  else if (ed.ins) { vi = ed.ins.vi; T = caretTime(piece.voices[vi]); }
  else { toast('Select a note, or put the cursor, where the passage should go.'); return; }
  const targets = clip.voices.map((list, j) => [piece.voices[vi + j], list]).filter(([v]) => v && writable(v));
  if (!targets.length) { refuse(); return; }
  commit(() => { for (const [v, list] of targets) overwriteSpan(v, T, clip.len, list); });
  const n = targets.length;
  ed.range = {a: {vi, t: T, te: rt(T + clip.len)}, v0: vi, v1: vi + n - 1, t0: T, t1: rt(T + clip.len)};
  ed.sel = null; ed.ins = null;
  showSel();
  if (clip.voices.length > n) toast('There were not enough voices below for all of it: ' + n + ' of ' + clip.voices.length + ' pasted.');
}
document.addEventListener('keydown', e => {
  const t = e.target, tag = t.tagName;
  if (tag === 'INPUT' || tag === 'SELECT' || tag === 'TEXTAREA' || t.isContentEditable || !piece) return;
  if (!(e.ctrlKey || e.metaKey) || e.altKey) return;
  const k = e.key.toLowerCase();
  if (k === 'c' && (ed.range || ed.picks)) { if (window.getSelection && String(window.getSelection())) return; e.preventDefault(); rangeCopy(); }
  else if (k === 'x' && (ed.range || ed.picks)) { e.preventDefault(); if (rangeCopy()) rangeClear(true); }
  else if (k === 'v' && (ed.on || ed.sel || ed.range || ed.picks)) { e.preventDefault(); rangePaste(); }
  else if (k === 'a') {
    /* select all: every voice, start to end */
    e.preventDefault();
    const end = Math.max(...piece.voices.map(v => v.end)); if (!(end > 0)) return;
    ed.range = {a: {vi: 0, t: 0, te: end}, v0: 0, v1: piece.voices.length - 1, t0: 0, t1: end}; ed.sel = null; ed.ins = null; showSel();
  }
});

/* is everything selected one ligature already (the Ligature button shows pressed) */
function ligSelOn(){
  if (ed.range || ed.picks) { const it = selItems().filter(x => !x.e.rest); return it.length > 1 && it.every(x => x.e.lig && x.e.lig === it[0].e.lig && x.v === it[0].v); }
  const t = targetSym(); return !!(t && !t.rest && t.lig);
}
/* what the shared note-input tools (shared/note-input.js) need from this app */
const CBA = {
  edit: () => ed.on,
  /* Escape leaves note input (the selection stays, so Delete still works on it) */
  exitEdit(){ if (ed.on) setEdit(false); },
  /* Delete and Backspace also work outside note input, on what is selected (a note, a rest, a range) */
  canDelete: () => !!(ed.on || ed.sel || ed.range || ed.picks),
  guard(){ return H.guard ? H.guard() : true; },
  hasSel: () => !!(ed.sel || ed.range || ed.picks),
  toggleEdit(){ if (piece) setEdit(!ed.on); },
  state(){
    const s = selSym(), t = targetSym(), v = curVoice(), ta = accTarget();
    return {selected: !!s, signSel: mensOpen(), dur: s && (!(ed.on && !ed.ovr) || clickedSel()) ? valKey(s) : ed.val, rest: s ? s.rest : ed.inRest,
      acc: ta && {r: ta.rest, a: accOf(ta), p: !!(ta.dot && !ta.dd), pd: !!ta.dd, ed: !!ta.edAcc}, canAcc: !!(ed.on || ed.sel || ed.range || ed.picks), armAcc: ed.accArm || '', armEd: !!ed.accEd, armDot: ed.dotArm === true || ed.dotArm === 'add', armDiv: ed.dotArm === 'div',
      target: t && {r: t.rest, a: accOf(t), p: !!(t.dot && !t.dd), pd: !!t.dd, ed: !!t.edAcc, lig: !!t.lig}, ligOn: ligSelOn(), edArm: !!ed.edArm, ovr: !!ed.ovr,
      col: s && !s.rest ? isColoured(s) : !!ed.colArm, canUndo: ed.undo.length > 0, canRedo: ed.redo.length > 0,
      hasNotes: !!(piece && piece.voices.length), durs: (ed.range || ed.picks ? selItems().map(x => x.e) : xfVoices().flatMap(q => q.events)).map(() => 'S'),
      /* the shortest value Transform would halve: halving stops only where a note would go below a semifusa. Doubling has no
         limit (what is longer than a maxima is drawn tied), so one maxima or fusa somewhere no longer blocks the other way */
      minD: (ed.range || ed.picks ? selItems().map(x => x.e) : xfVoices().flatMap(q => q.events)).reduce((m, e) => e.d > EPS ? Math.min(m, e.d) : m, Infinity), range: !!(ed.range || ed.picks)};
  },
  /* In note input with Insert on, a note value chosen is the value of the next note written: it never changes a note that is
     already there (a minim put between two semibreves leaves both semibreves as they are). With Overwrite, or outside note
     input, a selected note takes the value. */
  setDur(k){
    ed.val = k;
    if (selSym() && (!(ed.on && !ed.ovr) || clickedSel())) { const c = clickedSel(); OPS.value(k); if (c && ed.sel) ed.clicked = {vi: ed.sel.vi, ei: ed.sel.ei}; }
    else { ed.inRest = false; syncEdit(); }
  },
  setRestMode(rest){
    ed.inRest = rest;
    const s = selSym();
    if (s && s.rest !== rest) OPS.rest(); else syncEdit();
  },
  toggleAcc(a){
    if (!CBA.guard()) return;
    /* as in the 16th century a sharp sign raises the note a semitone from where it stands, a flat sign lowers it: a flat in the signature plus a sharp makes a natural, a sharp plus a flat makes a natural (never a double sign) */
    /* the sign goes on as it is written (a sharp over a B stays a sharp on the page and sounds natural; a natural over a natural stays too) */
    const put = (v, e) => { const sig = implied(v, e.step, e.t) || 0, cur = e.alt !== null && e.alt !== undefined ? e.alt : sig, r = signedAlt(e.step, cur, sgOfKey(a), sig); e.alt = r.alt; e.sg = r.sg; };
    const clear = (v, e) => { e.alt = implied(v, e.step, e.t); e.sg = undefined; };
    /* several notes selected: all of them (all of them already have it: it comes off) */
    if (ed.range || ed.picks) {
      const it = selItems().filter(x => writable(x.v) && !x.e.rest); if (!it.length) return;
      const has = x => { const q = symAt(x.v.idx, x.v.events.indexOf(x.e)); return !!q && accOf(q) === a; };
      const off = it.every(has), edit = !!ed.edArm && !off; ed.edArm = false;
      commit(() => { for (const x of it) { if (off) clear(x.v, x.e); else put(x.v, x.e); x.e.ed = edit; } });
      return;
    }
    const t = accTarget(), v = curVoice();
    if (!t) {
      /* nothing selected and nothing under the caret: the next note written takes it (pressing it again takes it back) */
      if (!ed.on) return;
      ed.accEd = !!ed.edArm && ed.accArm !== a; ed.edArm = false;
      ed.accArm = ed.accArm === a ? null : a;
      syncEdit();
      return;
    }
    if (t.rest || !v) return;
    const off = accOf(t) === a;
    const edit = !!ed.edArm && !off; ed.edArm = false;
    commit(() => { for (const i of t.src) {
      const e = v.events[i];
      if (off) clear(v, e); else put(v, e);
      e.ed = edit;
    } });
    const e = curVoice().events[t.src[0]]; if (e) hear(e.step, e.alt);
  },
  /* the editorial flat, natural or sharp (from the menu under each accidental button): written small above the staff.
     On a note that has this sign already, it turns it editorial (or written again); otherwise the sign goes on as an editorial one;
     with nothing selected, the next note written takes it. */
  toggleAccEd(a){
    if (!CBA.guard()) return;
    if (ed.range || ed.picks) {
      const it = selItems().filter(x => writable(x.v) && !x.e.rest); if (!it.length) return;
      const has = x => { const q = symAt(x.v.idx, x.v.events.indexOf(x.e)); return !!q && accOf(q) === a; };
      if (it.every(has)) { const on = !it.every(x => x.e.ed); commit(() => { for (const x of it) x.e.ed = on; }); return; }
      ed.edArm = true; CBA.toggleAcc(a); return;
    }
    const t = accTarget(), v = curVoice();
    if (t && !t.rest && v && accOf(t) === a) { const on = !v.events[t.src[0]].ed; commit(() => { for (const i of t.src) v.events[i].ed = on; }); return; }
    if (!t && ed.accArm === a && ed.accEd) { ed.accArm = null; ed.accEd = false; syncEdit(); return; }
    ed.edArm = true; ed.accArm = ed.accArm === a ? null : ed.accArm; CBA.toggleAcc(a);
  },
  /* Ed.: the selected note's accidental becomes editorial (or written again); with none, the next accidental entered is editorial */
  toggleEd(){
    if (!CBA.guard()) return;
    const t = accTarget(), v = curVoice();
    if (t && !t.rest && v && accOf(t)) {
      const e0 = v.events[t.src[0]], on = !e0.ed;
      commit(() => { for (const i of t.src) v.events[i].ed = on; });
      return;
    }
    ed.edArm = !ed.edArm; syncEdit();
  },
  toggleOverwrite(){
    ed.ovr = !ed.ovr;
    try { localStorage.setItem(APP.store + ':ovr2', ed.ovr ? '1' : '0'); } catch (e) {}
    syncEdit();
    toast(ed.ovr ? 'Overwrite: a new note takes the place of what stands there, so the other voices stay in step.' : 'Insert: a new note pushes the music after it along.');
  },
  moveCaret: dir => moveCaret(dir),
  nav: () => ed.nav || 'M',
  semifusa: true,
  setNav(k){ ed.nav = NAV_KEYS.includes(k) ? k : 'S'; try { localStorage.setItem(APP.store + ':nav', ed.nav); } catch (e) {} syncEdit(); toast('Grid: ' + ({Mx:'maxima',L:'longa',B:'brevis',S:'semibrevis',M:'minima',Sm:'semiminima',F:'fusa',Sf:'semifusa'})[ed.nav] + '. The arrow keys move the caret by this.'); },
  /* coloration: the selected note turns black (two thirds of its value) or white again; with nothing selected,
     the notes entered from now on are coloured, until it is pressed again */
  toggleCol(){
    if (!CBA.guard()) return;
    if (ed.range || ed.picks) {
      const it = selItems().filter(x => !x.e.rest && writable(x.v));
      if (!it.length) return;
      const anyWhite = it.some(x => { const q = symAt(x.v.idx, x.v.events.indexOf(x.e)); return q && !isColoured(q); });
      commit(() => {
        for (const {v, e} of it) {
          if (anyWhite) { if (!e.colH) { { const q = symAt(v.idx, v.events.indexOf(e)); e.cdot = !!(q && q.dot && !e.dd && !e.pa && q.src && q.src.length === 1); } e.d = rt(e.d * 2 / 3); e.colH = true; } }
          else { if (e.colH) { e.colH = false; e.d = rt(e.d * 1.5); e.cdot = false; } }
          e.tieStart = e.tieEnd = e.tieMid = false;
        }
      });
      return;
    }
    const s = selSym(), v = curVoice();
    if (!s || s.rest) { ed.colArm = !ed.colArm; syncEdit(); toast(ed.colArm ? 'Coloration: the notes you enter now are black, two thirds of their value.' : 'Coloration off.'); return; }
    if (!v) return;
    const on = !isColoured(s), first = s.src[0], hadCdot = !!v.events[first].cdot;
    commit(() => {
      const e = v.events[first];
      const total = s.src.reduce((a, i) => a + v.events[i].d, 0);
      if (on) {
        /* a dotted note made black keeps its dot: black and dotted, sounding two thirds of the dotted value */
        e.cdot = !!(s.dot && !e.dd && !e.pa && s.src.length === 1);
        e.d = rt(total * 2 / 3); e.colH = true;
      } else if (e.cdot) {
        e.colH = false; e.cdot = false; e.d = rt(total * 1.5);
      } else {
        const mi = mensInfo(metAt(v, e.t)), tab = valueTable(mi.T, mi.P, mi.M, mi.X);
        const w = rt(total * mi.p);
        const wasSameSound = e.colH && tab.some(([, val]) => eq(w, val));
        e.colH = false;
        e.d = wasSameSound ? rt(total) : rt(total * 1.5);
      }
      e.tieStart = e.tieEnd = e.tieMid = false;
      dropEvents(v, s.src.slice(1));
    });
    if (st.nota === 'real') {
      const q = symAt(v.idx, first);
      const fresh = piece.voices[v.idx] && piece.voices[v.idx].events[first];   /* the voices are made again by the change: look at the new ones */
      if (!q || !!q.col !== on || q.tieNext || (q.dot && !(on ? fresh && fresh.cdot : hadCdot))) { undo(); ed.redo.pop(); syncEdit(); toast(on ? 'This note cannot be coloured here.' : 'This note cannot be made white here.'); }
    }
  },
  /* ligature: a note joins the ligature just before it, or starts one with the next note; on a note already in a
     ligature it takes the last note out (or undoes the ligature) */
  toggleLig(){
    if (!CBA.guard()) return;
    /* several notes selected (Shift-click the last one): they become one ligature, or stop being one */
    if (ed.range || ed.picks) {
      const it = selItems().filter(x => !x.e.rest);
      if (it.length < 2 || new Set(it.map(x => x.v)).size > 1) { toast('A ligature joins at least two notes of one voice: select them (Shift-click the last), then press Ligature.'); return; }
      const v = it[0].v;
      if (!writable(v)) { refuse(); return; }
      const idx = it.map(x => v.events.indexOf(x.e)).sort((p, q) => p - q);
      if (idx.some((e, i) => i && (e !== idx[i - 1] + 1 || v.events[e].rest))) { toast('A ligature joins notes that follow each other, without a rest between.'); return; }
      const ids = new Set(idx.map(i => v.events[i].lig || 0));
      const same = ids.size === 1 && !ids.has(0);
      commit(() => {
        const old = new Set(idx.map(i => v.events[i].lig).filter(Boolean));
        if (same) { for (const i of idx) v.events[i].lig = 0; }
        else { const nid = Math.max(0, ...v.events.map(e => e.lig || 0)) + 1; for (const i of idx) v.events[i].lig = nid; }
        /* what is left of a ligature that lost notes: fewer than two notes is no ligature */
        for (const o of old) { const rest = v.events.filter(e => e.lig === o); if (rest.length < 2) rest.forEach(e => { e.lig = 0; }); }
      });
      return;
    }
    const s = targetSym(), v = curVoice();
    if (!s || s.rest || !v) return;
    const syms = v.syms, k = syms.indexOf(s), id = v.events[s.src[0]].lig;
    if (id) {
      /* one note of a ligature: the whole ligature is dissolved */
      commit(() => { for (const e of v.events) if (e.lig === id) e.lig = 0; });
      return;
    }
    toast('A ligature needs at least two notes: select them (click the first, Shift-click the last), then press Ligature.');
  },
  toggleDot(){
    if (!CBA.guard()) return;
    if (ed.range || ed.picks) return;
    const t = accTarget(), v = curVoice();
    if (!t) { if (ed.on) { ed.dotArm = (ed.dotArm === true || ed.dotArm === 'add') ? false : 'add'; syncEdit(); } return; }
    if (t.rest || !v) return;
    { const e0 = v.events[t.src[0]];
      if (e0.pa || perfectShape(v, t.t, t.g)) {
        const on = !e0.pa;
        commit(() => {
          const e = v.events[t.src[0]]; e.pa = on; e.dd = false;
          const mi = mensInfo(metAt(v, e.t)), total = t.src.reduce((a, i) => a + v.events[i].d, 0), nm = rt(nomW(t.g, mi.T, mi.P, mi.M, mi.X) / mi.p);
          if (!eq(total, nm)) { e.d = nm; e.tieStart = e.tieEnd = e.tieMid = false; dropEvents(v, t.src.slice(1)); if (ed.ovr) ovrResize(v, t.src[0], total); }
        });
        return;
      } }
    commit(() => {
      const e = v.events[t.src[0]], wasAdd = !!(t.dot && !e.dd && !e.pa);
      const total = t.src.reduce((a, i) => a + v.events[i].d, 0);
      e.dd = false; e.pa = false;
      if (mensRulesOn()) { const mi = mensInfo(metAt(v, e.t)), nm = nomW(t.g, mi.T, mi.P, mi.M, mi.X) / mi.p; e.d = rt(wasAdd ? nm : nm * 1.5); }
      else e.d = rt(wasAdd ? total / 1.5 : total * 1.5);
      e.altd = false; e.tieStart = e.tieEnd = e.tieMid = false;
      dropEvents(v, t.src.slice(1));
      if (ed.ovr) ovrResize(v, t.src[0], total);
    });
  },
  toggleDivDot(){
    if (!CBA.guard()) return;
    if (ed.range || ed.picks) return;
    const t = accTarget(), v = curVoice();
    if (!t) { if (ed.on) { ed.dotArm = ed.dotArm === 'div' ? false : 'div'; syncEdit(); } return; }
    if (t.rest || !v) return;
    commit(() => {
      const e = v.events[t.src[0]], wasDiv = !!e.dd, wasAdd = !!(t.dot && !e.dd && !e.pa);
      const total = t.src.reduce((a, i) => a + v.events[i].d, 0);
      e.dd = !wasDiv; e.pa = false;
      if (wasAdd) {
        if (mensRulesOn()) { const mi = mensInfo(metAt(v, e.t)), nm = nomW(t.g, mi.T, mi.P, mi.M, mi.X) / mi.p; e.d = rt(nm); }
        else e.d = rt(total / 1.5);
        e.altd = false; e.tieStart = e.tieEnd = e.tieMid = false;
        dropEvents(v, t.src.slice(1));
        if (ed.ovr) ovrResize(v, t.src[0], total);
      } else if (!wasDiv && !mensRulesOn()) {
        const mi = mensInfo(metAt(v, e.t)), nm = rt(nomW(t.g, mi.T, mi.P, mi.M, mi.X) / mi.p);
        if (!eq(total, nm)) { e.d = nm; e.tieStart = e.tieEnd = e.tieMid = false; dropEvents(v, t.src.slice(1)); if (ed.ovr) ovrResize(v, t.src[0], total); }
      }
    });
  },
  stepPitch(d){
    if (!CBA.guard()) return;
    if (ed.range || ed.picks) { rangeStep(d); return; }
    const t = targetSym(), v = curVoice(); if (!t || t.rest) return;
    commit(() => { for (const i of t.src) { const e = v.events[i]; moveStep(v, e, clampStep(e.step + d)); } });
    const e = curVoice().events[t.src[0]]; if (e) hear(e.step, e.alt);
  },
  moveSel(dir){
    if (!piece) return;
    if (ed.picks) pickToRange();
    if (ed.range) {
      /* the arrows leave the range at its first (or last) note */
      const R = ed.range, v = piece.voices[R.v0], qs = (v.syms || []).filter(q => q.src && inRange(q.t));
      ed.range = null;
      if (qs.length) { const q = dir < 0 ? qs[0] : qs[qs.length - 1]; ed.sel = {vi: v.idx, ei: q.src[0]}; ed.ins = {vi: v.idx, ei: q.src[q.src.length - 1] + 1}; showSel(true); return; }
    }
    let vi = ed.sel ? ed.sel.vi : ed.ins ? ed.ins.vi : null;
    if (vi === null) { const vs = visibleVoices(); if (!vs.length) return; vi = vs[0].idx; }
    const v = piece.voices[vi], syms = v.syms || [];
    if (!syms.length) return;
    const s = selSym();
    let k;
    if (s) {
      k = syms.indexOf(s) + dir;
      if (k >= syms.length && ed.on) { ed.sel = null; ed.ins = {vi, ei: v.events.length, off: 0, pad: 0}; showSel(true); return; }
    }
    else if (ed.ins) {
      const c = ed.ins.ei + (ed.ins.off > EPS ? 1 : 0);
      k = dir < 0 ? syms.findIndex(q => q.src.includes(c - 1)) : syms.findIndex(q => q.src[0] >= c);
      if (k < 0) k = dir < 0 ? 0 : syms.length - 1;
    } else k = 0;
    const q = syms[Math.max(0, Math.min(syms.length - 1, k))];
    ed.sel = {vi, ei: q.src[0]}; ed.ins = {vi, ei: q.src[q.src.length - 1] + 1};
    if (!q.rest) hear(q.step, q.alt);
    showSel(true);
  },
  deleteTarget(){
    if (!CBA.guard()) return;
    if (ed.range || ed.picks) { rangeClear(); return; }
    const t = targetSym(), v = curVoice(); if (!t) return;
    const vi = v.idx, first = t.src[0];
    /* Overwrite: the note becomes a rest of its length, so nothing after it moves and the voices stay in step (Samuel
       2026-12-04). Insert, or a rest already: it goes and the music after it closes up */
    if (ed.ovr && !t.rest) {
      commit(() => {
        for (const i of t.src) { const e = v.events[i]; if (!e) continue; e.rest = true; e.tieStart = e.tieEnd = e.tieMid = false; e.syl = []; e.lig = 0; e.alt = null; e.ed = false; e.long = false; e.chord = undefined; }
        ed.sel = null; ed.ins = {vi, ei: first, off: 0, pad: 0};
      });
      showSel(true);
      return;
    }
    if (ed.ovr && t.rest && ed.on) { toast('Overwrite keeps the rest, so the voices stay in step. To take it out and close up the music, switch to Insert (I).'); return; }
    commit(() => { dropEvents(v, t.src); ed.sel = null; ed.ins = {vi, ei: first}; });
  },
  typeNote(L){
    if (!CBA.guard()) return;
    const v = curVoice(); if (!v) return;
    const li = 'CDEFGAB'.indexOf(L);
    if (ed.divisi) {
      let ei = -1;
      if (ed.sel && ed.sel.vi === v.idx && v.events[ed.sel.ei] && !v.events[ed.sel.ei].rest) ei = ed.sel.ei;
      else if (ed.ins && ed.ins.vi === v.idx) {
        if (v.events[ed.ins.ei] && !v.events[ed.ins.ei].rest) ei = ed.ins.ei;
        else if (ed.ins.ei > 0 && v.events[ed.ins.ei - 1] && !v.events[ed.ins.ei - 1].rest) ei = ed.ins.ei - 1;
      }
      if (ei >= 0) {
        const ref = v.events[ei].step;
        let best = null;
        for (let o = 0; o <= 8; o++) {
          const s = 7 * o + li;
          if (s < STEP_MIN || s > STEP_MAX) continue;
          if (best === null || Math.abs(s - ref) < Math.abs(best - ref)) best = s;
        }
        if (best === ref && !(v.events[ei].chord && v.events[ei].chord.length)) best = best + 7 <= STEP_MAX ? best + 7 : best - 7;
        if (best !== null) { toggleDivisiNote(v.idx, ei, best); return; }
      }
    }
    const idx = insertionIndex(v), ref = refStepBefore(v, idx + (!ed.sel && ed.ins && ed.ins.off > EPS ? 1 : 0));
    let best = null;
    for (let o = 0; o <= 8; o++) {
      const s = 7 * o + li;
      if (s < STEP_MIN || s > STEP_MAX) continue;
      if (best === null || Math.abs(s - ref) < Math.abs(best - ref)) best = s;
    }
    ed.inRest = false;
    insertEvent(v.idx, idx, best, false, caretPad(v, idx));
  },
  typeRest(){
    if (!CBA.guard()) return;
    const v = curVoice(); if (!v) return;
    const idx = insertionIndex(v);
    insertEvent(v.idx, idx, refStepBefore(v, idx), true, caretPad(v, idx));
  },
  /* R: the selected note or passage is written again right after itself (as in Dorico); in note input with nothing selected,
     the note just written is written again at the caret. What the copy lands on is overwritten, as with a paste. */
  repeat(){
    if (!piece || !CBA.guard()) return;
    pickToRange();
    if (ed.range) {
      const R = ed.range, len = rt(R.t1 - R.t0);
      const targets = rangeVoices().map(v => [v, spanCopy(v, R.t0, R.t1)]).filter(([v]) => writable(v));
      if (!targets.length) { refuse(); return; }
      commit(() => { for (const [v, list] of targets) overwriteSpan(v, R.t1, len, list); });
      ed.range = {a: {vi: R.v0, t: R.t1, te: rt(R.t1 + len)}, v0: R.v0, v1: R.v1, t0: R.t1, t1: rt(R.t1 + len)};
      ed.sel = null; ed.ins = null; showSel(true);
      return;
    }
    const q = targetSym();
    if (!q) { toast('Select a note or a passage first, then press R to repeat it.'); return; }
    const vi = ed.sel ? ed.sel.vi : ed.ins.vi, v0 = piece.voices[vi];
    if (!v0 || !writable(v0)) { refuse(); return; }
    const t0 = q.t, t1 = rt(q.t + q.d), len = rt(t1 - t0);
    /* the copy goes right after the symbol: after the selected note, or at the caret in note input */
    const T = ed.sel ? t1 : (ed.ins && ed.ins.off > EPS ? t1 : caretTime(v0));
    const list = spanCopy(v0, t0, t1);
    commit(() => { overwriteSpan(v0, T, len, list); });
    const v = piece.voices[vi], te = rt(T + len);
    const first = v.events.findIndex(e => Math.abs(e.t - T) < EPS);
    let after = v.events.findIndex(e => e.t > te - EPS);
    if (after < 0) after = v.events.length;
    if (ed.sel && first >= 0) { ed.sel = {vi, ei: first}; ed.ins = {vi, ei: after}; }
    else { ed.sel = null; ed.ins = {vi, ei: after, off: 0, pad: 0}; }
    showSel(true);
  },
  undo: () => undo(), redo: () => redo(),
  deselect(){ if (ed.sel || ed.range || ed.picks) { ed.sel = null; ed.range = null; ed.picks = null; showSel(); } },
  togglePlay(){ togglePlayHold(); },
  scaleAll(dir){
    if (!CBA.guard()) return;
    /* with a selection, only the selected notes and rests are doubled or halved; what follows in each voice moves along */
    if (ed.range || ed.picks) {
      const it = selItems().filter(x => writable(x.v));
      if (!it.length) return;
      const set = new Set(it.map(x => x.e));
      commit(() => { for (const v of new Set(it.map(x => x.v))) scaleVoice(v, dir, e => set.has(e)); });
      return;
    }
    const vs = xfVoices(); if (!vs.length) return;
    commit(() => { for (const v of vs) scaleVoice(v, dir); scaleTimes(vs, dir < 0 ? 2 : 0.5); });
    if (ed.sel && !(piece.voices[ed.sel.vi] && piece.voices[ed.sel.vi].events[ed.sel.ei])) ed.sel = null;
    showSel(); },
  shiftOctave(dir){ if (!CBA.guard()) return; if (ed.range || ed.picks) { rangeStep(7 * dir); return; } const vs = xfVoices(); if (vs.length) commit(() => { for (const v of vs) for (const e of v.events) if (!e.rest) e.step = clampStep(e.step + 7 * dir); }); },
  mutate: fn => { if (CBA.guard()) commit(fn); },
  pitched(){
    if (!CBA.guard()) return [];
    if (ed.range || ed.picks) return selItems().filter(x => writable(x.v) && !x.e.rest).map(({e, v}) => ({e, v, s: e.step, alter: e.alt || 0}));
    return xfVoices().flatMap(v => v.events.filter(e => !e.rest).map(e => ({e, v, s: e.step, alter: e.alt || 0})));
  },
  /* Transform acts on all the voices (that can be written), or on the one chosen in its menu */
  xform: () => ({names: piece ? piece.voices.map((v, i) => v.name || 'Voice ' + (i + 1)) : [], target: xfTarget(), range: !!(ed.range || ed.picks)}),
  /* Dorico's keys for the selection and the cursor; true when handled */
  key(e){
    if (!piece) return false;
    const k = e.key, mod = e.ctrlKey || e.metaKey, has = !!(ed.sel || ed.range || ed.picks);
    if ((k === 'K' || k === 'k') && e.shiftKey && !mod && !e.altKey && has) { cycleLook(); return true; }
    if (!/^Arrow/.test(k)) return false;
    if (!ed.on && !has) return false;
    const horiz = k === 'ArrowLeft' || k === 'ArrowRight';
    /* Cmd+Shift+Right or Left: the note or rest takes the next longer or shorter value */
    const cmd = mod || e.altKey;   /* Cmd and Option do the same with the arrows */
    if (horiz && e.shiftKey && cmd) { if (CBA.guard()) stretch(k === 'ArrowRight' ? 1 : -1); return true; }
    if (e.shiftKey && !cmd && has) return extendBy(k);
    /* Cmd (or Option) with Left and Right: the selection moves along, in any mode */
    if (horiz && cmd && has) { if (CBA.guard()) moveSelection(k === 'ArrowLeft' ? -1 : 1); return true; }
    if (!ed.on) return false;
    if ((k === 'ArrowUp' || k === 'ArrowDown') && cmd && !has && ed.ins) return caretStaff(k === 'ArrowUp' ? -1 : 1);
    /* Cmd or Option with Left and Right and only the caret: it moves on the grid, also into a note */
    if (horiz && cmd && !e.shiftKey && !has && ed.ins) { moveCaret(k === 'ArrowLeft' ? -1 : 1); return true; }
    if (horiz && !e.shiftKey && !cmd && (!has || ed.sel)) { moveCaret(k === 'ArrowLeft' ? -1 : 1); return true; }
    return false;
  },
  setXform(t){ ed.xf = t; },
  setPitch(h, s, alter){
    const e = h.e, imp = implied(h.v, s, e.t);
    e.step = s; e.ed = false; e.sg = undefined;
    e.alt = alter === null ? imp : alter === 0 && !imp ? null : alter;
  },
  range: [STEP_MIN, STEP_MAX],
  toast: m => toast(m)
};
/* The caret stands where the next note goes, centred on that place (Samuel 2026-11-14): on the head of the note now
   at the insertion point (in Insert it moves on, in Overwrite it is replaced), across a note in proportion when the
   caret is inside it, and one note's room after the last note at the end. A line through the staff with a small
   mark above it. */
function drawCaret(scroll){
  if (!piece) return;
  const {vi, ei} = ed.ins, v = piece.voices[vi];
  if (!v || !v.syms) return;
  const pad = ed.ins.pad > EPS && ei >= v.events.length ? ed.ins.pad : 0;
  const T = ei < v.events.length ? rt(v.events[ei].t + (ed.ins.off || 0)) : v.end;
  if (v.subOf >= 0) {
    const pvi = v.subOf, pv = piece.voices[pvi];
    if (!pv) return;
    const rects = [...document.querySelectorAll('#pages rect.stafhit[data-v="' + pvi + '"]')];
    let r = rects.find(r2 => {
      const M = staffGridMap(r2, pv);
      return M && T >= M.tMin - EPS && T <= M.tb + EPS;
    }) || rects[rects.length - 1];
    if (!r) return;
    const M = staffGridMap(r, pv); if (!M) return;
    const x = M.xOf(rt(T + pad)), top = +r.dataset.top;
    const c = document.createElementNS('http://www.w3.org/2000/svg', 'g');
    c.setAttribute('class', 'caret');
    c.innerHTML = `<rect x="${f(x - 0.075)}" y="${f(top - 0.9)}" width="0.15" height="5.5"/>` +
      `<path d="M${f(x - 0.45)} ${f(top - 1.6)}H${f(x + 0.45)}L${f(x)} ${f(top - 0.85)}Z"/>`;
    r.parentNode.appendChild(c);
    if (scroll) bringIntoView(c);
    return;
  }
  let k = -1, frac = 0, at = -1;
  v.syms.forEach((q, i) => { if (q.src && k < 0 && T > q.t + EPS && T < q.t + q.d - EPS) { k = i; frac = (T - q.t) / q.d; } });
  let last = -1; for (let i = v.syms.length - 1; i >= 0; i--) if (v.syms[i].src) { last = i; break; }
  if (k < 0) {
    at = v.syms.findIndex(q => q.src && Math.abs(q.t - T) < EPS);
    if (at < 0) at = last + 1;
  }
  /* drawn on the system of the note it stands on (after the last note: the last note's system) */
  let anchor = k >= 0 ? k : at <= last ? at : last;
  if (anchor < 0) return;
  const w = gw(navVal());   /* as the grid: the Grid selector's value, not the note value */
  document.querySelectorAll('#pages g.n' + vi + '-' + anchor).forEach((el, n) => {
    const par = el.parentNode;
    let r = null;
    for (const r2 of par.querySelectorAll('rect.stafhit[data-v="' + vi + '"]')) if (r2.dataset.k0 !== '' && +r2.dataset.k0 <= anchor && anchor <= +r2.dataset.k1) r = r2;
    if (!r) return;
    const top = +r.dataset.top;
    /* a note's place: the middle of its head (its selection box), on this system */
    const bg = q => { const e = q >= 0 && par.querySelector('g.n' + vi + '-' + q + '>rect.selbg'); return e ? {x: +e.getAttribute('x'), w: +e.getAttribute('width')} : null; };
    const mid = q => { const b = bg(q); return b ? b.x + b.w / 2 : null; };
    const after = q => { const b = bg(q); return b ? b.x + b.w + 0.5 + w / 2 : null; };   /* the place just after a note */
    let x;
    if (k >= 0) { const x0 = mid(k), x1 = mid(k + 1) ?? after(k); x = x0 + frac * (x1 - x0); }
    else if (at <= last) x = mid(at);
    else x = after(last);
    if (x === null || isNaN(x)) return;
    /* the caret takes its place from the same map as the grid lines and the pointer, so it stands exactly on a line wherever it is on the grid */
    const M = staffGridMap(r, v);
    if (M) x = M.xOf(rt(T + pad)); else if (pad) x = x + pad * 2.4;
    const c = document.createElementNS('http://www.w3.org/2000/svg', 'g');
    c.setAttribute('class', 'caret');
    c.innerHTML = `<rect x="${f(x - 0.075)}" y="${f(top - 0.9)}" width="0.15" height="5.5"/>` +
      `<path d="M${f(x - 0.45)} ${f(top - 1.6)}H${f(x + 0.45)}L${f(x)} ${f(top - 0.85)}Z"/>`;
    par.appendChild(c);
    if (scroll && !n) bringIntoView(c);
  });
}
/* with the mouse, as in CantusFirmus: right-click turns a note into a rest and removes a rest; drag a note up or down */
/* the note under the pointer: in note input the staff's writing area lies on top, so look underneath it too */
function noteAt(e){
  let g = null;
  for (const el of document.elementsFromPoint(e.clientX, e.clientY)) { const q = el.closest && el.closest('#pages g[class^="n"]'); if (q) { g = q; break; } }
  const m = g && /^n(\d+)-(\d+)/.exec(g.getAttribute('class') || '');
  if (!m || !piece) return null;
  const v = piece.voices[+m[1]], s = v && v.syms[+m[2]];
  return s && s.src ? {vi: +m[1], s, g} : null;
}
pagesEl.addEventListener('contextmenu', e => {
  const n = noteAt(e); if (!n) return;
  e.preventDefault(); clearGhost();
  /* on a Mac, Ctrl-click arrives as a right-click: it adds to the selection, as Ctrl/Cmd-click does */
  if (e.ctrlKey && e.button === 0) { if (ed.sel || ed.range || ed.picks) togglePick(n.vi, n.s); return; }
  if (!writable(piece.voices[n.vi])) { refuse(); return; }
  /* right-click never deletes notes or rests: it opens the note/rest context menu */
  openNotePick(n, e);
});
/* Right-click context menu on a note (Appearance + Stem direction) or rest (Rest shape).
   Per-note appearance (black, white, red) is for the eye only (kern N / + / j); on a chord the head under the pointer is changed. */
const LOOKS = [['', 'As notated'], ['black', 'Black'], ['white', 'White'], ['red', 'Red']];
const STEMS_MENU = [['', 'Auto'], ['u', 'Stem up'], ['d', 'Stem down'], ['n', 'Stemless']];
const notePick = $('#notePick');
notePick.tabIndex = -1;
let notePickAt = null;
function headAt(n, e){
  const s = n.s;
  if (!s.chord || !s.chord.length) return null;
  const hit = n.g.querySelector('rect.hit'), m = n.g.getScreenCTM();
  if (!hit || !m) return null;
  const y = new DOMPoint(e.clientX, e.clientY).matrixTransform(m.inverse()).y, y0 = +hit.getAttribute('y') + 1;
  const pos = s.pos + (y0 - y) / 0.5;
  let best = {step: s.step, d: Math.abs(pos - s.pos), main: true};
  for (const c of s.chord) { const d = Math.abs(pos - c.pos); if (d < best.d) best = {step: c.step, d, main: false}; }
  return best.main ? 'main' : best.step;
}
function lookEvents(v, s, head, fn){
  for (const i of s.src) {
    const ev = v.events[i]; if (!ev || ev.rest) continue;
    if (head === null || head === 'main') fn(ev);
    if (ev.chord) for (const c of ev.chord) if (head === null || c.step === head) fn(c);
  }
}
function setLook(v, s, head, look){
  commit(() => lookEvents(v, s, head, o => { if (look) o.look = look; else delete o.look; }));
}
function setStemDir(v, s, dir){
  commit(() => {
    for (const i of s.src) {
      const ev = v.events[i]; if (!ev || ev.rest) continue;
      if (dir) ev.stemDirOvr = dir; else delete ev.stemDirOvr;
    }
  });
}
function openNotePick(n, e){
  const v = piece.voices[n.vi], s = n.s, ext = ensureExt(piece);
  const hasAnn = ext.ann.some(a => a.vi === n.vi && eq(a.t, s.t));
  const apparatusItems =
    (!s.rest ? `<li role="menuitem" data-act="orig"><span class="lookico" style="align-items:center;justify-content:center;font-size:13px;font-style:italic">T</span><span>Original text…</span></li>` : '') +
    `<li role="menuitem" data-act="ann"><span class="lookico" style="align-items:center;justify-content:center;font-size:13px">§</span><span>${hasAnn ? 'Edit commentary…' : 'Add commentary…'}</span></li>` +
    `<li role="menuitem" data-act="var"><span class="lookico" style="align-items:center;justify-content:center;font-size:13px">≈</span><span>Add variant reading…</span></li>`;
  if (s.rest) {
    notePickAt = {vi: n.vi, t: s.t, ei: s.src[0], rest: true, x: e.clientX, y: e.clientY};
    notePick.innerHTML = `<li class="hd" role="presentation">Critical apparatus</li>` + apparatusItems;
  } else {
    const head = headAt(n, e);
    let cur = '', curStem = '';
    lookEvents(v, s, head, o => { if (!cur && o.look) cur = o.look; });
    for (const i of s.src) { const ev = v.events[i]; if (ev && !ev.rest && ev.stemDirOvr) { curStem = ev.stemDirOvr; break; } }
    notePickAt = {vi: n.vi, t: s.t, ei: s.src[0], head, rest: false, x: e.clientX, y: e.clientY};
    const sw = k => {
      const g = k ? lookGlyph(s, k) : {g: s.glyphAuto || s.glyph, red: s.glyphAuto ? s.redAuto : s.red};
      const gl = chordHeadGlyph(g.g);
      return `<span class="lookico${g.red ? ' red' : ''}">${glyphIcon(gl, 3)}</span>`;
    };
    const stemIco = k => k === 'u' ? '↑' : k === 'd' ? '↓' : k === 'n' ? '○' : '·';
    const evs = s.src.map(i => v.events[i]).filter(Boolean), lastEv = evs[evs.length - 1], curDiv = lastEv && lastEv.div || '';
    const divItems = `<li class="sep" role="separator"></li><li class="hd" role="presentation">Division mark after it</li>` +
      [['', 'None'], ...DIV_MARKS.map(d => [d, DIV_NAMES[d]])].map(([d, l]) => `<li role="menuitemradio" data-div="${d}" aria-checked="${d === curDiv}" aria-selected="${d === curDiv}"><span class="lookico" style="align-items:center;justify-content:center;font-size:14px;font-weight:700">${d || '·'}</span><span>${esc(l)}</span></li>`).join('');
    if (s.chant) {
      notePickAt = {vi: n.vi, t: s.t, ei: s.src[0], head: null, rest: false, x: e.clientX, y: e.clientY};
      const has = mk => evs.some(q => (q.neu || '').includes(mk));
      notePick.innerHTML = `<li class="hd" role="presentation">Plainchant</li>` +
        NEU_MARKS.map(([mk, l, ic]) => `<li role="menuitemcheckbox" data-neu="${esc(mk)}" aria-checked="${has(mk)}" aria-selected="${has(mk)}"><span class="lookico" style="align-items:center;justify-content:center;font-size:14px">${ic}</span><span>${esc(l)}</span></li>`).join('') +
        `<li role="menuitemcheckbox" data-mora="1" aria-checked="${!!s.dot}" aria-selected="${!!s.dot}"><span class="lookico" style="align-items:center;justify-content:center;font-size:16px">·</span><span>Mora (held longer)</span></li>` +
        divItems + `<li class="sep" role="separator"></li><li class="hd" role="presentation">Critical apparatus</li>` + apparatusItems;
    } else
    notePick.innerHTML = `<li class="hd" role="presentation">Appearance</li>` +
      LOOKS.map(([k, l]) => `<li role="menuitemradio" data-look="${k}" aria-checked="${k === cur}" aria-selected="${k === cur}" title="${k ? 'Shown ' + l.toLowerCase() + ' only: the value and the sound stay as they are' : 'As the notation gives it'}">${sw(k)}<span>${l}</span></li>`).join('') +
      `<li class="sep" role="separator"></li><li class="hd" role="presentation">Stem direction</li>` +
      STEMS_MENU.map(([k, l]) => `<li role="menuitemradio" data-stem="${k}" aria-checked="${k === curStem}" aria-selected="${k === curStem}"><span class="lookico" style="align-items:center;justify-content:center;font-size:14px">${stemIco(k)}</span><span>${l}</span></li>`).join('') +
      divItems + `<li class="sep" role="separator"></li><li class="hd" role="presentation">Critical apparatus</li>` + apparatusItems;
  }
  const wr = $('.viewwrap').getBoundingClientRect();
  notePick.hidden = false;
  notePick.style.left = Math.max(4, Math.min(wr.width - notePick.offsetWidth - 4, e.clientX - wr.left)) + 'px';
  notePick.style.top = (e.clientY - wr.top + 10) + 'px';
  notePick.focus({preventScroll: true});
}
/* a click on a division mark: the marks to choose from, for the note it stands after */
function openDivPick(vi, ei, e){
  const v = piece.voices[vi], ev = v && v.events[ei]; if (!ev || !writable(v)) return;
  const s = (v.syms || []).find(q => q.src && q.src.includes(ei)); if (!s) return;
  notePickAt = {vi, t: s.t, ei, head: null, rest: !!s.rest, x: e.clientX, y: e.clientY};
  const cur = ev.div || '';
  notePick.innerHTML = `<li class="hd" role="presentation">Division mark</li>` + [...DIV_MARKS.map(d => [d, DIV_NAMES[d]]), ['', 'Take it away']].map(([d, l]) => `<li role="menuitemradio" data-div="${d}" aria-checked="${d === cur}" aria-selected="${d === cur}"><span class="lookico" style="align-items:center;justify-content:center;font-size:14px;font-weight:700">${d || '×'}</span><span>${esc(l)}</span></li>`).join('');
  const wr = $('.viewwrap').getBoundingClientRect();
  notePick.hidden = false;
  notePick.style.left = Math.max(4, Math.min(wr.width - notePick.offsetWidth - 4, e.clientX - wr.left)) + 'px';
  notePick.style.top = (e.clientY - wr.top + 10) + 'px';
  notePick.focus({preventScroll: true});
}
function chordHeadGlyph(g){ return GLY[g] ? g : 'B'; }
function notePickDo(li){
  const at = notePickAt; notePick.hidden = true; notePickAt = null;
  if (!li || !at || !piece) return;
  const v = piece.voices[at.vi], s = v && (v.syms || []).find(q => q.src && !!q.rest === !!at.rest && Math.abs(q.t - at.t) < EPS);
  if (!s) return;
  if (li.dataset.act === 'orig') { openOrigEditor(at.vi, s.src[0]); return; }
  if (li.dataset.act === 'ann') { openMarginaliaAt(at.vi, s.t, at.x, at.y); return; }
  if (li.dataset.act === 'var') {
    if (!inSel(at.vi, s)) { ed.range = null; ed.picks = null; ed.sel = {vi: at.vi, ei: s.src[0]}; showSel(); }
    openNewVariantEditor(at.x, at.y);
    return;
  }
  if (!writable(v)) return;
  if (li.dataset.div !== undefined) { setDiv(v, s.src[s.src.length - 1], li.dataset.div); return; }
  if (li.dataset.neu !== undefined) { toggleNeu(v, s, li.dataset.neu); return; }
  if (li.dataset.mora !== undefined) { toggleMora(v, s); return; }
  if (li.dataset.look !== undefined) { setLook(v, s, at.head, li.dataset.look); return; }
  if (li.dataset.stem !== undefined) { setStemDir(v, s, li.dataset.stem); return; }
}
notePick.addEventListener('click', e => { const li = e.target.closest('li[data-look],li[data-stem],li[data-act],li[data-div],li[data-neu],li[data-mora]'); if (li) notePickDo(li); });
notePick.addEventListener('keydown', e => {
  e.stopPropagation();
  const items = [...notePick.querySelectorAll('li[data-look],li[data-stem],li[data-act],li[data-div],li[data-neu],li[data-mora]')];
  let i = items.findIndex(li => li.classList.contains('active'));
  if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
    e.preventDefault(); i = (i + (e.key === 'ArrowDown' ? 1 : items.length - 1)) % items.length;
    items.forEach((li, k) => li.classList.toggle('active', k === i));
  } else if ((e.key === 'Enter' || e.key === ' ') && i >= 0) { e.preventDefault(); notePickDo(items[i]); }
  else if (e.key === 'Escape' || e.key === 'Tab') { notePick.hidden = true; notePickAt = null; }
});
document.addEventListener('pointerdown', e => { if (!notePick.hidden && !e.target.closest('#notePick')) { notePick.hidden = true; notePickAt = null; } });
/* touch: holding a finger on a note or rest opens the same menu (iPhones send no right-click) */
let notePress = null;
pagesEl.addEventListener('pointerdown', e => {
  if (e.pointerType !== 'touch' || !piece) return;
  const n = noteAt(e); if (!n) return;
  const x = e.clientX, y = e.clientY, ev = {clientX: x, clientY: y};
  clearTimeout(notePress && notePress.tm);
  notePress = {x, y, tm: setTimeout(() => { notePress = null; if (!writable(piece.voices[n.vi])) return; clearGhost(); openNotePick(n, ev); }, 550)};
});
const notePressEnd = e => { if (!notePress) return; if (e.type !== 'pointermove' || Math.hypot(e.clientX - notePress.x, e.clientY - notePress.y) > 10) { clearTimeout(notePress.tm); notePress = null; } };
['pointermove', 'pointerup', 'pointercancel'].forEach(t => pagesEl.addEventListener(t, notePressEnd));
/* Shift+K: the selected notes go through the appearances (as notated, black, white, red) */
function cycleLook(){
  if (!piece || !CBA.guard()) return;
  let it = [];
  if (ed.range || ed.picks) it = selItems().filter(x => !x.e.rest && writable(x.v)).map(x => ({v: x.v, evs: [x.e]}));
  else { const s = selSym(), v = curVoice(); if (s && !s.rest && v && writable(v)) it = [{v, evs: s.src.map(i => v.events[i])}]; }
  if (!it.length) { toast('Select a note first, then Shift+K changes how it looks.'); return; }
  const order = ['', 'black', 'white', 'red'], first = it[0].evs[0];
  const next = order[(order.indexOf(first.look || '') + 1) % order.length];
  commit(() => { for (const x of it) for (const ev of x.evs) for (const o of [ev, ...(ev.chord || [])]) { if (next) o.look = next; else delete o.look; } });
  toast(next ? 'Shown ' + next + ' (for the eye only: the value and the sound stay as they are).' : 'Shown as notated.');
}
let noteDrag = null;
pagesEl.addEventListener('pointerdown', e => {
  if (e.button !== 0 || e.pointerType !== 'mouse' || e.shiftKey) return;
  const n = noteAt(e); if (!n || n.s.rest) return;
  if (!writable(piece.voices[n.vi])) return;
  const m = n.g.getScreenCTM(); if (!m) return;
  noteDrag = {n, y0: new DOMPoint(e.clientX, e.clientY).matrixTransform(m.inverse()).y, steps: 0, id: e.pointerId};
});
pagesEl.addEventListener('pointermove', e => {
  if (!noteDrag || e.pointerId !== noteDrag.id) return;
  const m = noteDrag.n.g.getScreenCTM(); if (!m) return;
  const y = new DOMPoint(e.clientX, e.clientY).matrixTransform(m.inverse()).y, steps = Math.round((noteDrag.y0 - y) / 0.5);
  if (steps === noteDrag.steps) return;
  noteDrag.steps = steps; noteDrag.moved = true; clearGhost();
  const ids = inSel(noteDrag.n.vi, noteDrag.n.s)
    ? piece.voices.flatMap(v => (v.syms || []).filter(q => q.src && !q.rest && inSel(v.idx, q)).map(q => q.id)) : [noteDrag.n.s.id];
  for (const id of ids) document.querySelectorAll('#pages g.' + id).forEach(g => g.setAttribute('transform', `translate(0 ${f(-steps * 0.5)})`));
  hear(clampStep(noteDrag.n.s.step + steps), noteDrag.n.s.alt);
});
pagesEl.addEventListener('pointerup', () => {
  if (!noteDrag) return;
  const d = noteDrag; noteDrag = null;
  if (!d.moved || !d.steps) return;           /* a plain click: the click handler selects */
  const {vi, s} = d.n, v = piece.voices[vi];
  if (inSel(vi, s)) { rangeStep(d.steps); return; }
  ed.range = null; ed.picks = null;
  ed.sel = {vi, ei: s.src[0]}; ed.ins = {vi, ei: s.src[s.src.length - 1] + 1};
  commit(() => { for (const i of s.src) { const ev = v.events[i]; moveStep(v, ev, clampStep(ev.step + d.steps)); } });
});
pagesEl.addEventListener('pointercancel', () => { if (noteDrag) { noteDrag = null; render(); } });

function syncEdit(){
  if (typeof syncLayer2UI === 'function') syncLayer2UI();
  $('#editBtn').setAttribute('aria-pressed', String(ed.on));
  $('#editBar').hidden = !barOpen();
  $('#editMore').setAttribute('aria-expanded', String(barOpen()));
  document.body.classList.toggle('editing', ed.on);
  iconsSync();
  /* the tools show their state (the grid, the note value, the accidentals) even before a piece has come in */
  try {
    NoteInput.sync(CBA);
    const pb = $('#pdivBtn'), db = $('#dotBtn'), popDot = $('#popDot');
    if (pb && db) {
      const S = CBA.state(), ta = S.acc !== undefined ? S.acc : S.target;
      const dotOn = db.getAttribute('aria-pressed') === 'true';
      const pdivOn = ta ? (!ta.r && !!ta.pd) : !!S.armDiv;
      pb.setAttribute('aria-pressed', pdivOn ? 'true' : 'false');
      pb.disabled = db.disabled;
      if (popDot) {
        const curSelKey = ed.sel ? `${ed.sel.vi}:${ed.sel.ei}` : '';
        if (pdivOn) {
          popDot.classList.add('open');
        } else if ((!dotOn && !pdivOn) || (curSelKey !== popDot.dataset.selKey && !pdivOn)) {
          popDot.classList.remove('open');
        }
        popDot.dataset.selKey = curSelKey;
      }
    }
  } catch (e) { if (piece) throw e; }
  if (typeof drawEditGrid === 'function') drawEditGrid();
}
function glyphIcon(k, minBox){
  const b = GLY[k].b, cx = (b[0] + b[2]) / 2, cy = (b[1] + b[3]) / 2;
  const box = Math.max(minBox, b[2] - b[0] + 0.5, b[3] - b[1] + 0.5);
  return `<svg viewBox="${f(cx - box / 2)} ${f(cy - box / 2)} ${f(box)} ${f(box)}" aria-hidden="true"><path d="${GLY[k].d}"/></svg>`;
}
/* the note value and Grid icons are drawn in the notation in use (Samuel 2026-11-15): white, black or modern */
const VKEYS = ['Mx', 'L', 'B', 'S', 'M', 'Sm', 'F', 'Sf'];
function styledKey(k){
  if (!VKEYS.includes(k)) return k;
  const black = isBlack(), modern = st.nota === 'fake' && st.heads !== 'old';
  const g = black ? BLACK_G[k] || k + 'c' : modern ? MOD_G[k] || k : k;
  return GLY[g] ? g : k;
}
let iconStyle = '';
function iconsSync(){
  const key = notaNow() + (st.heads || '');
  if (key === iconStyle) return;
  iconStyle = key;
  document.querySelectorAll('#durBtns button[data-d]').forEach(b => { b.innerHTML = glyphIcon(styledKey(b.dataset.d), 2.7); });
  document.querySelectorAll('#navBtns button[data-n] .navg').forEach(sp => { sp.innerHTML = glyphIcon(styledKey(sp.closest('button').dataset.n), 2.7); });
}
NoteInput.fill(CBA, glyphIcon);
NoteInput.wire(CBA);
function syncLayer2UI(){
  const on = !!(ed.layer2 || (ed.sel && isLayer2Voice(ed.sel.vi)) || (ed.on && ed.ins && isLayer2Voice(ed.ins.vi)));
  document.body.classList.toggle('layer2', on);
  const vb = $('#v2Btn'); if (vb) vb.setAttribute('aria-pressed', String(!!ed.layer2));
  const cb = $('#divisiBtn'); if (cb) cb.setAttribute('aria-pressed', String(!!ed.divisi));
}
function ensureSubVoice(pvi){
  const existing = subVoiceOf(pvi);
  if (existing) return existing;
  const par = piece.voices[pvi]; if (!par) return null;
  const v2 = restVoice((par.name || 'Voice') + ' 2', par.clef || 'treble', par);
  v2.subOf = pvi;
  commit(() => {
    const insertAt = pvi + 1;
    for (const v of piece.voices) if (v.subOf >= insertAt) v.subOf++;
    piece.voices.splice(insertAt, 0, v2);
    piece.voices.forEach((v, i) => { v.idx = i; });
  });
  return subVoiceOf(pvi);
}
function splitVoiceAt(v, t){
  if (!v || t <= EPS || t >= v.end - EPS) return;
  const i = v.events.findIndex(e => e.t < t - EPS && e.t + e.d > t + EPS);
  if (i < 0) return;
  const a = v.events[i], d1 = rt(t - a.t), d2 = rt(a.d - d1);
  const b = Object.assign({}, a, {t: rt(t), d: d2, kd: d2, syl: [], ferm: false});
  if (!a.rest) {
    b.tieEnd = !!(a.tieEnd || a.tieMid); b.tieStart = !!(a.tieStart || a.tieMid); b.tieMid = b.tieStart && b.tieEnd;
    if (a.tieEnd && !a.tieStart) { a.tieMid = true; a.tieEnd = false; } else if (!a.tieMid) a.tieStart = true;
  }
  a.d = d1; a.kd = d1; a.long = false; a.ferm = false;
  v.events.splice(i + 1, 0, b);
  for (const arr of [v.mets, v.keys, v.clefs]) for (const m of arr) if (m.ei > i) m.ei++;
}
function caretAtTime(v, T){
  if (!v) return {vi: 0, ei: 0, off: 0, pad: 0};
  const t = Math.max(0, Math.min(v.end, T || 0));
  const ei = v.events.findIndex(e => t >= e.t - EPS && t < e.t + e.d - EPS);
  if (ei >= 0) return {vi: v.idx, ei, off: rt(t - v.events[ei].t), pad: 0};
  return {vi: v.idx, ei: v.events.length, off: 0, pad: 0};
}
function swapDivisiSelection(){
  if (!piece) return false;
  let vi = -1, t0 = Infinity, t1 = -Infinity;
  if (ed.range || ed.picks) {
    const it = selItems();
    if (!it.length) return false;
    const parents = new Set(it.map(x => parentOf(x.v.idx)));
    if (parents.size !== 1) return false;
    vi = [...parents][0];
    for (const {e} of it) { t0 = Math.min(t0, e.t); t1 = Math.max(t1, rt(e.t + e.d)); }
  } else if (ed.sel) {
    const s = selSym(); if (!s) return false;
    vi = parentOf(ed.sel.vi); t0 = s.t; t1 = rt(s.t + s.d);
  } else return false;
  const v1 = piece.voices[vi], v2 = subVoiceOf(vi);
  if (!v1 || !v2 || !(t1 > t0 + EPS)) return false;
  const hasV2 = v2.events.some(e => !e.rest && e.t < t1 - EPS && e.t + e.d > t0 + EPS);
  if (!hasV2) return false;
  commit(() => {
    const a = piece.voices[vi], b = subVoiceOf(vi);
    if (!a || !b) return;
    splitVoiceAt(a, t0); splitVoiceAt(a, t1);
    splitVoiceAt(b, t0); splitVoiceAt(b, t1);
    const iA0 = a.events.findIndex(e => e.t >= t0 - EPS);
    const iA1 = a.events.findIndex(e => e.t >= t1 - EPS);
    const endA = iA1 < 0 ? a.events.length : iA1;
    const iB0 = b.events.findIndex(e => e.t >= t0 - EPS);
    const iB1 = b.events.findIndex(e => e.t >= t1 - EPS);
    const endB = iB1 < 0 ? b.events.length : iB1;
    if (iA0 < 0 || iB0 < 0) return;
    const sliceA = a.events.slice(iA0, endA);
    const sliceB = b.events.slice(iB0, endB);
    a.events.splice(iA0, endA - iA0, ...sliceB);
    b.events.splice(iB0, endB - iB0, ...sliceA);
    retime(a); retime(b);
  });
  toast('Swapped voice 1 and voice 2.');
  return true;
}
/* Chord (stacked notes of the same value in one voice) + Divisi (+v, true second voice with independent rhythm, stems down, blue selection) */
{
  const lb = $('#ligBtn');
  if (lb) {
    const cb = document.createElement('button');
    cb.className = 'ib'; cb.id = 'divisiBtn';
    cb.setAttribute('aria-pressed', 'false');
    cb.setAttribute('aria-label', 'Chord (stacked notes)');
    cb.title = 'Chord: click above or below an existing note (or press A–G) to stack another note of the same value';
    cb.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 2.4 16.5 6.9 12 11.4 7.5 6.9Zm0 2.5L9.9 6.9 12 9 14.1 6.9ZM12 12.6 16.5 17.1 12 21.6 7.5 17.1Zm0 2.5L9.9 17.1 12 19.2 14.1 17.1Z"/></svg>';
    cb.addEventListener('click', () => {
      if (!piece) return;
      ed.divisi = !ed.divisi;
      if (ed.divisi) { ed.layer2 = false; if (!ed.on) setEdit(true); }
      syncLayer2UI();
    });
    lb.insertAdjacentElement('afterend', cb);

    const vb = document.createElement('button');
    vb.className = 'ib v2btn'; vb.id = 'v2Btn';
    vb.setAttribute('aria-pressed', 'false');
    vb.setAttribute('aria-label', 'Divisi (+v): second voice');
    vb.title = 'Divisi (+v): write a second independent voice on the same staff (stems down, blue selection). With a divisi passage selected, click to swap voice 1 and voice 2';
    vb.innerHTML = '<span>+v</span>';
    vb.addEventListener('click', () => {
      if (!piece || !CBA.guard()) return;
      if (swapDivisiSelection()) { syncLayer2UI(); return; }
      ed.layer2 = !ed.layer2;
      if (ed.layer2) {
        ed.divisi = false;
        if (!ed.on) setEdit(true);
        const cv = curVoice() || visibleVoices()[0];
        if (cv) {
          const pvi = parentOf(cv.idx), T = selStart();
          const v2 = ensureSubVoice(pvi);
          if (v2) { ed.sel = null; ed.range = null; ed.picks = null; ed.ins = caretAtTime(v2, T); }
        }
        toast('Divisi (+v): writing second voice (stems down). Click +v again for voice 1.');
      } else {
        const cv = curVoice();
        if (cv) {
          const pvi = parentOf(cv.idx), T = selStart();
          ed.sel = null; ed.range = null; ed.picks = null;
          ed.ins = caretAtTime(piece.voices[pvi], T);
        }
      }
      syncLayer2UI(); showSel(true); drawEditGrid();
    });
    cb.insertAdjacentElement('afterend', vb);
  }
}
/* Punctus additionis (.A) and a hover dropdown below it for Punctus divisionis (.D) */
{
  const db = $('#dotBtn');
  if (db) {
    const dotIcon = L => `<svg viewBox="-1 -1 2 2" aria-hidden="true"><circle cx="-0.22" cy="0" r="0.28"/><text x="0.44" y="0.48" font-size="0.82" font-family="IM Fell English, Georgia, serif" text-anchor="middle">${L}</text></svg>`;
    db.title = 'Punctus additionis (.)';
    db.setAttribute('aria-label', 'Punctus additionis');
    db.innerHTML = dotIcon('A');
    const pop = document.createElement('div');
    pop.className = 'pop'; pop.id = 'popDot';
    db.parentNode.insertBefore(pop, db);
    pop.appendChild(db);
    const body = document.createElement('div');
    body.className = 'popbody';
    const pb = document.createElement('button');
    pb.className = 'ib'; pb.id = 'pdivBtn';
    pb.title = 'Punctus divisionis';
    pb.setAttribute('aria-label', 'Punctus divisionis');
    pb.setAttribute('aria-pressed', 'false');
    pb.innerHTML = dotIcon('D');
    pb.addEventListener('click', () => {
      CBA.toggleDivDot();
      const on = pb.getAttribute('aria-pressed') === 'true';
      pop.classList.toggle('open', on);
      if (on && window.__fitMenus) window.__fitMenus();
    });
    body.appendChild(pb);
    pop.appendChild(body);
    /* Touchscreens & Apple Pencil: tapping ·A toggles it as usual AND drops down the menu to show ·A / ·D;
       it collapses automatically once a note is input or another note without a dot of division is selected. */
    let dotLastPtr = 'mouse';
    db.addEventListener('pointerdown', e => { dotLastPtr = e.pointerType || 'touch'; });
    db.addEventListener('click', () => {
      if (dotLastPtr === 'mouse') return;
      const dotOn = db.getAttribute('aria-pressed') === 'true';
      const divOn = pb.getAttribute('aria-pressed') === 'true';
      if (dotOn || divOn) {
        closePops(pop);
        pop.classList.add('open');
        pop.dataset.selKey = ed.sel ? `${ed.sel.vi}:${ed.sel.ei}` : '';
        if (window.__fitMenus) window.__fitMenus();
      } else {
        pop.classList.remove('open');
      }
    });
  }
  /* Ligature button (#ligBtn) + hover dropdown (#popLig) for Ligature kind: Auto | Recta | Obliqua | c.o.p. | s.p. */
  const lb = $('#ligBtn');
  if (lb) {
    const popL = document.createElement('div');
    popL.className = 'pop'; popL.id = 'popLig';
    lb.parentNode.insertBefore(popL, lb);
    popL.appendChild(lb);
    const bodyL = document.createElement('div');
    bodyL.className = 'popbody';
    bodyL.innerHTML = `<div class="btns col" id="ligKindSeg" role="group" aria-label="Ligature kind">` +
      [['', 'Auto', 'Choose recta or obliqua automatically'], ['recta', 'Recta', 'Square ligature (ligatura recta)'], ['obliqua', 'Obliqua', 'Diagonal oblique ligature'], ['cop', 'c.o.p.', 'Cum opposita proprietate (two semibreves)'], ['sp', 's.p.', 'Sine proprietate (initial longa)']]
        .map(([k, l, ti]) => `<button type="button" class="tb" data-v="${k}" title="${ti}">${l}</button>`).join('') +
      `</div>`;
    popL.appendChild(bodyL);
    bodyL.addEventListener('click', e => {
      const b = e.target.closest('button[data-v]'); if (!b || !piece) return;
      const it = selEvents().filter(x => !x.e.rest);
      if (!it.length) { toast('Select a ligature (or 2+ notes with Shift-click) first.'); return; }
      if (it.some(x => !writable(x.v))) { refuse(); return; }
      const val = b.dataset.v;
      /* If 2+ notes are selected and not yet joined in a ligature, join them AND apply the chosen kind in one step */
      if (it.length >= 2 && new Set(it.map(x => x.v)).size === 1 && !it[0].e.lig) {
        CBA.toggleLig();
      }
      commit(() => {
        const ext = ensureExt(piece);
        const targetEv = selEvents().filter(x => !x.e.rest)[0] || it[0];
        if (!targetEv) return;
        const ek = piece.voices.indexOf(targetEv.v) + ':' + rt(targetEv.e.t);
        if (!val) delete ext.ligKind[ek]; else ext.ligKind[ek] = val;
      });
      popL.classList.remove('open');
      syncAdv();
      toast(val ? 'Ligature kind: ' + b.textContent : 'Ligature kind: Auto');
    });
  }
  document.head.insertAdjacentHTML('beforeend', '<style>#popDot.open .popbody,#popLig.open .popbody{display:block !important}#popDot .popbody,#popLig .popbody{left:50% !important;right:auto !important;transform:translateX(-50%);padding:4px !important}#popLig .tb{white-space:nowrap;min-width:74px;justify-content:center}#pages .dothit .dotkind{opacity:0;pointer-events:none;fill:var(--sel);font-family:"IM Fell English",Georgia,serif;transition:opacity .12s}#pages .dothit:hover .dotkind{opacity:1}@media print{#pages .dotkind{display:none !important}}#mensMenu .meq{border-top:1px solid var(--line);margin-top:4px;padding-top:2px}#mensMenu .meq .mlev{flex-direction:column;align-items:stretch;gap:3px}#mensMenu .meq .mslab{width:auto;font-size:13px;color:var(--muted)}#mensMenu .meq .seg{display:grid;grid-template-columns:repeat(4,1fr);gap:2px}#mensMenu .meq .tb{padding:3px 2px;font-size:12.5px;justify-content:center}.texpop{position:relative;display:inline-flex}.texmenu{display:none;position:absolute;left:-4px;top:calc(100% + 2px);z-index:85;padding:5px;border-radius:8px;background:var(--surface,#FAF5EA);border:1px solid var(--line);box-shadow:0 12px 28px -10px rgba(42,34,24,.38);flex-direction:column;gap:2px;min-width:170px}.texmenu::before{content:"";position:absolute;left:0;right:0;top:-6px;height:8px}.texpop:hover .texmenu,.texpop:focus-within .texmenu,.texpop.open .texmenu{display:flex}.texopt{display:flex !important;align-items:center;justify-content:flex-start !important;gap:8px;padding:4px 8px !important;min-height:30px !important;height:auto !important;font-size:13.5px !important;white-space:nowrap}.texsw{width:18px;height:18px;border-radius:4px;border:1px solid rgba(42,34,24,.28);flex:none;display:inline-block}</style>');
}
/* edit mode is always caret mode: the caret stands at the start until a note is clicked */
function setEdit(on){
  ed.on = on; clearGhost();
  if (!on) { ed.accArm = null; ed.accEd = false; ed.dotArm = false; ed.edArm = false; ed.layer2 = false; ed.divisi = false; }
  /* entering note input takes the selection away: the caret stands just before what was selected (Samuel 2026-11-14) */
  if (ed.on && piece && (ed.sel || ed.range || ed.picks)) {
    let at = null;
    if (ed.sel) at = {vi: ed.sel.vi, ei: ed.sel.ei};
    else { const it = selItems(); if (it.length) { const x = it.reduce((a, y) => !a || y.e.t < a.e.t - EPS || (Math.abs(y.e.t - a.e.t) < EPS && y.v.idx < a.v.idx) ? y : a, null); at = {vi: x.v.idx, ei: x.v.events.indexOf(x.e)}; } }
    ed.sel = null; ed.range = null; ed.picks = null;
    ed.ins = at && at.ei >= 0 ? {vi: at.vi, ei: at.ei, off: 0, pad: 0} : null;
  }
  if (ed.on && piece && !ed.sel && !ed.ins && !ed.range && !ed.picks) { const vs = visibleVoices(); if (vs.length) ed.ins = {vi: vs[0].idx, ei: 0, off: 0, pad: 0}; }
  showSel(true); syncEdit(); drawEditGrid(); postHeight();
}
$('#editBtn').addEventListener('click', () => setEdit(!ed.on));
/* the arrow beside the pen: the editing tools row, open or shut, kept per app */
$('#editMore').addEventListener('click', () => {
  ed.bar = !barOpen();
  try { localStorage.setItem(APP.store + ':edbar', ed.bar ? '1' : '0'); } catch (e) {}
  syncEdit(); postHeight();
});
$('#saveBtn').addEventListener('click', () => {
  closePops();
  const text = piece.text || writeKern(piece);
  const a = document.createElement('a');
  a.href = URL.createObjectURL(new Blob([text], {type: 'text/plain'}));
  a.download = fileBase() + '.krn';
  document.body.appendChild(a); a.click(); a.remove();
});
if ($('#cbBtn')) $('#cbBtn').addEventListener('click', () => {
  if (!piece) return;
  closePops();
  const xml = exportChoirbook(piece);
  const a = document.createElement('a');
  a.href = URL.createObjectURL(new Blob([xml], {type: 'application/xml'}));
  a.download = fileBase() + '.choirbook.xml';
  document.body.appendChild(a); a.click(); a.remove();
  toast('Saved a ChoirBook file (.choirbook.xml) with the music, the layout and the staves.');
});
if ($('#cmmeBtn')) $('#cmmeBtn').addEventListener('click', () => {
  if (!piece) return;
  closePops();
  const xml = exportCMME(piece);
  const a = document.createElement('a');
  a.href = URL.createObjectURL(new Blob([xml], {type: 'application/xml'}));
  a.download = fileBase() + '.cmme.xml';
  document.body.appendChild(a); a.click(); a.remove();
  toast('Exported CMME XML (.cmme.xml).');
});

/* ---------------- Critical Apparatus: Ligature kind, Original Text, Marginalia & Variant Ossias ---------------- */
function normOrigMode(){
  if (st.origText === 'orig') return 'orig';
  if (st.origText === 'both' || st.origText === 'on') return 'both';
  return 'modern';
}
function syncAdv(){
  if (!piece) return;
  const ext = ensureExt(piece);
  const it = typeof selEvents === 'function' ? selEvents() : [];
  const first = it[0] || null;
  const vi = first ? piece.voices.indexOf(first.v) : -1;
  const ek = first ? vi + ':' + rt(first.e.t) : '';
  const lkVal = first && !first.e.rest ? (ext.ligKind[ek] || '') : '';
  const setSeg = (id, val) => { const g = $(id); if (g) g.querySelectorAll('button[data-v]').forEach(b => b.setAttribute('aria-pressed', String(b.dataset.v === String(val)))); };
  setSeg('#ligKindSeg', lkVal);
  setSeg('#origTxtSeg', normOrigMode());
  setSeg('#annSeg', st.ann || 'on');
  setSeg('#ossiaSeg', st.ossia || 'on');
  /* Top-bar Source / Reading switcher (appears cleanly only when the score has variant readings) */
  const rPod = $('#readingPod'), rBtn = $('#readingBtn'), rList = $('#readingList');
  if (rPod && rBtn && rList) {
    const vers = [...new Set(ext.variants.flatMap(vr => (vr.readings || []).map(r => r.ver)).filter(v => v && v.toUpperCase() !== 'DEFAULT'))];
    rPod.hidden = !vers.length;
    if (vers.length) {
      const cur = ext.activeVer || '';
      const chev = '<svg class="chev" viewBox="0 0 12 12" aria-hidden="true"><path d="M2 4.2 6 8.4 10 4.2 8.9 3.1 6 6.1 3.1 3.1Z"/></svg>';
      rBtn.innerHTML = `Reading: ${esc(cur || 'Default')}${chev}`;
      rList.innerHTML = [['', 'Default (Main)']].concat(vers.map(v => [v, v])).map(([val, lbl]) =>
        `<button type="button" class="tb" data-reading="${esc(val)}" aria-pressed="${String(cur === val)}">${esc(lbl)}</button>`
      ).join('');
    }
  }
  if ($('#critDrawer') && !$('#critDrawer').hidden) renderCritDrawer();
}

if ($('#origTxtSeg')) $('#origTxtSeg').addEventListener('click', e => {
  const b = e.target.closest('button[data-v]'); if (!b) return;
  st.origText = b.dataset.v; save(); render(); syncAdv();
});
if ($('#annSeg')) $('#annSeg').addEventListener('click', e => {
  const b = e.target.closest('button[data-v]'); if (!b) return;
  st.ann = b.dataset.v; save(); render(); syncAdv();
});
if ($('#ossiaSeg')) $('#ossiaSeg').addEventListener('click', e => {
  const b = e.target.closest('button[data-v]'); if (!b) return;
  st.ossia = b.dataset.v; save(); render(); syncAdv();
});
if ($('#openCritBtn')) $('#openCritBtn').addEventListener('click', () => { closePops(); openCritDrawer(); });
if ($('#readingList')) $('#readingList').addEventListener('click', e => {
  const b = e.target.closest('button[data-reading]'); if (!b || !piece) return;
  closePops();
  switchReading(b.dataset.reading);
});

/* ---- 1. Inline Original Text Syllable Editor (matches lyrics.js UX) ---- */
const origEd = {inp: null, vi: -1, ei: -1, busy: false};
const origSylNote = e => e && !e.rest && !e.tieEnd && !e.tieMid;
const origNextNote = (v, ei, dir) => { for (let i = ei + dir; i >= 0 && i < v.events.length; i += dir) if (origSylNote(v.events[i])) return i; return -1; };
function placeOrigInput(){
  const inp = origEd.inp; if (!inp || !piece) return;
  const v = piece.voices[origEd.vi]; if (!v || !v.syms) return;
  const k = v.syms.findIndex(q => q.src && q.src.includes(origEd.ei)); if (k < 0) return;
  const g = pagesEl.querySelector('g.n' + origEd.vi + '-' + k); if (!g) return;
  const par = g.parentNode;
  let r = null;
  for (const r2 of par.querySelectorAll('rect.stafhit[data-v="' + origEd.vi + '"]')) if (r2.dataset.k0 !== '' && +r2.dataset.k0 <= k && k <= +r2.dataset.k1) r = r2;
  if (!r) return;
  const own = par.querySelector('text.orig-lyr[data-s="n' + origEd.vi + '-' + k + '"]');
  let ly = own ? +own.getAttribute('y') : null;
  if (ly === null) {
    for (const t of par.querySelectorAll('text.lyr')) {
      const m = /^n(\d+)-(\d+)/.exec(t.dataset.s || '');
      if (m && +m[1] === origEd.vi && +m[2] >= +r.dataset.k0 && +m[2] <= +r.dataset.k1) { ly = +t.getAttribute('y') + (normOrigMode() === 'both' ? lyrSize() * 1.08 : 0); break; }
    }
  }
  if (ly === null) ly = +r.dataset.top + 7.4;
  const bb = g.getBBox(), ctm = par.getScreenCTM ? par.getScreenCTM() : null; if (!ctm) return;
  const q = (x, y) => new DOMPoint(x, y).matrixTransform(ctm);
  const c = q(bb.x + bb.width / 2, ly - 0.5), unit = q(0, 1).y - q(0, 0).y;
  const wr = $('.viewwrap').getBoundingClientRect();
  const fs = Math.max(12.5, Math.min(23, unit * 1.55));
  inp.style.fontSize = fs + 'px'; inp.style.height = Math.round(fs * 1.75) + 'px';
  const w = Math.max(72, Math.min(240, (inp.value.length + 3) * fs * 0.58 + 18));
  inp.style.width = w + 'px';
  inp.style.left = Math.max(4, Math.min(wr.width - w - 4, c.x - wr.left - w / 2)) + 'px';
  inp.style.top = (c.y - wr.top - inp.offsetHeight / 2) + 'px';
}
function saveOrigInput(){
  if (!origEd.inp || !piece) return;
  const v = piece.voices[origEd.vi], ev = v && v.events[origEd.ei];
  if (!ev) return;
  const ek = origEd.vi + ':' + rt(ev.t);
  const val = origEd.inp.value.trim();
  const ext = ensureExt(piece), cur = ext.origText[ek] || '';
  if (val === cur) return;
  origEd.busy = true;
  commit(() => {
    if (val) {
      ext.origText[ek] = val;
      if (normOrigMode() === 'modern') { st.origText = 'both'; save(); }
    } else {
      delete ext.origText[ek];
    }
  });
  origEd.busy = false;
  syncAdv();
}
function closeOrigEditor(){
  if (!origEd.inp) return;
  saveOrigInput();
  origEd.inp.remove(); origEd.inp = null; origEd.vi = -1; origEd.ei = -1;
}
function goOrigEditor(vi, ei){
  const v = piece.voices[vi]; if (!v || !v.events[ei]) return;
  origEd.vi = vi; origEd.ei = ei;
  ed.range = null; ed.picks = null; ed.sel = {vi, ei}; ed.ins = {vi, ei: ei + 1};
  showSel(true);
  const ek = vi + ':' + rt(v.events[ei].t);
  origEd.inp.value = ensureExt(piece).origText[ek] || '';
  placeOrigInput(); setTimeout(placeOrigInput, 50);
  origEd.inp.focus({preventScroll: true}); origEd.inp.select();
}
function openOrigEditor(vi, ei){
  if (!piece) return;
  closePops(); closeFloatingCards();
  if (vi === undefined || vi < 0) {
    const it = selEvents().filter(x => !x.e.rest);
    if (!it.length) { toast('Select a note first, then press Original text (or Shift+L).'); return; }
    vi = piece.voices.indexOf(it[0].v); ei = it[0].v.events.indexOf(it[0].e);
  }
  const v = piece.voices[vi]; if (!v) return;
  if (!origSylNote(v.events[ei])) {
    ei = origNextNote(v, ei - 1, 1);
    if (ei < 0) { toast('No note in this voice to attach original text to.'); return; }
  }
  if (normOrigMode() === 'modern') { st.origText = 'both'; save(); render(); syncAdv(); }
  if (!origEd.inp) {
    const inp = document.createElement('input');
    inp.type = 'text'; inp.className = 'orig-lyrin';
    inp.placeholder = 'Orig. text'; inp.setAttribute('aria-label', 'Original-orthography syllable');
    inp.autocomplete = 'off'; inp.spellcheck = false;
    inp.addEventListener('keydown', e => {
      e.stopPropagation();
      if (e.key === 'Escape' || e.key === 'Enter') { e.preventDefault(); closeOrigEditor(); return; }
      if (e.key === 'Tab' || (e.key === ' ' && !e.shiftKey)) {
        e.preventDefault();
        saveOrigInput();
        const dir = e.shiftKey ? -1 : 1;
        const nv = piece.voices[origEd.vi], nxt = origNextNote(nv, origEd.ei, dir);
        if (nxt >= 0) goOrigEditor(origEd.vi, nxt); else closeOrigEditor();
        return;
      }
      if (e.key === '-' && !e.ctrlKey && !e.metaKey && !e.altKey) {
        if (!inp.value.endsWith('-')) inp.value += '-';
        e.preventDefault();
        saveOrigInput();
        const nv = piece.voices[origEd.vi], nxt = origNextNote(nv, origEd.ei, 1);
        if (nxt >= 0) goOrigEditor(origEd.vi, nxt); else closeOrigEditor();
        return;
      }
      if (e.key === 'Backspace' && !inp.value) {
        e.preventDefault();
        saveOrigInput();
        const nv = piece.voices[origEd.vi], prv = origNextNote(nv, origEd.ei, -1);
        if (prv >= 0) goOrigEditor(origEd.vi, prv);
      }
    });
    inp.addEventListener('input', () => placeOrigInput());
    inp.addEventListener('blur', () => { if (!origEd.busy) setTimeout(() => { if (origEd.inp && document.activeElement !== origEd.inp) closeOrigEditor(); }, 40); });
    $('.viewwrap').appendChild(inp);
    origEd.inp = inp;
  }
  goOrigEditor(vi, ei);
}
if ($('#addOrigBtn')) $('#addOrigBtn').addEventListener('click', () => openOrigEditor());
pagesEl.addEventListener('click', e => {
  const ot = e.target.closest && e.target.closest('text.orig-lyr');
  if (!ot || !piece) return;
  e.preventDefault(); e.stopImmediatePropagation();
  const vi = +ot.dataset.origVi, ei = +ot.dataset.origEi;
  if (vi >= 0 && ei >= 0) openOrigEditor(vi, ei);
}, true);

/* ---- 2. Marginalia Popover Card & Critical Notes Drawer ---- */
const ANN_CATS = ['Editorial', 'Source', 'Performance', 'Text'];
function barNumAt(t){
  const bs = typeof barStarts === 'function' ? barStarts() : [0];
  let b = 1;
  for (let i = 0; i < bs.length; i++) if (bs[i] <= t + EPS) b = i + 1; else break;
  return b;
}
function anchorPosFor(vi, t, cx, cy){
  const wr = $('.viewwrap').getBoundingClientRect();
  if (cx !== undefined && cy !== undefined) return {x: cx - wr.left, y: cy - wr.top};
  const v = piece && piece.voices[vi];
  const k = v && v.syms ? v.syms.findIndex(q => q.src && Math.abs(q.t - t) < EPS) : -1;
  const el = k >= 0 ? pagesEl.querySelector('g.n' + vi + '-' + k) : null;
  if (el) {
    const r = el.getBoundingClientRect();
    return {x: r.left - wr.left + r.width / 2, y: r.top - wr.top};
  }
  return {x: wr.width / 2 - 150, y: 80};
}
function closeFloatingCards(){
  const mc = $('#margCard'), oc = $('#ossiaCard');
  if (mc) mc.hidden = true;
  if (oc) { stopOssiaPlay(); oc.hidden = true; }
}
function openMarginaliaAt(vi, t, cx, cy){
  if (!piece) return;
  closePops(); closeFloatingCards();
  const ext = ensureExt(piece);
  const existing = ext.ann.find(a => a.vi === vi && eq(a.t, t)) || null;
  const v = piece.voices[vi];
  const vName = (v && v.name) || ('Voice ' + (vi + 1));
  const bar = barNumAt(t);
  let cat = (existing && existing.cat) || 'Editorial';
  const card = $('#margCard');
  card.innerHTML =
    `<div class="fc-head"><div><div class="fc-title">Editorial Commentary</div><div class="fc-sub">${esc(vName)} · Bar ${bar}</div></div><button type="button" class="fc-x" aria-label="Close">×</button></div>` +
    `<div class="fc-cats" role="group" aria-label="Category">${ANN_CATS.map(c => `<button type="button" class="fc-chip" data-cat="${c}" aria-pressed="${String(c === cat)}">${c}</button>`).join('')}</div>` +
    `<textarea class="fc-ta" id="margTxt" rows="3" placeholder="Write editorial commentary, manuscript remark, or performance note…">${esc(existing ? existing.text : '')}</textarea>` +
    `<div class="fc-foot">` +
      `<button type="button" class="chbtn" id="margAll">All notes (${ext.ann.length})</button>` +
      `<span style="flex:1"></span>` +
      (existing ? `<button type="button" class="chbtn chdanger" id="margDel">Delete</button>` : '') +
      `<button type="button" class="chbtn chprimary" id="margSave">Save</button>` +
    `</div>`;
  const wr = $('.viewwrap').getBoundingClientRect();
  const pos = anchorPosFor(vi, t, cx, cy);
  card.hidden = false;
  card.style.left = Math.max(8, Math.min(wr.width - card.offsetWidth - 8, pos.x - 20)) + 'px';
  card.style.top = Math.max(8, pos.y + 16) + 'px';
  const ta = $('#margTxt');
  card.querySelector('.fc-x').addEventListener('click', () => { card.hidden = true; });
  card.querySelectorAll('.fc-chip').forEach(b => b.addEventListener('click', () => {
    cat = b.dataset.cat;
    card.querySelectorAll('.fc-chip').forEach(x => x.setAttribute('aria-pressed', String(x === b)));
  }));
  $('#margAll').addEventListener('click', () => { card.hidden = true; openCritDrawer(); });
  if ($('#margDel')) $('#margDel').addEventListener('click', () => {
    commit(() => { ext.ann = ext.ann.filter(a => a !== existing); });
    card.hidden = true; syncAdv(); toast('Commentary deleted.');
  });
  const doSave = () => {
    const txt = ta.value.trim();
    commit(() => {
      if (!txt) { if (existing) ext.ann = ext.ann.filter(a => a !== existing); }
      else if (existing) { existing.text = txt; existing.cat = cat; }
      else { ext.ann.push({id: 'a' + (Date.now() % 100000), vi, t: rt(t), cat, text: txt}); st.ann = 'on'; save(); }
    });
    card.hidden = true; syncAdv();
  };
  $('#margSave').addEventListener('click', doSave);
  ta.addEventListener('keydown', e => {
    e.stopPropagation();
    if ((e.metaKey || e.ctrlKey) && e.key === 'Enter') { e.preventDefault(); doSave(); }
    else if (e.key === 'Escape') { e.preventDefault(); card.hidden = true; }
  });
  ta.focus();
}
function renderCritDrawer(){
  const dr = $('#critDrawer'); if (!dr || !piece) return;
  const ext = ensureExt(piece);
  const items = ext.ann.slice().sort((a, b) => a.t - b.t || a.vi - b.vi);
  dr.innerHTML =
    `<div class="fc-head"><div><div class="fc-title">Critical Notes</div><div class="fc-sub">${items.length} ${items.length === 1 ? 'note' : 'notes'}</div></div><button type="button" class="fc-x" id="critClose" aria-label="Close">×</button></div>` +
    `<div class="crit-body">${items.length ? items.map((an, i) => {
      const v = piece.voices[an.vi];
      const vn = (v && v.name) || ('Voice ' + (an.vi + 1));
      return `<div class="crit-item" data-jump-vi="${an.vi}" data-jump-t="${an.t}"><div class="crit-meta"><span class="crit-num">${i + 1}</span><strong>${esc(vn)}</strong> · Bar ${barNumAt(an.t)} <span class="crit-cat">${esc(an.cat || 'Editorial')}</span></div><div class="crit-txt">${esc(an.text)}</div></div>`;
    }).join('') : '<div class="crit-empty">No editorial commentary yet.<br>Right-click any note or rest → <b>Add commentary…</b></div>'}</div>` +
    `<div class="fc-foot"><button type="button" class="chbtn chprimary" id="critAdd">+ Add note at selection</button></div>`;
  $('#critClose').addEventListener('click', () => { dr.hidden = true; });
  $('#critAdd').addEventListener('click', () => {
    const it = selEvents();
    if (!it.length) { toast('Select a note or rest on the score first.'); return; }
    openMarginaliaAt(piece.voices.indexOf(it[0].v), it[0].e.t);
  });
  dr.querySelectorAll('.crit-item').forEach(el => el.addEventListener('click', () => {
    const vi = +el.dataset.jumpVi, t = +el.dataset.jumpT;
    const v = piece.voices[vi];
    if (v) {
      const ei = v.events.findIndex(e => eq(e.t, t));
      if (ei >= 0) { ed.range = null; ed.picks = null; ed.sel = {vi, ei}; showSel(true); }
    }
    openMarginaliaAt(vi, t);
  }));
}
function openCritDrawer(){
  const dr = $('#critDrawer'); if (!dr || !piece) return;
  renderCritDrawer();
  dr.hidden = false;
}
if ($('#addAnnBtn')) $('#addAnnBtn').addEventListener('click', () => {
  closePops();
  if (!piece) return;
  const it = selEvents();
  if (!it.length) { toast('Select a note or rest first.'); return; }
  openMarginaliaAt(piece.voices.indexOf(it[0].v), it[0].e.t);
});

/* ---- 3. Variant Readings: Active Source Switcher + Visual Miniature Ossia Staff & Editor ---- */
function snapVoiceRange(v, t0, t1){
  return v.events.filter(e => e.t >= t0 - EPS && e.t < t1 - EPS).map(e => ({
    d: e.d, kd: e.kd || e.d, step: e.step, alt: e.alt ?? null, rest: !!e.rest, ed: !!e.ed, look: e.look || '', syl: e.syl ? e.syl.slice() : []
  }));
}
function applyEventsToVoice(v, t0, t1, newEvs){
  if (!v || !newEvs || !newEvs.length) return t1;
  const keepBefore = v.events.filter(e => e.t < t0 - EPS);
  const keepAfter = v.events.filter(e => e.t >= t1 - EPS);
  let curT = t0;
  const inserted = newEvs.map(e => {
    const ev = {
      d: e.d || 1, kd: e.kd || e.d || 1, step: e.step !== undefined ? e.step : 28,
      alt: e.alt ?? null, rest: !!e.rest, ed: !!e.ed, look: e.look || '', syl: e.syl ? e.syl.slice() : [], t: rt(curT)
    };
    curT = rt(curT + ev.d);
    return ev;
  });
  const newEndT = curT;
  const delta = rt(newEndT - t1);
  v.events = keepBefore.concat(inserted, keepAfter);
  retime(v);
  return newEndT;
}
function switchReading(targetVer){
  if (!piece) return;
  const ext = ensureExt(piece);
  const prevVer = ext.activeVer || '';
  if (prevVer === targetVer) return;
  commit(() => {
    for (const vr of ext.variants) {
      const v = piece.voices[vr.vi]; if (!v) continue;
      const curName = prevVer || 'Default';
      let curRd = vr.readings.find(r => r.ver.toUpperCase() === curName.toUpperCase()) || vr.readings.find(r => r.ver.toUpperCase() === 'DEFAULT');
      if (curRd) curRd.events = snapVoiceRange(v, vr.t, vr.endT);
      const wantName = targetVer || 'Default';
      const nextRd = vr.readings.find(r => r.ver.toUpperCase() === wantName.toUpperCase()) || vr.readings.find(r => r.ver.toUpperCase() === 'DEFAULT');
      if (nextRd && nextRd.events && nextRd.events.length) {
        vr.endT = applyEventsToVoice(v, vr.t, vr.endT, nextRd.events);
      }
    }
    ext.activeVer = targetVer;
  });
  syncAdv();
  toast(targetVer ? `Active reading: ${targetVer} (notation & playback updated)` : 'Active reading: Default');
}

const OSSIA_VALS = [['L', 4, 'Longa'], ['B', 2, 'Brevis'], ['S', 1, 'Semibrevis'], ['M', 0.5, 'Minima'], ['Sm', 0.25, 'Semiminima']];
function ossiaGlyphFor(ev){
  const d = ev.d || 1;
  const k = d >= 3.5 ? 'L' : d >= 1.5 ? 'B' : d >= 0.75 ? 'S' : d >= 0.375 ? 'M' : 'Sm';
  return ev.rest ? 'r' + k : k;
}
function renderOssiaSvg(events, clefKey, selIdx){
  const ck = CLEFS[clefKey] ? clefKey : 'c3';
  const bot = CLEFS[ck].bottom;
  const evs = events || [];
  let x = 4.6;
  const xs = evs.map(ev => { const cx = x; x += ev.rest ? 2.4 : (ev.alt !== null && ev.alt !== undefined ? 3.2 : 2.6); return cx; });
  const W = Math.max(18, x + 2.2), top = 2.6, H = 9.4;
  let s = '';
  for (let i = 0; i < 5; i++) s += hl(0.4, W - 0.4, top + i, 'staff', 0.11);
  s += clefSvg(ck, 0.8, top);
  evs.forEach((ev, idx) => {
    const X = xs[idx], isSel = idx === selIdx;
    const gKey = ossiaGlyphFor(ev);
    const pos = ev.rest ? 4 : Math.max(-4, Math.min(12, (ev.step ?? bot + 4) - bot));
    const ny = top + 4 - pos * 0.5;
    let no = '';
    if (isSel) no += `<rect class="ossia-selbg" x="${f(X - 0.65)}" y="${f(top - 1.1)}" width="2.2" height="6.2" rx="0.3"/>`;
    if (!ev.rest) {
      for (let lp = -2; lp >= pos; lp -= 2) no += hl(X - 0.35, X + 1.15, top + 4 - lp * 0.5, 'ledger', 0.12);
      for (let lp = 10; lp <= pos; lp += 2) no += hl(X - 0.35, X + 1.15, top + 4 - lp * 0.5, 'ledger', 0.12);
      if (ev.alt === -1 || ev.alt === 1 || ev.alt === 0) {
        const ak = ev.alt === -1 ? 'fl' : ev.alt === 1 ? 'sh' : 'na';
        no += `<g transform="translate(${f(X - 0.9)} ${f(ny)}) scale(0.75)">${use(ak, 0, 0)}</g>`;
      }
      no += use(gKey, X, ny);
    } else {
      no += use(gKey, X, top + 2);
    }
    s += `<g class="ossia-n${isSel ? ' sel' : ''}" data-oi="${idx}" style="cursor:pointer"><rect x="${f(X - 0.7)}" y="${f(top - 1.2)}" width="2.3" height="6.4" fill="transparent"/>${no}</g>`;
  });
  return `<svg class="ossia-svg" viewBox="0 0 ${f(W)} ${f(H)}" aria-label="Variant ossia staff">${s}</svg>`;
}
let ossiaTimers = [];
function stopOssiaPlay(){ ossiaTimers.forEach(clearTimeout); ossiaTimers = []; }
function playOssiaEvents(events){
  stopOssiaPlay();
  if (!events || !events.length) return;
  const beatMs = Math.max(220, Math.round(60000 / Math.max(20, st.tempo || 60)));
  let acc = 0;
  for (const ev of events) {
    const delay = acc;
    if (!ev.rest && ev.step !== undefined) {
      ossiaTimers.push(setTimeout(() => hear(ev.step, ev.alt || 0), delay));
    }
    acc += Math.max(140, Math.round((ev.d || 1) * beatMs));
  }
}
function openOssiaCard(vr, cx, cy, initialTab){
  if (!piece || !vr) return;
  closePops(); closeFloatingCards();
  const ext = ensureExt(piece);
  const v = piece.voices[vr.vi];
  const clefKey = v ? clefAt(v, vr.t) : 'c3';
  const vName = (v && v.name) || ('Voice ' + (vr.vi + 1));
  const alts = () => vr.readings.filter(r => r.ver && r.ver.toUpperCase() !== 'DEFAULT');
  let curRd = (initialTab && vr.readings.find(r => r.ver === initialTab)) || alts()[0] || vr.readings[0];
  let selIdx = curRd && curRd.events && curRd.events.length ? 0 : -1;
  const card = $('#ossiaCard');

  const drawCard = () => {
    const altList = alts();
    if (!curRd || !vr.readings.includes(curRd)) curRd = altList[0] || vr.readings[0];
    if (!curRd.events) curRd.events = snapVoiceRange(v, vr.t, vr.endT);
    if (selIdx >= curRd.events.length) selIdx = curRd.events.length - 1;
    const selEv = selIdx >= 0 ? curRd.events[selIdx] : null;
    const curValKey = selEv ? ossiaGlyphFor(selEv).replace(/^r/, '') : 'S';
    card.innerHTML =
      `<div class="fc-head"><div><div class="fc-title">Variant Reading (Ossia)</div><div class="fc-sub">${esc(vName)} · Bar ${barNumAt(vr.t)}</div></div><button type="button" class="fc-x" aria-label="Close">×</button></div>` +
      `<div class="ossia-tabs">` +
        altList.map(r => `<button type="button" class="fc-chip" data-tab="${esc(r.ver)}" aria-pressed="${String(r === curRd)}">${esc(r.ver)}</button>`).join('') +
        `<button type="button" class="fc-chip" id="ossiaAddSrc" title="Add another manuscript source reading">+ Source</button>` +
      `</div>` +
      `<div class="ossia-stage">${renderOssiaSvg(curRd.events, clefKey, selIdx)}</div>` +
      `<div class="ossia-ctrls">` +
        `<button type="button" class="chbtn" id="osPlay" title="Play this variant reading">▶ Play</button>` +
        `<span class="chsep"></span>` +
        `<button type="button" class="chbtn" id="osUp" title="Pitch up"${!selEv || selEv.rest ? ' disabled' : ''}>↑</button>` +
        `<button type="button" class="chbtn" id="osDn" title="Pitch down"${!selEv || selEv.rest ? ' disabled' : ''}>↓</button>` +
        OSSIA_VALS.map(([k, , nm]) => `<button type="button" class="chbtn" data-ov="${k}" aria-pressed="${String(curValKey === k)}" title="${nm}"${!selEv ? ' disabled' : ''}>${k}</button>`).join('') +
        `<button type="button" class="chbtn" id="osFlat" aria-pressed="${String(!!selEv && !selEv.rest && selEv.alt === -1)}" title="Flat"${!selEv || selEv.rest ? ' disabled' : ''}>♭</button>` +
        `<button type="button" class="chbtn" id="osSharp" aria-pressed="${String(!!selEv && !selEv.rest && selEv.alt === 1)}" title="Sharp"${!selEv || selEv.rest ? ' disabled' : ''}>♯</button>` +
        `<button type="button" class="chbtn" id="osRest" aria-pressed="${String(!!selEv && selEv.rest)}" title="Toggle rest"${!selEv ? ' disabled' : ''}>Rest</button>` +
        `<button type="button" class="chbtn" id="osAdd" title="Add note to ossia">+</button>` +
        `<button type="button" class="chbtn chdanger" id="osDelN" title="Remove selected ossia note"${!selEv || curRd.events.length <= 1 ? ' disabled' : ''}>⌫</button>` +
      `</div>` +
      `<div class="fc-foot">` +
        `<button type="button" class="chbtn" id="osMakeMain" title="Swap this variant into the main score">Make main</button>` +
        `<button type="button" class="chbtn" id="osUseSel" title="Copy currently selected score notes into this variant">Use selection</button>` +
        `<span style="flex:1"></span>` +
        `<button type="button" class="chbtn chdanger" id="osDelVar">Delete</button>` +
        `<button type="button" class="chbtn chprimary" id="osDone">Done</button>` +
      `</div>`;

    card.querySelector('.fc-x').addEventListener('click', closeFloatingCards);
    $('#osDone').addEventListener('click', () => { commit(() => {}); closeFloatingCards(); syncAdv(); });
    card.querySelectorAll('.ossia-n').forEach(g => g.addEventListener('click', () => {
      selIdx = +g.dataset.oi;
      const ev = curRd.events[selIdx];
      if (ev && !ev.rest) hear(ev.step, ev.alt || 0);
      drawCard();
    }));
    card.querySelectorAll('[data-tab]').forEach(b => b.addEventListener('click', () => {
      const f = vr.readings.find(r => r.ver === b.dataset.tab);
      if (f) { curRd = f; selIdx = 0; drawCard(); }
    }));
    $('#ossiaAddSrc').addEventListener('click', () => {
      const name = prompt('Source / manuscript siglum (e.g. Tr87, ModB, Ox213):', 'Source ' + (altList.length + 2));
      if (!name || !name.trim()) return;
      const nr = {ver: name.trim(), summary: '', events: curRd.events.map(e => Object.assign({}, e))};
      commit(() => { vr.readings.push(nr); });
      curRd = nr; selIdx = 0; syncAdv(); drawCard();
    });
    $('#osPlay').addEventListener('click', () => playOssiaEvents(curRd.events));
    const mutateOs = fn => { fn(); curRd.summary = curRd.events.map(e => e.rest ? 'rest' : 'CDEFGAB'[((e.step % 7) + 7) % 7]).join(' '); drawCard(); };
    $('#osUp').addEventListener('click', () => { if (!selEv || selEv.rest) return; mutateOs(() => { selEv.step = clampStep(selEv.step + 1); }); hear(selEv.step, selEv.alt || 0); });
    $('#osDn').addEventListener('click', () => { if (!selEv || selEv.rest) return; mutateOs(() => { selEv.step = clampStep(selEv.step - 1); }); hear(selEv.step, selEv.alt || 0); });
    card.querySelectorAll('[data-ov]').forEach(b => b.addEventListener('click', () => {
      if (!selEv) return;
      const entry = OSSIA_VALS.find(x => x[0] === b.dataset.ov);
      if (entry) mutateOs(() => { selEv.d = entry[1]; selEv.kd = entry[1]; });
    }));
    $('#osFlat').addEventListener('click', () => { if (!selEv || selEv.rest) return; mutateOs(() => { selEv.alt = selEv.alt === -1 ? null : -1; }); hear(selEv.step, selEv.alt || 0); });
    $('#osSharp').addEventListener('click', () => { if (!selEv || selEv.rest) return; mutateOs(() => { selEv.alt = selEv.alt === 1 ? null : 1; }); hear(selEv.step, selEv.alt || 0); });
    $('#osRest').addEventListener('click', () => { if (!selEv) return; mutateOs(() => { selEv.rest = !selEv.rest; }); });
    $('#osAdd').addEventListener('click', () => {
      const ref = selEv || {step: CLEFS[clefKey].bottom + 4, d: 1, alt: null};
      mutateOs(() => { curRd.events.splice(selIdx + 1, 0, {d: ref.d || 1, kd: ref.d || 1, step: ref.step ?? 28, alt: null, rest: false, ed: false, look: ''}); selIdx++; });
      hear(curRd.events[selIdx].step, 0);
    });
    $('#osDelN').addEventListener('click', () => { if (curRd.events.length <= 1) return; mutateOs(() => { curRd.events.splice(selIdx, 1); selIdx = Math.max(0, selIdx - 1); }); });
    $('#osUseSel').addEventListener('click', () => {
      const it = selEvents();
      if (!it.length) { toast('Select a passage on the main score first.'); return; }
      mutateOs(() => { curRd.events = it.map(({e}) => ({d: e.d, kd: e.kd || e.d, step: e.step, alt: e.alt ?? null, rest: !!e.rest, ed: !!e.ed, look: e.look || ''})); selIdx = 0; });
      toast('Copied selected notes into variant.');
    });
    $('#osMakeMain').addEventListener('click', () => {
      if (!v || !curRd.events.length) return;
      commit(() => {
        const prevMain = snapVoiceRange(v, vr.t, vr.endT);
        let defRd = vr.readings.find(r => r.ver.toUpperCase() === 'DEFAULT');
        if (!defRd) { defRd = {ver: 'Default', summary: 'Main text', events: prevMain}; vr.readings.unshift(defRd); }
        const swappedEvents = curRd.events.map(e => Object.assign({}, e));
        curRd.events = prevMain;
        defRd.events = swappedEvents;
        vr.endT = applyEventsToVoice(v, vr.t, vr.endT, swappedEvents);
      });
      closeFloatingCards(); syncAdv();
      toast(`Swapped ${curRd.ver} into the main score.`);
    });
    $('#osDelVar').addEventListener('click', () => {
      commit(() => { ext.variants = ext.variants.filter(x => x !== vr); });
      closeFloatingCards(); syncAdv(); toast('Variant reading removed.');
    });
  };

  drawCard();
  const wr = $('.viewwrap').getBoundingClientRect();
  const pos = anchorPosFor(vr.vi, vr.t, cx, cy);
  card.hidden = false;
  card.style.left = Math.max(8, Math.min(wr.width - card.offsetWidth - 8, pos.x - 40)) + 'px';
  card.style.top = Math.max(8, pos.y + 16) + 'px';
}
function openNewVariantEditor(cx, cy){
  if (!piece) return;
  const it = selEvents();
  if (!it.length) { toast('Select a note or passage (Shift-click) first.'); return; }
  const v = it[0].v, vi = piece.voices.indexOf(v);
  const t0 = rt(it[0].e.t), last = it[it.length - 1].e, t1 = rt(last.t + last.d);
  const ext = ensureExt(piece);
  const existing = ext.variants.find(vr => vr.vi === vi && vr.endT > t0 + EPS && vr.t < t1 - EPS);
  if (existing) { openOssiaCard(existing, cx, cy); return; }
  const srcEvs = snapVoiceRange(v, t0, t1);
  const vr = {
    id: 'v' + (Date.now() % 100000), vi, t: t0, endT: t1,
    readings: [
      {ver: 'Default', summary: 'Main text', events: srcEvs.map(e => Object.assign({}, e))},
      {ver: 'Source B', summary: '', events: srcEvs.map(e => Object.assign({}, e))}
    ]
  };
  commit(() => { ext.variants.push(vr); st.ossia = 'on'; save(); });
  syncAdv();
  openOssiaCard(vr, cx, cy, 'Source B');
}
if ($('#addVarBtn')) $('#addVarBtn').addEventListener('click', () => { closePops(); openNewVariantEditor(); });

/* Shift+L shortcut in mensural mode opens inline Original Text editor on selected note */
document.addEventListener('keydown', e => {
  if (!piece) return;
  if (e.target && e.target.closest && e.target.closest('input, textarea, select')) return;
  if ((e.key === 'L' || e.key === 'l') && e.shiftKey && !e.ctrlKey && !e.metaKey && !e.altKey) {
    const it = selEvents().filter(x => !x.e.rest);
    if (it.length) { e.preventDefault(); e.stopImmediatePropagation(); openOrigEditor(piece.voices.indexOf(it[0].v), it[0].v.events.indexOf(it[0].e)); }
  }
}, true);
function focusScoreSurface(){
  if (document.activeElement && document.activeElement !== document.body && document.activeElement.blur) document.activeElement.blur();
  try { window.focus(); } catch (err) {}
}
/* ---------------- Plainchant editing (2026-11-25): the ordinary editor, with a few things of chant's own ----------------
   A chant passage's notes are the voice's events with ch set; this part only keeps the passage in step with the other voices,
   inserts a passage (Add > Plainchant), sets chant clefs, the chant marks and the division marks, pastes mensural music as
   chant, and keeps the GABC text panel. */
/* the chant passage (event indices a..b) that event ei of voice v belongs to */
function chantRunAt(v, ei){
  if (!v || !v.events[ei] || !v.events[ei].ch) return null;
  let a = ei, b = ei;
  while (a > 0 && v.events[a - 1].ch) a--;
  while (b + 1 < v.events.length && v.events[b + 1].ch) b++;
  return {a, b};
}
/* the passage where the selection or the caret is: {v, vi, a, b} */
function chantHere(){
  if (!piece) return null;
  const at = ed.sel || ed.ins; if (!at) return null;
  const v = piece.voices[at.vi]; if (!v) return null;
  let r = ed.sel ? chantRunAt(v, ed.sel.ei) : null;
  if (!r && ed.ins) r = chantRunAt(v, ed.ins.ei) || chantRunAt(v, ed.ins.ei - 1);
  return r ? Object.assign({v, vi: at.vi}, r) : null;
}
/* time moved from T on by D in everything that is not a voice's events (barlines, sections, the extras) */
function shiftTimeAfter(P, T, D){
  if (Math.abs(D) < EPS) return;
  const mv = x => { if (x && typeof x.t === 'number' && x.t >= T - EPS) x.t = rt(Math.max(T, x.t + D)); };
  P.bars.forEach(mv); P.sections.forEach(mv); (P.barNums || []).forEach(mv);
  const X = ensureExt(P);
  for (const k of ['custos', 'lacunae', 'ann', 'variants', 'pass']) (X[k] || []).forEach(x => { mv(x); if (x && typeof x.endT === 'number' && x.endT >= T - EPS) x.endT = rt(Math.max(T, x.endT + D)); });
  for (const k of ['rests', 'origText', 'ligKind']) {
    const o = X[k] || {}, nu = {};
    for (const [key, val] of Object.entries(o)) { const m = key.match(/^(\d+):(.+)$/); if (m && +m[2] >= T - EPS) nu[m[1] + ':' + rt(Math.max(T, +m[2] + D))] = val; else nu[key] = val; }
    X[k] = nu;
  }
}
/* Before an edit: where every chant passage ends and what follows it. After it: a passage that grew or shrank (a note
   written, deleted, held longer) moves the other voices on with it, by lengthening or shortening their rest there. */
function chantAlignStart(){
  if (!piece) return null;
  const out = [];
  piece.voices.forEach(v => v.events.forEach((e, i) => {
    if (!e.ch || (v.events[i + 1] && v.events[i + 1].ch)) return;
    out.push({v, nx: v.events[i + 1] || null, T: rt(e.t + e.d)});
  }));
  return out.length ? out : null;
}
function chantAlignEnd(snap){
  if (!snap) return;
  const done = [];
  for (const q of snap.sort((x, y) => y.T - x.T)) {
    const v = q.v; if (!piece.voices.includes(v)) continue;
    retime(v);
    let T1;
    if (q.nx) { if (!v.events.includes(q.nx)) continue; T1 = q.nx.t; }
    else T1 = v.end;
    const D = rt(T1 - q.T);
    if (Math.abs(D) < EPS || done.some(x => x.v === v && eq(x.T, q.T))) continue;
    done.push(q);
    let moved = false;
    for (const w of piece.voices) {
      if (w === v) continue;
      retime(w);
      if (w.end < q.T - EPS) continue;                       /* this voice has stopped before the passage ends */
      let j = w.events.findIndex(e => e.t < q.T - EPS && e.t + e.d > q.T - EPS - 1e-9);
      if (j < 0) j = w.events.findIndex(e => eq(e.t + e.d, q.T));
      if (D > 0) {
        if (j >= 0 && w.events[j].rest && eq(w.events[j].t + w.events[j].d, q.T)) w.events[j].d = rt(w.events[j].d + D);
        else {
          let k = w.events.findIndex(e => e.t >= q.T - EPS); if (k < 0) k = w.events.length;
          w.events.splice(k, 0, {d: D, rest: true, alt: null, ed: false, syl: [], t: q.T});
          for (const arr of [w.mets, w.keys, w.clefs]) for (const m of arr) if (m.ei >= k) m.ei++;
        }
      } else {
        let need = -D;
        while (need > EPS && j >= 0 && w.events[j] && w.events[j].rest) {
          const r = w.events[j];
          if (r.d > need + EPS) { r.d = rt(r.d - need); need = 0; }
          else { need = rt(need - r.d); w.events.splice(j, 1); for (const arr of [w.mets, w.keys, w.clefs]) for (const m of arr) if (m.ei > j) m.ei--; j--; }
        }
      }
      retime(w); moved = true;
    }
    if (moved) shiftTimeAfter(piece, q.T, D);
  }
}
/* marks after an event put in at k move on with the music; a voice's first clef and key signature stay at its start */
function chantMarksShift(v, k, n){
  for (const m of v.mets) if (m.ei >= k) m.ei += n;
  for (const arr of [v.keys, v.clefs]) for (const m of arr) if (m.ei > k || (m.ei === k && k > 0)) m.ei += n;
}
/* the length a chant note is written with: one semibreve, or held (the mora) half as long again */
const CH_UNIT = 1;
/* Add > Plainchant: a chant passage of one note at the selected note or the caret, in that voice (or the top one); the
   other voices rest meanwhile. Note input goes on after it, so the next notes are typed straight in. */
function addChantPassage(){
  if (!piece) return;
  closePops();
  if (chantHere()) { toast('This is plainchant already: type the notes, L joins them into a neume, click the clef to change it.'); return; }
  const at = ed.sel || ed.ins, vi = at && piece.voices[at.vi] ? at.vi : visibleVoices()[0] ? visibleVoices()[0].idx : 0, v = piece.voices[vi];
  if (!writable(v)) { refuse(); return; }
  let T;
  if (ed.sel) { const q = selSym(); T = q ? q.t : 0; }
  else if (ed.ins) T = ed.ins.ei < v.events.length ? v.events[ed.ins.ei].t : v.end;
  else T = 0;
  T = rt(T);
  /* a pitch in the voice's own range: the note nearest before, else the middle of its notes, else its clef's middle */
  const near = [...v.events].reverse().find(e => !e.rest && e.t < T - EPS) || v.events.find(e => !e.rest);
  const step = near ? near.step : CLEFS[v.clef || 'c4'].bottom + 4;
  let k0 = 0;
  commit(() => {
    for (const w of piece.voices) {
      retime(w);
      /* a note that runs across the place is cut there, tied */
      let k = w.events.findIndex(e => e.t >= T - EPS);
      const cutAt = w.events.findIndex(e => e.t < T - EPS && e.t + e.d > T + EPS);
      if (cutAt >= 0) {
        /* a note held across the place is cut in two there (the chant comes between) */
        const a = w.events[cutAt], b = Object.assign({}, a, {d: rt(a.t + a.d - T), t: T, syl: [], ferm: false});
        a.d = rt(T - a.t); delete a.div; a.tieStart = a.tieMid = false; b.tieEnd = b.tieMid = false; delete b.chClef;
        w.events.splice(cutAt + 1, 0, b);
        for (const arr of [w.mets, w.keys, w.clefs]) for (const m of arr) if (m.ei > cutAt) m.ei++;
        k = cutAt + 1;
      }
      if (k < 0) k = w.events.length;
      const add = w === v ? {d: CH_UNIT, rest: false, step, alt: null, ed: false, syl: [], ch: true, t: T} : {d: CH_UNIT, rest: true, alt: null, ed: false, syl: [], t: T};
      if (w === v) k0 = k;
      w.events.splice(k, 0, add);
      chantMarksShift(w, k, 1);
      retime(w);
    }
    shiftTimeAfter(piece, T, CH_UNIT);
  }, true);   /* true: the other voices are moved here already */
  if (!ed.on) setEdit(true);
  ed.sel = {vi, ei: k0}; ed.range = null; ed.picks = null; ed.ins = {vi, ei: k0 + 1, off: 0, pad: 0};
  showSel(); syncEdit();
  toast('Plainchant: type the notes (letters, keyboard or MIDI) and the syllables as usual; L joins notes into a neume, a click on the clef changes it.');
}
/* the chant clef menu: C on lines 4 to 1, F on 3 and 4, with or without a B flat; Automatic picks one that fits */
const CH_CLEF_MENU = ['', 'c4', 'c3', 'c2', 'c1', 'f3', 'f4', 'cb4', 'cb3', 'cb2', 'f3b'];
var chClefAt = null;
function chClefIcon(k){
  let lines = '';
  for (let i = 0; i < 4; i++) lines += `<line x1="-0.3" x2="3.3" y1="${i}" y2="${i}" stroke="currentColor" stroke-opacity=".5" stroke-width="0.1"/>`;
  const c = parseChClef(k.replace(/^f(\d)b$/, 'fb$1'));
  if (!c) return `<svg viewBox="-0.3 -1.2 3.6 5.4" aria-hidden="true">${lines}<text x="1.5" y="2.1" text-anchor="middle" font-size="2.2" font-style="italic" fill="currentColor" font-family="IM Fell English,Georgia,serif">A</text></svg>`;
  return `<svg viewBox="-0.3 -1.2 3.6 5.4" aria-hidden="true">${lines}${chantClefSvg(c, 0.4, 0)}</svg>`;
}
function openChantClef(vi, ei, e){
  const v = piece.voices[vi], ev = v && v.events[ei]; if (!ev) return;
  const m = $('#chClefMenu');
  const cur = ev.chClef || '';
  m.innerHTML = '<li class="hd" role="presentation">Chant clef</li>' + CH_CLEF_MENU.map(k => {
    const val = k.replace(/^f(\d)b$/, 'fb$1'), c = parseChClef(val);
    const label = !k ? 'Automatic (the clef that fits)' : (c.type === 'c' ? 'C' : 'F') + ' clef, line ' + c.line + (c.flat ? ', with B♭' : '');
    return `<li role="menuitemradio" data-chc="${val}" aria-checked="${val === cur}" aria-selected="${val === cur}" title="${esc(label)}">${chClefIcon(k)}<span>${esc(label)}</span></li>`;
  }).join('') + '<li class="hd" role="presentation">Chant lines on the page</li>' + [['left', 'Left'], ['center', 'Center'], ['right', 'Right']].map(a => `<li role="menuitemradio" data-cha="${a[0]}" aria-checked="${(st.chAlign || 'left') === a[0]}"><span>${a[1]}</span></li>`).join('');
  chClefAt = {vi, ei};
  const wr = $('.viewwrap').getBoundingClientRect();
  m.hidden = false;
  m.style.left = Math.max(4, Math.min(wr.width - m.offsetWidth - 4, e.clientX - wr.left)) + 'px';
  m.style.top = (e.clientY - wr.top + 10) + 'px';
  m.focus({preventScroll: true});
}
function pickChantClef(val){
  const m = $('#chClefMenu'); m.hidden = true;
  const at = chClefAt; chClefAt = null; if (!at || !piece) return;
  const v = piece.voices[at.vi]; if (!v || !writable(v)) { refuse(); return; }
  /* a change the clef menu takes away (Automatic on a change in the middle) leaves the clef before it in force */
  commit(() => { const ev = v.events[at.ei]; if (!ev) return; if (val) ev.chClef = val; else delete ev.chClef; });
}
/* the division mark after a note (any notation); '' takes it away */
function setDiv(v, ei, div){
  if (!v || !v.events[ei] || !writable(v)) return;
  commit(() => { const e = v.events[ei]; if (div && DIV_MARKS.includes(div)) e.div = div; else delete e.div; });
}
/* the division mark keys in note input or on a selected note: , ; : (and : again for ::); the same key again takes it away */
function divKey(key){
  const s = targetSym(), v = curVoice();
  if (!s || !v || !s.src || !s.src.length) return false;
  const ei = s.src[s.src.length - 1], cur = v.events[ei] && v.events[ei].div || '';
  let nu = key;
  if (key === ':' && cur === ':') nu = '::';
  else if (cur === key || (key === ':' && cur === '::')) nu = '';
  setDiv(v, ei, nu);
  toast(nu ? DIV_NAMES[nu] + ' after the note.' : 'Division mark taken away.');
  return true;
}
/* the chant marks of a note: D inclinatum (diamond), _ horizontal episema, ' vertical episema, v virga */
const NEU_MARKS = [['D', 'Inclinatum (diamond)', '◆'], ['_', 'Horizontal episema', '—'], ["'", 'Vertical episema', '|'], ['v', 'Virga', '⌐']];
function toggleNeu(v, s, mark){
  if (!writable(v)) return;
  const on = s.src.some(i => (v.events[i].neu || '').includes(mark));
  commit(() => { for (const i of s.src) { const e = v.events[i]; if (!e || e.rest) continue; const n = (e.neu || '').split(mark).join(''); e.neu = on ? n : n + mark; if (!e.neu) delete e.neu; } });
}
/* the mora (the dot): a chant note held half as long again */
function toggleMora(v, s){
  if (!writable(v)) return;
  commit(() => { for (const i of s.src) { const e = v.events[i]; if (!e || e.rest) continue; e.d = e.d > CH_UNIT + EPS ? CH_UNIT : rt(CH_UNIT * 1.5); } });
}
/* mensural music pasted into chant (Samuel 2026-11-25): the values go, the pitches and the text stay; the notes of one
   syllable make one neume (a repeated pitch starts a new one); a rest between notes becomes a quarter bar */
function clipToChant(list, ligBase){
  const out = []; let lig = ligBase, cur = 0, last = null, restGap = false, seen = false;
  for (const e of list) {
    if (e.rest || e.step === null || e.step === undefined) { if (seen) restGap = true; continue; }
    if (e.tieEnd || e.tieMid) continue;
    const sy = e.syl && e.syl[0] && !/^[._]$/.test(e.syl[0]) ? String(e.syl[0]) : '';
    if (restGap && out.length) { out[out.length - 1].div = out[out.length - 1].div || ','; cur = 0; last = null; }
    restGap = false;
    if (sy || last === null || (last !== null && last === e.step) || cur === 0) { if (sy || cur === 0 || last === e.step) cur = ++lig; }
    const n = {d: CH_UNIT, rest: false, step: e.step, alt: e.alt === undefined ? null : e.alt, ed: false, syl: sy ? [sy] : [], ch: true, lig: cur};
    out.push(n); last = e.step; seen = true;
  }
  /* a neume of one note is no ligature */
  const cnt = {}; out.forEach(n => { cnt[n.lig] = (cnt[n.lig] || 0) + 1; });
  out.forEach(n => { if (cnt[n.lig] < 2) delete n.lig; });
  return out;
}
function chantPaste(){
  const here = chantHere(); if (!here) return false;
  let clip = ed.clip;
  try { const c = JSON.parse(localStorage.getItem(CLIP_KEY) || 'null'); if (c && c.voices) clip = c; } catch (e) {}
  if (!clip || !clip.voices || !clip.voices.length) return false;
  const v = here.v; if (!writable(v)) { refuse(); return true; }
  const evs = clipToChant(clip.voices[0], Math.max(0, ...v.events.map(e => e.lig || 0)) + 1);
  if (!evs.length) { toast('The copied passage has no notes.'); return true; }
  let k = ed.sel ? ed.sel.ei + 1 : ed.ins ? ed.ins.ei : here.b + 1;
  commit(() => { v.events.splice(k, 0, ...evs); shiftMarks(v, k, evs.length); });
  ed.sel = null; ed.range = null; ed.picks = null; ed.ins = {vi: here.vi, ei: k + evs.length, off: 0, pad: 0};
  showSel(); syncEdit();
  toast('Pasted ' + evs.length + ' note' + (evs.length > 1 ? 's' : '') + ' as chant (values dropped, text kept).');
  return true;
}
/* The GABC text of the chant passage under the selection or caret, to read or change (Add > GABC text). It stands
   above the playback row, and above the keyboard when that is open. */
var gabcRun = null;
function gabcOf(v, a, b){
  const evs = v.events.slice(a, b + 1);
  const s0 = (v.syms || []).find(q => q.src && q.src.includes(a));
  const first = (evs[0] && evs[0].chClef && parseChClef(evs[0].chClef)) || (s0 && s0.chCl) || autoChantClef(evs.filter(e => !e.rest).map(e => e.step));
  return serializeGabcChant(eventsToGabc(evs, first));
}
function gabcPanel(on){
  const bar = $('#chantBar'); if (!bar) return;
  if (!on) { bar.hidden = true; gabcRun = null; return; }
  const here = chantHere();
  if (!here) { toast('Select a note of a plainchant passage first (Add > Plainchant makes one).'); bar.hidden = true; gabcRun = null; return; }
  gabcRun = {vi: here.vi, a: here.a, b: here.b};
  $('#chRaw').value = gabcOf(here.v, here.a, here.b);
  bar.hidden = false;
  $('#chRaw').focus();
}
/* the panel follows the passage being edited */
function gabcSync(){
  if (typeof document === "undefined") return;
  const bar = $('#chantBar'); if (!bar || bar.hidden || document.activeElement === $('#chRaw')) return;
  const here = chantHere(); if (!here) return;
  gabcRun = {vi: here.vi, a: here.a, b: here.b};
  $('#chRaw').value = gabcOf(here.v, here.a, here.b);
}
function gabcApply(){
  if (!gabcRun || !piece) return;
  const v = piece.voices[gabcRun.vi]; if (!v || !writable(v)) return;
  const txt = $('#chRaw').value.trim();
  if (txt === gabcOf(v, gabcRun.a, gabcRun.b)) return;
  const parsed = parseGabcChant(txt);
  const evs = gabcToEvents(parsed, Math.max(0, ...v.events.map(e => e.lig || 0)) + 1);
  if (!evs.length) { toast('No GABC notes in that text: nothing changed.'); return; }
  const {a, b} = gabcRun;
  commit(() => {
    const old = v.events.slice(a, b + 1);
    v.events.splice(a, b - a + 1, ...evs);
    const by = evs.length - old.length;
    for (const arr of [v.mets, v.keys, v.clefs]) for (const m of arr) if (m.ei > b) m.ei += by;
  });
  gabcRun = {vi: gabcRun.vi, a, b: a + evs.length - 1};
}
if ($('#chRaw')) {
  $('#chRaw').addEventListener('keydown', e => {
    e.stopPropagation();
    if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); gabcApply(); }
    else if (e.key === 'Escape') { e.preventDefault(); gabcPanel(false); }
  });
  $('#chRaw').addEventListener('change', gabcApply);
  $('#chDone').addEventListener('click', () => { gabcApply(); gabcPanel(false); });
}
$('#addChantBtn').addEventListener('click', addChantPassage);
$('#gabcTextBtn').addEventListener('click', () => { closePops(); gabcPanel($('#chantBar').hidden); });
document.querySelectorAll('#addDivRow [data-div]').forEach(b => b.addEventListener('click', () => {
  closePops();
  const s = targetSym(), v = curVoice();
  if (!s || !v || !s.src || !s.src.length) { toast('Select a note first: the division mark goes after it.'); return; }
  const ei = s.src[s.src.length - 1], cur = v.events[ei].div || '';
  setDiv(v, ei, cur === b.dataset.div ? '' : b.dataset.div);
}));
{
  const m = $('#chClefMenu');
  m.tabIndex = -1;
  m.addEventListener('click', e => { const al = e.target.closest('li[data-cha]'); if (al) { m.hidden = true; chClefAt = null; st.chAlign = al.dataset.cha; save(); syncUI(); render(); return; } const li = e.target.closest('li[data-chc]'); if (li) pickChantClef(li.dataset.chc); });
  m.addEventListener('keydown', e => {
    e.stopPropagation();
    const items = [...m.querySelectorAll('li[data-chc]')];
    let i = items.findIndex(li => li.classList.contains('active'));
    if (e.key === 'ArrowDown' || e.key === 'ArrowUp') { e.preventDefault(); i = (i + (e.key === 'ArrowDown' ? 1 : items.length - 1)) % items.length; items.forEach((li, k) => li.classList.toggle('active', k === i)); }
    else if ((e.key === 'Enter' || e.key === ' ') && i >= 0) { e.preventDefault(); pickChantClef(items[i].dataset.chc); }
    else if (e.key === 'Escape' || e.key === 'Tab') m.hidden = true;
  });
  document.addEventListener('pointerdown', e => { if (!m.hidden && !e.target.closest('#chClefMenu') && !e.target.closest('.clefhit')) m.hidden = true; });
}
/* , ; : in note input or on a selected note */
document.addEventListener('keydown', e => {
  if (!piece || e.ctrlKey || e.metaKey || e.altKey) return;
  const t = e.target; if (t && (t.closest && t.closest('input, textarea, select') || t.isContentEditable)) return;
  if (document.documentElement.classList.contains('kbd-on') && (e.code === 'Semicolon' || e.code === 'Quote')) return;   /* the computer keyboard plays the piano there */
  if (e.key !== ',' && e.key !== ';' && e.key !== ':') return;
  if (!(ed.on || ed.sel)) return;
  if (divKey(e.key)) { e.preventDefault(); e.stopImmediatePropagation(); }
});


document.addEventListener('click', e => {
  const ab = e.target.closest && e.target.closest('.ann-badge');
  if (ab && piece) {
    e.preventDefault(); e.stopPropagation();
    const ext = ensureExt(piece), id = ab.dataset.ann;
    const an = ext.ann.find((a, i) => (a.id || String(i)) === id);
    if (an) openMarginaliaAt(an.vi, an.t, e.clientX, e.clientY);
    return;
  }
  const vb = e.target.closest && e.target.closest('.var-br');
  if (vb && piece) {
    e.preventDefault(); e.stopPropagation();
    const ext = ensureExt(piece), id = vb.dataset.varId;
    const vr = ext.variants.find((v, i) => (v.id || String(i)) === id);
    if (vr) openOssiaCard(vr, e.clientX, e.clientY);
    return;
  }
});
document.addEventListener('pointerdown', e => {
  const mc = $('#margCard'), oc = $('#ossiaCard');
  if (mc && !mc.hidden && !e.target.closest('#margCard, .ann-badge, #notePick')) mc.hidden = true;
  if (oc && !oc.hidden && !e.target.closest('#ossiaCard, .var-br, #notePick')) { stopOssiaPlay(); oc.hidden = true; }
});

/* ---------------- Help & Glossary (?) + Interactive Feature Finder (🔍 Spotlight) ---------------- */
const HELP_ENTRIES = [
  /* Getting started */
  {id:'find', cat:'Getting started', title:'Find anything: the search bar', keys:'/ · ⌘K', tags:'find search command jump spotlight where is bar finder',
   where:'Search icon (🔍) in the top bar', sel:'#findBtn',
   desc:'Press / or ⌘K (Ctrl+K) and type what you want to do, in any words: brevis, flat, punctus ad, barlines, transpose up a tone, export pdf. The matching control lights up as you type. Use ↑ and ↓ to move between results and press Enter to do it: on a selected note, Enter changes the note; for a setting, it switches it; for a menu, it opens it. A small typing mistake, or letters in the wrong order, still finds it (bfevis finds Brevis).'},
  {id:'first-score', cat:'Getting started', title:'Write your first score', keys:'N · A–G · 1–8 · 0 · R', tags:'start begin new score write notes first tutorial how',
   where:'Open → New score, then the pen icon', sel:'#editBtn',
   desc:'Open → New score. Press N (or the pen) for Note input, click a staff where the first note should go, then type pitch letters A–G. Keys 1–8 choose the note value (maxima to semifusa), zero (0) writes a rest, and R writes the last note again. - = and Q add a flat, sharp or natural, and . adds a dot. Escape leaves Note input; Space plays; ⌘Z takes a step back.'},
  {id:'touch', cat:'Getting started', title:'On a touch screen or iPad', keys:'', tags:'touch tap ipad iphone pencil phone mobile long press hover',
   where:'Everywhere', sel:'#editBtn',
   desc:'Menus that open when the mouse hovers open with a tap instead, and close when you tap elsewhere. Long-press a note for what the right-click menu offers. The bars scroll sideways when the screen is too narrow, and the on-screen keyboard plays with several fingers at once.'},
  /* Note Input & Selection */
  {id:'note-input', cat:'Note Input', title:'Note input mode', keys:'N', tags:'pen edit write enter notes keyboard',
   where:'Top bar → Pen icon', sel:'#editBtn',
   desc:'Turns Note Input on or off. When on, a vertical caret shows where new notes go: press A–G to write pitches, 1–8 for note values, zero (0) for rests, R to repeat the last note, or click directly on any staff. Press Escape to exit.'},
  {id:'note-values', cat:'Note Input', title:'Note values (Maxima – Semifusa)', keys:'1–8', tags:'duration rhythm maxima longa brevis semibrevis minima semiminima fusa semifusa',
   where:'Editing bar → Note value', sel:'#durSum', openEditBar:true,
   desc:'Choose the rhythmic value (Maxima 1, Longa 2, Brevis 3, Semibrevis 4, Minima 5, Semiminima 6, Fusa 7, Semifusa 8). With a note selected, changes its duration; otherwise sets the value of the next note entered.'},
  {id:'rests', cat:'Note Input', title:'Rests', keys:'0', tags:'rest silence pause pausa',
   where:'Editing bar → Rest button', sel:'#restBtn', openEditBar:true,
   desc:'Toggles Rest entry mode (press zero (0) in Note input to insert a rest, or on a selected note to turn it into a rest). Rest shapes are rendered automatically according to mensural rules.'},
  {id:'overwrite-insert', cat:'Note Input', title:'Overwrite vs Insert mode', keys:'I', tags:'overwrite insert push shift timing voices',
   where:'Editing bar → Overwrite / Insert', sel:'#ovrBtn', openEditBar:true,
   desc:'In Overwrite mode, entering or resizing a note replaces what stands at that beat so all other voices stay aligned. In Insert mode, new notes push the following music forward, and the value keys (1–8) only set the value of the next note, so a note that is selected keeps its length (to change it, use ⇧⌘←/→, or leave Note input). Plainchant notes are always one semibreve: writing in a chant passage never overwrites the music after it.'},
  {id:'selection', cat:'Note Input', title:'Selection & Range (Shift+Click / Shift+Arrows)', keys:'Shift+Click · Shift+←/→/↑/↓', tags:'select range multi multiple notes between passage highlight',
   where:'Click any note on the score', sel:'#pages g[class^="n"]',
   desc:'Click a note to select it. Hold Shift and click another note to select every note in between (across voices too in mensural scores), or press Shift+ArrowLeft/Right to extend or shrink the selection in either direction. Hold Cmd/Ctrl and click to pick non-contiguous notes. Works the same in plainchant.'},
  {id:'accidentals', cat:'Note Input', title:'Accidentals (Flat, Natural, Sharp)', keys:'- · Q · =', tags:'accidental flat sharp natural bmol diesis quadratum musica ficta',
   where:'Editing bar → Accidentals', sel:'#accBtns', openEditBar:true,
   desc:'Applies or toggles a flat (-), natural (Q), or sharp (=) on the selected note(s), or arms it for the next note. The sign is kept as you pressed it, even when it only repeats the key signature (a natural over a natural, a flat over a B that is flat already). A sharp over a B or E leaves it natural, a flat over a C or F leaves it natural, and there are no double signs. A note repeated straight after a note with a sign keeps it. Toggle Ed. to place the accidental editorially above the staff (musica ficta); moving the note up or down keeps an editorial sign editorial.'},
  {id:'editorial-acc', cat:'Note Input', title:'Editorial accidentals (Musica ficta)', keys:'Ed.', tags:'ficta editorial accidental above staff',
   where:'Editing bar → hover (or hold) a flat, natural or sharp', sel:'#edAccFl', openEditBar:true, openPop:'#popAccFl',
   desc:'Marks an accidental as editorial so it prints in smaller type above the staff rather than inline. You can globally show or hide editorial accidentals under Engraving → Editorial accidentals.'},
  {id:'grid-step', cat:'Note Input', title:'Grid step & Caret movement', keys:'Alt/⌘ + ←/→', tags:'grid step caret navigate move rhythm',
   where:'Editing bar → Grid step', sel:'#navSum', openEditBar:true,
   desc:'Sets how far the arrow keys move the insertion caret (independent of the note value being written). Alt/Cmd + Left/Right shifts a selected passage along the grid.'},
  {id:'divisi', cat:'Note Input', title:'Divisi chords & Second voice (+v)', keys:'Divisi / +v', tags:'chord polyphony two voices layer 2 divisi',
   where:'Editing bar → Divisi / +v', sel:'#divisiBtn', openEditBar:true,
   desc:'Divisi lets you stack chord notes on a single stem. +v writes a second independent rhythmic layer (stems down) on the same staff.'},
  {id:'transform', cat:'Note Input', title:'Transform & Transposition', keys:'', tags:'transpose octave tone double halve diminution augmentation scale',
   where:'Editing bar → Transform', sel:'#xfSum', openEditBar:true,
   desc:'Transform: the red button says what it acts on: Transform selection (with notes selected), Transform all voices, or one voice chosen with it. Then Octave, Fifth, Fourth, Third (major or minor) or Second (a tone or a half tone), each up or down (hover it, or tap it on a touchscreen); Double or Halve all values (augmentation / diminution); or Advanced, for any interval, exact or along the scale.'},

  /* Mensural Notation */
  {id:'ligature', cat:'Mensural', title:'Ligatures & Ligature kind', keys:'L', tags:'ligature ligatura recta obliqua cop cum opposita proprietate sp sine proprietate join neume',
   where:'Editing bar → Ligature (hover for kind)', sel:'#ligBtn', openEditBar:true, openPop:'#popLig',
   desc:'Select 2 or more notes (Shift+Click or Shift+Arrows) and press L (or click Ligature) to join them into a mensural ligature (or split an existing one). Hover or open the dropdown under Ligature to choose Auto, Recta, Obliqua, c.o.p., or s.p. In plainchant, L joins the selected notes into a neume. How ligatures are shown is set in Engraving → Ligatures: On (drawn compact, as in the sources), In time (the same shape, stretched so every note starts where it falls in time, in line with the other voices) or Off (single notes under a bracket).'},
  {id:'coloration', cat:'Mensural', title:'Coloration (Black / Red notes)', keys:'K', tags:'coloration coloratio hemiolia sesquialtera blackened third imperfect',
   where:'Editing bar → Coloration', sel:'#colBtn', openEditBar:true,
   desc:'Toggles true rhythmic coloration on the selected note(s): blackened in white mensural notation (or red in black mensural notation), reducing a perfect value to two-thirds (hemiola / sesquialtera).'},
  {id:'appearance', cat:'Mensural', title:'Per-note display colour & Stem direction', keys:'Right-click note · Shift+K', tags:'colour color white black red stem direction up down stemless appearance visual',
   where:'Right-click any note on the score', sel:'#pages g[class^="n"]',
   desc:'Right-click any note (or long-press on touchscreens) to change its visual Appearance (As notated, Black, White, Red — display only, never altering rhythm or playback) or override its Stem direction (Auto, Up, Down, Stemless). Press Shift+K to cycle appearance quickly.'},
  {id:'punctus', cat:'Mensural', title:'Punctus additionis (.A) & Punctus divisionis (.D)', keys:'.', tags:'dot punctus additionis divisionis augmentation perfection',
   where:'Editing bar → Dot (.A / .D)', sel:'#dotBtn', openEditBar:true, openPop:'#popDot',
   desc:'Click .A (or press .) for a Punctus additionis (adds half the note’s value, or makes a binary note ternary). Hover the dot button for .D, a Punctus divisionis (separates rhythmic groups in triple mensuration without lengthening the note).'},
  {id:'mensuration', cat:'Mensural', title:'Mensuration signs & Voice speed', keys:'', tags:'mensuration tempus prolation modus o c cut time proportion speed ratio tempochange',
   where:'Add → Mensuration sign (or click any sign)', sel:'#addMens', openPop:'#popAdd',
   desc:'Insert a mensuration sign (O, C, Ø, ¢, 3, etc.) via Add → Mensuration sign. Click any sign in the score to edit Tempus, Prolation, Modus, or Voice speed (×1, ×½, ×2, ×3/2, or custom ratio for proportions and polyrhythms).'},
  {id:'notation-style', cat:'Mensural', title:'White, Black & Modern notation', keys:'', tags:'white black modern mensural notation transcription',
   where:'Engraving → Notation', sel:'#notaSeg', openPop:'#popLook',
   desc:'Switch instantly between White mensural notation (Renaissance void), Black mensural notation (Ars Nova filled notes with red coloration), and Modern transcription (ties and triplets).'},
  {id:'clefs', cat:'Mensural', title:'Clefs', keys:'', tags:'clef c1 c2 c3 c4 f3 f4 treble bass treble8 modern historical change',
   where:'Click a clef on the score', sel:'#pages .clefhit',
   desc:'The clefs are the ones written in the piece. Click a voice’s first clef to choose another (treble, treble 8, bass, or a C or F clef): it holds for the whole voice, in every section. Click a clef further on to change only that one.'},
  {id:'acc-style', cat:'Mensural', title:'Old vs Modern accidentals', keys:'', tags:'diesis sharp natural quadratum old accidental style',
   where:'Engraving → Accidentals', sel:'#accSeg', openPop:'#popLook',
   desc:'Choose between modern vertical sharps/naturals and Renaissance diagonal double-cross sharps (diesis) and square b quadratum naturals.'},
  {id:'stems-global', cat:'Mensural', title:'Strict vs Adaptive stems', keys:'', tags:'stem direction strict adaptive historical',
   where:'Engraving → Stem direction', sel:'#stemSeg', openPop:'#popLook',
   desc:'Adaptive flips stems automatically near the top or bottom of the staff. Strict follows historical mensural conventions (minima/semiminima/fusa stems up, longa/maxima tails down).'},
  {id:'fermata-signum', cat:'Mensural', title:'Fermata (corona) & Signum congruentiae', keys:'', tags:'fermata corona signum congruentiae canon entry',
   where:'Add → Fermata / Signum congruentiae', sel:'#addSignum', openPop:'#popAdd',
   desc:'Fermata (corona) adds a pause/hold sign. Signum congruentiae adds a visual alignment or canon-entry mark without pausing audio playback.'},
  {id:'custos', cat:'Mensural', title:'Custos (Direct)', keys:'', tags:'custos direct guide pitch end of line',
   where:'Add → Custos', sel:'#addCustos', openPop:'#popAdd',
   desc:'ChoirBook automatically draws a custos at the end of mensural lines showing the next pitch. Use Add → Custos to place an explicit editorial or manuscript custos anywhere in the score.'},
  {id:'lacuna', cat:'Mensural', title:'Lacuna (Missing passage)', keys:'', tags:'lacuna missing damaged folio gap',
   where:'Add → Lacuna', sel:'#addLacuna', openPop:'#popAdd',
   desc:'Marks a damaged or missing passage on the selected note(s) or range with a shaded dashed bracket and [lacuna] label.'},
  {id:'incipit', cat:'Mensural', title:'Incipit', keys:'', tags:'incipit original clef first note prefatory',
   where:'Add → Incipit', sel:'#addInc', openPop:'#popAdd',
   desc:'Toggles a prefatory incipit before each voice showing its original historical clef, mensuration sign, and opening note.'},
  {id:'barlines', cat:'Mensural', title:'Barlines & Bar numbers', keys:'', tags:'barline mensurstrich ticks measure numbers',
   where:'Engraving → Barlines', sel:'#barSeg', openPop:'#popLook',
   desc:'Choose None, Ticks, Outside ticks, or Full barlines through the staff, and configure bar numbering by barline, breve, semibreve, or longa.'},

  /* Plainchant / Gregorian (GABC) */
  {id:'plainchant', cat:'Plainchant', title:'Plainchant (Gregorian chant)', keys:'', tags:'gregorian plainchant chant gabc 4-line square notation neume incipit intonation alternatim',
   where:'Add → Plainchant', sel:'#addChantBtn', openPop:'#popAdd',
   desc:'Adds a plainchant passage at the selected note or the caret: square notes on four lines with a chant clef. Its notes are ordinary notes: type them (letters, the keyboard or MIDI) in Note input, select and move them, add syllables as usual. Where the other voices rest, the passage gets a system of its own. Chant notes are played one semibreve each.'},
  {id:'chant-neumes', cat:'Plainchant', title:'Neumes, chant clefs, mora, episemas', keys:'L · . · , ; :', tags:'neume podatus pes clivis torculus inclinatum diamond episema punctum mora virga chant clef',
   where:'Plainchant notes (right-click a note)', sel:'#addChantBtn', openPop:'#popAdd',
   desc:'Select two or more chant notes and press L to join them into a neume (L again splits it). Click the chant clef to choose C on lines 1–4, F on line 3 or 4, with or without a B flat (or Automatic). Right-click a chant note (long-press on touch) for the mora dot, the inclinatum diamond, the horizontal and vertical episema and the virga.'},
  {id:'chant-div', cat:'Plainchant', title:'Division marks (quarter, half, full and double bar)', keys:', · ; · : · ::', tags:'divisio minima minor maior finalis quarter bar half bar breath comma semicolon double bar',
   where:'Add → Division mark', sel:'#addDivRow', openPop:'#popAdd',
   desc:'After the selected note (in Note input: the note just written) press , for a quarter bar (divisio minima), ; for a half bar (minor), : for a full bar (maior) and : again for a double bar (finalis); the same key again takes it away. They work in mensural and modern notation too. Click a mark to change it.'},
  {id:'chant-gabc', cat:'Plainchant', title:'GABC text of a chant passage', keys:'', tags:'gabc gregorio text code chant',
   where:'Add → GABC text', sel:'#gabcTextBtn', openPop:'#popAdd',
   desc:'Shows the selected plainchant passage as GABC text. Change it and press Enter to write it back into the score. The panel stands above the playback row, and above the keyboard when that is open.'},

  /* Text & Critical Apparatus */
  {id:'lyrics', cat:'Apparatus', title:'Modern Lyrics & Verses', keys:'L', tags:'lyrics text words syllable underlay verse hyphen melisma',
   where:'Add → Lyrics (or press L on a note)', sel:'#addLyr', openPop:'#popAdd',
   desc:'Select a note and press L (or click any lyric syllable) to type underlay directly on the score. Space or Tab moves to the next note; hyphen (-) joins syllables; underscore (_) skips a note for a melisma.'},
  {id:'original-text', cat:'Apparatus', title:'Original Text (Diplomatic Orthography)', keys:'Shift+L', tags:'original text orthography spelling diplomatic latin medieval underlay',
   where:'Engraving → Text layer (Modern | Original | Both)', sel:'#origTxtSeg', openPop:'#popLook',
   desc:'Switch Engraving → Text layer between Modern, Original, or Both (staves expand automatically so both rows never collide). Press Shift+L on a note, click any original-text syllable, or Right-click → Original text… to type syllable-by-syllable inline (Space/Tab/- advances).'},
  {id:'commentary', cat:'Apparatus', title:'Editorial Commentary (Marginalia) & Critical Notes', keys:'Right-click → Add commentary', tags:'annotation commentary footnote marginalia critical notes apparatus remark',
   where:'Add → Editorial commentary (or View → Notes…)', sel:'#addAnnBtn', openPop:'#popAdd',
   desc:'Attach categorized notes (Editorial, Source, Performance, Text) to any note or rest via Right-click → Add commentary… or Add → Editorial commentary. Click any crimson badge on the score to open its floating Marginalia card, or open View → Commentary → Notes… for the full Critical Notes drawer.'},
  {id:'variants', cat:'Apparatus', title:'Variant Readings, Source Switcher & Ossia Staff', keys:'Right-click → Add variant', tags:'variant reading ossia source witness manuscript concordances alternate',
   where:'Add → Variant reading (Ossia)', sel:'#addVarBtn', openPop:'#popAdd',
   desc:'Select a passage (Shift+Click) and choose Right-click → Add variant reading… (or Add → Variant reading). Click any source pill above the staff to open a miniature 5-line Ossia staff where you can visually edit the alternate notes, audition them with ▶ Play, or click Make main. When variants exist, a Reading: switcher in the top bar swaps both score notation and playback between sources.'},
  {id:'info-credits', cat:'Apparatus', title:'Score Info, Editor, Source & Licence', keys:'', tags:'info metadata title composer editor source licence notes credits',
   where:'Top bar → Info', sel:'#popInfo .popbtn', openPop:'#popInfo',
   desc:'Edit the Title, Composer, Editor, Manuscript/Print Source, Licence, and Notes. All credits round-trip cleanly in .krn, CMME XML, MusicXML, and LilyPond exports.'},

  /* View, Playback & Files */
  {id:'layout-format', cat:'View & Files', title:'Score, Parts & Choirbook Layout', keys:'', tags:'layout format score parts choirbook page size a3 a4 a5 landscape portrait staff size',
   where:'Top bar → Layout', sel:'#popPage .popbtn', openPop:'#popPage',
   desc:'Switch between modern Score, separate Parts, and historical Choirbook page layout. Adjust paper size, orientation, staff/note sizes, line thickness, colours, and spacing.'},
  {id:'view-mode', cat:'View & Files', title:'Page/Web display, Paper colour & Dark mode', keys:'', tags:'view display page web scroll dark mode paper parchment transparency',
   where:'Top bar → View', sel:'#popView .popbtn', openPop:'#popView',
   desc:'Toggle Page vs continuous Web view, vertical or horizontal scrolling, parchment paper textures, Dark mode, toolbar transparency, and Commentary/Ossia visibility.'},
  {id:'voices', cat:'View & Files', title:'Voices (Show, Hide, Reorder, Combine)', keys:'', tags:'voices staves hide show reorder mute solo combine',
   where:'Top bar → Voices', sel:'#popVoices .popbtn', openPop:'#popVoices',
   desc:'Show or hide individual voices, toggle lyrics per voice, drag voices to reorder staves, or combine two voices onto one shared staff.'},
  {id:'playback', cat:'View & Files', title:'Playback, Tempo, Loop & Tactus Hand', keys:'Space', tags:'play playback audio tempo bpm tap loop metronome tactus hand pendulum sound organ stops mixer',
   where:'Bottom transport bar', sel:'#play',
   desc:'Press Space to play or pause from the selected note. Use Loop, Metronome (Tactus Hand, Pendulum, or Audible Tick), Tap tempo, or click Sound to open organ stops and per-voice mixer.'},
  {id:'piano-midi', cat:'View & Files', title:'On-screen Keyboard & MIDI Input', keys:'', tags:'piano keyboard midi controller play record notes',
   where:'Transport / Sound controls', sel:'#toggleSet',
   desc:'Play pitches on the on-screen keyboard or a connected USB/Bluetooth MIDI keyboard. In Note Input mode, played notes write directly onto the staff (in plainchant too).'},
  {id:'open-import', cat:'View & Files', title:'Open & Import (.choirbook.xml, .krn, CMME, MXL, MuseScore, MEI, MIDI, GABC)', keys:'', tags:'open import file repertoire library cmme xml musicxml mscz mei midi lilypond gabc kern drag drop',
   where:'Top bar → Open', sel:'#popOpen .popbtn', openPop:'#popOpen',
   desc:'Browse the built-in Repertoire, create a New score, or open (or drag-and-drop) .krn, CMME XML (.cmme.xml), MusicXML (.mxl), MuseScore (.mscz), MEI, MIDI, LilyPond, or GABC files.'},
  {id:'export', cat:'Export & Share', title:'Export: link, PDF and files (.choirbook.xml, .krn, .cmme.xml, .mxl, .mscz, .ly, .mid, .gabc, .svg, .png)', keys:'', tags:'export download save print pdf svg png share link copy cmme kern musicxml mscz lilypond midi gabc file',
   where:'Top bar → Export', sel:'#popExport .popbtn', openPop:'#popExport',
   desc:'At the top: Copy link (a link that opens this score with your changes), Download PDF (the whole score at the paper size chosen in Layout) and Save to My scores. Under Open in: the other apps. Under Save as a file: .krn (Humdrum), .cmme.xml (CMME, with the full mensural detail), .mxl (MusicXML, for Dorico, MuseScore, Sibelius), .mscz (MuseScore), .ly (LilyPond), .mid (MIDI), .gabc (Gregorio chant), and the page as a picture (.svg or .png).'},

  /* Note input, more */
  {id:'repeat', cat:'Note Input', title:'Repeat the note or selection', keys:'R', tags:'repeat again duplicate copy twice write again',
   where:'Works anywhere on the score', sel:'#editBtn',
   desc:'With a note or a passage selected, R writes it again right after itself, and the copy is selected so R repeats it once more. In Note input with nothing selected, R writes the note you just wrote again at the caret. What the copy lands on is overwritten, as with a paste.'},
  {id:'clipboard', cat:'Note Input', title:'Copy, cut, paste and select all', keys:'⌘C · ⌘X · ⌘V · ⌘A', tags:'copy cut paste select all clipboard duplicate move passage',
   where:'Works anywhere on the score', sel:'#editBtn',
   desc:'Select a passage (Shift+click, or Shift+←/→), copy it with ⌘C, then select a note (or put the caret) where it should go and press ⌘V. ⌘X cuts, and ⌘A selects every note of every voice. A passage you copy in one app can be pasted in another.'},
  {id:'undo', cat:'Note Input', title:'Undo and redo', keys:'⌘Z · ⇧⌘Z', tags:'undo redo step back mistake revert',
   where:'Editing bar, left', sel:'#undo', openEditBar:true,
   desc:'⌘Z takes back the last change, as many times as you like; ⇧⌘Z (or ⌘Y) does it again. Everything counts: notes, rests, dots, signs, clefs, transpositions, lyrics.'},
  {id:'keyboard-moves', cat:'Note Input', title:'Move, lengthen and shorten notes', keys:'⌘←/→ · ⇧⌘←/→ · ⌘↑/↓', tags:'move shift later earlier longer shorter octave arrows lengthen',
   where:'Works on a selected note', sel:'#editBtn',
   desc:'With a note selected, ↑ and ↓ move it a step (⌘↑/↓ or Shift+↑/↓ an octave), ⌘←/→ moves it along the grid, and ⇧⌘→ / ⇧⌘← give it the next longer or shorter value (a minima becomes a dotted minima, then a semibrevis, and so on). Option works like ⌘ for all of these.'},
  /* Sound & playback */
  {id:'temperament', cat:'Sound & Playback', title:'Temperament and tuning', keys:'', tags:'temperament tuning pythagorean meantone just equal quarter comma key root a440 pitch',
   where:'Sound → Temperament', sel:'#temperList', openSound:true,
   desc:'Under Sound, choose Equal, Pythagorean, Meantone (¼ or ⅙ comma) or Just intonation, and the key it is centred on. The change is heard at once, even on notes that are sounding: hold a chord on a keyboard and click through the temperaments to hear it change. The pitch of a′ (440 Hz by default) is set next to Sound.'},
  {id:'organ-sound', cat:'Sound & Playback', title:'Organ sounds and the Mixer', keys:'', tags:'sound organ registration stops mixer volume voice brightness room attack release drawbars',
   where:'Sound (bottom bar, right)', sel:'#toggleSet',
   desc:'Sound opens a panel above the bottom bar: the organ sound for all voices, a Mixer with a sound and a volume for each voice, the temperament, and the tone of the pipes (brightness, room, attack, release, drawbars for the synthesised organ). The panel closes when you click elsewhere or move the pointer away.'},
  {id:'play-keys', cat:'Sound & Playback', title:'Playing on the computer keyboard, the screen and MIDI', keys:'A S D F G H J K L ;', tags:'piano keyboard midi play keys computer on-screen organ white black octave',
   where:'Keyboard button (bottom bar)', sel:'#kbdBtn',
   desc:'The keyboard button opens a piano above the bottom bar. On the computer keyboard A S D F G H J K L ; are the white keys and W E T Y U O P the black ones; Z and X change the octave, C and V move it by one key; Escape closes it. A MIDI keyboard that is plugged in plays too. In Note input the notes you play are written on the staff. The keys keep playing after you change a setting, but not while you type in a text box.'},
  {id:'sing', cat:'Sound & Playback', title:'Singing into the microphone, and Record', keys:'', tags:'microphone mic sing record voice audio pitch notate latency',
   where:'Bottom bar, left (microphone and record buttons)', sel:'#mic',
   desc:'The microphone follows the pitch you sing and shows it on the staff. Record plays the music and writes down what you sing or play as staves of their own (Notate), or keeps your voice as an audio recording. The Latency setting lines the notes up with what you heard.'},
  /* Export */
  {id:'open-in', cat:'Export & Share', title:'Open in another app', keys:'', tags:'open in send cantus firmus cat redix melodia contrapunctus canon choirbook transfer app',
   where:'Export → Open in', sel:'#popExport .popbtn', openPop:'#popExport',
   desc:'The Export menu lists the other apps. Whole scores open in ChoirBook and CAT Contrapunctus; CantusFirmus and CAT Melodia take one voice, which you choose from the list. The score is passed on directly from this browser and is kept in the other app under My scores.'},
  {id:'my-scores', cat:'Export & Share', title:'My scores: keeping your work', keys:'', tags:'save keep my scores browser storage recent local autosave save as trash delete restore search',
   where:'Export → Save to My scores; Open → My scores', sel:'#popExport .popbtn', openPop:'#popExport',
   desc:'Your scores are kept in this browser, not on a server: Save to My scores keeps a copy, Save as… keeps it as a new score under a new name (you go on in the new one), and Open → My scores brings it back. The search box there looks only through what is kept here, not the Repertoire. The × moves a score to the Trash at once (Open → Trash), which keeps the newest 20 and gives each a Restore button. Clearing the browser’s data removes them, so download a file (.krn or .cmme.xml) of anything you want to keep for good.'},
  {id:'version-history', cat:'Getting started', title:'Version history', keys:'', tags:'version history changes new fixed release notes what is new about github',
   where:'Help (?) → Version history (bottom right of this window)', sel:'#helpBtn',
   desc:'What is new in each version of the apps and what was fixed, with a link to the project on GitHub and the name of the maker.'},
  {id:'acknowledgments', cat:'Getting started', title:'Acknowledgments', keys:'', tags:'acknowledgments acknowledgements credits thanks sources licence who made',
   where:'Help (?) → Acknowledgments (bottom right of this window)', sel:'#helpBtn',
   desc:'Who made the apps and the repertoire, which sources and tools they are built on, and the licences. It is at the bottom of this Help window.'},

  /* Shortcuts quick reference */
  {id:'shortcuts', cat:'Shortcuts', title:'Essential Keyboard Shortcuts', keys:'⌘K · ? · N · L · K · I · R · 0 · Space', tags:'shortcuts hotkeys keys keyboard cheat sheet reference',
   where:'Works anywhere on the score', sel:'#editBtn',
   desc:'N: Note input · A–G: Enter pitch · 1–8: Value · R: Repeat the note or selection · zero (0): Rest · I: Overwrite/Insert · ↑/↓: Pitch step (Shift/⌘ octave) · Shift+Click / Shift+←→: Range select · L: Ligature (2+ notes) or Lyrics (1 note) · Shift+L: Original text · K: Coloration (Inclinatum in chant) · Shift+K: Cycle display colour · - / 0 / =: Flat/Natural/Sharp · . : Dot · Space: Play · ⌘Z: Undo · ⌘K or /: Find feature · ?: Help.'}
];

let spotTimer = null;
function clearSpotlight(){
  if (spotTimer) { clearTimeout(spotTimer); spotTimer = null; }
  document.querySelectorAll('.spot-ring').forEach(el => el.classList.remove('spot-ring'));
  const tip = $('#spotTip'); if (tip) tip.hidden = true;
}
function spotlightFeature(item){
  if (!item) return;
  clearSpotlight();
  closeFindPop();
  closeHelpOv();
  if (item.openEditBar && !barOpen()) {
    ed.bar = true;
    try { localStorage.setItem(APP.store + ':edbar', '1'); } catch (e) {}
    syncEdit(); postHeight();
  }
  if (item.openSound) findSoundOpen();
  if (item.openChant) item = HELP_ENTRIES.find(x => x.id === 'plainchant') || item;
  if (item.openPop) {
    const p = $(item.openPop);
    if (p) {
      closePops(p);
      p.classList.add('open');
      const pb = p.querySelector('.popbtn'); if (pb) pb.setAttribute('aria-expanded', 'true');
      if (window.__fitMenus) window.__fitMenus();
    }
  }
  setTimeout(() => {
    let el = item.sel ? document.querySelector(item.sel) : null;
    if (!el && item.openPop) el = $(item.openPop);
    if (!el) { toast(item.title + ' — ' + item.where); return; }
    el.scrollIntoView({behavior: 'smooth', block: 'nearest', inline: 'nearest'});
    el.classList.add('spot-ring');
    const tip = $('#spotTip');
    if (tip) {
      tip.innerHTML = `<strong>${esc(item.title)}</strong>${item.keys ? ` <kbd>${esc(item.keys)}</kbd>` : ''}<div class="spot-sub">${esc(item.where)}</div>`;
      tip.hidden = false;
      const r = el.getBoundingClientRect();
      const tw = tip.offsetWidth, th = tip.offsetHeight;
      const vTop = EMBED && DOCK ? Math.max(0, -DOCK.top) : 0;
      const vBot = EMBED && DOCK ? vTop + Math.max(320, DOCK.vh - Math.max(0, DOCK.top)) : window.innerHeight;
      let left = r.left + r.width / 2 - tw / 2;
      let top = r.bottom + (EMBED ? window.scrollY : 0) + 12;
      if (top + th > vBot - 12) top = Math.max(vTop + 10, r.top + (EMBED ? window.scrollY : 0) - th - 12);
      left = Math.max(10, Math.min(window.innerWidth - tw - 10, left));
      tip.style.left = left + 'px';
      tip.style.top = top + 'px';
    }
    spotTimer = setTimeout(clearSpotlight, 6500);
  }, 60);
}
document.addEventListener('pointerdown', e => {
  if (!e.target.closest('#findPop, #findBtn, #spotTip')) clearSpotlight();
});

/* Feature Finder (⌘K or /): every control of the app is found as you type, lit up at once, and applied with Enter.
   The list is read from the page itself each time the finder opens, so a new button or menu item is found without writing anything here;
   the tables below only add everyday words (breve, bemol, dot ...), nicer names and keyboard shortcuts. */
let findIdx = 0, findMatches = [], findCmds = [], findUndo = [], findShown = null;

/* ---- smart search: typos, letters out of order, abbreviations, synonyms ---- */
const fzNorm = s => String(s == null ? '' : s).toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[♭]/g, ' flat ').replace(/[♯]/g, ' sharp ').replace(/[♮]/g, ' natural ').replace(/[^a-z0-9#]+/g, ' ').trim();
const fzWordsOf = s => fzNorm(s).split(' ').filter(Boolean);
function fzOsa(a, b){
  const n = a.length, m = b.length;
  if (!n) return m; if (!m) return n;
  let p2 = null, p1 = Array.from({length: m + 1}, (_, j) => j);
  for (let i = 1; i <= n; i++) {
    const cur = [i];
    for (let j = 1; j <= m; j++) {
      let v = Math.min(p1[j] + 1, cur[j - 1] + 1, p1[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
      if (i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) v = Math.min(v, p2[j - 2] + 1);
      cur[j] = v;
    }
    p2 = p1; p1 = cur;
  }
  return p1[m];
}
function fzSubset(q, t){ /* every letter of q is in t (each as often as q has it): the letters of the word, in any order */
  const c = {};
  for (const ch of t) c[ch] = (c[ch] || 0) + 1;
  for (const ch of q) { if (!c[ch]) return false; c[ch]--; }
  return true;
}
/* how well does the typed word q fit the word t of a command: 0 (not at all) to 100 */
function fzTok(q, t){
  if (q === t) return q.length === 1 ? 50 : 100;
  if (t.startsWith(q)) return q.length === 1 ? 50 : 92 - Math.min(18, t.length - q.length);
  if (q.length < 3) return 0;
  if (t.includes(q)) return 64;
  const allow = q.length < 4 ? 0 : q.length < 6 ? 1 : q.length < 9 ? 2 : 3;
  let best = fzOsa(q, t);
  if (t.length > q.length) best = Math.min(best, fzOsa(q, t.slice(0, q.length)) + 0.5, fzOsa(q, t.slice(0, q.length + 1)) + 0.5);
  if (best <= allow) return Math.round(80 - best * 14);
  if (q.length >= 4 && Math.abs(q.length - t.length) <= 2 && fzSubset(q, t) && fzSubset(t.slice(0, q.length), q + q)) return 46;
  if (q.length >= 5 && t.length >= 5 && fzSubset(q, t) && q.length >= t.length - 1) return 44;
  return 0;
}
/* the query against a list of {w: word, k: weight}; 0 = no match */
function fzScore(q, words){
  const qs = fzWordsOf(q);
  if (!qs.length) return 1;
  let sum = 0;
  for (const qw of qs) {
    let best = 0;
    for (const x of words) { const s = fzTok(qw, x.w) * x.k; if (s > best) best = s; }
    if (best < 28) return 0;
    sum += best;
  }
  return sum / qs.length + Math.min(qs.length - 1, 3) * 6;
}
/* groups of words that mean the same to a musician: any of them finds the others */
const FZ_SYN = {};
[
  'brevis breve alla', 'longa long', 'maxima large duplex', 'semibrevis semibreve whole', 'minima minim half', 'semiminima semiminim crotchet quarter',
  'fusa quaver eighth', 'semifusa semiquaver sixteenth', 'value duration length rhythm', 'rest pause pausa silence tacet',
  'dot punctus point additionis augmentation', 'division divisionis perfection', 'flat bemol bemolle molle rotundum bmol', 'sharp diesis cross durum hash #',
  'natural quadratum becarre bequadro bquadro', 'ficta editorial musica', 'coloration coloratio colour color hemiola sesquialtera', 'ligature ligatura join bind neume',
  'transpose transposition interval shift', 'octave 8ve', 'tone step second', 'halve half diminution shorten', 'double augmentation lengthen twice',
  'undo revert back', 'redo again', 'delete remove erase clear', 'export save download write', 'pdf print paper', 'svg picture image vector', 'png picture image bitmap',
  'midi', 'lilypond ly', 'musicxml mxl xml sibelius dorico', 'open load import file', 'repertoire library corpus pieces collection', 'clef key signature',
  'mensuration tempus prolatio prolation modus time proportion sign', 'lyrics text words underlay syllable verse', 'fermata corona hold', 'signum congruentiae',
  'barlines barline mensurstrich ticks tick', 'dark night mode theme', 'paper parchment vellum texture background', 'play playback start listen hear', 'stop halt',
  'tempo bpm speed metronome tap pulse beat', 'volume loud quiet sound level', 'organ stops registers mixer', 'voice voices part parts staff stave line',
  'caret cursor', 'select selection pick', 'insert overwrite replace', 'chord divisi stacked', 'second voice layer', 'keyboard piano keys', 'microphone mic sing singing',
  'record recording', 'fullscreen full screen', 'layout page format size', 'engraving appearance look style', 'view display', 'info metadata title composer credits',
  'grid snap step', 'custos direct', 'lacuna gap missing', 'incipit', 'ossia variant reading source', 'commentary annotation marginalia note comment',
  'plainchant gregorian chant gabc', 'accidental accidentals', 'copy duplicate', 'paste', 'cut', 'all everything'
].forEach(g => {
  const ws = g.split(' ').filter(w => w.length > 1);
  for (const w of ws) { const s = FZ_SYN[w] || (FZ_SYN[w] = new Set()); for (const o of ws) if (o !== w) s.add(o); }
});
const fzExpand = (words, k) => { k = Math.max(k, .9); const out = [], seen = new Set(words.map(x => x.w)); for (const x of words) { const syn = FZ_SYN[x.w]; if (syn) for (const s of syn) if (!seen.has(s)) { seen.add(s); out.push({w: s, k: k}); } } return out; };

/* the Help glossary searches the same way */
function scoreMatch(item, q){
  if (!q) return 1;
  const words = [];
  const add = (s, k) => { for (const w of fzWordsOf(s)) words.push({w, k}); };
  add(item.title, 1); add(item.tags, .9); add(item.where, .5); add(item.keys, .5); add(item.desc, .32);
  return fzScore(q, words.concat(fzExpand(words.filter(x => x.k >= .9), .8)));
}

/* ---- the list of commands, read from the page ---- */
const FIND_PATH = {popAccFl:'Note input', popAccNa:'Note input', popAccSh:'Note input', popDot:'Dot', popLig:'Ligature', popKbd:'Keyboard', popSing:'Sing', popRec:'Record', popMetro:'Metronome', popXform:'Transform', popDur:'Note value', popNav:'Grid step',
  popAdd:'Add', popLook:'Engraving', popPage:'Layout', popView:'View', popVoices:'Voices', popInfo:'Info', popOpen:'Open', popExport:'Export', popSend:'Send to another app', popReading:'Reading', popVol:'Volume', popCount:'Count-in'};
/* nicer names where the button has only a long tooltip */
const FIND_NAME = {tonup:'Transpose up a tone', tondn:'Transpose down a tone', semup:'Transpose up a half tone', semdn:'Transpose down a half tone', m3up:'Transpose up a major third', m3dn:'Transpose down a major third', n3up:'Transpose up a minor third', n3dn:'Transpose down a minor third', fifup:'Transpose up a fifth', fifdn:'Transpose down a fifth', fouup:'Transpose up a fourth', foudn:'Transpose down a fourth', octup:'Transpose up an octave', octdn:'Transpose down an octave', dbl:'Double the note values', hlv:'Halve the note values',
  advBtn:'Advanced transposition (any interval)', advGo:'Transpose by the chosen interval', selPrev:'Select the previous note', selNext:'Select the next note', stepUp:'Move the note up a step', stepDown:'Move the note down a step',
  del:'Delete the selected note', restBtn:'Rests', ovrBtn:'Insert / Overwrite', edAccFl:'Editorial flat (ficta)', edAccNa:'Editorial natural (ficta)', edAccSh:'Editorial sharp (ficta)', divisiBtn:'Chord (divisi)', v2Btn:'Second voice (+v)', dotBtn:'Punctus additionis', pdivBtn:'Punctus divisionis',
  colBtn:'Coloration', ligBtn:'Ligature', editBtn:'Note input', editMore:'Editing tools', addMens:'Mensuration sign', addClef:'Clef change', addKey:'Key signature change', addFerm:'Fermata', addSignum:'Signum congruentiae',
  addCustos:'Custos', addLacuna:'Lacuna', addSec:'Section line', addDbl:'Double barline', addMark:'Rehearsal mark', addText:'Text above the staff', addOrigBtn:'Original text', addAnnBtn:'Commentary note', addVarBtn:'Variant reading (ossia)',
  addLyr:'Lyrics', addVerse:'Another verse', addInc:'Incipit', addAmb:'Ambitus', addChantBtn:'Plainchant section', cbBtn:'Save as .choirbook.xml (everything)', saveBtn:'Save as .krn', cmmeBtn:'Export CMME XML', mxlBtn:'Export MusicXML', mscBtn:'Export MuseScore', lyBtn:'Export LilyPond',
  midBtn:'Export MIDI', gabcBtn:'Export GABC', keepBtn:'Keep a copy in this browser', printBtn:'Print / save as PDF', svgBtn:'Export SVG picture', pngBtn:'Export PNG picture', linkBtn:'Share a link to this score',
  openBtn:'Open a file', newBtn:'New score', libBtn:'Repertoire', myBtn:'My scores', play:'Play / pause', loop:'Loop', metro:'Metronome', tap:'Tap tempo', tempoUp:'Faster', tempoDown:'Slower', heart:'Resting pulse (60)',
  unitBtn:'Beat unit', toggleSet:'Sound settings', mic:'Microphone', recGo:'Record', micNotate:'Record as notation', recAudio:'Record audio', kbdBtn:'Piano keyboard', kbdShow:'Show the key you play', fsBtn:'Full screen',
  durSum:'Note value', navSum:'Grid step', tempo:'Tempo (beats per minute)', countIn:'Count-in beats', ref:'Pitch of a′ (Hz)', vol:'Volume', bright:'Brightness', room:'Room (reverb)', reg:'Organ sound', temperRoot:'Temperament: key', audition:'Hear notes while editing', kbdW:'Keyboard width', kbdH:'Keyboard height', size:'Staff size', noteSize:'Note size', hs:'Horizontal spacing', vs:'Vertical spacing', ss:'Space between systems', thick:'Thicker notes', thickL:'Thicker staff lines', glassRange:'Menu transparency', metaTitle:'Title of the piece', metaComp:'Composer', metaEditor:'Editor', metaSource:'Source', metaLicence:'Licence', libQ:'Search the repertoire', linesNum:'Number of staff lines', lyrPt:'Lyrics size', lyrFontSel:'Lyrics font', bnumSel:'Bar numbers', bunitSel:'What one bar is when counting', micLat:'Microphone latency', chTitle:'Plainchant title', xfSum:'Transform', undo:'Undo', redo:'Redo', findBtn:'Find a feature', helpBtn:'Help and glossary', ackBtn:'Acknowledgments', markClear:'Clear the marking', xfWho:'Transform: which voices', openCritBtn:'Critical notes', readingBtn:'Reading (source)'};
const FIND_ALIAS = {semup:'transpose half tone semitone minor second up higher', semdn:'transpose half tone semitone minor second down lower', m3up:'transpose third major up', m3dn:'transpose third major down', n3up:'transpose third minor up', n3dn:'transpose third minor down', dotBtn:'dot punctus additionis augmentation point', pdivBtn:'dot of division punctus divisionis', editBtn:'note input mode write pen edit enter notes', colBtn:'coloration coloratio black red hemiola',
  restBtn:'rest pause pausa silence', ligBtn:'ligature ligatura join bind neume', del:'delete remove erase', tonup:'transpose up a tone higher raise step whole tone second', tondn:'transpose down a tone lower step',
  octup:'transpose up an octave higher', octdn:'transpose down an octave lower', dbl:'augmentation double values twice longer', hlv:'diminution halve values half shorter', addMens:'tempus prolatio prolation modus time signature proportion cut circle',
  addClef:'clef change c clef g clef f clef treble bass', addKey:'key signature flats sharps', addFerm:'fermata corona hold', printBtn:'pdf print', lyBtn:'ly lilypond', mxlBtn:'xml sibelius dorico musescore', play:'playback listen start stop pause',
  undo:'take back revert', redo:'again', del2:'', tap:'tap beat pulse', unitBtn:'tempo beat value', ovrBtn:'insert overwrite replace push', toggleSet:'sound organ stops temperament mixer tone brightness room', fsBtn:'fullscreen full screen',
  loop:'repeat again', tempo:'bpm speed metronome pulse', countIn:'lead in click bars before', ref:'tuning pitch a440 diapason frequency', vol:'loud quiet sound level', libQ:'find piece composer josquin search', mic:'sing singing voice input pitch', recGo:'recording record', kbdBtn:'piano midi keys', openBtn:'import load file', libBtn:'repertoire library pieces corpus', newBtn:'empty blank create'};
const FIND_KEY = {editBtn:'N', restBtn:'0', ovrBtn:'I', colBtn:'K', ligBtn:'L', dotBtn:'.', play:'Space', undo:'⌘Z', redo:'⇧⌘Z', del:'⌫', findBtn:'⌘K', helpBtn:'?', stepUp:'↑', stepDown:'↓', selPrev:'←', selNext:'→'};
const FIND_VALS = ['maxima', 'longa', 'brevis', 'semibrevis', 'minima', 'semiminima', 'fusa', 'semifusa'];
/* things done with keys only, or by a combination: sent to the app as a key press */
const FIND_KEYCMDS = [
  {name:'Repeat the note or selection', keys:'R', alias:'repeat again duplicate copy twice write again', key:{key:'r'}, acts:1, hint:'Writes the selected note or passage again right after itself (in note input, the note just written)'},
  {name:'Make the note longer', keys:'⇧⌘→', alias:'longer next value augment lengthen dotted double', key:{key:'ArrowRight', metaKey:true, shiftKey:true}, acts:1, hint:'Gives the selected note or rest its next longer value'},
  {name:'Make the note shorter', keys:'⇧⌘←', alias:'shorter previous value diminish shorten halve', key:{key:'ArrowLeft', metaKey:true, shiftKey:true}, acts:1, hint:'Gives the selected note or rest its next shorter value'},
  {name:'Move the note later', keys:'⌘→', alias:'move right later along grid shift', key:{key:'ArrowRight', metaKey:true}, acts:1, hint:'Moves the selected notes one grid step later'},
  {name:'Move the note earlier', keys:'⌘←', alias:'move left earlier along grid shift', key:{key:'ArrowLeft', metaKey:true}, acts:1, hint:'Moves the selected notes one grid step earlier'},
  {name:'Move the note up an octave', keys:'⌘↑', alias:'octave higher raise up', key:{key:'ArrowUp', metaKey:true}, acts:1, hint:'Raises the selected note by an octave'},
  {name:'Move the note down an octave', keys:'⌘↓', alias:'octave lower down', key:{key:'ArrowDown', metaKey:true}, acts:1, hint:'Lowers the selected note by an octave'},
  {name:'Extend the selection to the right', keys:'⇧→', alias:'select more range right', key:{key:'ArrowRight', shiftKey:true}, hint:'Adds the next note to the selection'},
  {name:'Extend the selection to the left', keys:'⇧←', alias:'select more range left', key:{key:'ArrowLeft', shiftKey:true}, hint:'Adds the previous note to the selection'},
  {name:'Select all', keys:'⌘A', alias:'everything all notes', key:{key:'a', metaKey:true}, hint:'Selects every note of every voice'},
  {name:'Copy', keys:'⌘C', alias:'duplicate', key:{key:'c', metaKey:true}, hint:'Copies the selected notes'},
  {name:'Cut', keys:'⌘X', alias:'remove', key:{key:'x', metaKey:true}, hint:'Cuts the selected notes'},
  {name:'Paste', keys:'⌘V', alias:'insert', key:{key:'v', metaKey:true}, hint:'Pastes the copied notes at the selection or caret'},
  {name:'Cycle the note colour', keys:'⇧K', alias:'shift k appearance colour color black white red display', key:{key:'K', shiftKey:true}, acts:1, hint:'Shows the selected notes as notated, black, white or red (display only)'},
  {name:'Deselect', keys:'Esc', alias:'escape clear selection cancel', key:{key:'Escape'}, hint:'Clears the selection and closes menus'}
];
const FIND_DONT = /^(remove|delete)\b/i;
const findClean = s => String(s || '').replace(/\s+/g, ' ').trim();
const findShortTitle = t => findClean(t).split(/ \(|[.:;]|, /)[0].slice(0, 46).trim();
function findPieces(el){ /* the visible text of a control in pieces: name first, then what is written beside it */
  const out = [];
  el.childNodes.forEach(n => {
    if (n.nodeType === 3) { const t = findClean(n.textContent); if (t) out.push(t); }
    else if (n.nodeType === 1 && !/^(svg|script|style|option)$/i.test(n.tagName) && !n.classList.contains('sr') && !n.classList.contains('chev')) { const t = findClean(n.textContent); if (t) out.push(t); }
  });
  return out;
}
function findLabelOf(el){
  if (el.labels && el.labels[0]) { const p = findPieces(el.labels[0])[0]; if (p) return p; }
  const lb = el.closest('label'); if (lb) { const p = findPieces(lb).filter(x => x !== el.value)[0]; if (p) return p; }
  let s = el.previousElementSibling; while (s && !/\blab\b|subhead/.test(s.className || '')) s = s.previousElementSibling;
  return el.getAttribute('aria-label') || (s ? findClean(s.textContent) : '') || findShortTitle(el.title);
}
function findBuild(){
  try { sendList(); } catch (e) {}
  const cmds = [], seen = new Set(), claimed = new Set();
  const roots = '#findPop, #helpOv, .library, #recList, #critDrawer, #ackOv, #notePick, .floatcard, #spotTip';
  const push = c => { const key = c.path + '|' + c.name; if (seen.has(key)) return; seen.add(key); cmds.push(c); };
  document.querySelectorAll('button, input, select, summary').forEach(el => {
    if (el.closest(roots) || el.type === 'hidden' || el.type === 'file') return;
    if (!el.getClientRects().length && !el.closest('.pop, #tpSide, #editBar, .transport, .chbar')) return;
    const title = findClean(el.title), al = el.getAttribute('aria-label') || '';
    if (/^Click to change (minimum|maximum)/.test(title + al)) return;
    if (/kept in this browser/.test(title + el.textContent)) return;
    const id = el.id || '';
    let pieces = el.tagName === 'INPUT' || el.tagName === 'SELECT' ? [] : findPieces(el);
    let name = FIND_NAME[id] || '', desc = '';
    if (el.closest('#sendList')) {
      const ap = APPS.find(x => x.id === (el.dataset.app || el.dataset.to)), vn = el.dataset.i !== undefined && piece && piece.voices[+el.dataset.i] ? piece.voices[+el.dataset.i].name : '';
      if (ap) name = el.dataset.app ? 'Open one voice in ' + ap.name : vn && ap.whole === false && piece.voices.length > 1 ? 'Open ' + vn + ' in ' + ap.name : 'Open in ' + ap.name;
    }
    if (!name) {
      if (el.tagName === 'INPUT' || el.tagName === 'SELECT') name = findLabelOf(el);
      else if (pieces[0] && /[a-zA-Z]{2}/.test(pieces[0]) && pieces[0].length <= 40) { name = pieces[0]; desc = pieces.slice(1).join(' '); }
      else name = findShortTitle(al) || findShortTitle(title) || pieces[0] || '';
    }
    if (!name || (!FIND_NAME[id] && FIND_DONT.test(name))) return;
    if (!desc) desc = title && title !== name ? title : '';
    const popEl = el.closest('.pop');
    const isMenu = /^(durSum|navSum|xfSum|xfWho)$/.test(id) || (!!popEl && popEl.querySelector(':scope > .popbody') && popEl.firstElementChild === el && !/^(dotBtn|ligBtn|recGo|mic)$/.test(id));
    const grp = el.closest('.btns[aria-label], .swatches[aria-label]');
    let gk = null, gname = '', chip = '';
    const rg = el.type === 'radio' && el.closest('[role="radiogroup"][aria-label]');
    if (rg && rg.querySelectorAll('input[type="radio"]').length > 1) { gk = rg; gname = rg.getAttribute('aria-label'); chip = findClean((el.closest('label') || el).textContent) || name; }
    if (grp && !FIND_NAME[id] && el.tagName === 'BUTTON' && (/Seg$/.test(grp.id) || (grp.previousElementSibling && /\blab\b/.test(grp.previousElementSibling.className || ''))) && grp.querySelectorAll('button').length > 1) {
      const g = grp.getAttribute('aria-label');
      if (g) { gk = grp; gname = g; chip = name.toLowerCase().startsWith(g.toLowerCase() + ': ') ? name.slice(g.length + 2) : name; }
      if (g && !name.toLowerCase().startsWith(g.toLowerCase())) name = g + ': ' + name;
    }
    let path = '';
    if (popEl && !isMenu) path = FIND_PATH[popEl.id] || findShortTitle(findPieces(popEl.firstElementChild)[0] || popEl.firstElementChild.title);
    else if (el.closest('#tpSide')) path = 'Sound';
    else if (el.closest('.transport')) path = 'Playback';
    else if (el.closest('#editBar') && !isMenu) path = 'Note input';
    else if (el.closest('.chbar')) path = 'Plainchant';
    /* a setting in a folded section of Engraving: the section is part of where it is, and of a name like "Size" */
    const secEl = el.closest('[data-sec]');
    if (secEl && path && !isMenu) {
      const sn = secEl.dataset.sec; path = path + ' › ' + sn;
      if (/^(size|font|style|colou?r|weight|position|spacing|shape)$/i.test(name)) name = sn + ' ' + name.toLowerCase();
    }
    const kind = isMenu ? 'menu' : el.tagName === 'SELECT' ? 'focus' : (el.tagName === 'INPUT' && /^(range|number|text|search)$/.test(el.type)) ? 'focus' : 'click';
    const valIdx = path === 'Note value' || path === 'Grid step' ? FIND_VALS.indexOf(name.toLowerCase()) : -1;
    const accWord = /^(flat|natural|sharp)$/i.test(name);
    const c = {name, path, hint: desc, kind, el: () => el, id, gk, gname, chip, keys: FIND_KEY[id] || (valIdx >= 0 && path === 'Note value' ? String(valIdx + 1) : accWord ? ({flat:'-', natural:'Q', sharp:'='})[name.toLowerCase()] : ''),
      prio: path === 'Grid step' ? -8 : path === 'Note value' ? 14 : /^(Note input|Dot|Ligature|Transform)$/.test(path) ? 4 : /^dark mode/i.test(name) ? 7 : path === 'Plainchant' ? -24 : 0,
      acts: /^(dotBtn|pdivBtn|colBtn|ligBtn|restBtn|edAccFl|edAccNa|edAccSh|del|stepUp|stepDown)$/.test(id) || path === 'Note value' || accWord ? 1 : 0};
    const aliasStr = (FIND_ALIAS[id] || '') + ' ' + (valIdx >= 0 ? 'note value duration ' + (path === 'Grid step' ? 'grid step snap' : '') : '');
    c.words = [];
    const add = (s, k) => { for (const w of fzWordsOf(s)) c.words.push({w, k}); };
    add(name, 1); add(aliasStr, 1); add(path, .55);
    if (el.tagName === 'SELECT' || (el.tagName === 'INPUT' && el.type === 'checkbox')) add(desc, .3);
    c.words = c.words.concat(fzExpand(c.words.filter(x => x.k >= .9), .8));
    claimed.add(el);
    push(c);
    /* each choice of a menu-select is a command of its own: Bar numbers: Every bar */
    if (el.tagName === 'SELECT' && el.options.length <= 24 && !el.closest('.mxr')) {
      c.gk = el; c.gname = name;
      [...el.options].forEach(o => {
        const on = findClean(o.textContent); if (!on) return;
        const oc = {name: name + ': ' + on, path, hint: '', kind: 'option', el: () => el, opt: o, id: '', keys: '', prio: -8, acts: 0, words: [], gk: el, gname: name, chip: on};
        for (const w of fzWordsOf(name)) oc.words.push({w, k: .8}); for (const w of fzWordsOf(on)) oc.words.push({w, k: 1}); for (const w of fzWordsOf(path)) oc.words.push({w, k: .5});
        push(oc);
      });
    }
  });
  /* what the help glossary knows about a control (everyday words) is added to it; glossary entries with no control are listed as pointers */
  HELP_ENTRIES.forEach(h => {
    let hel = null; try { hel = h.sel ? document.querySelector(h.sel) : null; } catch (e) {}
    const hit = hel && cmds.find(c => c.el() === hel);
    const hbox = hel && hel.matches && hel.matches('[role="radiogroup"], [role="group"]') && hel.parentElement ? hel.parentElement : hel;   /* a group of choices: with what stands beside it (Temperament: and its key) */
    const inner = hel && !hit && hel.closest && !hel.closest('#pages') ? cmds.filter(c => { const e = c.el(); return e && e !== hel && hbox.contains(e); }) : [];
    if (hit) { const add = []; for (const w of fzWordsOf(h.tags + ' ' + h.title)) add.push({w, k: .85}); hit.words = hit.words.concat(add); if (!hit.hint) hit.hint = h.desc.split(/(?<=[.!?]) /)[0]; if (!hit.keys && h.keys && h.keys.length < 10) hit.keys = h.keys; }
    else if (inner.length) { const add = []; for (const w of fzWordsOf(h.tags + ' ' + h.title)) add.push({w, k: .85}); inner.forEach(c => { c.words = c.words.concat(add); }); }
    else {
      const c = {name: h.title, path: h.cat, hint: h.where, kind: 'help', el: () => null, help: h, id: '', keys: h.keys && h.keys.length < 14 ? h.keys : '', prio: -14, acts: 0, words: []};
      for (const w of fzWordsOf(h.title)) c.words.push({w, k: 1}); for (const w of fzWordsOf(h.tags)) c.words.push({w, k: .9}); for (const w of fzWordsOf(h.cat + ' ' + h.where)) c.words.push({w, k: .5});
      c.words = c.words.concat(fzExpand(c.words.filter(x => x.k >= .9), .8));
      push(c);
    }
  });
  /* a few things that are not buttons of the bars */
  [{name: 'Acknowledgments', path: 'Help', alias: 'credits thanks sources licence acknowledgements', hint: 'Who made the apps, and what they are built on', run: () => { const b = $('#ackBtn'); if (b) b.click(); }}].forEach(f => {
    const c = {name: f.name, path: f.path, hint: f.hint, kind: 'fn', run: f.run, el: () => null, id: '', keys: '', prio: 0, acts: 0, words: []};
    for (const w of fzWordsOf(f.name)) c.words.push({w, k: 1}); for (const w of fzWordsOf(f.alias)) c.words.push({w, k: 1});
    push(c);
  });
  FIND_KEYCMDS.forEach(k => {
    const c = {name: k.name, path: 'Keyboard', hint: k.hint, kind: 'key', key: k.key, el: () => null, id: '', keys: k.keys, prio: 0, acts: k.acts || 0, words: []};
    for (const w of fzWordsOf(k.name)) c.words.push({w, k: 1}); for (const w of fzWordsOf(k.alias)) c.words.push({w, k: .9});
    c.words = c.words.concat(fzExpand(c.words.filter(x => x.k >= .9), .8));
    push(c);
  });
  return cmds;
}
const findHasSel = () => !!(ed && (ed.sel || ed.range || ed.picks));
function findAvail(c){ /* null when it can be used now, else why not */
  const el = c.el();
  if (c.kind === 'key' || c.kind === 'help' || c.kind === 'fn') return null;
  if (!el) return 'not available now';
  if (el.disabled) return c.acts ? 'select a note first' : 'not available right now';
  const hh = el.closest('[hidden]');
  if (hh && !el.closest('#tpSide, #editBar') && !hh.classList.contains('sendvoices') && !FIND_MORE[hh.id]) return el.closest('.pop, .transport') ? 'not available in this view' : 'open it first (' + (c.path || 'its panel') + ')';
  return null;
}
const grpOf = el => { const g = el.closest('.btns'); return g && g.querySelectorAll('button').length > 1; };
function findState(c){
  const el = c.el(); if (!el) return '';
  if (el.tagName === 'BUTTON' && el.hasAttribute('aria-pressed')) return el.getAttribute('aria-pressed') === 'true' ? (grpOf(el) ? 'current' : 'on') : (grpOf(el) ? '' : 'off');
  if (el.tagName === 'INPUT' && el.type === 'checkbox') return el.checked ? 'on' : 'off';
  if (el.tagName === 'INPUT' && el.type === 'radio') return el.checked ? 'current' : '';
  if (c.kind === 'option') return el.value === c.opt.value ? 'current' : '';
  return '';
}
function findDoes(c){
  const why = findAvail(c);
  if (why) return 'Not available: ' + why;
  const lead = c.acts ? (findHasSel() ? 'On the selected note(s): ' : 'For the next note you write: ') : '';
  if (c.kind === 'menu') return 'Open the ' + c.name + ' menu';
  if (c.kind === 'focus') return 'Go to it, then change it with the keyboard';
  if (c.kind === 'option') return 'Set it to “' + c.name.split(': ').slice(1).join(': ') + '”';
  if (c.kind === 'help') return 'Show where it is';
  if (c.kind === 'fn') return c.hint || 'Open it';
  const el = c.el();
  if (el && el.tagName === 'INPUT' && el.type === 'checkbox') return (el.checked ? 'Turn off' : 'Turn on') + ' “' + c.name + '”';
  return lead + (c.hint ? c.hint.replace(/\s*\(.*$/, '').slice(0, 110) : 'Use it');
}

/* ---- showing where a command is, as you type ---- */
function findTmpDone(keep){ /* put back the menus that were opened only to show a control */
  const todo = findUndo; findUndo = [];
  todo.forEach(f => { try { f(keep); } catch (e) {} });
}
function findRing(el){ document.querySelectorAll('.spot-ring').forEach(x => { if (x !== el) x.classList.remove('spot-ring'); }); if (el) el.classList.add('spot-ring'); }
/* the Sound panel opens and shuts by the pointer on a mouse computer (shared/organ.js); only a tap toggles it on a touch screen */
const findHov = () => window.matchMedia && matchMedia('(hover:hover)').matches;
function findSoundOpen(){ const tg = $('#toggleSet'); if (window.__soundPanel) window.__soundPanel.open(); else if (tg && $('#tpSide').hidden) tg.click(); }
function findSoundShut(){ const tg = $('#toggleSet'); if (window.__soundPanel) window.__soundPanel.shut(); else if (tg && !$('#tpSide').hidden) tg.click(); }
const FIND_MORE = {stavesMoreSet: 'stavesMore'};   /* boxes opened by a "More" button */
function findReveal(el){ /* make the control visible: open its menu, the editing bar, the Sound panel, its folded section */
  if (!el) return;
  if (document.documentElement.matches('.ctl-top-idle, .ctl-bot-idle')) document.dispatchEvent(new Event('idlesec'));   /* folded-away controls come back */
  const shut = el.closest('.sec-shut');
  if (shut) { const tog = [...(shut.closest('.staffset') || document).querySelectorAll('.sectog')].find(b => b.dataset.sec === shut.dataset.sec);
    if (tog) { tog.click(); findUndo.push(keep => { if (!keep && tog.getAttribute('aria-expanded') === 'true') tog.click(); }); } }
  const mh = el.closest('[hidden]'), mb = mh && FIND_MORE[mh.id] && $('#' + FIND_MORE[mh.id]);
  if (mb) { mb.click(); findUndo.push(keep => { if (!keep && !mh.hidden) mb.click(); }); }
  const eb = el.closest('#editBar');
  if (eb && !barOpen()) {
    const was = ed.bar; ed.bar = true; syncEdit(); postHeight();
    findUndo.push(() => { ed.bar = was; syncEdit(); postHeight(); });
  }
  const p = el.closest('.pop');
  if (p && !p.classList.contains('open')) {
    closePops(p); const b = p.querySelector('button'); if (b && window.__placePop) try { window.__placePop(b); } catch (e) {}
    p.classList.add('open', 'find-open'); if (b) b.setAttribute('aria-expanded', 'true');
    findUndo.push(keep => { if (keep) return; p.classList.remove('open', 'find-open'); if (b) b.setAttribute('aria-expanded', 'false'); });
  }
  const sp = $('#tpSide');
  if (sp && sp.hidden && el.closest('#tpSide')) {
    findSoundOpen();
    findUndo.push(keep => { if (!keep) findSoundShut(); });
  }
  if (window.__fitMenus) window.__fitMenus();
}
function findShow(c){
  findTmpDone(false); closePops();
  findShown = c || null;
  if (c && c.members) c = c.members[c.pick];
  const el = c && c.el();
  if (!el || c.kind === 'help') { findRing(null); findPlace(); return; }
  findReveal(el);
  findRing(c.gk || el);
  try { el.scrollIntoView({block: 'nearest', inline: 'nearest'}); } catch (e) {}
  findPlace();
}
/* the search box stays where it is (Samuel 2026-12-05): in the middle, a third of the way down the screen, so it never jumps about;
   the menus and panels it shows open under it */
function findPlace(){
  const pop = $('#findPop'); if (!pop || pop.hidden) return;
  const emb = EMBED && DOCK;
  const vTop = emb ? Math.max(0, -DOCK.top) : 0;
  const vH = emb ? Math.max(320, DOCK.vh - Math.max(0, DOCK.top)) : window.innerHeight;
  const tph = parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--tph')) || 56;
  pop.style.position = emb ? 'absolute' : 'fixed';
  /* on a phone the page can be wider than the screen, and the keyboard takes the lower half: go by what is really in view */
  const vv = !emb && window.visualViewport ? window.visualViewport : null;
  const vL = vv ? vv.offsetLeft : 0, vW = vv ? vv.width : window.innerWidth, vT = vTop + (vv ? vv.offsetTop : 0), vH2 = vv ? vv.height : vH;
  const kbd = vv && vv.height < window.innerHeight - 120;   /* the on-screen keyboard is up */
  pop.style.maxWidth = Math.min(560, vW - 24) + 'px';
  pop.style.bottom = 'auto'; pop.style.right = 'auto'; pop.style.transform = 'none';
  const w = pop.offsetWidth;
  pop.style.left = Math.round(vL + (vW - w) / 2) + 'px';
  const top = kbd ? vT + 8 : vT + Math.max(64, Math.round(vH2 / 3));
  pop.style.top = top + 'px';
  const list = $('#findList'), head = pop.querySelector('.findhead');
  if (list) list.style.maxHeight = Math.max(150, vT + vH2 - top - (head ? head.offsetHeight : 44) - (kbd ? 12 : tph + 18)) + 'px';
}
window.addEventListener('resize', () => findPlace());
if (window.visualViewport) window.visualViewport.addEventListener('resize', () => findPlace());

/* ---- using a command ---- */
function findFire(key){ document.body.dispatchEvent(new KeyboardEvent('keydown', Object.assign({bubbles: true, cancelable: true}, key))); }
/* a setting (a choice of a row, an on/off switch, a menu choice) is set and then shown where it lives: its menu stays open, the control lit */
const findIsSetting = c => { const el = c.el(); return !!el && (c.kind === 'option' || !!c.gk || (el.tagName === 'INPUT' && (el.type === 'checkbox' || el.type === 'radio')) || (el.tagName === 'BUTTON' && el.hasAttribute('aria-pressed'))); };
function findLight(el){ if (!el) return; findRing(el); clearTimeout(spotTimer); spotTimer = setTimeout(clearSpotlight, 2600); }
/* the name of a row: only show where it is */
function findGoTo(row){
  const c = row.members ? row.members[row.pick] : row, el = c && c.el();
  if (!el || c.kind === 'help' || c.kind === 'key' || c.kind === 'fn') { findRun(c); return; }
  const why = findAvail(c); if (why && !/^open it first/.test(why)) { toast(c.name + ': ' + why + '.'); return; }
  findReveal(el); findUndo = [];
  closeFindPop(true);
  try { el.scrollIntoView({block: 'nearest', inline: 'nearest'}); } catch (e) {}
  findLight(c.gk || el);
}
/* one choice of a row: set it; the search stays open, so the next choice can be tried */
/* a colour choice shows its colour in the search too */
const swDot = m => { const el = m.el(); const c = el && el.classList && el.classList.contains('swatch') ? el.style.getPropertyValue('--c') : ''; return c ? `<i class="fi-dot" style="background:${esc(c)}"></i>` : ''; };
function findChip(row, j){
  const c = row.members[j]; if (!c) return;
  const why = findAvail(c); if (why) { toast(c.name + ': ' + why + '.'); return; }
  row.pick = j;
  const el = c.el();
  findReveal(el);
  if (c.kind === 'option') { el.value = c.opt.value; el.dispatchEvent(new Event('input', {bubbles: true})); el.dispatchEvent(new Event('change', {bubbles: true})); }
  else el.click();
  setTimeout(() => { const pop = $('#findPop'); if (!pop || pop.hidden) return; findRing(c.gk || el); renderFindList(true); const inp = $('#findInput'); if (inp) inp.focus({preventScroll: true}); }, 30);
}
function findRun(c){
  if (!c) return;
  if (c.members) c = c.members[c.pick];
  const why = findAvail(c);
  if (why) { toast(c.name + ': ' + why + '.'); return; }
  const el = c.el();
  const keepOpen = c.kind === 'menu' || c.kind === 'focus' || findIsSetting(c);
  if (c.kind === 'help') { closeFindPop(); spotlightFeature(c.help); return; }
  if (c.kind === 'fn') { closeFindPop(); c.run(); return; }
  if (keepOpen && el) { findReveal(el); }
  const undo = findUndo; findUndo = [];
  closeFindPop(true);
  if (keepOpen) { findUndo = []; } else { undo.forEach(f => { try { f(false); } catch (e) {} }); closePops(); }
  if (c.kind === 'key') { findFire(c.key); }
  else if (c.kind === 'option') { el.value = c.opt.value; el.dispatchEvent(new Event('input', {bubbles: true})); el.dispatchEvent(new Event('change', {bubbles: true})); }
  else if (c.kind === 'focus') { try { el.focus({preventScroll: false}); if (el.select && el.type !== 'range') el.select(); if (el.tagName === 'SELECT' && el.showPicker) el.showPicker(); } catch (e) {} }
  else if (c.kind === 'menu') { /* stays open, lit for a moment */ el.classList.add('spot-ring'); clearTimeout(spotTimer); spotTimer = setTimeout(clearSpotlight, 2600); }
  else { el.click(); if (document.activeElement && document.activeElement !== document.body && document.activeElement.blur) document.activeElement.blur(); }
  if (findIsSetting(c)) findLight(c.gk || el);
}

/* ---- the search box ---- */
const FIND_EMPTY = ['editBtn', 'restBtn', 'dotBtn', 'colBtn', 'ligBtn', 'play', 'undo', 'libBtn', 'toggleSet'];
/* a row of the list: a single command, or one setting with all its choices ({members, pick}) */
function findRows(scored){
  const rows = [], byKey = new Map();
  for (const c of scored) {
    if (!c.gk) { rows.push(c); continue; }
    let row = byKey.get(c.gk);
    if (!row) {
      const members = findCmds.filter(x => x.gk === c.gk && x.chip);
      if (members.length < 2) { rows.push(c); continue; }
      const cur = members.findIndex(x => findState(x) === 'current' || findState(x) === 'on');
      row = {members, name: c.gname, path: c.path, keys: '', pick: c.chip ? members.indexOf(c) : Math.max(0, cur), cur};
      byKey.set(c.gk, row); rows.push(row);
    }
  }
  return rows;
}
function findRank(q){
  if (!q) return findRows(FIND_EMPTY.map(id => findCmds.find(c => c.id === id)).filter(Boolean));
  const qn = fzNorm(q);
  return findRows(findCmds.map(c => {
    let s = fzScore(q, c.words); if (!s) return {c, s: 0};
    const nn = fzNorm(c.name);
    if (nn === qn) s += 30; else if (nn.startsWith(qn)) s += 14; else if (nn.includes(qn)) s += 7;
    s += c.prio - nn.length * .08;
    if (findAvail(c)) s -= 14;
    return {c, s};
  }).filter(x => x.s > 0).sort((a, b) => b.s - a.s).filter((x, i, all) => x.s >= all[0].s * .45).slice(0, 40).map(x => x.c)).slice(0, 10);
}
/* the control a result carries in the list itself (Samuel 2026-12-05: every setting can be changed in the search) */
function findCtrlOf(c){
  if (!c || c.members || c.kind === 'option') return '';
  const el = c.el(); if (!el) return '';
  /* a button that is simply on or off */
  if (el.tagName === 'BUTTON' && el.hasAttribute('aria-pressed') && !grpOf(el) && !c.acts && findIsSetting(c)) return 'check';
  if (el.tagName !== 'INPUT') return '';
  if (el.type === 'range') return 'range';
  if (el.type === 'color') return 'color';
  if (el.type === 'number') return 'number';
  if (el.type === 'checkbox') return 'check';
  if ((el.type === 'text' || el.type === 'search') && !/^libQ|openQ$/.test(el.id)) return 'text';
  return '';
}
const isOn = el => el.type === 'checkbox' ? el.checked : el.getAttribute('aria-pressed') === 'true';
const fmtNum = v => { const n = +v; return isFinite(n) ? String(Math.round(n * 100) / 100) : String(v); };
function findCtrlHtml(c, i){
  const el = c.el(), k = findCtrlOf(c), a = n => el.getAttribute(n) != null ? ` ${n}="${esc(el.getAttribute(n))}"` : '';
  if (k === 'range') return `<div class="fi-ctrl"><input type="range" class="fi-in" data-fi="${i}"${a('min')}${a('max')}${a('step')} value="${esc(el.value)}" aria-label="${esc(c.name)}"><output class="fi-val">${esc(fmtNum(el.value))}</output></div>`;
  if (k === 'number') return `<div class="fi-ctrl"><button type="button" class="fi-chip fi-step" data-fi="${i}" data-step="-1" aria-label="Less">−</button><input type="number" class="fi-in fi-num" data-fi="${i}"${a('min')}${a('max')}${a('step')}${a('placeholder')} value="${esc(el.value)}" aria-label="${esc(c.name)}"><button type="button" class="fi-chip fi-step" data-fi="${i}" data-step="1" aria-label="More">+</button></div>`;
  if (k === 'color') return `<div class="fi-ctrl"><input type="color" class="fi-in fi-color" data-fi="${i}" value="${esc(el.value)}" aria-label="${esc(c.name)}"></div>`;
  if (k === 'text') return `<div class="fi-ctrl"><input type="text" class="fi-in fi-text" data-fi="${i}" value="${esc(el.value)}"${a('placeholder')} aria-label="${esc(c.name)}"></div>`;
  if (k === 'check') { const on = isOn(el); return `<div class="fi-chips"><button type="button" class="fi-chip" data-fi="${i}" data-chk="1" aria-pressed="${String(on)}">On</button><button type="button" class="fi-chip" data-fi="${i}" data-chk="0" aria-pressed="${String(!on)}">Off</button></div>`; }
  return '';
}
/* a change made in the list goes to the control itself, as if it were moved there */
function findSetCtrl(c, v, done){
  const el = c.el(); if (!el) return;
  if (findAvail(c) && !/^open it first/.test(findAvail(c))) { toast(c.name + ': ' + findAvail(c) + '.'); return; }
  if (el.type === 'number' && v !== '') { const n = +v, mn = el.min !== '' ? +el.min : -Infinity, mx = el.max !== '' ? +el.max : Infinity; if (isFinite(n)) v = String(Math.min(mx, Math.max(mn, n))); }
  el.value = v;
  el.dispatchEvent(new Event('input', {bubbles: true}));
  if (done) el.dispatchEvent(new Event('change', {bubbles: true}));
  findRing(el);
}
function renderFindList(keep){
  const inp = $('#findInput'), list = $('#findList');
  if (!inp || !list) return;
  const q = inp.value.trim();
  const was = findMatches;
  findMatches = findRank(q);
  /* after a choice is set the rows stay as they were, with the new state */
  if (keep) findMatches.forEach(r => { if (!r.members) return; const o = was.find(x => x.members && x.members[0] === r.members[0]); if (o) r.pick = o.pick; });
  if (findIdx >= findMatches.length) findIdx = 0;
  list.innerHTML = (q ? '' : `<div class="findtip">Type what you want to do: <b>punctus ad</b> · <b>brevis</b> · <b>flat</b> · <b>barlines</b> · <b>transpose up a tone</b> · <b>export pdf</b></div>`) +
    (findMatches.length ? findMatches.map((c, i) => {
      if (c.members) {
        const pk = c.members[c.pick];
        return `<div class="finditem fgroup${i === findIdx ? ' active' : ''}" data-fi="${i}" role="option" aria-selected="${String(i === findIdx)}">` +
          `<button type="button" class="fi-name" data-go="${i}" title="Show where it is"><span class="fi-title">${esc(c.name)}</span><span class="fi-where">${esc(c.path || 'Anywhere')} ›</span></button>` +
          `<div class="fi-chips" role="group" aria-label="${esc(c.name)}">` + c.members.map((m, j) => {
            const on = findState(m) === 'current' || findState(m) === 'on', off = !!findAvail(m);
            return `<button type="button" class="fi-chip${j === c.pick && i === findIdx ? ' pick' : ''}${off ? ' off' : ''}" data-fi="${i}" data-ch="${j}" aria-pressed="${String(on)}">${swDot(m)}${esc(m.chip)}</button>`;
          }).join('') + `</div>` +
          (i === findIdx ? `<div class="fi-do">${c.members.length > 1 ? '← → choose · ' : ''}↵ ${esc(findDoes(pk))} · the name shows where it is</div>` : '') +
        `</div>`;
      }
      const ck = findCtrlOf(c);
      if (ck) {
        const off = !!findAvail(c) && !/^open it first/.test(findAvail(c));
        return `<div class="finditem fgroup${i === findIdx ? ' active' : ''}${off ? ' off' : ''}" data-fi="${i}" role="option" aria-selected="${String(i === findIdx)}">` +
          `<button type="button" class="fi-name" data-go="${i}" title="Show where it is"><span class="fi-title">${esc(c.name)}</span><span class="fi-where">${esc(c.path || 'Anywhere')} ›</span>${c.keys ? `<kbd>${esc(c.keys)}</kbd>` : ''}</button>` +
          findCtrlHtml(c, i) +
          (i === findIdx ? `<div class="fi-do">${off ? 'Not available: ' + esc(findAvail(c)) : ck === 'check' ? '↵ ' + (isOn(c.el()) ? 'Turn it off' : 'Turn it on') + ' · the name shows where it is' : '↵ or Tab: change it here · the name shows where it is'}</div>` : '') +
        `</div>`;
      }
      const st = findState(c), off = !!findAvail(c);
      return `<button type="button" class="finditem${i === findIdx ? ' active' : ''}${off ? ' off' : ''}" data-fi="${i}" role="option" aria-selected="${String(i === findIdx)}">` +
        `<div class="fi-top"><span class="fi-title">${esc(c.name)}${st ? ` <span class="fi-state">${esc(st)}</span>` : ''}</span>${c.keys ? `<kbd>${esc(c.keys)}</kbd>` : ''}</div>` +
        `<div class="fi-where">${esc(c.path || 'Anywhere')}</div>` +
        (i === findIdx ? `<div class="fi-do">↵ ${esc(findDoes(c))}${!findAvail(c) && (findIsSetting(c) || c.kind === 'menu') ? ' and show where it is' : ''}</div>` : '') +
      `</button>`;
    }).join('') : `<div class="findempty">Nothing matches “${esc(q)}”. Try a word like <b>rest</b>, <b>dot</b>, <b>clef</b>, <b>export</b> or <b>tempo</b>.</div>`);
  const act = list.querySelector('.finditem.active'); if (act) act.scrollIntoView({block: 'nearest'});
  if (!keep) findShow(!q || q.length >= 2 ? findMatches[findIdx] : null);
  findPlace();
}
function openFindPop(){
  const pop = $('#findPop'), inp = $('#findInput');
  if (!pop || !inp) return;
  closePops(); closeHelpOv(); closeFloatingCards(); clearSpotlight();
  findCmds = findBuild(); window.__findCmds = findCmds;
  pop.hidden = false;
  inp.value = ''; findIdx = 0;
  renderFindList();
  inp.focus();
}
function closeFindPop(keepShown){
  const pop = $('#findPop');
  if (pop) pop.hidden = true;
  if (!keepShown) { findTmpDone(false); closePops(); }
  findRing(null); findShown = null;
}
if ($('#findBtn')) $('#findBtn').addEventListener('click', () => {
  const pop = $('#findPop');
  if (pop && !pop.hidden) closeFindPop(); else openFindPop();
});
if ($('#findX')) $('#findX').addEventListener('click', () => closeFindPop());
const inp0 = () => $('#findInput');
if ($('#findInput')) {
  $('#findInput').setAttribute('placeholder', 'What do you want to do? (punctus ad, brevis, flat, barlines …)');
  $('#findInput').addEventListener('input', () => { findIdx = 0; renderFindList(); });
  $('#findInput').addEventListener('keydown', e => {
    e.stopPropagation();
    if (e.key === 'Escape') { e.preventDefault(); closeFindPop(); return; }
    if (e.key === 'Tab' && !e.shiftKey && findCtrlOf(findMatches[findIdx]) && findCtrlOf(findMatches[findIdx]) !== 'check') { e.preventDefault(); const box = $('#findList').querySelector(`.fi-in[data-fi="${findIdx}"]`); if (box) box.focus(); return; }
    if (e.key === 'ArrowDown' || (e.key === 'Tab' && !e.shiftKey)) { e.preventDefault(); if (findMatches.length) { findIdx = (findIdx + 1) % findMatches.length; renderFindList(); } return; }
    if (e.key === 'ArrowUp' || (e.key === 'Tab' && e.shiftKey)) { e.preventDefault(); if (findMatches.length) { findIdx = (findIdx + findMatches.length - 1) % findMatches.length; renderFindList(); } return; }
    const row = findMatches[findIdx];
    if ((e.key === 'ArrowRight' || e.key === 'ArrowLeft') && row && row.members && inp0().selectionStart === inp0().value.length && inp0().selectionEnd === inp0().value.length) {
      e.preventDefault(); const n = row.members.length; row.pick = (row.pick + (e.key === 'ArrowRight' ? 1 : n - 1)) % n; renderFindList(true); findShow(row); return;
    }
    if (e.key === 'Enter' && row) {
      e.preventDefault();
      const ck = findCtrlOf(row);
      if (ck === 'check') { row.el().click(); findRing(row.el()); renderFindList(true); return; }
      if (ck) { const box = $('#findList').querySelector(`.fi-in[data-fi="${findIdx}"]`); if (box) { box.focus(); if (box.select && box.type !== 'range') box.select(); } return; }
      findRun(row);
    }
  });
}
if ($('#findList')) {
  $('#findList').addEventListener('mousemove', e => { if (e.buttons || (document.activeElement && document.activeElement.closest && document.activeElement.closest('#findList .fi-in'))) return; const b = e.target.closest('[data-fi]'); if (b && +b.dataset.fi !== findIdx && e.movementX + e.movementY !== 0) { findIdx = +b.dataset.fi; renderFindList(); } });
  const L = $('#findList');
  /* the controls in the list: their keys stay theirs (no shortcuts of the app), Escape goes back to the search */
  L.addEventListener('keydown', e => {
    const box = e.target.closest('.fi-in'); if (!box) return;
    e.stopPropagation();
    if (e.key === 'Escape' || (e.key === 'Enter' && box.type !== 'range')) { e.preventDefault(); if (e.key === 'Enter') { const c = findMatches[+box.dataset.fi]; if (c) findSetCtrl(c, box.value, true); } $('#findInput').focus(); }
  });
  L.addEventListener('input', e => {
    const box = e.target.closest('.fi-in'); if (!box) return; const c = findMatches[+box.dataset.fi]; if (!c) return;
    if (box.type === 'range') { findSetCtrl(c, box.value, false); const o = box.parentNode.querySelector('.fi-val'); if (o) o.textContent = fmtNum(c.el().value); }
    else if ((box.type === 'number' && box.value !== '') || box.type === 'color') findSetCtrl(c, box.value, false);
  });
  L.addEventListener('change', e => {
    const box = e.target.closest('.fi-in'); if (!box) return; const c = findMatches[+box.dataset.fi]; if (!c) return;
    findSetCtrl(c, box.value, true);
    if (box.type === 'number') box.value = c.el().value;
  });
  L.addEventListener('click', e => {
    const sb = e.target.closest('[data-step]');
    if (sb) { const c = findMatches[+sb.dataset.fi]; if (!c) return; const el = c.el(), box = L.querySelector(`.fi-in[data-fi="${sb.dataset.fi}"]`);
      const stp = +el.step || 1, cur = +(el.value !== '' ? el.value : (el.placeholder || el.min || 0));
      findSetCtrl(c, String(Math.round((cur + stp * +sb.dataset.step) * 1000) / 1000), true); if (box) box.value = el.value; return; }
    const ck = e.target.closest('[data-chk]');
    if (ck) { const c = findMatches[+ck.dataset.fi]; if (!c) return; const el = c.el(); if (isOn(el) !== (ck.dataset.chk === '1')) { findReveal(el); el.click(); } findRing(el); findIdx = +ck.dataset.fi; renderFindList(true); $('#findInput').focus({preventScroll: true}); return; }
  });
  $('#findList').addEventListener('click', e => {
    if (e.target.closest('[data-step], [data-chk], .fi-in')) return;
    const ch = e.target.closest('[data-ch]');
    if (ch) { const row = findMatches[+ch.dataset.fi]; if (row && row.members) { findIdx = +ch.dataset.fi; findChip(row, +ch.dataset.ch); } return; }
    const go = e.target.closest('[data-go]');
    if (go) { const row = findMatches[+go.dataset.go]; if (row) findGoTo(row); return; }
    const b = e.target.closest('[data-fi]');
    if (b && findMatches[+b.dataset.fi]) findRun(findMatches[+b.dataset.fi]);
  });
}
document.addEventListener('pointerdown', e => {
  const fp = $('#findPop');
  if (fp && !fp.hidden && !e.target.closest('#findPop, #findBtn')) { closeFindPop(true); findTmpDone(!!e.target.closest('#tpSide, .pop')); }
});
document.head.insertAdjacentHTML('beforeend', '<style>' +
  '.findpop{top:33vh;z-index:400}.pop.find-open>.popbody{display:block !important}' +
  '.finditem.fgroup{cursor:default;padding:6px 10px 8px}.fgroup .fi-name{display:flex;align-items:baseline;justify-content:flex-start;width:100%;gap:8px;flex-wrap:wrap;border:none;background:none;padding:2px 0;margin:0;font:inherit;color:inherit;cursor:pointer;text-align:left;height:auto;min-height:0}' +
  '.fgroup .fi-name:hover .fi-title{text-decoration:underline;text-underline-offset:3px}.fgroup .fi-name .fi-where{color:var(--accent,#8B2E22)}html.dark .fgroup .fi-name .fi-where{color:#E8A090}' +
  '.fi-chips{display:flex;flex-wrap:wrap;gap:5px;margin-top:5px}' +
  '.fi-chip{padding:4px 11px;min-height:30px;height:auto;border-radius:999px;border:1px solid var(--line,rgba(42,34,24,.22));background:transparent;color:inherit;font:inherit;font-size:14px;line-height:1.2;cursor:pointer}' +
  '.fi-chip:hover{border-color:var(--accent,#8B2E22)}.fi-chip.pick{outline:2px solid var(--accent,#8B2E22);outline-offset:1px}' +
  '.fi-dot{display:inline-block;width:12px;height:12px;border-radius:50%;margin-right:6px;vertical-align:-1px;box-shadow:inset 0 0 0 1px rgba(0,0,0,.2)}' +
  '.fi-ctrl{display:flex;align-items:center;gap:8px;margin-top:5px}.fi-ctrl input[type=range]{flex:1;min-width:0;accent-color:var(--accent,#8B2E22)}.fi-val{min-width:3em;text-align:right;font-variant-numeric:tabular-nums;font-size:14px}' +
  '.fi-ctrl .fi-num{width:5.5em;height:32px;text-align:center;font:inherit;font-size:15px;border:1px solid var(--line,rgba(42,34,24,.22));border-radius:8px;background:var(--ground,#FFFDF8);color:inherit}.fi-step{min-width:34px;font-size:17px;padding:2px 8px}' +
  '.fi-ctrl .fi-text{flex:1;min-width:0;height:32px;font:inherit;font-size:15px;padding:3px 8px;border:1px solid var(--line,rgba(42,34,24,.22));border-radius:8px;background:var(--ground,#FFFDF8);color:inherit}html.dark .fi-ctrl .fi-num,html.dark .fi-ctrl .fi-text{background:#1A1510}' +
  '.finditem.fgroup.off .fi-title{opacity:.55}.fi-ctrl .fi-color{width:64px;height:32px;padding:2px;border:1px solid var(--line,rgba(42,34,24,.22));border-radius:8px;background:none}' +
  '.fi-chip[aria-pressed="true"]{background:var(--accent,#8B2E22);border-color:var(--accent,#8B2E22);color:#FAF5EA}.fi-chip.off{opacity:.5}' +
  '.findpop .finditem{text-align:left;align-items:stretch;height:auto;min-height:0;font-size:15px;line-height:1.3;gap:1px}.findpop .fi-title{font-size:15px}.findpop .fi-where{font-size:12.5px;line-height:1.3}.findpop .fi-do{font-size:13px}.findpop .findhead input{height:34px;font-size:16px}.findpop .findx{height:auto;min-height:0}' +
  '.findtip{padding:8px 12px 4px;font-size:12.5px;color:var(--muted,#6B5E4E);line-height:1.5}.findtip b{font-weight:600;color:var(--ink,#2A2218)}html.dark .findtip b{color:#EFE7D8}' +
  '.finditem.off .fi-title{opacity:.55}.finditem.off .fi-where{opacity:.6}' +
  '.fi-state{margin-left:6px;font-size:10.5px;font-weight:600;text-transform:uppercase;letter-spacing:.04em;padding:1px 6px;border-radius:999px;background:color-mix(in srgb,var(--accent,#8B2E22) 14%,transparent);color:var(--accent,#8B2E22);vertical-align:1px}' +
  '.fi-do{font-size:12.5px;line-height:1.35;margin-top:2px;color:var(--accent,#8B2E22)}html.dark .fi-do{color:#E8A090}.finditem.off .fi-do{color:var(--muted,#6B5E4E)}' +
'</style>');

/* Help & Glossary Modal (?) */
let helpCat = 'All';
const HELP_CATS = ['All', 'Getting started', 'Note Input', 'Mensural', 'Plainchant', 'Apparatus', 'Sound & Playback', 'View & Files', 'Export & Share', 'Shortcuts'];
function renderHelp(){
  const catsEl = $('#helpCats'), listEl = $('#helpList'), qEl = $('#helpSearch');
  if (!catsEl || !listEl) return;
  const q = qEl ? qEl.value.trim() : '';
  catsEl.innerHTML = HELP_CATS.map(c => `<button type="button" class="fc-chip" data-hcat="${c}" aria-pressed="${String(c === helpCat)}">${c}</button>`).join('');
  const filtered = HELP_ENTRIES
    .filter(it => helpCat === 'All' || it.cat === helpCat)
    .map(it => ({it, sc: scoreMatch(it, q)}))
    .filter(x => x.sc > 0)
    .sort((a, b) => q ? b.sc - a.sc : 0)
    .map(x => x.it);
  listEl.innerHTML = filtered.length ? filtered.map(it =>
    `<article class="helpcard">` +
      `<div class="hc-head"><h3>${esc(it.title)}</h3><span class="hc-cat">${esc(it.cat)}</span>${it.keys ? `<kbd>${esc(it.keys)}</kbd>` : ''}</div>` +
      `<p>${esc(it.desc)}</p>` +
      `<div class="hc-foot"><span class="hc-where">${esc(it.where)}</span><button type="button" class="chbtn" data-spot="${esc(it.id)}">Show me where →</button></div>` +
    `</article>`
  ).join('') : `<div class="findempty">No glossary entry matches “${esc(q)}”.</div>`;
}
function openHelpOv(){
  const ov = $('#helpOv'), inp = $('#helpSearch');
  if (!ov) return;
  closePops(); closeFindPop(); closeFloatingCards();
  ov.hidden = false;
  if (inp) inp.value = '';
  helpCat = 'All';
  renderHelp();
  if (inp) inp.focus();
}
function closeHelpOv(){
  const ov = $('#helpOv');
  if (ov) ov.hidden = true;
}
if ($('#helpBtn')) $('#helpBtn').addEventListener('click', openHelpOv);
/* Feedback (Help → Send feedback): just a text, no account or address needed, sent by FormSubmit to Samuel's mailbox.
   FEEDBACK_ID is FormSubmit's secret code for that mailbox (never the address itself). Until it is filled in, Send opens
   GitHub's New issue page with the text instead */
const FEEDBACK_ID = '';
const FEEDBACK_REPO = 'https://github.com/samuelreidnavarro/samuelreidnavarro.github.io/issues/new';
if ($('#fbBtn')) {
  const box = $('#fbBox'), txt = $('#fbText'), msg = $('#fbMsg'), send = $('#fbSend');
  $('#fbBtn').addEventListener('click', () => {
    box.hidden = !box.hidden; $('#fbBtn').setAttribute('aria-expanded', String(!box.hidden));
    if (!box.hidden) { msg.textContent = ''; txt.focus(); }
  });
  txt.addEventListener('keydown', e => e.stopPropagation());
  box.addEventListener('submit', async e => {
    e.preventDefault();
    const text = txt.value.trim();
    if (!text) { msg.textContent = 'Write something first.'; return; }
    if ($('#fbHoney').value) return;
    const title = APP.name + ' feedback: ' + text.split('\n')[0].slice(0, 70);
    const body = text + '\n\n---\n' + APP.name + (piece && piece.title ? ' · ' + piece.title : '');
    if (!FEEDBACK_ID) {
      window.open(FEEDBACK_REPO + '?title=' + encodeURIComponent(title) + '&body=' + encodeURIComponent(body), '_blank', 'noopener');
      msg.textContent = 'GitHub opened in a new tab: press Create there to send it. Thank you!';
      return;
    }
    send.disabled = true; msg.textContent = 'Sending…';
    try {
      const r = await fetch('https://formsubmit.co/ajax/' + FEEDBACK_ID, {method: 'POST', headers: {'Content-Type': 'application/json', Accept: 'application/json'},
        body: JSON.stringify({_subject: title, _template: 'box', _captcha: 'false', app: APP.name, piece: (piece && piece.title) || '', message: text})});
      const j = await r.json().catch(() => ({}));
      if (!r.ok || String(j.success) !== 'true') throw new Error(j.message || r.status);
      txt.value = ''; msg.textContent = 'Thank you! Your message was sent.';
    } catch (err) { msg.textContent = 'It could not be sent. Please try again later.'; }
    send.disabled = false;
  });
}
if ($('#helpX')) $('#helpX').addEventListener('click', closeHelpOv);
if ($('#helpOv')) $('#helpOv').addEventListener('click', e => { if (e.target === $('#helpOv')) closeHelpOv(); });
if ($('#helpCats')) $('#helpCats').addEventListener('click', e => {
  const b = e.target.closest('[data-hcat]'); if (!b) return;
  helpCat = b.dataset.hcat; renderHelp();
});
if ($('#helpSearch')) {
  $('#helpSearch').addEventListener('input', renderHelp);
  $('#helpSearch').addEventListener('keydown', e => {
    e.stopPropagation();
    if (e.key === 'Escape') { e.preventDefault(); closeHelpOv(); }
  });
}
if ($('#helpList')) $('#helpList').addEventListener('click', e => {
  const b = e.target.closest('[data-spot]');
  if (!b) return;
  const it = HELP_ENTRIES.find(x => x.id === b.dataset.spot);
  if (it) spotlightFeature(it);
});

/* Global shortcuts for Finder (⌘K / Ctrl+K / /) and Help (? / F1) */
document.addEventListener('keydown', e => {
  const inField = e.target && e.target.closest && e.target.closest('input, textarea, select');
  if ((e.metaKey || e.ctrlKey) && (e.key === 'k' || e.key === 'K')) {
    e.preventDefault(); e.stopImmediatePropagation();
    const fp = $('#findPop');
    if (fp && !fp.hidden) closeFindPop(); else openFindPop();
    return;
  }
  if (e.key === 'Escape') {
    if ($('#spotTip') && !$('#spotTip').hidden) { clearSpotlight(); return; }
    if ($('#helpOv') && !$('#helpOv').hidden) { e.preventDefault(); closeHelpOv(); return; }
    if ($('#findPop') && !$('#findPop').hidden) { e.preventDefault(); closeFindPop(); return; }
    if ($('#critDrawer') && !$('#critDrawer').hidden) { e.preventDefault(); $('#critDrawer').hidden = true; return; }
    if (($('#margCard') && !$('#margCard').hidden) || ($('#ossiaCard') && !$('#ossiaCard').hidden)) { e.preventDefault(); closeFloatingCards(); return; }
  }
  if (inField) return;
  if (e.key === '?' || e.key === 'F1') { e.preventDefault(); e.stopImmediatePropagation(); openHelpOv(); return; }
  if (e.key === '/' && !e.ctrlKey && !e.metaKey && !e.altKey) { e.preventDefault(); e.stopImmediatePropagation(); openFindPop(); return; }
}, true);

document.head.insertAdjacentHTML('beforeend', '<style>' +
  '#pages svg{user-select:none;-webkit-user-select:none}' +
  '#pages .sf-badge{fill:var(--accent,#8B2E22);font-family:Georgia,serif;font-weight:700}html.no-unprint #pages .sf-badge{display:none}@media print{#pages .sf-badge{display:none}}' +
  '#pages .orig-lyr{fill:var(--muted,#6B5E4E);font-style:italic;font-family:"IM Fell English",Georgia,serif;cursor:text}' +
  '#pages .orig-lyr:hover{fill:var(--accent,#8B2E22)}' +
  '.orig-lyrin{position:absolute;z-index:70;padding:1px 6px;border:1.5px solid var(--accent,#8B2E22);border-radius:6px;background:var(--surface,#FFFDF8);color:var(--ink,#2A2218);font-family:"IM Fell English",Georgia,serif;font-style:italic;text-align:center;box-shadow:0 6px 18px -6px rgba(42,34,24,.35);outline:none;box-sizing:border-box}' +
  '#pages .lacuna rect{fill:rgba(139,46,34,.08);stroke:var(--accent,#8B2E22);stroke-width:.12;stroke-dasharray:.4 .25}' +
  '#pages .lacuna text{fill:var(--accent,#8B2E22);font-style:italic;font-family:Georgia,serif}' +
  '#pages .ann-badge{cursor:pointer}#pages .ann-badge rect{fill:var(--accent,#8B2E22)}#pages .ann-badge:hover rect{filter:brightness(1.15)}#pages .ann-badge text{fill:#FAF5EA;font-family:sans-serif;font-weight:700}' +
  '#pages .var-br{cursor:pointer}#pages .var-br path{stroke:var(--accent,#8B2E22);opacity:.65}#pages .var-br .var-pill{fill:var(--surface,#FAF5EA);stroke:var(--accent,#8B2E22);stroke-width:.12}#pages .var-br:hover .var-pill{fill:var(--accent,#8B2E22)}#pages .var-br text{fill:var(--accent,#8B2E22);font-family:sans-serif;font-weight:600}#pages .var-br:hover text{fill:#FAF5EA}' +
  '.floatcard{position:absolute;z-index:78;width:320px;max-width:calc(100vw - 24px);padding:12px;border-radius:12px;border:1px solid var(--line,rgba(42,34,24,.22));background:var(--surface,#FAF5EA);color:var(--ink,#2A2218);box-shadow:0 16px 38px -10px rgba(42,34,24,.45);display:flex;flex-direction:column;gap:8px;box-sizing:border-box}' +
  '.floatcard.ossiacard{width:420px;max-width:calc(100vw - 24px)}' +
  'html.dark .floatcard,html.dark .critdrawer,html.dark .findpop,html.dark .helpbox{background:#231D16;color:#EFE7D8;border-color:rgba(255,245,230,.16)}' +
  '.floatcard[hidden],.critdrawer[hidden],.findpop[hidden],.helpov[hidden],.spottip[hidden]{display:none !important}' +
  '.fc-head{display:flex;align-items:flex-start;justify-content:space-between;gap:8px}' +
  '.fc-title{font-family:"IM Fell English",Georgia,serif;font-size:17px;line-height:1.15}' +
  '.fc-sub{font-size:12px;color:var(--muted,#6B5E4E);margin-top:2px}' +
  '.fc-x,.findx,.helpx{border:none;background:none;color:var(--muted);font-size:20px;line-height:1;cursor:pointer;padding:2px 6px;border-radius:6px}' +
  '.fc-x:hover,.findx:hover,.helpx:hover{background:rgba(139,46,34,.12);color:var(--accent,#8B2E22)}' +
  '.fc-cats,.ossia-tabs,.helpcats{display:flex;flex-wrap:wrap;gap:5px}' +
  '.fc-chip{padding:3px 9px;border-radius:999px;border:1px solid var(--line,rgba(42,34,24,.2));background:transparent;color:var(--ink,#2A2218);font:inherit;font-size:12.5px;cursor:pointer}' +
  '.fc-chip[aria-pressed="true"]{background:var(--accent,#8B2E22);color:#FAF5EA;border-color:var(--accent,#8B2E22)}' +
  '.fc-ta{width:100%;min-height:74px;padding:7px 9px;border:1px solid var(--line,rgba(42,34,24,.22));border-radius:8px;background:var(--ground,#FFFDF8);color:var(--ink,#2A2218);font:inherit;font-size:14px;resize:vertical;box-sizing:border-box}' +
  'html.dark .fc-ta{background:#1A1510;color:#EFE7D8}' +
  '.fc-foot{display:flex;align-items:center;gap:6px;flex-wrap:wrap}' +
  '.ossia-stage{border:1px solid var(--line,rgba(42,34,24,.16));border-radius:8px;background:var(--ground,#FAF5EA);padding:6px;overflow-x:auto}' +
  'html.dark .ossia-stage{background:#1B1611}' +
  '.ossia-svg{display:block;height:86px;width:auto;min-width:100%}.ossia-svg .staff{stroke:var(--staff,#8B2E22)}.ossia-svg .ink,.ossia-svg .ledger{fill:var(--ink,#2A2218);stroke:var(--ink,#2A2218)}.ossia-svg .ossia-selbg{fill:rgba(180,82,36,.22);stroke:var(--accent,#8B2E22);stroke-width:.1}' +
  '.ossia-ctrls{display:flex;flex-wrap:wrap;align-items:center;gap:4px}' +
  '.critdrawer{position:fixed;top:64px;right:14px;bottom:76px;width:330px;max-width:calc(100vw - 28px);z-index:82;padding:14px;border-radius:12px;border:1px solid var(--line,rgba(42,34,24,.22));background:var(--surface,#FAF5EA);color:var(--ink,#2A2218);box-shadow:0 16px 40px -10px rgba(42,34,24,.45);display:flex;flex-direction:column;gap:10px;box-sizing:border-box}' +
  '.crit-body{flex:1;overflow:auto;display:flex;flex-direction:column;gap:8px;padding-right:2px}' +
  '.crit-item{padding:8px 10px;border-radius:8px;border:1px solid var(--line,rgba(42,34,24,.15));background:var(--ground,#FFFDF8);cursor:pointer;transition:border-color .12s}' +
  'html.dark .crit-item{background:#1A1510}.crit-item:hover{border-color:var(--accent,#8B2E22)}' +
  '.crit-meta{display:flex;align-items:center;gap:6px;font-size:12.5px;margin-bottom:4px}' +
  '.crit-num{display:inline-flex;align-items:center;justify-content:center;width:18px;height:18px;border-radius:4px;background:var(--accent,#8B2E22);color:#FAF5EA;font-size:11px;font-weight:700}' +
  '.crit-cat{margin-left:auto;font-size:11px;padding:1px 6px;border-radius:999px;background:rgba(139,46,34,.12);color:var(--accent,#8B2E22)}' +
  '.crit-txt{font-size:13.5px;line-height:1.4}.crit-empty{font-size:13.5px;color:var(--muted);text-align:center;padding:24px 8px;line-height:1.5}' +
  /* Feature Finder Popover & Spotlight */
  '.findpop{position:fixed;top:58px;left:50%;transform:translateX(-50%);width:480px;max-width:calc(100vw - 24px);z-index:400;border-radius:12px;border:1px solid var(--line,rgba(42,34,24,.24));background:var(--surface,#FAF5EA);color:var(--ink,#2A2218);box-shadow:0 18px 44px -10px rgba(42,34,24,.45);overflow:hidden}' +
  '.findhead{display:flex;align-items:center;gap:8px;padding:9px 12px;border-bottom:1px solid var(--line,rgba(42,34,24,.15))}' +
  '.findhead svg{width:18px;height:18px;color:var(--muted);flex:none}' +
  '.findhead input{flex:1;border:none;background:transparent;color:inherit;font:inherit;font-size:15px;outline:none}' +
  '.findlist{max-height:340px;overflow:auto;padding:6px}' +
  '.finditem{display:flex;flex-direction:column;gap:2px;width:100%;text-align:left;padding:8px 10px;border:none;border-radius:8px;background:transparent;color:inherit;font:inherit;cursor:pointer}' +
  '.finditem:hover,.finditem.active{background:color-mix(in srgb,var(--accent,#8B2E22) 12%,transparent)}' +
  '.fi-top{display:flex;align-items:center;justify-content:space-between;gap:8px}.fi-title{font-weight:600;font-size:14px}.fi-where{font-size:12px;color:var(--muted,#6B5E4E)}' +
  '.findempty{padding:18px 12px;text-align:center;color:var(--muted);font-size:13.5px}' +
  '.finditem kbd,.helpcard kbd,.spottip kbd{font-family:ui-monospace,SFMono-Regular,Menlo,monospace;font-size:11px;padding:1px 6px;border-radius:5px;border:1px solid var(--line,rgba(42,34,24,.22));background:rgba(42,34,24,.06);color:inherit}' +
  '@keyframes spotPulse{0%,100%{box-shadow:0 0 0 3px var(--accent,#8B2E22),0 0 0 7px rgba(139,46,34,.28)}50%{box-shadow:0 0 0 4px var(--accent,#8B2E22),0 0 0 13px rgba(139,46,34,.08)}}' +
  '.spot-ring{position:relative;z-index:90 !important;border-radius:7px;animation:spotPulse 1.15s ease-in-out infinite !important;outline:2px solid var(--accent,#8B2E22) !important;outline-offset:2px}' +
  '.spottip{position:fixed;z-index:96;max-width:300px;padding:8px 12px;border-radius:9px;background:var(--accent,#8B2E22);color:#FAF5EA;font-size:13px;line-height:1.35;box-shadow:0 12px 28px -6px rgba(42,34,24,.5);pointer-events:none}' +
  '.spottip .spot-sub{font-size:11.5px;opacity:.88;margin-top:2px}.spottip kbd{border-color:rgba(255,255,255,.35);background:rgba(255,255,255,.15);color:#FAF5EA}' +
  /* Help & Glossary Modal */
  '.helpov{position:fixed;inset:0;z-index:94;background:rgba(24,18,12,.48);-webkit-backdrop-filter:blur(4px);backdrop-filter:blur(4px);display:flex;align-items:center;justify-content:center;padding:18px;box-sizing:border-box}' +
  '.helpbox{width:720px;max-width:100%;max-height:84vh;border-radius:14px;border:1px solid var(--line,rgba(42,34,24,.22));background:var(--surface,#FAF5EA);color:var(--ink,#2A2218);box-shadow:0 24px 60px -12px rgba(0,0,0,.45);display:flex;flex-direction:column;gap:10px;padding:16px 18px;box-sizing:border-box}' +
  '.helphead{display:flex;align-items:center;gap:10px;flex-wrap:wrap}.helphead h2{margin:0;font-family:"IM Fell English",Georgia,serif;font-size:22px;font-weight:400}' +
  '.helphead input{flex:1;min-width:200px;height:34px;padding:0 11px;border:1px solid var(--line,rgba(42,34,24,.22));border-radius:8px;background:var(--ground,#FFFDF8);color:inherit;font:inherit;font-size:14px;outline:none}' +
  'html.dark .helphead input{background:#1A1510}' +
  '.helplist{flex:1;overflow:auto;display:grid;grid-template-columns:repeat(auto-fill,minmax(300px,1fr));gap:10px;padding-right:4px}' +
  '.helpcard{padding:11px 13px;border-radius:10px;border:1px solid var(--line,rgba(42,34,24,.15));background:var(--ground,#FFFDF8);display:flex;flex-direction:column;gap:6px}' +
  'html.dark .helpcard{background:#1A1510}' +
  '.hc-head{display:flex;align-items:center;gap:6px;flex-wrap:wrap}.hc-head h3{margin:0;font-size:15px;font-weight:600;flex:1}' +
  '.hc-cat{font-size:10.5px;text-transform:uppercase;letter-spacing:.04em;color:var(--muted);padding:1px 6px;border-radius:999px;background:rgba(42,34,24,.06)}' +
  '.helpcard p{margin:0;font-size:13.2px;line-height:1.45;color:var(--ink,#2A2218);opacity:.9}' +
  '.hc-foot{display:flex;align-items:center;justify-content:space-between;gap:8px;margin-top:auto;padding-top:4px;border-top:1px solid var(--line,rgba(42,34,24,.1))}' +
  '.hc-where{font-size:11.5px;color:var(--muted,#6B5E4E)}' +
  /* Plainchant bar & SVG */
  '#pages .divhit{cursor:pointer}#pages .divhit:hover line{stroke:var(--accent,#8B2E22)}' +
  '.chbar{position:fixed;left:50%;transform:translateX(-50%);bottom:calc(var(--tph,56px) + 10px);width:min(760px,calc(100vw - 24px));z-index:55;pointer-events:auto;display:flex;flex-direction:column;gap:6px;padding:8px 12px;border-radius:12px;border:1px solid var(--line,rgba(42,34,24,.18));background:color-mix(in srgb,var(--ground,#FAF5EA) 95%,transparent);-webkit-backdrop-filter:blur(10px);backdrop-filter:blur(10px);box-shadow:0 10px 28px -8px rgba(42,34,24,.36);max-width:calc(100vw - 24px);box-sizing:border-box}html.kbd-on .chbar{bottom:calc(var(--tph,56px) + var(--kbh,104px) + 18px)}html.embedded .chbar{position:absolute;bottom:auto;top:var(--chTop,68px)}.chbar #chRaw{flex:1;min-width:0;height:auto;min-height:30px;padding:5px 8px;font-family:ui-monospace,Menlo,Consolas,monospace;font-size:12.5px;line-height:1.35;resize:vertical}html.dark .chbar{background:rgba(34,28,21,.95);box-shadow:0 10px 28px -6px rgba(0,0,0,.65)}.chbar[hidden]{display:none !important}.chbar .chrow{display:flex;flex-wrap:wrap;align-items:center;gap:5px}.chbar .chnote.chdim{opacity:.52}.chbar .chlab{font-size:11px;font-weight:700;text-transform:uppercase;letter-spacing:.05em;color:var(--muted,#6B5E4E);min-width:62px}.chbar input[type=text],.chbar select{height:30px;padding:0 8px;border:1px solid var(--line,rgba(42,34,24,.2));border-radius:7px;background:var(--surface,#FFFDF8);color:var(--ink,#2A2218);font:inherit;font-size:13.5px;box-sizing:border-box}.chbar #chTitle{width:118px}.chbar #chSyl{width:136px}.chbar .chsep{width:1px;height:20px;background:var(--line,rgba(42,34,24,.18));margin:0 2px}.chbar .chseg{display:inline-flex;border:1px solid var(--line,rgba(42,34,24,.2));border-radius:7px;overflow:hidden}.chbar .chseg .chbtn{border:none;border-radius:0}.chbtn{display:inline-flex;align-items:center;justify-content:center;height:30px;min-width:30px;padding:0 9px;border:1px solid var(--line,rgba(42,34,24,.2));border-radius:7px;background:var(--surface,#FFFDF8);color:var(--ink,#2A2218);font:inherit;font-size:13.5px;line-height:1;cursor:pointer;white-space:nowrap}html.dark .chbtn{background:#2D251C;color:#EFE7D8;border-color:rgba(255,245,230,.18)}.chbtn:hover:not(:disabled){background:color-mix(in srgb,var(--accent,#8B2E22) 10%,var(--surface,#FFFDF8))}.chbtn[aria-pressed="true"],.chbtn.chprimary{background:var(--accent,#8B2E22);color:#FAF5EA;border-color:var(--accent,#8B2E22)}.chbtn.chdanger:hover:not(:disabled){background:#A12C1C;color:#FAF5EA;border-color:#A12C1C}.chbtn:disabled{opacity:.38;cursor:default}' +
  'html.embedded .findpop{position:absolute;top:calc(var(--visTop,0px) + 56px)}' +
  'html.embedded .helpov{position:absolute;top:var(--visTop,0px);height:var(--visH,100vh);bottom:auto}' +
  'html.embedded .critdrawer{position:absolute;top:calc(var(--visTop,0px) + 60px);height:calc(var(--visH,640px) - 130px);bottom:auto}' +
  'html.embedded .spottip{position:absolute}' +
  '@media print{#chantBar,#margCard,#ossiaCard,#critDrawer,#findPop,#helpOv,#spotTip{display:none !important}}' +
  '</style>');
$('#keepBtn').addEventListener('click', () => {
  if (!piece) return;
  closePops();
  if (pieceKey.startsWith('mine:')) { toast('This score is already kept in My scores.'); return; }
  const text = piece.text || writeKern(piece), undo = ed.undo.slice(), redo = ed.redo.slice();
  const id = mineAdd(piece.title, text);
  try { localStorage.setItem(EKEY(id), text); } catch (e) {}
  loadPiece(id).then(() => { ed.undo = undo; ed.redo = redo; syncEdit(); refreshMine(); toast('Saved to My scores. Changes to this copy are kept.'); });
});
/* Save as (Samuel 2026-12-01): a new score in My scores under a name you give it, with the per-piece settings; you go on in the new one */
if ($('#saveAsBtn')) $('#saveAsBtn').addEventListener('click', () => {
  if (!piece) return;
  closePops();
  const name = (prompt('Save as a new score, named:', (piece.title || 'Untitled') + ' (copy)') || '').trim();
  if (!name) return;
  const old = pieceKey, text = piece.text || writeKern(piece);
  const id = mineAdd(name, text);
  try { localStorage.setItem(EKEY(id), text); } catch (e) {}
  for (const k of CB_PIECE_ITEMS) if (st[k] && typeof st[k] === 'object' && st[k][old] !== undefined) st[k][id] = JSON.parse(JSON.stringify(st[k][old]));
  const prev = prevAll(); if (prev[old]) { prev[id] = prev[old]; prevPut(prev); }
  save();
  loadPiece(id).then(() => {
    setTitle(name);
    ed.undo = []; ed.redo = []; syncEdit(); refreshMine();
    toast(`Saved as “${name}” in ${L.mine}. You are now working in it.`);
  });
});
/* Ctrl/Cmd or Alt with Left/Right move the selection: CBA.key (moveSelection) */
syncEdit();

/* the hand's look (the hand itself, the pendulum and the beat menu are the shared engine's) */
['handOp', 'handSize'].forEach(k => $('#' + k + 'P').addEventListener('input', e => {
  st[k] = +e.target.value; save(); Organ.syncBeat(); }));
/* hovering the hand (or the pendulum) opens a small panel with its size and opacity, like the Sound panel:
   it closes a moment after the pointer leaves; on a touch screen a tap on the hand opens and closes it */
(function(){
  const pop = $('#handPop'), boxes = [$('#handBox'), $('#pendBox')];
  const hov = () => window.matchMedia && matchMedia('(hover:hover)').matches;
  let tm = 0, from = null;
  const place = () => {
    const bx = from && !from.hidden ? from : boxes.find(x => !x.hidden) || boxes[0];
    const b = bx.querySelector('svg > g').getBoundingClientRect();   /* the drawing itself, not its box */
    pop.hidden = false;
    const w = pop.offsetWidth, h = pop.offsetHeight;
    let x = b.left + b.width / 2 - w / 2, y = b.bottom + 4;
    if (y + h > innerHeight - 8) y = Math.max(8, b.top - h - 4);
    pop.style.left = Math.max(8, Math.min(innerWidth - w - 8, x)) + 'px'; pop.style.top = Math.max(8, y) + 'px';
  };
  const show = box => { clearTimeout(tm); if (box) from = box; if (pop.hidden) { $('#handSizeP').value = st.handSize; $('#handOpP').value = st.handOp; place(); } };
  const hide = () => { clearTimeout(tm); tm = setTimeout(() => { if (pop.matches(':hover') || pop.contains(document.activeElement) && document.activeElement.matches(':focus-visible')) return; pop.hidden = true; }, 330); };
  boxes.forEach(bx => { const svg = bx.querySelector('svg');
    svg.addEventListener('mouseover', () => { if (hov()) show(bx); });
    svg.addEventListener('mouseout', e => { if (hov() && !svg.contains(e.relatedTarget)) hide(); });
    svg.addEventListener('click', e => { if (hov()) return; e.stopPropagation(); if (pop.hidden) show(bx); else pop.hidden = true; }); });
  pop.addEventListener('mouseenter', () => { if (hov()) show(); });
  pop.addEventListener('mouseleave', () => { if (hov()) hide(); });
  pop.addEventListener('click', e => e.stopPropagation());
  document.addEventListener('click', () => { pop.hidden = true; });
  document.addEventListener('keydown', e => { if (e.key === 'Escape') pop.hidden = true; });
  /* while the size slider moves, the panel stays under the pointer: it is not re-placed until it opens again */
})();
if ($('#audition')) $('#audition').addEventListener('change', e => { st.audition = e.target.checked; save(); });

/* the music box fills the window (or the visitor's window, when embedded), with the controls above and below it */
function sizeViewer(){
  /* the music fills the window from its own top to the window's bottom; the controls float over it */
  let win = window.innerHeight;
  if (EMBED) { if (DOCK) win = DOCK.vh - DOCK.pageTop; else { try { win = window.top.innerHeight - 200; } catch (e) { win = Math.max(window.screen.availHeight - 360, 600); } } }
  const top = wrapEl.getBoundingClientRect().top + window.scrollY;
  /* with the top controls sticking (CAT Contrapunctus: the Scriptorium starts low on the page), the music box is as tall as the window,
     so that scrolled down the Scriptorium fills it */
  if (APP.stickyTools) { document.documentElement.style.setProperty('--vh', Math.max(380, Math.round(win - 2)) + 'px'); return; }
  document.documentElement.style.setProperty('--vh', Math.max(380, Math.round(win - top - 2)) + 'px');
}
/* Room above the page: the music can be scrolled down past its own top, until the page fills only the lower third of the frame
   (an empty space of two thirds of the frame goes above it; a new piece, or another layout, starts with the page at the top, as before) */
let overKey = '';
function overRoom(){
  if (!viewerEl || !piece) return;
  const vertical = !isHoriz() && viewerEl.classList.contains('frame') && window.matchMedia('(min-width:701px)').matches;
  const h = viewerEl.clientHeight;
  const over = vertical && h > 200 ? Math.max(0, Math.round(h * 2 / 3 - 58)) : 0;
  const prev = +(viewerEl.dataset.over || 0);
  document.documentElement.style.setProperty('--over', over + 'px');
  viewerEl.dataset.over = String(over);
  const key = (typeof pieceKey === 'string' ? pieceKey : '') + '|' + (piece.title || '') + '|' + st.paper + '|' + st.view + '|' + (vertical ? 1 : 0);
  if (key !== overKey) { if (pagesEl.getBoundingClientRect().height > 40) { overKey = key; viewerEl.scrollTop = over; } }
  else if (over !== prev) viewerEl.scrollTop += over - prev;
}
if (window.ResizeObserver) { const ro = new ResizeObserver(() => overRoom()); ro.observe(pagesEl); ro.observe(viewerEl); }

/* Pinching on a trackpad (Ctrl with the wheel; gesture events in Safari) makes the music bigger, not the website:
   pages are magnified; on Web, where the music fills the width, the staves grow instead */
{
  let zRaf = 0;
  const applyZoomFast = () => {
    const G = pageGeom();
    if (G.web || G.fit) { render(); return; }
    const fs = wrapEl.classList.contains('fs'), horiz = isHoriz();
    const Z = Math.max(0.5, Math.min(3, st.zoom || 1));
    const avail = ($('.viewwrap').clientWidth || window.innerWidth) - (horiz ? (window.innerWidth <= 700 ? 60 : 40) : window.innerWidth <= 700 ? 0 : 40);
    const pxmm = 96 / 25.4;
    const availH = Math.max(320, (fs ? window.innerHeight : parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--vh')) || 700) - 60);
    const fitH = horiz ? availH / (G.hmm * pxmm) : Infinity;
    const sc = st.view === 'choir' ? Math.min(2.5, avail / (2 * G.wmm * pxmm)) * Z : Math.min(1.25, avail / (G.wmm * pxmm), fitH) * Z;
    const w = Math.round(G.wmm * pxmm * sc) + 'px', h = Math.round(G.hmm * pxmm * sc) + 'px';
    pagesEl.querySelectorAll('.page').forEach(p => { p.style.width = w; p.style.height = h; });
    viewerEl.classList.toggle('wide', Z > 1.001);
    syncNav(); postHeight();
  };
  /* the spot under the pointer (or the middle of the view) stays where it is while the music grows or shrinks */
  let anchor = null;
  const takeAnchor = (cx, cy) => {
    const vr = viewerEl.getBoundingClientRect();
    if (!isFinite(cx) || !isFinite(cy) || cx < vr.left || cx > vr.right || cy < vr.top || cy > vr.bottom) { cx = vr.left + vr.width / 2; cy = vr.top + Math.min(vr.height, window.innerHeight - vr.top) / 2; }
    const items = navItems(); let el = null, bd = Infinity;
    for (const c of items) { const r = c.getBoundingClientRect(); const d = Math.max(r.left - cx, 0, cx - r.right) + Math.max(r.top - cy, 0, cy - r.bottom); if (d < bd) { bd = d; el = c; } if (!d) break; }
    if (!el) return null;
    const r = el.getBoundingClientRect();
    return {el, i: items.indexOf(el), cx, cy, fx: r.width ? (cx - r.left) / r.width : 0.5, fy: r.height ? (cy - r.top) / r.height : 0.5};
  };
  const keepAnchor = a => {
    if (!a) return;
    let el = a.el; if (!el.isConnected) el = navItems()[a.i]; if (!el) return;
    const r = el.getBoundingClientRect();
    const dx = r.left + a.fx * r.width - a.cx, dy = r.top + a.fy * r.height - a.cy;
    if (Math.abs(dx) > 0.5) viewerEl.scrollLeft += dx;
    if (Math.abs(dy) > 0.5) viewerEl.scrollTop += dy;
  };
  /* one pinch keeps one spot: the anchor is held while the gesture goes on (a page narrower than the window stays centred
     and cannot follow it; once the page is wider, the spot comes back under the fingers) */
  let held = null, heldAt = 0;
  /* On Web the staves themselves grow, which means drawing the whole piece again: far too slow to do on every step of a
     pinch (an iPad stuttered). So while the fingers move, the drawn music is only magnified as a picture around the spot
     under them, and it is drawn once, at its new size, when the pinch ends (or the wheel rests a moment). */
  let live = null, liveT = 0, gesturing = false;
  const settle = () => {
    clearTimeout(liveT); liveT = 0;
    if (!live) return;
    live = null;
    pagesEl.style.transform = ''; pagesEl.style.transformOrigin = ''; pagesEl.style.willChange = '';
    const a = held;
    applyZoomFast();
    if (a && !a.el.isConnected) { const n = navItems()[a.i]; if (n) a.el = n; }
    try { keepAnchor(a); } catch (e) {}
    save();
  };
  const zoomBy = (k, cx, cy) => {
    if (!piece || !isFinite(k) || k <= 0) return;
    const now = performance.now();
    const web = st.paper === 'web';
    if (!live && (!held || now - heldAt > 450 || (isFinite(cx) && Math.hypot(cx - held.cx, cy - held.cy) > 40))) held = takeAnchor(cx, cy);
    heldAt = now; anchor = held;
    if (web) {
      const sb = st.bounds && st.bounds.size; const mn = sb ? sb[0] : 1, mx = sb ? sb[1] : 7;
      if (!live) {
        const r = pagesEl.getBoundingClientRect();
        const ax = held ? held.cx : r.left + r.width / 2, ay = held ? held.cy : r.top + r.height / 2;
        live = {size0: st.size, ox: ax - r.left, oy: ay - r.top};
        pagesEl.style.transformOrigin = live.ox + 'px ' + live.oy + 'px'; pagesEl.style.willChange = 'transform';
      }
      st.size = Math.max(mn, Math.min(mx, Math.round(st.size * k * 100) / 100)); if (st.sizeLock !== 'off') st.noteSize = st.size; rngSync('size');
      if (!zRaf) zRaf = requestAnimationFrame(() => { zRaf = 0; if (live) pagesEl.style.transform = 'scale(' + (st.size / live.size0) + ')'; });
      clearTimeout(liveT); if (!gesturing) liveT = setTimeout(settle, 220);
      return;
    }
    st.zoom = Math.max(0.5, Math.min(3, (st.zoom || 1) * k));
    save();
    if (!zRaf) zRaf = requestAnimationFrame(() => { zRaf = 0; const a = anchor; anchor = null; applyZoomFast(); if (a && held === a && !a.el.isConnected) { const n = navItems()[a.i]; if (n) a.el = n; } try { keepAnchor(a); } catch (e) {} });
  };
  document.addEventListener('wheel', e => { if (!e.ctrlKey) return; e.preventDefault(); zoomBy(Math.exp(-Math.max(-25, Math.min(25, e.deltaY)) * 0.006), e.clientX, e.clientY); }, {passive: false});
  let g0 = 1;
  document.addEventListener('gesturestart', e => { e.preventDefault(); g0 = e.scale || 1; gesturing = true; });
  document.addEventListener('gesturechange', e => { e.preventDefault(); const sc = e.scale || 1; zoomBy(sc / g0, e.clientX, e.clientY); g0 = sc; });
  document.addEventListener('gestureend', e => { e.preventDefault(); gesturing = false; if (live) { clearTimeout(liveT); liveT = setTimeout(settle, 60); } });
  /* scrolling sideways with an ordinary mouse wheel, when the music is one long line */
  viewerEl.addEventListener('wheel', e => {
    if (e.ctrlKey || !viewerEl.classList.contains('wide') || Math.abs(e.deltaX) > Math.abs(e.deltaY)) return;
    if (viewerEl.scrollHeight > viewerEl.clientHeight + 4) return;
    viewerEl.scrollLeft += e.deltaY; e.preventDefault();
  }, {passive: false});
}
/* the frame is always as tall as the window (the old drag grip is gone) */
delete st.frameH;

/* ------------------------------------------------------------------ */
/* Playback: the shared organ (shared/organ.js), every shown voice      */
/* ------------------------------------------------------------------ */
const SEMI = [0, 2, 4, 5, 7, 9, 11];
function midiOf(s){
  const oct = Math.floor(s.step / 7), idx = ((s.step % 7) + 7) % 7;
  return 12 * (oct + 1) + SEMI[idx] + (s.alt || 0);
}
function setPlayIcon(on){
  $('#playIcon').setAttribute('d', on ? 'M2 2h10v10H2Z' : 'M2 1 13 7 2 13Z');
  $('#fsPlayIcon').setAttribute('d', on ? 'M3 2h3v10H3ZM8 2h3v10H8Z' : 'M3 1.5 12.5 7 3 12.5Z');
  $('#fsPlay').setAttribute('aria-label', on ? 'Pause' : 'Play'); $('#fsPlay').title = on ? 'Pause' : 'Play';
  $('#play').setAttribute('aria-label', on ? 'Stop' : 'Play'); $('#play').title = on ? 'Stop (space bar)' : 'Play (space bar)';
}
function stopPlay(){ Organ.stop(); }
/* the beat's note value in minims, as the piece's first sign reads it (O: a perfect brevis; O. or C.: a perfect semibrevis) */
function unitMinims(){
  const top = visibleVoices()[0] || piece.voices[0];
  const mi = mensInfo(metAt(top, 0)), tab = valueTable(mi.T, mi.P, mi.M, mi.X);
  const e = tab.find(x => x[0] === st.unit) || tab[3];
  return e[1] * 2 / mi.p;
}
/* where the music stands, in semibreves */
const playPos = () => (Organ.position() || 0) / 2;
function restartPlay(){ if (!play) return; startPlay(playPos(), true); }
function startPlay(from, again){
  if (!piece) return;
  /* Play starts at the selected note (or the beginning) */
  if (typeof from !== 'number') from = selStart();
  from = Math.max(0, Math.min(from, piece.end));
  const voices = piece.voices.filter(v => vis(v.idx).play !== false);     /* the muted ones stay: their cursor moves, they make no sound */
  if (!voices.length) { toast('Every voice is left out of Playback (Voices).'); return; }
  const top = voices[0], u = unitMinims();
  /* map score time (in semibreves) to playback time (in minims), respecting any Equivalent (M, S, B, L) at sign changes without altering the score's notes */
  const playZones = [];
  {
    const mets = (top.mets || []).slice().sort((a, b) => a.t - b.t);
    let scale = 2, acc = 0, lastT = 0, prevMi = null;
    for (const m of mets) {
      if (m.t > lastT + EPS) { playZones.push({t0: lastT, p0: acc, scale}); acc += (m.t - lastT) * scale; lastT = m.t; }
      const mi = mensInfo(m.sign);
      if (prevMi && mi.eq) {
        const d1 = (nomW(mi.eq, prevMi.T, prevMi.P, prevMi.M, prevMi.X) || 1) / prevMi.p;
        const d2 = (nomW(mi.eq, mi.T, mi.P, mi.M, mi.X) || 1) / mi.p;
        if (d1 > EPS && d2 > EPS) scale = scale * (d1 / d2);
      }
      prevMi = mi;
    }
    playZones.push({t0: lastT, p0: acc, scale});
  }
  /* the other way, for the sideways view that follows the music: playing time (minims) back to the score's time (semibreves), so
     after a sign with an Equivalent the view stays with the music (Samuel 2026-12-01: it fell back toward the start) */
  playToScore = pm => { let z = playZones[0]; for (const q of playZones) if (pm >= q.p0 - EPS) z = q; return z.t0 + (pm - z.p0) / (z.scale || 2); };
  const toPlayT = t => {
    let z = playZones[0];
    for (const q of playZones) if (t >= q.t0 - EPS) z = q;
    return z.p0 + Math.max(0, t - z.t0) * z.scale;
  };
  const events = [];
  voices.forEach(v => {
    const muted = vis(v.idx).play === 'mute';
    for (let k = 0; k < v.syms.length; k++) {
      const s = v.syms[k];
      /* a rest sounds nothing but lights up while it lasts */
      if (s.rest) { const pt = toPlayT(s.t); events.push({id: s.id, t: pt, d: toPlayT(s.t + s.d) - pt, midi: null}); continue; }
      /* tied pieces sound as one note: struck once (where the playing starts, if it starts inside), held to the end */
      let j = k;
      while (v.syms[j].tieNext && v.syms[j + 1] && !v.syms[j + 1].rest && v.syms[j + 1].step === s.step) j++;
      const chainEnd = v.syms[j].t + v.syms[j].d;
      let struck = false;
      for (let q = k; q <= j; q++) {
        const p = v.syms[q], strike = !struck && p.t + p.d > from + EPS, pt = toPlayT(p.t), pd = toPlayT(p.t + p.d) - pt, ph = strike ? toPlayT(chainEnd) - pt : undefined;
        events.push({id: p.id, t: pt, d: pd, midi: muted ? null : midiOf({step: p.step, alt: p.alt === null || p.alt === undefined ? implied(v, p.step, p.t) : p.alt}), silent: !strike, hold: ph, ch: v.idx});
        if (!muted && p.chord && p.chord.length) {
          for (const c of p.chord) events.push({id: p.id, t: pt, d: pd, midi: midiOf({step: c.step, alt: c.alt === null || c.alt === undefined ? implied(v, c.step, p.t) : c.alt}), silent: !strike, hold: ph, ch: v.idx});
        }
        if (strike) struck = true;
      }
      k = j;
    }
  });
  const on = new Set();
  /* which voice each lit note belongs to: the view follows the voice the reader is looking at (Samuel 2026-11-25) */
  const idVi = new Map(); voices.forEach(v => { for (const s of v.syms) idVi.set(s.id, v.idx); });
  followVi = null;
  /* the Mixer: each voice's own sound (or the one for all) and volume */
  const mix = {};
  voices.forEach(v => { const o = vis(v.idx); mix[v.idx] = {reg: mixReg(o), gain: mixGain(o)}; });
  const spec = {
    mix, events, from: toPlayT(from), count: again ? 0 : st.countIn, unit: u, level: 1 / Math.sqrt(Math.max(1, voices.filter(v => vis(v.idx).play === true).length)),
    /* how many beats to the hand's pattern: three under a perfect sign */
    group: bi => { const T = mensInfo(metAt(top, bi * u / 2)).T; return T === 3 ? 3 : 2; },
    groupStart: bi => { let seg = 0; for (const m of top.mets) if (m.t <= bi * u / 2 + EPS) seg = m.t; return Math.round(seg * 2 / u); },
    onLoop: () => startPlay(0, true),     /* a repeat: no count-in again */
    onFrame: (ids, tNow, T) => {
      const now = new Set(ids);
      for (const id of [...on]) if (!now.has(id)) { on.delete(id); document.querySelectorAll('svg g.' + id).forEach(g => g.classList.remove('on')); }
      let first = null; const byVi = new Map();
      for (const id of now) { const gs = document.querySelectorAll('svg g.' + id); if (!on.has(id)) { on.add(id); gs.forEach(g => g.classList.add('on')); } first = first || gs[0]; const vi = idVi.get(id); if (gs[0] && vi !== undefined && !byVi.has(vi)) byVi.set(vi, gs[0]); }
      if (followVi === null && performance.now() >= followHold && byVi.size) followVi = pickFollowVi(byVi);
      const mine = followVi !== null && byVi.get(followVi);
      if (first) { followHand(mine || first); followPlay(mine || first, tNow, T); }
    },
    onStop: () => { followT = 0; wideStop(); }
  };
  if (H.playSpec) H.playSpec(spec);
  Organ.play(spec);
}
/* where Play starts: the selected note, the start of a selected range, the caret, or the beginning */
function selStart(){
  if (!piece) return 0;
  if (ed.range) return ed.range.t0;
  if (ed.picks && ed.picks.length) return Math.min(...ed.picks.map(p => p.t));
  const s = selSym(); if (s) return s.t;
  if (ed.sel) { const v = piece.voices[ed.sel.vi], e = v && v.events[ed.sel.ei]; if (e) return e.t; }
  if (ed.ins) { const v = piece.voices[ed.ins.vi]; if (v) { const e = v.events[ed.ins.ei]; return (e ? e.t : v.end) + (ed.ins.off || 0); } }
  return 0;
}
/* Play always starts from the last selected note (or the beginning), never where Pause stopped (Samuel 2026-11-15) */
let heldAt = null;
function togglePlayHold(){
  selClicked = false; heldAt = null;
  if (play) stopPlay(); else startPlay();
}
/* A click on a note is a new start point, even on the note that is already selected: while playing, the music goes on from it at once;
   after a pause, Play starts there */
let selClicked = false;
pagesEl.addEventListener('pointerdown', e => {
  if (e.button || !e.target.closest || !e.target.closest('g[class^="n"]')) return;
  selClicked = true;
  if (play && ed.on) setTimeout(() => { if (play && (ed.sel || ed.range || ed.picks)) startPlay(selStart(), true); }, 30);
}, true);
$('#play').addEventListener('click', togglePlayHold);
/* While playing, the view follows the music (Samuel 2026-11-13, now that the frame is the whole window):
   horizontal Web: the sounding note stays in the middle, eased every frame so it never jerks;
   vertical: when the note leaves the view, quickly to its system; pages side by side: to its page.
   Touching the wheel or the screen hands the view back to the reader for a few seconds. */
let followT = 0, followHold = 0, followJump = 0, followVi = null;
const holdFollow = () => { followHold = performance.now() + 2500; followVi = null; wideStop(); };
/* the voice to follow: the one whose sounding note is nearest the middle of what the reader sees (in Parts the tenor stays the tenor) */
function pickFollowVi(byVi){
  const vr = viewerEl.getBoundingClientRect(), cx = vr.left + vr.width / 2, cy = vr.top + vr.height / 2;
  let best = null, bd = Infinity;
  for (const [vi, el] of byVi) {
    const r = el.getBoundingClientRect();
    const d = Math.hypot((r.left + r.width / 2 - cx) * 0.3, r.top + r.height / 2 - cy);
    if (d < bd) { bd = d; best = vi; }
  }
  return best;
}
viewerEl.addEventListener('wheel', holdFollow, {passive: true});
viewerEl.addEventListener('touchstart', holdFollow, {passive: true});
viewerEl.addEventListener('pointerdown', holdFollow, {passive: true});
/* Horizontal Web: the view is driven by the music's own time, not by the note being lit. Playing time is turned into a
   place on the line (between the columns, so it moves evenly through a note's width), led a little ahead and smoothed
   with a low-pass filter, and drawn in steps of whole pixels for the scroll plus the remaining fraction as a transform,
   so the motion has no stepping at any pixel ratio. */
let playToScore = null;
function wideStop(){ wideFx = null; wideCache = null; pagesEl.style.transform = ''; }
function wideBuild(){
  const rect = pagesEl.querySelector('rect.stafhit'); if (!rect) return null;
  const pairs = (rect.dataset.tx || '').split(',').filter(Boolean).map(q => q.split(':').map(Number));
  if (pairs.length < 2) return null;
  const rr = rect.getBoundingClientRect(), vr = viewerEl.getBoundingClientRect();
  const sx = rr.width / (+rect.getAttribute('width') || 1), rx = +rect.getAttribute('x');
  return {pairs, sx, rx, A: rr.left - vr.left + viewerEl.scrollLeft};
}
function wideFollow(tNow, T, dt){
  const c = wideCache || (wideCache = wideBuild()); if (!c || !T) return;
  const tau = 0.5;
  const pm = (tNow - T.origin) / T.spm + tau / T.spm;                   /* in minims of playing time, a little ahead */
  const ts = playToScore ? playToScore(pm) : pm / 2;                     /* in the score's semibreves */
  const P = c.pairs; let x;
  if (ts <= P[0][0]) x = P[0][1];
  else if (ts >= P[P.length - 1][0]) x = P[P.length - 1][1];
  else { let i = 0; while (i + 2 < P.length && P[i + 1][0] < ts) i++; const [ta, xa] = P[i], [tb, xb] = P[i + 1]; x = tb > ta ? xa + (ts - ta) / (tb - ta) * (xb - xa) : xa; }
  const max = Math.max(0, viewerEl.scrollWidth - viewerEl.clientWidth);
  const target = Math.max(0, Math.min(max, c.A + (x - c.rx) * c.sx - viewerEl.clientWidth / 2));
  if (wideFx === null || Math.abs(viewerEl.scrollLeft - wideLast) > 2) wideFx = viewerEl.scrollLeft;
  const k = 1 - Math.exp(-dt / (Math.abs(target - wideFx) > viewerEl.clientWidth ? 0.04 : tau));
  wideFx += (target - wideFx) * k;
  const iv = Math.floor(wideFx);
  if (viewerEl.scrollLeft !== iv) viewerEl.scrollLeft = iv;
  wideLast = viewerEl.scrollLeft;
  pagesEl.style.transform = `translate3d(${(iv - wideFx).toFixed(3)}px,0,0)`;
}
function followPlay(el, tNow, T){
  const now = performance.now(), dt = followT ? Math.min(0.1, (now - followT) / 1000) : 0.016;
  followT = now;
  if (now < followHold || !el) return;
  const vr = viewerEl.getBoundingClientRect(), r = el.getBoundingClientRect();
  if (viewerEl.classList.contains('wide') && st.paper === 'web') { wideFollow(tNow, T, dt); return; }
  if (viewerEl.classList.contains('wide')) {
    const off = (r.left + r.width / 2) - (vr.left + vr.width / 2);
    if (Math.abs(off) < 0.5) return;
    const k = 1 - Math.exp(-dt / (Math.abs(off) > vr.width ? 0.05 : 0.3));
    viewerEl.scrollLeft += off * k;
    return;
  }
  if (viewerEl.classList.contains('horiz')) {
    const c = navItems().find(c => c.contains(el));
    if (c && c !== navItems()[navIndex()] && now > followJump) { followJump = now + 500; viewerEl.scrollTo({left: c.offsetLeft + c.offsetWidth / 2 - viewerEl.clientWidth / 2, behavior: webFit() ? 'auto' : 'smooth'}); }
    return;
  }
  if (viewerEl.classList.contains('frame')) {
    if (now < followJump) return;
    if (r.top < vr.top + 8 || r.bottom > vr.bottom - vr.height * 0.12) {
      followJump = now + 450;
      viewerEl.scrollTo({top: viewerEl.scrollTop + r.top - vr.top - vr.height * 0.22, behavior: 'smooth'});
    }
    return;
  }
  if (now > followJump) { followJump = now + 450; bringIntoView(el); }
}
/* the hand (and pendulum) stand beside the music that is sounding */
function followHand(el){
  if (st.view === 'choir') { handMid(el); return; }
  const wr = $('.viewwrap').getBoundingClientRect(), r = el.getBoundingClientRect();
  const hb = $('#handBox').getBoundingClientRect().height || 200;
  let y = Math.max(10, Math.round(r.top - wr.top + r.height / 2 - hb * 0.45));
  if (viewerEl.classList.contains('frame')) y = Math.min(y, Math.max(10, viewerEl.offsetHeight - hb - 10));
  if (Math.abs(y - handTop) < 24) return;
  handTop = y;
  $('#handBox').style.top = y + 'px'; $('#pendBox').style.top = y + 'px';
}

/* Choirbook: the hand stands still at the edge, halfway down the viewer (the opening, where the pages are not framed) */
function handMid(el){
  const hb = $('#handBox').getBoundingClientRect().height || $('#pendBox').getBoundingClientRect().height || 200;
  let y;
  if (viewerEl.classList.contains('frame') || viewerEl.classList.contains('horiz') || wrapEl.classList.contains('fs')) y = viewerEl.offsetTop + viewerEl.offsetHeight / 2 - hb / 2;
  else {
    const o = (el && el.closest('.opening')) || pagesEl.querySelector('.opening'); if (!o) return;
    const wr = wrapEl.getBoundingClientRect(), r = o.getBoundingClientRect();
    y = r.top - wr.top + r.height / 2 - hb / 2;
  }
  y = Math.max(10, Math.round(y));
  if (y === handTop) return;
  handTop = y;
  $('#handBox').style.top = y + 'px'; $('#pendBox').style.top = y + 'px';
}

/* full screen: the pages alone, with play and pause that show while the mouse moves */
let fsFake = false, fsTimer = 0, fsPaused = null;
const fsNative = () => (document.fullscreenElement || document.webkitFullscreenElement) === wrapEl;
function fsSync(){
  const on = fsNative() || fsFake;
  wrapEl.classList.toggle('fs', on);
  $('#fsBtn').setAttribute('aria-label', on ? 'Leave full screen' : 'Full screen'); $('#fsBtn').title = on ? 'Leave full screen' : 'Full screen';
  $('#fsIcon').setAttribute('d', on ? 'M8 3h2.4v7H3V7.6h5ZM13.6 3H16v4.6h5V10h-7.4ZM3 14h7.4v7H8v-4.6H3Zm10.6 0H21v2.4h-4.6V21h-2.8Z' : 'M3 3h7v2.4H5.4V10H3Zm11 0h7v7h-2.4V5.4H14ZM3 14h2.4v4.6H10V21H3Zm15.6 0H21v7h-7v-2.4h4.6Z');
  if (!on) fsPaused = null;
  fsWake(); render();
}
function fsFakeSet(on){
  fsFake = on;
  if (EMBED) try { window.parent.postMessage({[APP.msg + 'Full']: on}, '*'); } catch (e) {}
  setTimeout(fsSync, 60);
}
$('#fsBtn').addEventListener('click', () => {
  if (fsFake) return fsFakeSet(false);
  if (fsNative()) { (document.exitFullscreen || document.webkitExitFullscreen).call(document); return; }
  const req = wrapEl.requestFullscreen || wrapEl.webkitRequestFullscreen;
  if (req && (document.fullscreenEnabled || document.webkitFullscreenEnabled)) {
    try { const pr = req.call(wrapEl); if (pr && pr.catch) pr.catch(() => fsFakeSet(true)); } catch (e) { fsFakeSet(true); }
  } else fsFakeSet(true);
});
document.addEventListener('fullscreenchange', fsSync); document.addEventListener('webkitfullscreenchange', fsSync);
document.addEventListener('keydown', e => { if (e.key === 'Escape' && fsFake) fsFakeSet(false); });
function fsWake(){
  wrapEl.classList.remove('idle'); clearTimeout(fsTimer);
  if (wrapEl.classList.contains('fs') && st.idleSec > 0) fsTimer = setTimeout(() => { if (!$('#fsCtl').matches(':hover') && !$('#fsBtn').matches(':hover')) wrapEl.classList.add('idle'); }, st.idleSec * 1000);
}
['pointermove', 'pointerdown', 'wheel'].forEach(t => wrapEl.addEventListener(t, fsWake, {passive: true}));
viewerEl.addEventListener('scroll', fsWake, {passive: true});
$('#fsPlay').addEventListener('click', () => { togglePlayHold(); fsWake(); });

/* the controls rest: after 3 s without the mouse moving, the top collapses into the Note input button and the arrow icon, and the
   bottom into Play and the volume; moving the mouse brings them back.
   On a touch screen nothing rests by itself: the controls stay until a tap on a blank place of the score hides them (and another tap, or a
   touch of any control, brings them back); a mouse moving over the page makes it behave as above again. */
{
  const root = document.documentElement;
  let timer = 0, topOn = true, botOn = true, wasOn = true;
  let touchMode = !!(window.matchMedia && matchMedia('(hover:none)').matches);
  const wide = () => window.innerWidth > 700;
  const hold = () => {
    if (!$('#handPop').hidden || !$('#findPop').hidden || document.querySelector('.pop.open, .pop:hover, .spot-ring') || document.querySelector('.pop:has(:focus-visible)') || !libEl.hidden || !$('#tpSide').hidden || ($('#chantBar') && !$('#chantBar').hidden)) return true;
    const a = document.activeElement;
    return !!(a && /INPUT|SELECT|TEXTAREA/.test(a.tagName) && a.closest('.tools,.transport,#chantBar'));
  };
  const apply = (t, b) => {
    if (t === topOn && b === botOn) return;
    topOn = t; botOn = b;
    root.classList.toggle('ctl-top-idle', !t); root.classList.toggle('ctl-bot-idle', !b);
  };
  const rest = () => {
    if (!wide() || touchMode || root.classList.contains('focus')) return;
    if (hold()) { timer = setTimeout(rest, 1000); return; }
    apply(false, false);
  };
  const wake = e => {
    clearTimeout(timer);
    const pt = e && e.pointerType;
    if (pt === 'mouse' || pt === 'pen' || (e && e.type === 'wheel')) touchMode = false;
    else if (pt === 'touch' || (e && e.type === 'touchstart')) touchMode = true;
    apply(true, true);
    if (wide() && !touchMode && st.idleSec > 0) timer = setTimeout(rest, st.idleSec * 1000);
  };
  ['pointermove', 'pointerdown', 'keydown', 'wheel', 'touchstart'].forEach(t => document.addEventListener(t, wake, {passive: true}));
  window.addEventListener('resize', () => wake());
  /* a tap on a blank place of the score: the controls go (and come back with the next tap) */
  const NOT_BLANK = 'button, a, input, select, textarea, label, .pop, .library, .menu, #tpSide, .tools, .transport, .pagenav, .clefhit, .incclefhit, .keyhit, .menshit, .mensadd, .markbar, .chant-sys, #chantBar, .ann-badge, #handBox, .handpop, #clefMenu, #keyMenu, #mensMenu, #notePick, g[class^="n"]';
  const blank = t => !!(t && t.closest && t.closest('.viewwrap') && !t.closest(NOT_BLANK) && !(ed.on && t.closest('rect.stafhit')));
  document.addEventListener('pointerdown', () => { wasOn = topOn || botOn; }, true);
  document.addEventListener('click', e => {
    if (!touchMode || !wide() || !blank(e.target)) return;
    if (wasOn) apply(false, false); else apply(true, true);
  });
  if (!touchMode && st.idleSec > 0) timer = setTimeout(rest, st.idleSec * 1000);
  document.addEventListener('idlesec', () => wake());
}

/* the playback row stays at the bottom of the browser window. Alone it is simply fixed there; in the site's frame (which is as
   tall as the whole app) the page tells where the window's bottom is, and the row is put there */
{
  const tp = $('.transport'), root = document.documentElement;
  const place = () => {
    root.style.setProperty('--tph', tp.offsetHeight + 'px');
    let win = window.innerHeight; if (EMBED && DOCK) win = DOCK.vh;
    root.style.setProperty('--win', win + 'px');
    if (!EMBED || !DOCK) return;
    const h = tp.offsetHeight, main = document.querySelector('main.wrap'), docH = Math.max(main.offsetHeight, window.innerHeight);
    const lo = ($('.viewwrap').offsetTop || 0) + 80;
    const top = Math.max(Math.min(lo, docH - h), Math.min(docH - h, DOCK.vh - DOCK.top - h));
    root.style.setProperty('--tpTop', Math.round(top) + 'px');
    const sp = $('#tpSide'), sh = sp && !sp.hidden ? sp.offsetHeight : 0;
    const kb = root.classList.contains('kbd-on') ? (parseFloat(getComputedStyle(root).getPropertyValue('--kbh')) || 0) + 8 : 0;
    root.style.setProperty('--spTop', Math.max(0, Math.round(top - kb - sh - 8)) + 'px');
    /* the GABC panel stands above the playback row, and above the keyboard when that is open (Samuel 2026-11-25) */
    const cb = $('#chantBar'), cbh = cb && !cb.hidden ? cb.offsetHeight : 0;
    root.style.setProperty('--chTop', Math.max(62, Math.round(top - kb - cbh - 10)) + 'px');
    const visTop = Math.max(0, Math.round(-DOCK.top));
    const visH = Math.max(320, Math.round(DOCK.vh - Math.max(0, DOCK.top)));
    root.style.setProperty('--visTop', visTop + 'px');
    root.style.setProperty('--visH', visH + 'px');
    /* sticky top controls in the site's frame (which does not scroll itself): they are moved down to the window's top, never past the music */
    if (APP.stickyTools) {
      const tl = $('.tools'), cur = parseFloat(root.style.getPropertyValue('--toolsShift')) || 0;
      const nat = tl.getBoundingClientRect().top + window.scrollY - cur;
      const maxShift = Math.max(0, wrapEl.offsetTop + wrapEl.offsetHeight - nat - 140);
      root.style.setProperty('--toolsShift', Math.round(Math.min(maxShift, Math.max(0, visTop - nat))) + 'px');
    }
  };
  window.addEventListener('message', e => {
    const d = e.data && e.data.scriptoriumDock; if (!d || typeof d.top !== 'number') return;
    DOCK = {top: d.top, vh: d.vh, pageTop: typeof d.pageTop === 'number' ? d.pageTop : d.top}; place(); sizeViewer();
  });
  if (window.ResizeObserver) { new ResizeObserver(place).observe(tp); new ResizeObserver(place).observe($('#tpSide')); if ($('#chantBar')) new ResizeObserver(place).observe($('#chantBar')); }
  $('#toggleSet').addEventListener('click', () => setTimeout(place, 0));
  window.addEventListener('resize', place);
  place();
  window.__dockPlace = place;
}

/* tell the site page how tall the app is (shared/frame-height.js, as in CantusFirmus) */
var postFrame = null;
function postHeight(){ if (EMBED && postFrame) requestAnimationFrame(postFrame); }
postFrame = frameHeight(APP.msg + 'Height');
let rw = 0, lastW = window.innerWidth;
let lastH = window.innerHeight;
window.addEventListener('resize', () => { if (window.innerWidth === lastW && !(webFit() && window.innerHeight !== lastH)) return; lastW = window.innerWidth; lastH = window.innerHeight; clearTimeout(rw); rw = setTimeout(() => { sizeViewer(); render(); }, 150); });
if (EMBED) try { window.top.addEventListener('resize', () => { clearTimeout(rw); rw = setTimeout(() => { sizeViewer(); postHeight(); }, 150); }); } catch (e) {}

Organ.wire();
/* the organ samples' credit goes under the sound and temperament; the Tone column keeps every slider */
if ($('#tnCredit') && $('#soundCol')) $('#soundCol').appendChild($('#tnCredit'));

/* add-ons (Canon Maker's canon, ...): each is a function written as if it were part of this file */
for (const a of (APP.addons || [])) eval('(' + a + ')')();

/* phones: a top menu opens as a panel across the screen, just below its button (see the media query in the CSS) */
{
  const small = () => window.matchMedia('(max-width:1100px), (max-height:520px) and (orientation:landscape)').matches;
  /* medium windows: a menu keeps its own size, opens under (top row) or over (bottom row) its button, on the side of the button
     that has the room, and is only made smaller where the window is too narrow for it */
  const mid = () => window.matchMedia('(min-width:701px) and (max-width:1200px)').matches;
  const fitLeft = (r, w) => {
    const vw = document.documentElement.clientWidth, rightHalf = (r.left + r.right) / 2 > vw / 2;
    return Math.round(Math.max(8, Math.min(rightHalf ? r.right + 6 - w : r.left - 6, vw - 8 - w)));
  };
  const natural = pb => {   /* the menu's width as it will be drawn, measured while it is out of sight */
    const old = pb.style.cssText; pb.style.cssText += ';display:block !important;visibility:hidden !important';
    const w = pb.getBoundingClientRect().width; pb.style.cssText = old; return w;
  };
  const placeMid = btn => {
    const root = document.documentElement, r = btn.getBoundingClientRect(), vw = root.clientWidth;
    const pop = btn.closest('.pop'), pb = pop && pop.querySelector(':scope > .popbody');
    if (pb) root.style.setProperty('--popl', fitLeft(r, Math.min(natural(pb), vw - 4) - 20) + 'px');
    root.style.setProperty('--libl', fitLeft(r, Math.min(760, vw - 16)) + 'px');
    root.style.setProperty('--popbot', Math.round(window.innerHeight - r.top - 2) + 'px');
  };
  const place = btn => {
    if (window.matchMedia('(max-width:1200px)').matches && (btn.closest('.transport') || window.matchMedia('(max-width:1100px)').matches)) placeMid(btn);
    if (!small() || !btn.closest('.bar')) return;
    const r = btn.getBoundingClientRect(), bar = btn.closest('.bar').getBoundingClientRect();
    document.documentElement.style.setProperty('--poptop', Math.round(r.bottom - bar.top + 6) + 'px');
    document.documentElement.style.setProperty('--popabs', Math.round(r.bottom + 6) + 'px');
    document.documentElement.style.setProperty('--win', window.innerHeight + 'px');
  };
  /* the flat, natural and sharp buttons open their editorial menu by hovering or holding: that menu too opens right under its button
     (Samuel 2026-11-30: in a narrower Chrome window it opened far off at the left, and the pointer lost it on the way there) */
  const popBtn = e => e.target.closest && e.target.closest('.bar .popbtn, .bar .accpop > button, .transport .pop > button');
  document.addEventListener('click', e => { const b = popBtn(e); if (b) place(b); }, true);
  document.addEventListener('pointerenter', e => { const b = popBtn(e); if (b) place(b); }, true);
  window.__placePop = place;   /* the search opens a menu without the pointer: it is put under its own button too */
}
/* phones: while a menu of a sideways-scrolling row is open, the row stops being a scroll box (Safari on the iPhone cuts off, or hides,
   fixed menus inside one); the buttons keep their place, and the row scrolls again, where it was, once the menu closes */
{
  const rows = () => [...document.querySelectorAll('.tools .bar, .transport')];
  const sync = () => {
    for (const r of rows()) {
      const open = !!r.querySelector('.pop.open, #library:not([hidden]), #unitList:not([hidden])');
      if (open && !r.classList.contains('popup')) {
        r.dataset.sl = r.scrollLeft;
        r.style.setProperty('--sl', r.scrollLeft + 'px');
        r.classList.add('popup');
      } else if (!open && r.classList.contains('popup')) {
        r.classList.remove('popup');
        r.scrollLeft = +r.dataset.sl || 0;
      }
    }
  };
  const mo = new MutationObserver(sync);
  for (const r of rows()) mo.observe(r, {subtree: true, attributes: true, attributeFilter: ['class', 'hidden']});
  /* with a mouse, the wheel scrolls a row that is too wide sideways */
  for (const r of rows()) r.addEventListener('wheel', e => {
    if (e.target.closest && e.target.closest('.popbody, .library')) return;   /* a menu scrolls itself, not the row */
    if (r.scrollWidth <= r.clientWidth + 1 || r.classList.contains('popup') || Math.abs(e.deltaY) <= Math.abs(e.deltaX)) return;
    r.scrollLeft += e.deltaY; e.preventDefault();
  }, {passive: false});
}
/* Pop-ups stay in bounds (Samuel 2026-11-16): every menu, drop-down and panel (the sign, clef and key menus, the library, the
   toolbar drop-downs ...) is kept between the top and bottom rows of controls: never over them, never off the window. If it is
   too tall for the room, it gets a scroll bar of its own; if it only stands a little too high or low, it is moved over. */
{
  const CAND = '.popbody, .menu, #library, .library';
  document.head.insertAdjacentHTML('beforeend', '<style>:root{--glass-bg:58%}html,body,body *:not(input):not(textarea):not([contenteditable]){-webkit-user-select:none !important;user-select:none !important;-webkit-touch-callout:none !important}input,textarea,[contenteditable]{-webkit-user-select:text !important;user-select:text !important;-webkit-touch-callout:default !important}#popView .staffset{grid-template-columns:auto minmax(150px,auto)}#pages svg .ledger,#pages svg .barl,#pages svg .tie,#pages svg .ms{stroke:var(--note-ink,var(--leaf-ink))}#pages svg use,#pages svg .ink{fill:var(--note-ink,var(--leaf-ink));color:var(--note-ink,var(--leaf-ink))}html.playing #pages g.sel:not(.on) use,html.playing #pages g.sel:not(.on) .ink{fill:var(--note-ink,var(--leaf-ink));color:var(--note-ink,var(--leaf-ink))}html.playing #pages g.sel:not(.on) .ledger{stroke:var(--note-ink,var(--leaf-ink))}#pages svg text.lyr{font-family:var(--lyr-font,"IM Fell English","Palatino Linotype",Palatino,Georgia,serif)}.staffset .subhead{grid-column:1/-1;font-size:11px;font-weight:700;letter-spacing:.08em;text-transform:uppercase;color:var(--muted);opacity:.78;padding-top:6px;margin-top:2px;border-top:1px solid color-mix(in srgb,var(--line) 65%,transparent)}.staffset .subhead:first-child{padding-top:0;margin-top:0;border-top:0}.staffset .lab-lock{display:inline-flex;align-items:center;gap:5px}.lockbtn{display:inline-grid;place-items:center;width:22px;height:22px;padding:0;border:0 !important;outline:none;box-shadow:none !important;border-radius:5px;background:transparent !important;color:var(--muted) !important;cursor:pointer;opacity:.78;transition:opacity .12s,background .12s}.lockbtn svg{width:14px;height:14px;fill:currentColor;display:block}.lockbtn[aria-pressed="true"]{color:var(--muted) !important;background:transparent !important;box-shadow:none !important;border:0 !important;opacity:.85}.lockbtn:hover,.lockbtn[aria-pressed="true"]:hover:not(:disabled){background:color-mix(in srgb,var(--ink) 8%,transparent) !important;color:var(--muted) !important;border-color:transparent !important;opacity:1}.pt-field{display:inline-flex;align-items:center;gap:5px}.pt-field input{width:62px;height:var(--h);padding:0 7px;border:1px solid var(--line);border-radius:6px;background:var(--surface,#F4EDE0);color:var(--ink);font:inherit;font-size:14px;font-variant-numeric:tabular-nums}.pt-field span{color:var(--muted);font-size:13px}.lines-ctl{align-items:center;gap:4px !important}#linesNum{width:52px;height:var(--h);padding:0 6px;border:1px solid var(--line);border-radius:6px;background:var(--surface,#F4EDE0);color:var(--ink);font:inherit;font-size:14px;font-variant-numeric:tabular-nums;margin-left:2px}#pages .seclab{cursor:pointer}@media (hover:hover){#pages .seclab:hover{fill:var(--accent);color:var(--accent)}}.sec-ed{position:absolute;z-index:40;min-width:140px;max-width:280px;padding:3px 7px;border:1.5px solid var(--accent);border-radius:5px;background:var(--ground,#FBF7EF);color:var(--ink);font-family:"IM Fell English","Palatino Linotype",Palatino,Georgia,serif;font-style:italic;font-size:15px;box-shadow:0 4px 14px rgba(42,34,24,.22);outline:none}.vfoot{display:flex;align-items:center;justify-content:space-between;gap:8px;flex-wrap:wrap}#popVoices.open .popbody{display:block !important}#staffCombine{padding:6px 8px;min-width:290px;max-width:360px;display:flex;flex-direction:column;gap:8px}#staffCombine[hidden]{display:none !important}.sc-head{display:flex;align-items:center;gap:8px}.sc-title{font-size:13px;font-weight:700;color:var(--ink)}.sc-presets{display:flex;gap:6px;flex-wrap:wrap}.sc-presets .tb,.sc-back{font-size:12px;height:26px;padding:0 9px}.sc-rows{display:flex;flex-direction:column;gap:5px}.sc-row{display:flex;align-items:center;justify-content:space-between;gap:10px}.sc-name{font-size:14px;color:var(--ink);white-space:nowrap;overflow:hidden;text-overflow:ellipsis;max-width:130px}.sc-pills{display:flex;gap:3px}.sc-pill{min-width:26px;height:24px;padding:0 6px;border:1px solid var(--line);border-radius:5px;background:transparent;color:var(--muted);font:inherit;font-size:12px;cursor:pointer}.sc-pill[aria-pressed="true"]{background:var(--accent);border-color:var(--accent);color:var(--accent-ink)}.sc-staves{border-top:1px solid color-mix(in srgb,var(--line) 65%,transparent);padding-top:6px;display:flex;flex-direction:column;gap:5px}.sc-sub{font-size:11px;font-weight:700;letter-spacing:.06em;text-transform:uppercase;color:var(--muted)}.sc-srow{display:flex;align-items:center;justify-content:space-between;gap:8px;font-size:12.5px;color:var(--ink)}.sc-slbl{overflow:hidden;text-overflow:ellipsis;white-space:nowrap;max-width:170px}.sc-clef{font-size:12px;height:26px}body.layer2 #pages{--sel:#1B56B8;--accent:#1B56B8}.v2btn{font-family:"IM Fell English","Palatino Linotype",Palatino,Georgia,serif;font-weight:700;font-size:14px;letter-spacing:-.02em;padding:0 6px !important;width:auto !important;min-width:30px}.v2btn[aria-pressed="true"]{background:#1B56B8 !important;border-color:#1B56B8 !important;color:#fff !important}.embedded .wrap{padding-top:0 !important}.embedded .viewer{padding-top:0 !important}.rng-wrap{display:flex;flex-direction:column;min-width:150px}.rng-wrap input[type=range]{width:100%;margin:0}.rng-meta{display:flex;align-items:center;justify-content:space-between;gap:4px;font-size:11px;line-height:1.2;font-variant-numeric:tabular-nums;opacity:0;max-height:0;overflow:hidden;margin-top:0;pointer-events:none;transition:opacity .14s ease,max-height .14s ease,margin-top .14s ease}.rng-wrap:hover .rng-meta,.rng-wrap:focus-within .rng-meta,.rng-wrap.active .rng-meta{opacity:1;max-height:22px;margin-top:2px;pointer-events:auto}.rng-bound{appearance:none;border:0;background:transparent;padding:0 3px;margin:0;font:inherit;color:var(--muted);cursor:pointer;border-radius:3px;border-bottom:1px dotted color-mix(in srgb,var(--muted) 55%,transparent)}.rng-bound:hover{color:var(--ink);background:color-mix(in srgb,var(--ink) 7%,transparent)}.rng-val{color:var(--accent);font-weight:600;padding:0 4px}.rng-edit{width:46px;font:inherit;font-size:11px;padding:0 3px;border:1px solid var(--accent);border-radius:3px;background:var(--ground,#FBF7EF);color:var(--ink);text-align:center;outline:none}.rng-edit::-webkit-inner-spin-button,.rng-edit::-webkit-outer-spin-button{-webkit-appearance:none;margin:0}#pages .ed-grid{pointer-events:none}#pages .ed-grid .eg-tick{stroke:var(--sel);stroke-width:calc(.11*var(--gw,1));opacity:calc(.45*var(--gi,1))}#pages .ed-grid .eg-tick.maj{stroke-width:calc(.15*var(--gw,1));opacity:calc(.75*var(--gi,1))}#pages .ed-grid .eg-line{stroke:var(--sel);stroke-width:calc(.08*var(--gw,1));stroke-dasharray:.26 .26;opacity:calc(.13*var(--gi,1))}#pages .ed-grid .eg-line.maj,#pages .ed-grid .eg-line.tail{opacity:calc(.24*var(--gi,1))}#pages .ed-grid .eg-line.onset{stroke-dasharray:.1 .2;opacity:calc(.2*var(--gi,1))}#pages .ed-grid .eg-tick.onset{opacity:calc(.4*var(--gi,1))}#pages .ed-grid .eg-line.crowd{opacity:calc(.2*var(--gi,1))}#pages .ed-grid .eg-tick.crowd{opacity:calc(.3*var(--gi,1))}@media print{#pages .ed-grid{display:none !important}}.popbody:not(.pop-scroll-y),.tools .bar .popbody:not(.pop-scroll-y),.transport .popbody:not(.pop-scroll-y){overflow:visible !important;max-height:none !important}.popbody.pop-scroll-y,.tools .bar .popbody.pop-scroll-y,.transport .popbody.pop-scroll-y{overflow-y:auto !important;overflow-x:hidden !important;scrollbar-width:thin !important}.popbody.pop-scroll-y::after{bottom:0 !important;right:0 !important}.popbody,.menu,.library,#library,.handpop,#tpSide,.tools .podg,.transport .podg{background-color:var(--surface,#F4EDE0) !important;background:color-mix(in srgb,var(--ground,#FBF7EF) var(--glass-bg,58%),transparent) !important;-webkit-backdrop-filter:blur(10px) saturate(1.08) !important;backdrop-filter:blur(10px) saturate(1.08) !important}.popbody,.menu,.library,#library,.handpop,#tpSide{border:1px solid color-mix(in srgb,var(--line) 78%,rgba(255,255,255,.45)) !important;box-shadow:0 12px 32px -10px rgba(42,34,24,.28),inset 0 1px 0 rgba(255,255,255,.38) !important}#library::before{content:"";position:absolute;left:0;right:0;top:-14px;height:14px}#library[data-mode="rep"]{min-height:min(62vh,520px)}.library .libtools{background:color-mix(in srgb,var(--ground,#FBF7EF) 88%,transparent) !important;-webkit-backdrop-filter:blur(8px);backdrop-filter:blur(8px);border-radius:6px}html.dark .popbody,html.dark .menu,html.dark .library,html.dark #library,html.dark .handpop,html.dark #tpSide{box-shadow:0 14px 34px -10px rgba(0,0,0,.65),inset 0 1px 0 rgba(255,255,255,.08) !important}.tools:has(#library:not([hidden])){z-index:70 !important}#libPod:has(#library:not([hidden])),.podg:has(#library:not([hidden])){z-index:60 !important}.bar .podg:has(#library:not([hidden])){transform:none !important;filter:none !important}.podg:has(.pop:hover),.podg:has(.pop.open),.podg:has(:focus-visible),.podg:has(#library:not([hidden])),.libwrap:has(#library:not([hidden])),html.no-glass .popbody,html.no-glass .menu,html.no-glass .library,html.no-glass #library,html.no-glass .handpop,html.no-glass #tpSide,html.no-glass .tools .podg,html.no-glass .transport .podg,html.no-glass .library .libtools{-webkit-backdrop-filter:none !important;backdrop-filter:none !important}html.no-glass .popbody,html.no-glass .menu,html.no-glass .library,html.no-glass #library,html.no-glass .handpop,html.no-glass #tpSide,html.no-glass .tools .podg,html.no-glass .transport .podg,html.no-glass .library .libtools{background:var(--ground,#FBF7EF) !important}</style>');
  {
    const gr = $('#glassRange');
    const applyGlass = v => {
      const n = Math.max(0, Math.min(0.95, isNaN(+v) ? 0.42 : +v));
      document.documentElement.classList.toggle('no-glass', n <= 0.005);
      document.documentElement.style.setProperty('--glass-bg', Math.round((1 - n) * 100) + '%');
      if (gr) gr.value = String(n);
    };
    const saved = st.glass !== undefined ? st.glass : 0.42;
    applyGlass(saved);
    /* how strongly the grid lines of Note input show: their opacity and a little of their thickness */
    const gg = $('#gridRange');
    const applyGrid = v => {
      const k = Math.max(0.3, Math.min(5, isNaN(+v) ? 2.2 : +v));
      document.documentElement.style.setProperty('--gi', String(k));
      document.documentElement.style.setProperty('--gw', String(+(1 + (k - 1) * 0.3).toFixed(3)));
      if (gg) gg.value = String(k);
    };
    applyGrid(st.gridInt !== undefined ? st.gridInt : 2.2);
    if (gg) gg.addEventListener('input', e => { st.gridInt = +e.target.value; applyGrid(st.gridInt); save(); });
    if (gr) gr.addEventListener('input', e => { st.glass = +e.target.value; applyGlass(st.glass); save(); });
  }
  const vis = el => el.getClientRects().length > 0 && !el.hidden;
  let fitting = false, rq = 0;
  /* the room: below the top rows (the row the menu belongs to, or all of them) and above the playback row */
  function band(el){
    const H = (EMBED && DOCK && DOCK.vh) ? Math.min(window.innerHeight, DOCK.vh - Math.max(0, DOCK.top)) : window.innerHeight, pad = 6;
    let top = pad, bottom = H - pad;
    /* the controls themselves, not what is inside a menu */
    const bars = [...document.querySelectorAll('.tools .bar:not([hidden]) .podg, .tools .bar:not([hidden]) .libwrap')].filter(b => vis(b) && !b.parentElement.closest('.popbody, .menu, .library'));
    /* a drop-down of a row of controls opens right under its own button (it may cover the row below, as drop-downs do); a menu
       that belongs to no row (sign, clef, key, panels) keeps clear of every row at the top */
    const own = el.closest && el.closest('.tools .bar');
    for (const b of bars) {
      if (own && !own.contains(b)) continue;
      /* a menu of a row may reach up over the bottom of its button (its transparent margin is part of the menu for the mouse), so
         that no gap lies between them */
      top = Math.max(top, b.getBoundingClientRect().bottom + (own ? -6 : pad));
    }
    const tp = [...document.querySelectorAll('.transport .podg, .transport #play')].filter(b => vis(b) && !b.parentElement.closest('.popbody, .menu'));
    const inTp = el.closest && el.closest('.transport');
    if (tp.length && !inTp) bottom = Math.min(bottom, Math.min(...tp.map(b => b.getBoundingClientRect().top)) - pad);
    /* a menu of the playback row may reach down over the top of its own button (its margin for the mouse), so no gap lies between them */
    if (tp.length && inTp) { const own = el.closest('.podg'); bottom = Math.min(bottom, (own ? own.getBoundingClientRect().top : Math.min(...tp.map(b => b.getBoundingClientRect().top))) + 14); }
    return {top, bottom: Math.max(bottom, top + 80)};
  }
  function fit(el){
    /* a closed menu is left alone: writing to every closed one and then measuring it forced the browser to lay the page out
       again for each of them, many times a second while scrolling */
    if (!vis(el)) return;
    const st = el.scrollTop;
    el.style.removeProperty('max-height'); el.style.removeProperty('max-width'); el.style.removeProperty('overflow-y'); el.style.removeProperty('overflow-x'); el.classList.remove('pop-scroll-y'); el.style.translate = ''; el.style.removeProperty('--bridge');
    if (!vis(el)) return;
    const B = band(el);
    let r = el.getBoundingClientRect();
    const room = B.bottom - B.top;
    if (r.height > room) {
      el.style.setProperty('max-height', Math.floor(room) + 'px', 'important');
      el.classList.add('pop-scroll-y');
      if (st) el.scrollTop = st;
      r = el.getBoundingClientRect();
    }
    /* the same sideways: inside the window */
    const W = window.innerWidth, padX = 6, roomX = W - 2 * padX;
    if (r.width > roomX) {
      el.style.setProperty('max-width', Math.floor(roomX) + 'px', 'important');
      r = el.getBoundingClientRect();
    }
    let dy = 0, dx = 0;
    if (r.top < B.top) dy = B.top - r.top;
    else if (r.bottom > B.bottom) dy = B.bottom - r.bottom;
    if (r.left < padX) dx = padX - r.left;
    else if (r.right > W - padX) dx = W - padX - r.right;
    if (dx || dy) el.style.translate = Math.round(dx) + 'px ' + Math.round(dy) + 'px';
    /* a menu moved down away from its button stays open while the pointer crosses the gap (an invisible bridge, see the CSS) */
    if (dy > 0) el.style.setProperty('--bridge', String(Math.round(dy))); else el.style.removeProperty('--bridge');
  }
  function fitAll(){
    if (fitting) return; fitting = true;
    try { document.querySelectorAll(CAND).forEach(fit); } finally { fitting = false; }
  }
  const later = () => { if (!rq) rq = requestAnimationFrame(() => { rq = 0; fitAll(); setTimeout(fitAll, 60); }); };
  document.addEventListener('pointerenter', e => { if (e.target && e.target.closest && e.target.closest('.popbody, .library') && !e.target.matches('.popbody, .library')) return; later(); }, true);
  for (const t of ['pointerdown', 'focusin', 'click', 'toggle', 'transitionend']) document.addEventListener(t, later, true);
  window.addEventListener('resize', later);
  window.addEventListener('scroll', e => { if (e.target === viewerEl || (e.target && e.target.closest && e.target.closest('.popbody, .menu, .library'))) return; later(); }, true);
  new MutationObserver(ms => { if (ms.some(m => !(m.target.closest && m.target.closest('#pages')))) later(); })
    .observe(document.body, {subtree: true, attributes: true, attributeFilter: ['class', 'hidden', 'open', 'aria-expanded']});
  window.__fitMenus = fitAll;
}
/* start */
if (H.start) H.start(); else (async () => {
  try { await document.fonts.load('100px "IM Fell English"'); await document.fonts.load('italic 100px "IM Fell English"'); } catch (e) {}
  if (H.preStart) { try { await H.preStart(); } catch (e) {} }
  const qs = new URLSearchParams(location.search);
  const want = window.__linkOpened ? null : qs.get('piece');   /* a score link (#c=) wins over ?piece= */
  pieceKey = MOVED[want || st.piece] || want || st.piece || FIRST;
  try { const fv = favAll(); let ch = false; for (const k of Object.keys(fv)) if (MOVED[k]) { if (!fv[MOVED[k]]) fv[MOVED[k]] = fv[k]; delete fv[k]; ch = true; } if (ch) favSave(fv); } catch (e) {}
  if (want && qs.get('bar')) {
    const from = parseInt(qs.get('bar'), 10), to = parseInt(qs.get('to') || qs.get('bar'), 10);
    if (from > 0) mark = {piece: want, from, to: Math.max(from, to || from)};
  }
  try { minePrune(pieceKey); } catch (e) {}
  syncUI(); sizeViewer();
  if (await takeHandoff().catch(() => false)) { buildPieceList().then(syncUI); return; }
  {
    let nt = null; try { nt = JSON.parse(localStorage.getItem(NEW_TAB) || 'null'); } catch (e) {}
    if (nt && nt.app === APP.id && Date.now() - (nt.at || 0) < 60 * 1000) {
      try { localStorage.removeItem(NEW_TAB); } catch (e) {}
      try { await (H.newScore || newScore)(); buildPieceList().then(syncUI); return; } catch (e) {}
    }
  }
  try {
    if (pieceKey.startsWith('file:')) { const k = fileKept(); if (k && 'file:' + k.name === pieceKey) loadText(k.name, k.text); else throw new Error('x'); }
    else await loadPiece(pieceKey);
  }
  catch (e) {
    if (!want && FIRST && pieceKey !== FIRST) { pieceKey = FIRST; try { await loadPiece(pieceKey); } catch (e2) { pagesEl.innerHTML = `<p class="msg">${esc(e2.message)}</p>`; } }
    else pagesEl.innerHTML = `<p class="msg">${e.html || esc(e.message)}</p>`;
  }
  buildPieceList().then(syncUI);
  if (/[?&]print=1/.test(location.search)) setTimeout(() => window.print(), 600);
})();
window.__cb = Object.assign({st, get ed(){ return ed; }, noteAt, loadText, addChantPassage, gabcPanel, commit, setEdit, showSel, mensTest, mensCheck, pieceUrl, get piece(){ return piece; }, render, parseKern, notate, ed, writeKern, CBA, insertEvent, undo, redo, startPlay, get pieceKey(){ return pieceKey; }}, H.expose ? H.expose() : {});
})();

/* Acknowledgments: a panel over the viewing area; the text is the one of choirbook-acknowledgements.html. It opens by itself
   the first time someone uses the apps in a browser (the key carries a version: change it when the text changes materially). */
{
  const ov = document.querySelector('#ackOv'), body = document.querySelector('#ackBody'), AKEY = 'scriptorium:ack:v1';
  let loaded = '', cur = 'ack';
  const PAGES = {ack: '../choirbook-acknowledgements.html', ver: '../choirbook-versions.html'};
  const fill = async () => {
    if (loaded === cur) return; loaded = cur;
    try {
      const t = await (await fetch(PAGES[cur] + '?v=2')).text();
      const m = new DOMParser().parseFromString(t, 'text/html').querySelector('main.ack');
      if (!m) throw 0;
      m.querySelectorAll('a').forEach(a => { a.target = '_blank'; a.rel = 'noopener'; });
      if (/^(localhost|127\.0\.0\.1)$/.test(location.hostname)) m.querySelectorAll('.local-only').forEach(x => { x.hidden = false; });
      body.innerHTML = m.innerHTML;
    } catch (e) { loaded = ''; body.innerHTML = '<p>This page could not be loaded just now. <a href="' + PAGES[cur] + '" target="_top">Open the page</a>.</p>'; }
  };
  const remember = () => { try { localStorage.setItem(AKEY, '1'); } catch (e) {} };
  const open = (which) => { if (which) cur = which; fill(); const hv = document.querySelector('#helpOv'); if (hv) hv.hidden = true; ov.hidden = false; body.scrollTop = 0; document.querySelector('#ackX').focus({preventScroll: true}); };
  const shut = () => { if (ov.hidden) return; ov.hidden = true; remember(); document.querySelector('#ackBtn').focus({preventScroll: true}); };
  document.querySelector('#ackBtn').addEventListener('click', e => { e.stopPropagation(); ov.hidden || cur !== 'ack' ? open('ack') : shut(); });
  document.querySelector('#verBtn').addEventListener('click', e => { e.stopPropagation(); ov.hidden || cur !== 'ver' ? open('ver') : shut(); });
  document.querySelector('#ackX').addEventListener('click', shut);
  ov.addEventListener('click', e => { if (e.target === ov) shut(); });
  document.addEventListener('keydown', e => { if (e.key === 'Escape' && !ov.hidden) { e.stopPropagation(); shut(); } }, true);
  let seen = false; try { seen = !!localStorage.getItem(AKEY); } catch (e) { seen = true; }
  if (!seen && !/[?&](print|example)=1/.test(location.search)) setTimeout(() => open('ack'), 600);
}

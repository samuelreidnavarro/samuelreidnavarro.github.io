# Samuel's website

Plain HTML/CSS site (GitHub Pages, repo samuelreidnavarro.github.io, PUBLIC). No build step.

- ChoirBook, CantusFirmus, Canon Maker, CAT Melodia, CAT Contrapunctus and their engine Scriptorium live in the PRIVATE repo
  samuelreidnavarro/scriptorium and are served at https://choirbook.org (Cloudflare). Never put Scriptorium code back here.
  This site only links to them; the old pages here (choirbook.html, cantus-firmus.html, ...) are bridges (moved.js) that
  forward to choirbook.org and offer to move saved scores there once.
- Olival (3D olive farm game, `olival.html` + `olival/`): read `olival/NOTES.md` first. Several AIs work on it in turns.
- After changing `style.css`, bump the cache-buster (`style.css?v=N`) in every HTML page.
- Preview: `python3 -m http.server 8000`, then open http://localhost:8000

## Release rule
- Every change is pushed to `main` (auto-publish, Samuel 2026-12-01).
- Each publish gets a tag: v0.1.1, v0.1.2, ... Push `main` and the tag together
  (`git push origin main --follow-tags`, or push the tag explicitly).

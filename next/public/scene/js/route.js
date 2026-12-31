// From page to page without loading everything anew: the next page is fetched, and only its text takes the place of the old one. What is painted goes on (main.js).
// Every page is also a complete page of its own, for whoever comes straight to it, and for machines. In the preview all pages live under one address and are told apart by what follows the #
const root = document.documentElement, preview = 'preview' in root.dataset, off = document.querySelector('script[data-dev]') !== null;      // off = the development server of Next.js: there every link loads its page as usual

export class Route {
  constructor(go) {
    this.pages = new Map(); this.here = this.key(location.href); if (off) return; history.scrollRestoration = 'manual'; this.keep(true);
    addEventListener('click', e => { const a = e.target.closest?.('a[href]'); if (!a || e.defaultPrevented || e.button || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || a.target || a.hasAttribute('download')) return; const key = this.key(a.href); if (key == null) return; e.preventDefault(); go(key, { from: a }); });
    addEventListener('popstate', e => { const key = this.key(location.href); if (key != null) go(key, { back: true, y: e.state?.y ?? 0 }); }); for (const n of ['pointerover', 'focusin']) addEventListener(n, e => { const a = e.target.closest?.('a[href]'), key = a && !a.target && this.key(a.href); if (key) this.page(key).catch(() => {}); });
  }
  get off() { return off; }
  // in the preview every address opens the same file: the page that is meant has to be fetched first
  async first() { const el = document.querySelector('#page main'); return preview && this.here ? this.show(this.here, await this.page(this.here), false) : el; }
  // the name of a page: its path, '' for the first one; null = somewhere else
  key(href) {
    const u = new URL(href, location.href); if (preview) return u.href.split('#')[0] === location.href.split('#')[0] ? (k => k === 'home' ? '' : k)(u.hash.slice(1)) : null;
    if (u.origin !== location.origin || /\.\w+$/.test(u.pathname) || (u.hash && u.pathname === location.pathname)) return null; return u.pathname.replace(/^\/|\/$/g, '');
  }
  address(key) { return preview ? '#' + (key || 'home') : '/' + key; }      // (in the preview a study is called #projects-name)
  page(key) {
    if (!this.pages.has(key)) this.pages.set(key, fetch(preview ? `pages/${key || 'home'}.html` : this.address(key)).then(r => preview && !r.ok ? fetch('pages/404.html') : r).then(async r => { if (!r.ok && r.status !== 404) throw new Error(r.status); return new DOMParser().parseFromString(await r.text(), 'text/html'); }).catch(e => { this.pages.delete(key); throw e; })); return this.pages.get(key);
  }
  // how far the page has been read is kept with its place in the history
  keep(first) { try { history.replaceState({ ...history.state, y: first ? history.state?.y ?? 0 : scrollY }, ''); } catch {} }
  // the new text takes the place of the old one
  show(key, doc, push) {
    if (push) { this.keep(); try { history.pushState({ y: 0 }, '', this.address(key)); } catch {} } this.here = key; const a = document.getElementById('page'), b = document.importNode(doc.getElementById('page'), true); a.className = b.className; a.dataset.here = b.dataset.here ?? ''; for (const q of ['main', '.foot']) a.querySelector(q).replaceWith(b.querySelector(q)); document.title = doc.title; this.mark(b.dataset.here); return a.querySelector('main');
  }
  mark(here) { for (const a of document.querySelectorAll('.top .ways a[data-page]')) a.dataset.page === here ? a.setAttribute('aria-current', 'page') : a.removeAttribute('aria-current'); }
}

// Shared-element page transitions (progressive enhancement; Chrome/Edge/Safari).
// The clicked card's thumbnail and the next page's hero share the view-transition name "hero",
// so the browser morphs one into the other. Going back runs the morph in reverse.
(() => {
  const NAME = 'hero';
  // The thumbnail inside whichever link on this page points at `path`.
  const thumbFor = path => {
    for (const a of document.querySelectorAll('a[href]')) {
      if (new URL(a.href, location.href).pathname !== path) continue;
      const t = a.querySelector('.thumb, img');
      if (t) return t;
    }
    return null;
  };
  const clear = () => document.querySelectorAll('[data-vt]').forEach(el => { el.style.viewTransitionName = ''; delete el.dataset.vt; });
  const mark = el => { if (el) { el.style.viewTransitionName = NAME; el.dataset.vt = ''; } };

  // The blog behaves like sheets of paper instead: going deeper (site → blog → post) lays a new
  // sheet on top, coming back slides it off. The animation itself is in style.css.
  const depth = path => !path.startsWith('/blog/') ? 0 : path === '/blog/' ? 1 : 2;
  const remember = () => sessionStorage.setItem('from', location.pathname);
  addEventListener('pagehide', remember);

  // Leaving a list page: name the thumbnail of the link being followed.
  addEventListener('pageswap', e => {
    remember();
    if (!e.viewTransition || !e.activation?.entry) return;
    clear();
    const to = new URL(e.activation.entry.url).pathname;
    if (!depth(to) && !depth(location.pathname)) mark(thumbFor(to));
  });
  // Arriving back on a list page: name the thumbnail of the page we came from.
  addEventListener('pagereveal', e => {
    clear();
    const from = sessionStorage.getItem('from'), here = location.pathname;
    if (!e.viewTransition || !from) return;
    if (depth(from) || depth(here)) { e.viewTransition.types?.add(depth(here) < depth(from) ? 'sheet-off' : 'sheet-on'); return; }
    mark(thumbFor(from));
    e.viewTransition.finished.finally(clear);
  });
})();

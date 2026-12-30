// The page is finished HTML; this makes old links work and lets Redoc take over the page.
(async function () {
  const root = document.getElementById('redoc');
  const OFFSET = 70; // like scrollYOffset in redoc.config.js

  // ---- Old links: takes an anchor of the Spectacle page to the same place in Redoc
  const oldLinks = await (await fetch(root.dataset.oldLinks)).json();
  const hash = (url = location.href) => {
    const h = new URL(url).hash.slice(1);
    try { return decodeURIComponent(h); } catch (_) { return h; }
  };
  function translate(url) {
    const h = hash(url);
    const id = Object.hasOwn(oldLinks, h) ? oldLinks[h] : h;
    if (id !== hash()) history.replaceState(null, '', '#' + encodeURI(id));
  }
  function scrollToHash(id = hash()) {
    const e = id && document.getElementById(id);
    // Rounded up: a fraction of a pixel short, and Redoc marks the entry before it
    if (e) window.scrollTo(0, Math.ceil(e.getBoundingClientRect().top + window.scrollY - OFFSET));
  }
  translate();
  scrollToHash();
  let moved = false;
  // Redoc changes the hash while the page scrolls, so this keeps the place that was asked for
  const target = hash();
  // Added before Redoc's own listener, which then reads the new anchor. Redoc doesn't know the
  // headings below `##`, so this scrolls to them
  window.addEventListener('hashchange', e => {
    moved = true;
    translate(e.newURL); // Redoc may have changed the address since, if the page was still scrolling
    scrollToHash();
  });

  // The images of the guides push the text down when they load, so this scrolls again when they
  // are there, unless the reader has moved in the meantime
  for (const n of ['wheel', 'touchstart', 'mousedown', 'keydown'])
    window.addEventListener(n, () => { moved = true; }, { once: true, passive: true });
  const settle = () => { if (!moved) scrollToHash(target); };
  if (document.readyState === 'complete') settle(); else window.addEventListener('load', settle);

  // ---- A copy button on the code blocks of the text, like the one Redoc has on its samples.
  // It's added when Redoc has taken the page over, and to the text that shows up later
  function addCopyButtons(parent) {
    for (const pre of parent.querySelectorAll('pre')) {
      if (pre.closest('.code-block, [role="tabpanel"]')) continue;
      const block = document.createElement('div');
      block.className = pre.textContent.trim().includes('\n') ? 'code-block' : 'code-block one-line';
      pre.replaceWith(block);
      // Next to the code, not in it: it doesn't scroll with the code and isn't in its text
      block.append(pre);
      block.insertAdjacentHTML('beforeend', '<button type="button">Copy</button><span role="status"></span>');
    }
  }
  // Copies, and shows it in the tooltip of the button or link for a moment
  async function copy(text, source, status, refused) {
    let tip = 'Copied';
    try {
      await navigator.clipboard.writeText(text);
    } catch (_) {
      tip = refused();
    }
    source.dataset.tip = status.textContent = tip; // page.css shows it; the status is for screen readers
    clearTimeout(source.timer);
    source.timer = setTimeout(() => { delete source.dataset.tip; status.textContent = ''; }, 1500);
  }
  root.addEventListener('click', e => {
    const button = e.target.closest('.code-block > button');
    if (!button) return;
    const [pre, , status] = button.parentElement.children;
    copy(pre.textContent.replace(/\n$/, ''), button, status, () => {
      getSelection().selectAllChildren(pre); // so that the reader can copy it
      return 'Press Ctrl+C or ⌘C';
    });
  });

  // ---- The link icon of a heading goes to the heading and copies its address. Redoc has one on
  // each h2; this adds it to the headings below, which Redoc doesn't know
  function addLinks(parent) {
    for (const h of parent.querySelectorAll('h3[id], h4[id]')) {
      if (h.querySelector('.heading-link')) continue;
      const a = document.createElement('a');
      a.className = 'heading-link';
      a.href = '#' + encodeURI(h.id);
      h.prepend(a);
    }
    for (const a of parent.querySelectorAll('h2 > a[aria-label], .heading-link'))
      a.setAttribute('aria-label', 'Copy link to ' + a.nextSibling.textContent);
  }
  const linkStatus = document.createElement('span');
  linkStatus.id = 'link-status';
  linkStatus.setAttribute('role', 'status');
  document.body.append(linkStatus);
  // Before Redoc's own handler, which leaves a click alone that is already handled
  root.addEventListener('click', e => {
    const a = e.target.closest('h2 > a[aria-label], .heading-link');
    if (!a || e.button || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
    e.preventDefault();
    // Not location.href: for a heading below `##` Redoc changes that to its section
    copy(a.href, a, linkStatus, () => 'Use the address bar');
    location.hash = a.hash;
  }, true);

  // ---- Redoc
  const state = await (await fetch(root.dataset.state)).json();
  // redoc.js, a deferred script, has run by DOMContentLoaded
  if (!window.hydrateRedoc) await new Promise(r => document.addEventListener('DOMContentLoaded', r));
  hydrateRedoc(state, root, () => {
    settle();
    addCopyButtons(root);
    addLinks(root);
    new MutationObserver(changes => {
      for (const { addedNodes } of changes)
        for (const n of addedNodes)
          if (n.nodeType === 1 && n.parentElement) { addCopyButtons(n.parentElement); addLinks(n.parentElement); }
    }).observe(root.querySelector('.api-content'), { subtree: true, childList: true });
    // Redoc doesn't scroll its sidebar to the active entry; the Spectacle page does
    const menu = root.querySelector('.menu-content > :not([role="search"])');
    const show = () => {
      const active = menu.querySelector('label.active');
      menu.querySelector('ul').toggleAttribute('data-active', !!active); // for page.css
      if (active) active.scrollIntoView({ block: 'nearest' });
    };
    new MutationObserver(show).observe(menu, { subtree: true, attributes: true, attributeFilter: ['class'] });
    show();
    // Enter opens the first result if none is chosen with the arrows
    root.querySelector('.search-input').addEventListener('keydown', e => {
      const results = '[data-role="search:results"] li';
      if (e.key === 'Enter' && !root.querySelector(results + ' label.active')) root.querySelector(results + ' label')?.click();
    });
    performance.mark('rendered');
  });
})();

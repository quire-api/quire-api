// Bundled into redoc.js, with the same version of each library as in build.js. (Redoc's own
// redoc.standalone.js has an older sample generator, so some samples differ from the built HTML.)
const React = require('react');
const { flushSync } = require('react-dom');
const { hydrateRoot } = require('react-dom/client');
const { AppStore, SearchBox } = require('redoc');
const App = require('./app.js');
const useSearch = require('./search.js');
const marksOf = require('./marks.js');

// Marks what Redoc renders later, such as a response that opens. It's done before the browser shows it
function keepMarks(content) {
    new MutationObserver(changes => {
        const sections = new Set(changes.map(c => c.target.closest('[data-section-id]') || content));
        for (const section of sections) {
            const marks = marksOf(selector => section.querySelectorAll(selector));
            for (const e of section.querySelectorAll('[data-is]')) if (!marks.has(e)) e.removeAttribute('data-is');
            for (const [e, names] of marks) if (e.dataset.is !== names) e.dataset.is = names;
        }
    }).observe(content, { subtree: true, childList: true });
}

// Redoc keeps the place of the mark when the text in the search field changes. This removes the mark, so
// that Enter opens the best of the new results, and the arrows begin there
SearchBox.prototype.componentDidUpdate = function(_, { term }) {
    if (term !== this.state.term && this.state.activeItemIdx !== -1) this.setState({ activeItemIdx: -1 });
};

// Scrolls the list of results, and not the page, until the marked result is visible, with the name of its
// group if it's the first one there
function scrollTo(list, marked) {
    const view = list.parentElement;
    if (!marked) return view.scrollTop = 0;
    const space = 5; // the padding of the list
    const { top, bottom } = marked.getBoundingClientRect(), area = view.getBoundingClientRect();
    if (top - space < area.top) view.scrollTop += top - space - area.top;
    else if (bottom + space > area.top + view.clientHeight) view.scrollTop += bottom + space - area.top - view.clientHeight;
}

// Shows the groups in the list of results. They are attributes, which page.css shows, as the list is Redoc's
function showGroups(box, { placesOf, matchesIn }) {
    const set = (e, name, value) => value ? e.setAttribute(name, value) : e.removeAttribute(name);
    // Marks the words of the search in the names of the results. The list is Redoc's, so this doesn't put
    // elements in it. A browser without CSS.highlights shows no marks
    const markNames = () => {
        if (!window.CSS?.highlights) return;
        const q = box.querySelector('.search-input').value;
        const ranges = [];
        for (const name of box.querySelectorAll('[data-role="search:results"] > li label > span:last-of-type')) {
            const text = name.firstChild;
            if (text?.nodeType !== Node.TEXT_NODE) continue;
            for (const [start, end] of matchesIn(text.data, q)) {
                const range = new Range();
                range.setStart(text, start);
                range.setEnd(text, end);
                ranges.push(range);
            }
        }
        if (ranges.length) CSS.highlights.set('search-results', new Highlight(...ranges));
        else CSS.highlights.delete('search-results');
    };
    let shown;
    new MutationObserver(() => {
        const results = [...box.querySelectorAll('[data-role="search:results"] > li')];
        placesOf(results.map(li => li.dataset.itemId)).forEach(({ isTop, group, hint, label }, i) => {
            const li = results[i];
            li.toggleAttribute('data-top', isTop);
            set(li, 'data-group', group);
            set(li.querySelector('label > span:last-of-type'), 'data-hint', hint);
            li.setAttribute('aria-label', label); // for screen readers
        });
        markNames();
        // Only if the results or the marked one changed, so that the mouse can scroll the list away from it
        const marked = results.find(li => li.querySelector('label.active'));
        const now = [marked, ...results].map(li => li?.dataset.itemId).join();
        if (results.length && now !== shown) scrollTo(results[0].parentElement, marked);
        shown = now;
    }).observe(box, { subtree: true, childList: true, attributeFilter: ['class'] });
    // Another text begins at the top, also when it has the same results
    box.addEventListener('input', () => {
        const list = box.querySelector('ul[data-role="search:results"]');
        if (list) scrollTo(list);
        markNames();
    });
    // The name of a group is no result, but it's in the box of the first one
    box.addEventListener('click', e => { if (e.target.matches('li')) e.stopPropagation(); }, true);
}

window.hydrateRedoc = (state, root, onReady) => {
    const store = AppStore.fromJS(state);
    useSearch(store);
    // Redoc searches a moment after the typing, also when the text is gone by then. No answer keeps the box as it is
    const { search } = store.search;
    store.search.search = q => root.querySelector('.search-input').value === q ? search(q) : new Promise(() => {});
    // Redoc marks the sidebar entry of the address while React takes the page over, and React
    // doesn't correct the classes of built HTML. So this takes the mark off and sets it again
    const ready = () => setTimeout(() => {
        const { menu } = store;
        const item = menu.activeItem;
        flushSync(() => {
            menu.deactivate(item);
            menu.activeItemIdx = -1;
        });
        if (item) menu.activate(item, false);
        onReady();
        keepMarks(root.querySelector('.api-content'));
        showGroups(root.querySelector('[role="search"]'), store.search);
        if (!menu.activeItem && window.scrollY) { // the address is of a heading below `##`
            const url = location.href;
            menu.updateOnScroll(true);
            history.replaceState(null, '', url);
        }
    });
    hydrateRoot(root, React.createElement(App, { store, onReady: ready }), {
        onRecoverableError: e => console.error('The built HTML differs from what Redoc renders:', e),
    });
};

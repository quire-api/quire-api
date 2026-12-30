// Bundled into redoc.js, with the same version of each library as in build.js. (Redoc's own
// redoc.standalone.js has an older sample generator, so some samples differ from the built HTML.)
const React = require('react');
const { flushSync } = require('react-dom');
const { hydrateRoot } = require('react-dom/client');
const { AppStore } = require('redoc');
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

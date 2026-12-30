// The marks that page.css finds elements by when it depends on what is inside them: data-is="path" is
// a block with the path of an operation. A :has() in page.css would do the same, but WebKit (Safari)
// checks those again over the whole page at each change, which took it 90 seconds to get ready.
// build.js writes the marks into the HTML, client.js marks what Redoc renders later.
// [structure]: check these first after an update of Redoc, like the rules in page.css.
const MARKS = [
    // name, an element inside the marked one, and how many levels above it the marked one is
    ['parent', '.menu-content li > ul', 1], // a sidebar entry with entries below it
    ['redocly', '.menu-content a[href*="redocly.com"]', 1], // "API docs by Redocly"
    ['title', 'h2', 1],
    ['path', 'h2 ~ div > button > .http-verb', 2],
    ['text', 'h2 ~ div > div > p:first-child', 2], // the description of an operation
    ['part', 'h2 ~ div > h3', 1], // such as the responses
    ['response', 'h3 ~ div > button > strong', 1],
    ['fields', 'table > tbody > tr > td[kind="field"]', 3],
    ['opens', 'td[kind="field"] > button', 1], // the name of a property that has properties
    ['nested', 'tr > td[colspan]', 1], // the row with those properties
    ['samples', 'div > h3 + [data-rttabs]', 1],
    ['samples-column', 'div > div > h3 + [data-rttabs]', 2],
    ['sample', '.redoc-json', 2], // its buttons and its code
    ['sample', '[role="tabpanel"] div + pre', 1], // the same, for a sample that isn't JSON
    ['sample-box', '.redoc-json', 3],
    ['sample-frame', '.redoc-json', 4],
    ['copied', 'button > div > div', 2], // Redoc's tooltip after a click on Copy
];

// The marked elements with their marks. `find` gives the elements of a selector, in the browser or in build.js
module.exports = function marksOf(find) {
    const marks = new Map();
    for (const [name, inside, levels] of MARKS)
        for (let e of find(inside)) {
            for (let i = 0; i < levels; i++) e = e.parentNode;
            marks.set(e, (marks.get(e) || new Set()).add(name));
        }
    return new Map([...marks].map(([e, names]) => [e, [...names].join(' ')]));
};

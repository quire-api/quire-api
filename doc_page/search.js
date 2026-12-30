// The search behind Redoc's own search box. Redoc's index only has the name, the text and the path of
// a sidebar entry, and takes an entry that has any of the words. This one also has the names of the
// fields and the `###` headings of the guides, and takes the entries that have all the words.
// build.js and client.js both call it before Redoc renders, as the box must be in the built HTML.
const { observe } = require('mobx');

// How well a word matches, by where it is. An entry's name always counts more than anything else
const NAME = 1000, PART_OF_NAME = 600, PATH = 300, METHOD = 250, FIELD = 200, TEXT = 120, RESPONSE = 60;

module.exports = function useSearch(store) {
    const { menu } = store;
    const headings = {};
    const { getItemById } = menu;
    menu.getItemById = id => headings[id] || getItemById(id);
    let entries;
    store.search = {
        search: async q => grouped(find(entries ||= [...menu.flatItems.filter(i => i.type !== 'group').map(i => entryOf(i, store)),
            ...headingsOf(menu, headings)], q), menu),
        matchesIn,
        placesOf: ids => placesOf(ids.map(id => menu.getItemById(id))),
        dispose() {},
    };
    // redoc.config.js turns Redoc's index off; this turns only its box on again
    store.options.disableSearch = false;
    observe(menu, 'activeItemIdx', e => store.updateMarkOnMenu(e.newValue));
};

// ---- What there is to find

function entryOf(item, store) {
    const { spec } = store.spec.parser;
    const entry = { id: item.id, name: item.name, text: item.description || '', fields: new Map(), path: '' };
    if (item.type === 'operation') {
        const pathItem = (item.isWebhook ? spec.webhooks : spec.paths)[item.path];
        const op = pathItem[item.httpVerb];
        entry.text = op.description || '';
        entry.path = item.isWebhook ? '' : item.path.trim().toLowerCase();
        entry.method = item.isWebhook ? '' : item.httpVerb;
        for (const p of [...(pathItem.parameters || []), ...(op.parameters || [])])
            addField(entry.fields, resolve(spec, p).name, FIELD);
        addFields(spec, resolve(spec, op.requestBody), FIELD, entry.fields);
        for (const r of Object.values(op.responses || {})) addFields(spec, resolve(spec, r), RESPONSE, entry.fields);
    } else {
        const object = /<SchemaDefinition schemaRef="#\/components\/schemas\/([^"]+)"/.exec(entry.text);
        if (object) {
            const schema = spec.components.schemas[object[1]];
            entry.text = schema.description || '';
            addFields(spec, { content: { '': { schema } } }, FIELD + 50, entry.fields);
        }
    }
    entry.lowerName = entry.name.toLowerCase();
    entry.text = entry.text.toLowerCase();
    return entry;
}

const resolve = (spec, node) => {
    while (node && node.$ref) node = node.$ref.slice(2).split('/').reduce((o, k) => o[k], spec);
    return node || {};
};
const addField = (fields, name, score) => {
    name = name.toLowerCase();
    if (!(fields.get(name) >= score)) fields.set(name, score);
};
// The fields of a body or a response, nested ones included; a deeper one counts a little less
function addFields(spec, body, score, fields) {
    const seen = new Set();
    let level = Object.values(body.content || {}).map(c => c.schema);
    for (let depth = 0; level.length; depth++) {
        const next = [];
        for (let i = 0; i < level.length; i++) {
            const schema = resolve(spec, level[i]);
            if (typeof schema !== 'object' || seen.has(schema)) continue;
            seen.add(schema);
            for (const [name, s] of Object.entries(schema.properties || {})) {
                addField(fields, name, score - Math.min(depth, 9));
                next.push(s);
            }
            // The same level: the reader sees their fields as those of the schema
            for (const k of ['allOf', 'oneOf', 'anyOf']) level.push(...(schema[k] || []));
            for (const k of ['items', 'additionalProperties']) if (schema[k]) level.push(schema[k]);
        }
        level = next;
    }
}

// The `###` headings of the guides, which aren't in Redoc's menu. They are read from the page, where
// they have their ids. For Redoc each one is a menu entry in the place of its section
function headingsOf(menu, headings) {
    return [...document.querySelectorAll('[data-section-id^="section/"] h3[id]')].map(h => {
        const section = menu.flatItems.find(i => i.id === h.closest('[data-section-id]').dataset.sectionId);
        const name = h.textContent;
        let text = '';
        for (let e = h.nextElementSibling; e && !/^H[123]$/.test(e.tagName); e = e.nextElementSibling) text += ' ' + e.textContent;
        headings[h.id] = {
            id: h.id, name, sidebarLabel: name, type: 'section', depth: 2, items: [], section, absoluteIdx: section.absoluteIdx,
            activate() {
                section.activate();
                // After Redoc has scrolled to the section
                queueMicrotask(() => h.scrollIntoView());
            },
            expand: () => section.expand(), collapse() {}, deactivate() {},
        };
        return { id: h.id, section: section.id, name, lowerName: name.toLowerCase(), text: text.toLowerCase(), fields: new Map(), path: '' };
    });
}

// ---- Finding it

const escape = s => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

function score(entry, { word, whole }) {
    if (whole.test(entry.lowerName)) return NAME;
    if (entry.lowerName.includes(word)) return PART_OF_NAME;
    if (entry.path.includes(word)) return PATH;
    if (entry.method === word) return METHOD;
    let best = whole.test(entry.text) ? TEXT : entry.text.includes(word) ? TEXT / 2 : 0;
    const inText = best > 0;
    for (const [name, s] of entry.fields)
        if (name.includes(word)) best = Math.max(best, name === word ? s : s / 4);
    // An operation that also explains its field comes before one that only has it
    return best + (inText ? 30 : 0);
}

// A path stays one word; "rate-limit" is two
function wordsOf(q) {
    return q.toLowerCase().split(/\s+/).flatMap(w => w.includes('/') ? w : w.split('-')).filter(Boolean)
        .map(word => ({ word, whole: new RegExp(`(?<![\\p{L}\\p{N}])${escape(word)}s?(?![\\p{L}\\p{N}])`, 'u') }));
}

// Where score() finds the words in a name: as whole words, or else as parts of words
function matchesIn(name, q) {
    const all = source => [...name.matchAll(new RegExp(source, 'giu'))].map(m => [m.index, m.index + m[0].length]);
    return wordsOf(q).flatMap(({ word, whole }) => {
        const found = all(whole.source);
        return found.length ? found : all(escape(word));
    });
}

function find(entries, q) {
    const words = wordsOf(q);
    if (!words.length) return [];
    const phrase = words.map(w => w.word).join(' ');
    const found = [];
    for (const entry of entries) {
        const scores = words.map(w => score(entry, w));
        if (scores.includes(0)) continue;
        let total = scores.reduce((a, b) => a + b) / words.length;
        // The words next to each other, and a name that is nothing else
        if (words.length > 1 && entry.lowerName.replace(/-/g, ' ').includes(phrase)) total += 100;
        else if (words.length > 1 && entry.text.replace(/-/g, ' ').includes(phrase)) total += 50;
        if (entry.lowerName === phrase) total += 200;
        found.push({ meta: entry.id, section: entry.section, score: total });
    }
    // A section that only has the words below one of its headings would be the same result twice
    const best = {};
    for (const f of found) if (f.section) best[f.section] = Math.max(best[f.section] || 0, f.score);
    return found.filter(f => f.score >= NAME / 2 || !(best[f.meta] >= f.score)).sort((a, b) => b.score - a.score);
}

// ---- The groups: the results stand below the name of their top entry in the sidebar

function topOf(item) {
    item = item.section || item;
    // The parent of a tag is "Operations", which says too little. An object has no entries below it, so
    // it stands below "Objects"
    while (item.parent && (item.parent.type !== 'group' || !item.items.length)) item = item.parent;
    return item;
}

// The group with the best result first, and in a group the best result, so the best of all is the first
function grouped(found, menu) {
    const groups = new Map();
    for (const { meta } of found) {
        const top = topOf(menu.getItemById(meta)).id;
        if (!groups.has(top)) groups.set(top, []);
        groups.get(top).push(meta);
    }
    return [...groups.values()].flat().map((meta, i) => ({ meta, score: -i })); // Redoc sorts by the score
}

// What the list shows around each result: the name of the group above the first one, and what tells
// results with the same name apart
function placesOf(items) {
    const tops = items.map(topOf);
    return items.map((item, i) => {
        const top = tops[i], isTop = item.id === top.id, name = item.sidebarLabel;
        const twice = items.some((other, j) => j !== i && tops[j].id === top.id && other.sidebarLabel === name);
        const hint = twice && !isTop ? item.section?.sidebarLabel || item.path?.trim() : undefined;
        return {
            isTop, hint,
            group: tops[i - 1]?.id !== top.id ? top.sidebarLabel : undefined,
            label: [name, hint, !isTop && top.sidebarLabel].filter(Boolean).join(', '),
        };
    });
}

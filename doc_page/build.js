// Makes the API reference with Redoc: finished HTML, which Redoc takes over in the browser.
// gulpfile.js calls it with the OpenAPI 3.1 spec, the folder of the guides and the output folder.
// Neither the spec nor the guides are changed; what the page needs on top is added in memory.
process.env.NODE_ENV = 'production'; // as in the browser, or the class names differ. Before the libraries load
const crypto = require('crypto');
const fs = require('fs');
const path = require('path');
const vm = require('vm');
const cheerio = require('cheerio');
const React = require('react');
const { renderToString } = require('react-dom/server');
const { ServerStyleSheet } = require('styled-components');
const { createStore, AppStore } = require('redoc');
const esbuild = require('esbuild');
const App = require('./app.js');
const useSearch = require('./search.js');
const marksOf = require('./marks.js');
const licenses = require('./licenses.js');
const options = require('./redoc.config.js');

const METHODS = ['post', 'get', 'put', 'delete'];
// The order of the operations by the second part of their path; others come first
const PATH_ORDER = ['id', '{oid}', 'list', 'search', 'after', 'before'];

// The logo of "API docs by Redocly", which page.css hides. It would still load from Redocly's CDN
const LOGO = /https:\/\/cdn\.redoc\.ly\/[\w./-]*\.svg/g;

const at = (...p) => path.join(__dirname, ...p);

module.exports = async function buildPage(spec, guidesDir, outDir) {
    spec = structuredClone(spec);
    const oldLinks = {};
    const addOldLink = (from, to) => { if (!(from in oldLinks)) oldLinks[from] = to; };
    // The ids of the page that Spectacle made, to which there are many links
    const htmlId = s => s.replace(/[^A-Za-z0-9-_.]/g, '-');

    // ---- Guides: Redoc makes a sidebar entry of each `#` and `##` heading of info.description
    const guideText = fs.readdirSync(guidesDir).filter(f => /^[^_].*\.md$/.test(f)).sort()
        .map(f => fs.readFileSync(path.join(guidesDir, f), 'utf8').trimEnd()).join('\n\n')
        // Redoc colours JSON only if the block says it's JSON
        .replace(/^```\n(?=\s*[{[])/gm, '```json\n');
    const oldSlug = s => s.toLowerCase().replace(/[^\w]+/g, '-');
    // Redoc's own slug of a heading
    const redocSlug = s => s.normalize('NFKD').replace(/[^\w\s$*_+~.()'"!\-:@]+/g, '').trim().replace(/[\s-]+/g, '-');
    // The id that marked, which Redoc uses, gives a heading below `##`
    const markedSlug = s => s.toLowerCase().trim().replace(/[^\p{L}\p{N}\s_-]/gu, '').replace(/\s/g, '-');
    // A second heading with the same text would get the same id, and a link couldn't open it. It gets
    // a number, which needs HTML. Such a heading must be plain text
    const slugs = {};
    function uniqueHeadings(text, onHeading = () => {}) {
        let inFence = false;
        return text.split('\n').map(line => {
            if (/^\s*```/.test(line)) inFence = !inFence;
            const m = !inFence && /^(#{1,6})\s+(.+?)\s*#*\s*$/.exec(line);
            if (!m) return line;
            onHeading(m);
            if (m[1].length < 3) return line;
            const slug = markedSlug(m[2]);
            slugs[slug] = (slugs[slug] || 0) + 1;
            if (slugs[slug] === 1) return line;
            if (/[`*_<[&]/.test(m[2])) throw new Error(`Two headings "${m[2]}", which isn't plain text`);
            const h = `h${m[1].length}`;
            return `<${h} id="${slug}-${slugs[slug]}">${m[2]}</${h}>\n`;
        }).join('\n');
    }
    let section;
    const guides = uniqueHeadings(guideText, m => {
        if (m[1].length > 2) {
            addOldLink(oldSlug(m[2]), markedSlug(m[2]));
            return;
        }
        if (m[1] === '#') section = 'section/' + redocSlug(m[2]);
        addOldLink(oldSlug(m[2]), m[1] === '#' ? section : section + '/' + redocSlug(m[2]));
    });

    // The box at the top right of the Spectacle page
    const server = spec.servers[0].url;
    const endpoint = `<div class="api-endpoint"><h5>API Endpoint</h5><pre>${server}</pre>`
        + `<h5>Schemes: <span>${new URL(server).protocol.slice(0, -1)}</span></h5>`
        + `<h5>Version: <span>${spec.info.version}</span></h5></div>`;
    spec.info.description = endpoint + '\n\n' + guides;
    delete spec.info['x-logo'];

    // ---- Operations: sorted like the Spectacle page, by method and then by path.
    // Redoc keeps the order of `paths`, but all methods of a path are under one key. So that they can
    // be apart, a method gets its own key: the path and 0 to 3 spaces, which a browser doesn't show.
    const operations = [];
    for (const [p, item] of Object.entries(spec.paths))
        for (const method of METHODS)
            if (item[method]) operations.push({ p, method, item, op: item[method] });
    // The Spectacle page takes the paths in alphabetical order, ignoring case, before it sorts them
    const lower = o => o.p.toLowerCase();
    const rank = o => PATH_ORDER.indexOf(o.p.split('/')[2]);
    operations.sort((a, b) => METHODS.indexOf(a.method) - METHODS.indexOf(b.method) || rank(a) - rank(b)
        || (lower(a) < lower(b) ? -1 : lower(a) > lower(b) ? 1 : 0));

    const badge = tag => [{ name: tag, color: 'rgba(0, 0, 0, 0.08)' }];
    const paths = {};
    for (const { p, method, item, op } of operations) {
        const shared = Object.fromEntries(Object.entries(item).filter(([k]) => !METHODS.includes(k)));
        const tag = op.tags[0];
        op['x-badges'] = badge(tag);
        if (op.description) op.description = uniqueHeadings(op.description);
        paths[p + ' '.repeat(METHODS.indexOf(method))] = { ...shared, [method]: op };
        addOldLink(`operation-${htmlId(p)}-${method}`, `tag/${tag}/operation/${op.operationId}`);
    }
    spec.paths = paths;

    // ---- Groups: the tags, the webhooks, and the objects that a description or a guide links to by name
    for (const { name } of spec.tags) addOldLink(`tag-${htmlId(name)}`, `tag/${name}`);
    spec.tags.push({ name: 'webhook', description: 'The payloads that Quire sends to your app. See [WebHook](#webhook) for the guide.' });
    const operationTags = spec.tags.map(t => t.name);

    const schemas = spec.components.schemas;
    const linked = new Set([...JSON.stringify(spec).matchAll(/\(#definition-([\w.-]+)\)/g)].map(m => m[1]));
    const objects = Object.keys(schemas).filter(name => linked.delete(htmlId(name)));
    if (linked.size) throw new Error(`Links to schemas that don't exist: ${[...linked].join(', ')}`);

    const objectTags = objects.map(name => ({
        name: `definition-${name}`,
        'x-displayName': name,
        description: `<SchemaDefinition schemaRef="#/components/schemas/${name}" showReadOnly={true} showWriteOnly={true} />`,
    }));
    spec.tags.push(...objectTags);
    spec['x-tagGroups'] = [
        { name: 'Operations', tags: operationTags },
        ...(objects.length ? [{ name: 'Objects', tags: objectTags.map(t => t.name) }] : []),
    ];

    // ---- Old links to the schemas. An object above has its entry. Another one is shown inside the
    // operations that use it, so its link goes to the operation where it's easiest to find
    const uses = {}; // name of a schema -> the places that have it
    function refsOf(node, found = new Set()) {
        if (Array.isArray(node)) node.forEach(n => refsOf(n, found));
        else if (node && typeof node === 'object')
            for (const [k, v] of Object.entries(node)) {
                if (k === '$ref') found.add(v.split('/').pop());
                else if (k !== 'example' && k !== 'examples') refsOf(v, found);
            }
        return found;
    }
    function addUses(content, place) {
        const list = Object.values(content?.content || {}).some(c => c.schema?.type === 'array');
        const seen = new Set();
        for (let depth = 0, names = refsOf(content); names.size; depth++) {
            const next = new Set();
            for (const name of names) {
                if (seen.has(name)) continue;
                seen.add(name);
                (uses[name] ||= []).push({ ...place, list, depth });
                refsOf(schemas[name], next);
            }
            names = next;
        }
    }
    const places = [
        ...operations.map(({ method, op }) => ({ method, op, group: op.tags[0], to: `tag/${op.tags[0]}/operation/${op.operationId}` })),
        ...Object.entries(spec.webhooks || {}).flatMap(([name, item]) => METHODS.filter(m => item[m])
            .map(method => ({ method, op: item[method], group: 'webhook', to: `tag/webhook/paths/${name}/${method}` }))),
    ];
    places.forEach(({ method, op, group, to }, index) => {
        addUses(op.requestBody, { to, group, index, request: true, get: false });
        for (const response of Object.values(op.responses || {}))
            addUses(response, { to, group, index, request: false, get: method === 'get' });
    });
    // The least nested one, then a response before a request body, a GET, one that isn't a list, and
    // the group that uses the schema most: Recurrence is about tasks before reminders
    const byEase = groupUses => (a, b) => a.depth - b.depth || a.request - b.request || b.get - a.get || a.list - b.list
        || groupUses[b.group] - groupUses[a.group] || a.index - b.index;
    function easiest(name) {
        const groupUses = {};
        for (const { group } of uses[name] || []) groupUses[group] = (groupUses[group] || 0) + 1;
        return uses[name]?.sort(byEase(groupUses))[0].to;
    }
    const unused = [];
    for (const name of Object.keys(schemas)) {
        const to = objects.includes(name) ? `tag/definition-${name}` : easiest(name);
        if (to) addOldLink(`definition-${htmlId(name)}`, to);
        else unused.push(name);
    }

    // ---- The page: Redoc renders it here, and takes it over in the browser with the same state
    const state = JSON.stringify(await (await createStore(spec, undefined, options)).toJS());
    const store = AppStore.fromJS(JSON.parse(state)); // like in the browser
    useSearch(store);
    const sheet = new ServerStyleSheet();
    const html = renderToString(sheet.collectStyles(React.createElement(App, { store })));
    if (html !== renderLikeBrowser(state))
        throw new Error('The API reference would differ in the browser from the built HTML, so React would'
            + ' render all of it again. Are there two versions of a library in node_modules?');

    const ids = new Set([...html.matchAll(/ id="([^"]*)"/g)].map(m => m[1]));
    const lost = Object.entries(oldLinks).filter(([, to]) => !ids.has(to.replace(/&/g, '&amp;')));
    if (lost.length) throw new Error(`Links to places that aren't in the API reference: ${lost.map(l => l.join(' -> ')).join(', ')}`);

    const content = withMarks(html)
        // Lets page.css tell a `##` section of the guides from a `#` one
        .replace(/ data-section-id="section\/[^"/]+\/[^"]+"/g, '$& data-level="2"')
        .replace(LOGO, 'data:,');

    // The names stay the same in each release, so the address has a hash: an older copy in the browser's
    // cache doesn't go with a new index.html
    const parts = { redocStyles: sheet.getStyleTags(), content };
    const out = (name, data) => {
        fs.writeFileSync(path.join(outDir, name), data);
        parts[name] = `${name}?v=${crypto.createHash('sha256').update(data).digest('hex').slice(0, 10)}`;
    };
    out('state.json', state);
    out('old-links.json', JSON.stringify(oldLinks));
    for (const f of ['header.css', 'header.js', 'page.css', 'page.js']) out(f, fs.readFileSync(at(f)));
    out('inter-latin.woff2', fs.readFileSync(at('assets/inter-latin.woff2')));
    const { outputFiles, metafile } = bundle('client.js', { minify: true, legalComments: 'external',
        metafile: true, footer: { js: '/*! The licences of the packages in this file are in licenses.txt */' } });
    const text = ending => outputFiles.find(f => f.path.endsWith(ending)).text;
    out('redoc.js', text('.js').replace(LOGO, 'data:,'));
    out('licenses.txt', licenses(metafile, text('.LEGAL.txt'), fs.readFileSync(at('assets/inter-latin.OFL.txt'), 'utf8')));
    fs.rmSync(path.join(outDir, 'redoc.js.LEGAL.txt'), { force: true }); // licenses.txt has all of it
    out('index.html', fs.readFileSync(at('page.html'), 'utf8').replace(/{{([\w.-]+)}}/g, (_, name) => {
        if (!(name in parts)) throw new Error(`page.html: there is no ${name}`);
        return parts[name];
    }));

    console.log(`API reference: ${operations.length} operations, ${Object.keys(oldLinks).length} old links, objects: ${objects.join(', ')}`);
    if (unused.length) console.log(`Used by nothing, so their old links open the top of the page: ${unused.join(', ')}`);
};

// Adds the marks that page.css needs, and leaves everything else in the HTML as it is
function withMarks(html) {
    const $ = cheerio.load(html, { withStartIndices: true });
    const marks = [...marksOf(selector => $(selector).get())].sort(([a], [b]) => a.startIndex - b.startIndex);
    let done = 0, marked = '';
    for (const [{ startIndex, name }, names] of marks) {
        const end = startIndex + 1 + name.length; // after "<div"
        marked += html.slice(done, end) + ` data-is="${names}"`;
        done = end;
    }
    return marked + html.slice(done);
}

// Makes a bundle for the browser, which has the same libraries as this build
function bundle(entry, settings) {
    return esbuild.buildSync({
        entryPoints: [at(entry)], outfile: 'out.js', bundle: true, write: false, logLevel: 'error',
        define: { 'process.env.NODE_ENV': '"production"', 'process.env': '{}', global: 'window' }, ...settings,
    });
}

// The HTML as the libraries of the browser render it. Redoc has another build for the browser than for
// Node.js, and React only takes over the page if both give the same
function renderLikeBrowser(state) {
    const { outputFiles: [{ text }] } = bundle('check.js', { format: 'cjs', legalComments: 'none' });
    const module = { exports: {} };
    const window = { setTimeout, clearTimeout, URL, URLSearchParams, TextEncoder, TextDecoder, console, navigator: {} };
    vm.runInNewContext(text, Object.assign(window, { window, self: window, module, exports: module.exports }));
    return module.exports(state);
}

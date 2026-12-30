// Writes licenses.txt: the licence of each package that ends up in redoc.js, and of the font.
const fs = require('fs');
const path = require('path');

const listed = name => fs.readFileSync(path.join(__dirname, 'licenses', name), 'utf8');

// Packages that come without the text of their licence
const WITHOUT_TEXT = {
    '@redocly/openapi-core': { license: 'MIT', file: 'redocly-openapi-core.txt' },
    // Redoc has the code of these three in its own bundle, and they aren't installed here
    'css-loader': { license: 'MIT', file: 'webpack-loaders.txt' },
    'style-loader': { license: 'MIT', file: 'webpack-loaders.txt' },
    '@redocly/workerize-loader': { license: 'MIT', file: 'workerize-loader.txt' },
};
// Code that a package copied by hand from another one, which nothing but a comment tells
const COPIED = [
    { name: 'faker', from: 'openapi-sampler', license: 'MIT', file: 'faker.txt' },
    { name: 'dequal', from: '@redocly/openapi-core', license: 'MIT', file: 'dequal.txt' },
    { name: 'underscore', from: 'mobx', license: 'MIT', file: 'underscore.txt' },
    { name: 'normalize.css', from: 'polished', license: 'MIT', file: 'normalize.css.txt' },
    { name: 'hoist-non-react-statics', from: 'styled-components', license: 'BSD-3-Clause', file: 'hoist-non-react-statics.txt' },
    { name: 'punycode', from: '@redocly/ajv', license: 'MIT', file: 'punycode.txt' },
];

// `metafile` and `notices`, the licence comments in the code, are what esbuild gives for the bundle
module.exports = function licenses(metafile, notices, font) {
    const packages = new Map(); // folder of an installed package, or its name -> what to write
    const add = (dir, name, from) => {
        if (packages.has(dir)) return;
        const { version, license } = readJson(path.join(dir, 'package.json')) || {};
        const files = fs.existsSync(dir) ? fs.readdirSync(dir).filter(f => /^(licen[cs]e|copying|copyright|notice)/i.test(f)).sort() : [];
        let text = files.map(f => fs.readFileSync(path.join(dir, f), 'utf8').trim()).join('\n\n');
        const byHand = WITHOUT_TEXT[name];
        if (!text && byHand) text = listed(byHand.file);
        if (!text) throw new Error(`${name}, which is in redoc.js, has no licence text. Add it to doc_page/licenses.js`);
        packages.set(dir, { name, version, from, text, license: license || byHand?.license || (/MIT License/.test(text) ? 'MIT' : 'unknown') });
    };

    const bundled = Object.values(metafile.outputs).flatMap(o => Object.entries(o.inputs))
        // "(disabled)" is an empty file in place of a module for Node.js
        .filter(([file, { bytesInOutput }]) => bytesInOutput && !file.startsWith('(disabled)')).map(([file]) => file);
    for (const file of bundled) {
        const [dir, name] = packageOf(file);
        if (dir) add(dir, name);
    }
    // A package that is a bundle itself, like Redoc, has more packages in it, which its source map tells
    for (const file of bundled) {
        const [dir, from] = packageOf(file);
        for (const source of (dir && readJson(file + '.map')?.sources) || []) {
            const [, name] = packageOf(source);
            if (!name) continue;
            const nested = path.join(dir, 'node_modules', name);
            add(fs.existsSync(nested) ? nested : path.join('node_modules', name), name, from);
        }
    }
    const all = [...packages.values()];
    for (const { file, ...copy } of COPIED)
        if (all.some(p => p.name === copy.from)) all.push({ ...copy, text: listed(file) });
    all.sort((a, b) => a.name.localeCompare(b.name));

    const other = all.filter(p => !/^(MIT|ISC|0BSD|BSD(-[23]-Clause)?)$/.test(p.license)).map(p => `${p.name}: ${p.license}`);
    console.log(`Licences: ${all.length} packages, other than MIT, ISC and BSD: ${other.join(', ') || 'none'}`);

    const line = '='.repeat(80);
    const part = (title, text) => `${line}\n${title}\n${line}\n\n${text.replace(/\r\n/g, '\n').trim()}\n`;
    return [
        'The API reference has code of the packages below in redoc.js, and the font Inter in\ninter-latin.woff2. These are their licences.\n',
        part('Inter (font), OFL-1.1', font),
        ...all.map(p => part(`${p.name}${p.version ? ' ' + p.version : ''}, ${p.license}${p.from ? ` (part of ${p.from})` : ''}`, p.text)),
        part('Notices in the code', notices),
    ].join('\n');
};

// The folder and the name of the package that a file is in
function packageOf(file) {
    const [, dir, name] = /^(.*node_modules\/((?:@[^/]+\/)?[^/]+))\//.exec(file) || [];
    return [dir, name];
}

function readJson(file) {
    return fs.existsSync(file) ? JSON.parse(fs.readFileSync(file, 'utf8')) : undefined;
}

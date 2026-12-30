const { series } = require('gulp');
const del = require('del');
const jsToYaml = require('js-yaml');
const fs = require('fs');
const merge = require('lodash.merge');
const { execSync } = require('child_process');
const { Validator } = require('@seriousme/openapi-schema-validator');
const { upgrade } = require('@scalar/openapi-upgrader');
const Ajv = require('ajv/dist/2020');
const { sample } = require('openapi-sampler');
const buildPage = require('./doc_page/build.js');
const swaggerYaml = './dist/swagger.yaml';
const openapiYaml = './dist/openapi.yaml';

// Removes generated test artifacts (gulp v4 expects a returned promise/stream)
function clean() {
    return del(['./generated/test']);
}

// Removes what Swagger 2.0 doesn't allow in a schema: `position` and
// `allowEmptyValue`, which swagger-maven-plugin writes, and a null `type`,
// `format` or `items`, with which examples.yaml drops the generated one.
// A property with one of these names is kept.
// Also makes real JSON of an example like `["me"]`: swagger-core writes the one
// of a list, an object or a `$ref` as text. A string keeps its example.
function cleanSchema(schema) {
    if (!schema || typeof schema != 'object') return;

    const type = schema.type || schema.$ref;
    if (typeof schema.example == 'string' && type && type != 'string')
        schema.example = parseExample(schema.example, type);
    delete schema.position;
    delete schema.allowEmptyValue;
    for (const key of ['type', 'format', 'items'])
        if (schema[key] === null) delete schema[key];

    Object.values(schema.properties || {}).forEach(cleanSchema);
    (schema.allOf || []).forEach(cleanSchema);
    cleanSchema(schema.items);
    cleanSchema(schema.additionalProperties);
}

function parseExample(example, type) {
    try {
        return JSON.parse(example);
    } catch (e) {
        throw new Error(`The example of a property of type ${type} must be JSON: ${example}`);
    }
}

// Gives a schema with `x-sample-without`, a list of its properties, a sample
// without them, so it shows only what goes together. See examples.yaml.
// Otherwise Redoc composes the sample from all properties, in the same way.
// `schemasOf` gives the schemas of the spec, `setSample` sets the one of a schema.
function addSamples(spec, schemasOf, setSample) {
    const schemas = Object.entries(schemasOf(spec))
        .filter(([, schema]) => schema['x-sample-without']);

    // Without the properties everywhere first, as a schema can be in another one
    const reduced = structuredClone(spec);
    const reducedSchemas = schemasOf(reduced);
    for (const [name, schema] of schemas)
        for (const property of schema['x-sample-without']) {
            const { properties = {} } = reducedSchemas[name];
            if (!properties[property])
                throw new Error(`x-sample-without: ${name} has no property ${property}`);
            delete properties[property];
        }

    // The sampler prefers a `$ref` to the example beside it
    for (const { properties = {} } of Object.values(reducedSchemas))
        for (const property of Object.values(properties))
            if (property.example !== undefined || property.examples) delete property.$ref;

    for (const [name, schema] of schemas) {
        setSample(schema, sample(reducedSchemas[name], {}, reduced));
        delete schema['x-sample-without'];
    }
}

// Marks the properties in the `x-null` of a schema, a list, as ones that can be
// null. The upgrader makes the type `null` of it in OpenAPI 3.1
function addNulls(definitions) {
    for (const [name, schema] of Object.entries(definitions)) {
        for (const property of schema['x-null'] || []) {
            if (!schema.properties?.[property])
                throw new Error(`x-null: ${name} has no property ${property}`);
            schema.properties[property]['x-nullable'] = true;
        }
        delete schema['x-null'];
    }
}

// Gives each error response its body and the sample that errors.yaml has for it
function addErrors(swagger) {
    const errors = jsToYaml.load(
        fs.readFileSync('./src/main/resources/errors.yaml', 'utf8'));
    const used = new Set();
    for (const [path, name, { responses }] of operations(swagger))
        for (const [status, response] of Object.entries(responses)) {
            if (!isError(status)) continue;
            const error = errors[status]?.find(
                e => !e.for || new RegExp(e.for).test(`${name} ${path}`));
            if (!error) throw new Error(`errors.yaml has no ${status} for ${name} ${path}`);
            used.add(error);
            response.schema = { $ref: '#/definitions/ErrorResponse' };
            response.examples = {
                'application/json': { code: error.code || Number(status), message: error.message }
            };
        }
    for (const [status, entries] of Object.entries(errors))
        for (const error of entries)
            // The last one is also for endpoints to come
            if (error.for && !used.has(error))
                throw new Error(`errors.yaml: no endpoint takes the ${status} for ${error.for}`);
}

function isError(status) {
    return /^[45]/.test(status);
}

// Swagger 2.0 has no example of a request, but `x-example` is common for it
function addRequestExamples(swagger) {
    for (const [path, name, operation] of operations(swagger)) {
        const example = operation['x-request-example'];
        if (!example) continue;
        const body = (operation.parameters || []).find(p => p.in == 'body');
        if (!body) throw new Error(`x-request-example: ${name} ${path} has no body`);
        body['x-example'] = example;
        delete operation['x-request-example'];
    }
}

// Gives an OID in the path the example that the samples have: the OID of its
// kind, which is the name of the parameter (`commentOid`) or, for `oid`, the
// first part of the path (`/reminder/{oid}`). A kind without a schema, such as
// an owner or a folder, takes the one of a project.
function addOidExamples(swagger) {
    const { definitions } = swagger;
    const oids = {};
    for (const [name, { properties }] of Object.entries(definitions))
        oids[name.toLowerCase()] = properties?.oid?.example;
    for (const [path, , { parameters = [] }] of operations(swagger))
        for (const parameter of parameters) {
            const [, kind] = parameter.name.match(/^(\w*)oid$/i) || [];
            if (parameter.in != 'path' || kind === undefined) continue;
            parameter['x-example'] ??= oids[(kind || path.split('/')[1]).toLowerCase()] || oids.project;
        }
}

function operations({ paths }) {
    return Object.entries(paths).flatMap(([path, item]) =>
        Object.entries(item).map(([name, operation]) => [path, name, operation]));
}

// The number of commits that changed the source of the spec, so info.version
// changes with it. It needs the full git history.
function specVersion() {
    const count = execSync(
        'git rev-list --count --full-history HEAD -- src/main gulpfile.js',
        { encoding: 'utf8' });
    return `1.0.${count.trim()}`;
}

// Applies the content of openapi.yaml, in which a null removes the key
function override(target, source) {
    for (const [key, value] of Object.entries(source)) {
        if (value === null) delete target[key];
        else if (isMap(value) && isMap(target[key])) override(target[key], value);
        else target[key] = value;
    }
}

function isMap(value) {
    return value && typeof value == 'object' && !Array.isArray(value);
}

// Converts the merged Swagger 2.0 spec to OpenAPI 3.1
function toOpenapi(swagger) {
    const openapi = upgrade(structuredClone(swagger), '3.1');
    for (const [path, name, { parameters = [], responses }] of operations(swagger)) {
        const operation = openapi.paths[path][name];
        for (const parameter of parameters) {
            const example = parameter['x-example']; // the upgrader drops it
            if (example === undefined) continue;
            const target = parameter.in == 'body' ?
                operation.requestBody.content['application/json'] :
                operation.parameters.find(p => p.name == parameter.name && p.in == parameter.in);
            target.example = example;
        }
        // An error is JSON, also where the endpoint gives a file
        for (const [status, { schema, examples }] of Object.entries(responses))
            if (isError(status))
                operation.responses[status].content = {
                    'application/json': {
                        schema: { $ref: schema.$ref.replace('definitions', 'components/schemas') },
                        example: examples['application/json']
                    }
                };
    }
    override(openapi, jsToYaml.load(
        fs.readFileSync('./src/main/resources/openapi.yaml', 'utf8')));
    addSamples(openapi, spec => spec.components.schemas,
        (schema, example) => { schema.examples = [example]; });
    return openapi;
}

// Writes the spec, and fails the build if it isn't valid
async function writeSpec(file, spec, format) {
    fs.writeFileSync(file, jsToYaml.dump(spec, { lineWidth: -1, noRefs: true }));

    let { valid, errors } = await new Validator({ allErrors: true }).validate(spec);
    if (valid && spec.openapi) { // the schema of OpenAPI 3.1 leaves out the schemas
        const ajv = new Ajv({ allErrors: true });
        valid = ajv.validateSchema({ $defs: spec.components.schemas });
        errors = ajv.errors;
    }
    if (valid) return;

    // One line per place: a bad parameter alone has a dozen errors
    const lines = Array.isArray(errors) ?
        errors.filter((e, i) => i === errors.findIndex(o => o.instancePath === e.instancePath))
            .map(e => `${e.instancePath || ''} ${e.message} ${JSON.stringify(e.params || '')}`) :
        [errors];
    fail(`${file} is not valid ${format}`, lines);
}

function fail(message, lines) {
    const more = lines.length > 20 ? `\n  ... and ${lines.length - 20} more` : '';
    throw new Error(`${message}:\n  ` + lines.slice(0, 20).join('\n  ') + more);
}

// Fails the build if an example, or a sample composed from examples as Redoc
// does, doesn't fit its schema.
// It finds a wrong type or value of an enum, a missing required property and the
// like. It can't find a property that the schema doesn't have, a wrong format
// such as of a date, properties that exclude each other, content that makes no
// sense, or anything in the code blocks of the texts and guides.
function checkSamples(openapi) {
    const ajv = new Ajv({ strict: false, allErrors: true, validateFormats: false });
    ajv.addSchema({ $id: 'spec', components: openapi.components });
    const lines = new Set();

    function check(where, schema, values) {
        if (!values.length) return;
        const validate = ajv.compile(JSON.parse(JSON.stringify(schema),
            (key, value) => key == '$ref' ? value.replace(/^#/, 'spec#') : value));
        for (const value of values)
            if (!validate(value))
                for (const { instancePath, message, params } of validate.errors)
                    lines.add(`${where}${instancePath} ${message} ${JSON.stringify(params)}`);
    }

    function checkSchema(where, schema) {
        if (!isMap(schema)) return;
        check(where, schema, schema.examples || []);
        for (const [name, property] of Object.entries(schema.properties || {}))
            checkSchema(`${where}.${name}`, property);
        for (const key of ['allOf', 'anyOf', 'oneOf'])
            (schema[key] || []).forEach(s => checkSchema(where, s));
        checkSchema(`${where}[]`, schema.items);
        checkSchema(`${where}.*`, schema.additionalProperties);
    }

    function checkContent(where, content = {}) {
        for (const media of Object.values(content)) {
            if (!media.schema) continue;
            checkSchema(where, media.schema);
            const { example, examples } = media;
            const values = example !== undefined ? [example] :
                examples ? Object.values(examples).map(e => e.value) :
                [sample(media.schema, {}, openapi)];
            check(where, media.schema, values.filter(v => v !== undefined));
        }
    }

    for (const [name, schema] of Object.entries(openapi.components.schemas))
        checkSchema(name, schema);
    const paths = { ...openapi.paths, ...openapi.webhooks };
    for (const [path, name, { parameters = [], requestBody, responses }] of operations({ paths })) {
        const where = `${name} ${path}`;
        for (const { name, in: place, schema, example } of parameters)
            check(`${where} ${place} parameter ${name}`, schema,
                example !== undefined ? [example] : []);
        checkContent(`${where} request`, requestBody?.content);
        for (const [status, { content }] of Object.entries(responses))
            checkContent(`${where} ${status}`, content);
    }
    if (lines.size) fail("Examples that don't fit their schema", [...lines]);
}

// Builds merged swagger.yaml and openapi.yaml, then the page with Redoc
async function build() {
    const swaggerMain = jsToYaml.load(
        fs.readFileSync('./generated/swagger.yaml', 'utf8'));
    const swaggerExamples = jsToYaml.load(
        fs.readFileSync('./src/main/resources/examples.yaml', 'utf8'));
    merge(swaggerMain, swaggerExamples);
    Object.values(swaggerMain.definitions).forEach(cleanSchema);
    addNulls(swaggerMain.definitions);
    addSamples(swaggerMain, spec => spec.definitions,
        (schema, example) => { schema.example = example; });
    addRequestExamples(swaggerMain);
    addOidExamples(swaggerMain);
    addErrors(swaggerMain);
    swaggerMain.info.version = specVersion();

    await writeSpec(swaggerYaml, swaggerMain, 'Swagger 2.0');
    const openapi = toOpenapi(swaggerMain);
    await writeSpec(openapiYaml, openapi, 'OpenAPI 3.1');
    checkSamples(openapi);

    await buildPage(openapi, './src/main/resources/description', './dist');
}

exports.clean = clean;
exports.build = build;
exports.default = series(clean, build);

//gulp.task('test', () =>
//  gulp.src(['./generated/test/*.js'], {read: false})
//    .pipe(mocha({reporter: 'list', exit: true}))
//    .on('error', console.error)
//);


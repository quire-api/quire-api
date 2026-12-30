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
// of a list, an object or a `$ref` (a Number) as text. A string keeps its example.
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

    // The sampler prefers a `$ref`, such as the one to Number, to the example beside it
    for (const { properties = {} } of Object.values(reducedSchemas))
        for (const property of Object.values(properties))
            if (property.example !== undefined || property.examples) delete property.$ref;

    for (const [name, schema] of schemas) {
        setSample(schema, sample(reducedSchemas[name], {}, reduced));
        delete schema['x-sample-without'];
    }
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
    for (const [path, name, { parameters = [] }] of operations(swagger)) {
        const example = parameters.find(p => p.in == 'body')?.['x-example'];
        if (example) // the upgrader drops it
            openapi.paths[path][name].requestBody.content['application/json'].example = example;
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
    const more = lines.length > 20 ? `\n  ... and ${lines.length - 20} more` : '';
    throw new Error(`${file} is not valid ${format}:\n  `
        + lines.slice(0, 20).join('\n  ') + more);
}

// Builds merged swagger.yaml and openapi.yaml, then the page with Redoc
async function build() {
    const swaggerMain = jsToYaml.load(
        fs.readFileSync('./generated/swagger.yaml', 'utf8'));
    const swaggerExamples = jsToYaml.load(
        fs.readFileSync('./src/main/resources/examples.yaml', 'utf8'));
    merge(swaggerMain, swaggerExamples);
    Object.values(swaggerMain.definitions).forEach(cleanSchema);
    addSamples(swaggerMain, spec => spec.definitions,
        (schema, example) => { schema.example = example; });
    addRequestExamples(swaggerMain);
    swaggerMain.info.version = specVersion();

    await writeSpec(swaggerYaml, swaggerMain, 'Swagger 2.0');
    const openapi = toOpenapi(swaggerMain);
    await writeSpec(openapiYaml, openapi, 'OpenAPI 3.1');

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


const spectacleDoc = require('spectacle-docs');
const { series } = require('gulp');
const del = require('del');
const jsToYaml = require('js-yaml');
const fs = require('fs');
const merge = require('lodash.merge');
const { execSync } = require('child_process');
const { Validator } = require('@seriousme/openapi-schema-validator');
const swaggerYaml = './dist/swagger.yaml';

// Removes generated test artifacts (gulp v4 expects a returned promise/stream)
function clean() {
    return del(['./generated/test']);
}

// Removes what Swagger 2.0 doesn't allow in a schema: `position` and
// `allowEmptyValue`, which swagger-maven-plugin writes, and a null `type`,
// with which examples.yaml drops the generated type.
// A property with one of these names is kept.
function cleanSchema(schema) {
    if (!schema || typeof schema != 'object') return;

    delete schema.position;
    delete schema.allowEmptyValue;
    if (schema.type === null) delete schema.type;

    Object.values(schema.properties || {}).forEach(cleanSchema);
    (schema.allOf || []).forEach(cleanSchema);
    cleanSchema(schema.items);
    cleanSchema(schema.additionalProperties);
}

// The number of commits that changed the source of the spec, so info.version
// changes with it. It needs the full git history.
function specVersion() {
    const count = execSync(
        'git rev-list --count --full-history HEAD -- src/main gulpfile.js',
        { encoding: 'utf8' });
    return `1.0.${count.trim()}`;
}

// Fails the build if the spec isn't valid Swagger 2.0
async function validate(swagger) {
    const { valid, errors } = await new Validator({ allErrors: true }).validate(swagger);
    if (valid) return;

    // One line per place: a bad parameter alone has a dozen errors
    const lines = Array.isArray(errors) ?
        errors.filter((e, i) => i === errors.findIndex(o => o.instancePath === e.instancePath))
            .map(e => `${e.instancePath || ''} ${e.message} ${JSON.stringify(e.params || '')}`) :
        [errors];
    const more = lines.length > 20 ? `\n  ... and ${lines.length - 20} more` : '';
    throw new Error(`${swaggerYaml} is not valid Swagger 2.0:\n  `
        + lines.slice(0, 20).join('\n  ') + more);
}

// Builds merged swagger.yaml then renders docs via spectacle
async function build() {
    const swaggerMain = jsToYaml.load(
        fs.readFileSync('./generated/swagger.yaml', 'utf8'));
    const swaggerExamples = jsToYaml.load(
        fs.readFileSync('./src/main/resources/examples.yaml', 'utf8'));
    merge(swaggerMain, swaggerExamples);
    Object.values(swaggerMain.definitions).forEach(cleanSchema);
    swaggerMain.info.version = specVersion();

    fs.writeFileSync(swaggerYaml, jsToYaml.dump(swaggerMain, { lineWidth: -1 }));
    await validate(swaggerMain);

    spectacleDoc({
        specFile: swaggerYaml,
        targetDir: './dist',
        configFile: './doc_template/config.js',
    });
}

exports.clean = clean;
exports.build = build;
exports.default = series(clean, build);

//gulp.task('test', () =>
//  gulp.src(['./generated/test/*.js'], {read: false})
//    .pipe(mocha({reporter: 'list', exit: true}))
//    .on('error', console.error)
//);


# Quire API

This repository contains the source used to build the **[Quire](https://quire.io) API Reference**.

## Overview

The Quire API project compiles annotated source and documentation into a browsable API reference site.

### Other Documents

* [Activity Types](docs/activity_types.md)
* [Change Log](CHANGES.md)

---

## Tools

- [Redoc](https://github.com/Redocly/redoc) 2.5 makes the page from the OpenAPI spec. `doc_page/` has what is ours: the build script, the header, the styles and the search.

The styles depend on how Redoc nests its elements, so its version is exact in `package.json`. After an update, compare the page before and after: the parts to check first are marked `[structure]` in `doc_page/page.css` and `doc_page/marks.js`.

The build writes `dist/licenses.txt` with the licences of what is in the page. It fails if a package has no licence text; then add the text to `doc_page/licenses/` and `doc_page/licenses.js`. Code that a package copied from another one is listed there by hand, so look for new copies after an update.

## Prerequisites

- A **JDK** and **Maven** installed. The build downloads Node.js and npm by itself.
- **Docker**, to preview the docs website.

## Build

Generate the static documentation into `dist/` (it runs `git pull`, then `mvn clean compile`):

```bash
./tool/build
```

It writes `swagger.yaml`, `openapi.yaml` and the page. The page is finished HTML, which Redoc takes over in the browser. The build fails if a spec isn't valid, if an example doesn't fit its schema, if the browser would render something else than the finished HTML, or if a link to an old anchor has no place to go.

## Start the Docs Website

Run a local web server (nginx in Docker) for preview:

```bash
./tool/startWebsite
```

It opens <http://localhost:5001/dev/api/> in your browser. Run `./tool/stopWebsite` to stop it.

## Contributing

Issues and pull requests are welcome. Please:

1. Create a feature branch (`feat/...` or `fix/...`).
2. Run the build locally to verify docs render correctly.
3. Include concise descriptions and, if applicable, screenshots of the rendered pages.

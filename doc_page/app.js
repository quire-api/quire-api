// The page for React: build.js renders it to HTML, client.js takes it over in the browser.
// Both must give the same HTML, or React throws the finished page away and renders it again.
const React = require('react');
const { StyleSheetManager } = require('styled-components');
const { default: isPropValid } = require('@emotion/is-prop-valid');
const { Redoc } = require('redoc');

// Without this, styled-components writes Redoc's own props into the HTML, such as the whole text
// of a guide in an `html` attribute
const shouldForwardProp = (prop, target) => typeof target !== 'string' || isPropValid(prop);

module.exports = function App({ store, onReady }) {
    React.useEffect(() => { if (onReady) onReady(); }, []);
    return React.createElement(StyleSheetManager, { shouldForwardProp },
        React.createElement(Redoc, { store }));
};

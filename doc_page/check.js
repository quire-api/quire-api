// Bundled by build.js like client.js, to see that the browser's libraries give the same HTML
const React = require('react');
const { renderToString } = require('react-dom/server');
const { AppStore } = require('redoc');
const App = require('./app.js');
const useSearch = require('./search.js');

module.exports = state => {
    const store = AppStore.fromJS(JSON.parse(state));
    useSearch(store);
    return renderToString(React.createElement(App, { store }));
};

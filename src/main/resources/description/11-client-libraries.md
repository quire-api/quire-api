# Client Libraries

With a client library, your app can call the Quire REST API without building each request by hand.

## TypeScript

Our package `@quire-io/api-client` has typed methods for the API, OAuth helpers with automatic token refresh, and typed errors. It requires Node.js 20 or later.

```bash
npm install @quire-io/api-client
```

Register your app first, as described in [Authentication](#authentication). Then create a client with the `code` that Quire adds to your redirect URL:

```js
import {
  QuireClient,
  exchangeCode,
  refreshTokens,
} from "@quire-io/api-client";

const app = {
  apiServer: "https://quire.io",
  clientId: "your-client-id",
  clientSecret: "your-client-secret",
};

const tokens = await exchangeCode({
  ...app,
  code,
  redirectUri: "https://your.app/callback",
});

const client = new QuireClient({
  tokens,
  apiServer: app.apiServer,
  refreshTokens: (refreshToken) =>
    refreshTokens({ ...app, refreshToken }),
  // saveTokens is your own function
  onTokenRefresh: (newTokens) => saveTokens(newTokens),
});

const me = await client.getMe();
```

For the rest, such as apps without a client secret, search filters and error handling, see the README on [npm](https://www.npmjs.com/package/@quire-io/api-client) or [GitHub](https://github.com/quire-io/quire-api-client).

## Other languages

Generate a client from the [OpenAPI 3.1 spec](https://quire.io/dev/api/openapi.yaml) with a tool such as [OpenAPI Generator](https://openapi-generator.tech/). This spec also has the payloads of the [webhooks](#webhook).

If your tool doesn't read OpenAPI 3.1, use the [Swagger 2.0 spec](https://quire.io/dev/api/swagger.yaml).

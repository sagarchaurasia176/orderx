# OrderX owner workspace

## Local setup

Use Node 22.20 or later in the Node 22 line and npm. Run `npm ci` on a new checkout. Copy `.env.example` to `.env.local` only if the latter does not exist. Keep this file private. For a new checkout generate a random session secret locally, for example with `openssl rand -base64 48`. Keep the same secret across restarts.

| Setting | Value |
| --- | --- |
| NEXTAUTH_URL | http://localhost:3157 |
| NEXTAUTH_SECRET | Private session secret |
| AUTH_GOOGLE_ID | Web OAuth client ID |
| AUTH_GOOGLE_SECRET | Web OAuth client secret |
| MONGODB_URI | Atlas connection string with an explicit database name such as /orderx |

For the Google web client, register the exact redirect URI `http://localhost:3157/api/auth/callback/google`. If you specify a JavaScript origin use `http://localhost:3157`. Configure the consent screen and any test users. Allow the development machine to reach Atlas and use a dedicated database user with read/write access to the OrderX database.

Run `npm run dev` and open http://localhost:3157. Restart after changing credentials. Use the same hostname throughout sign-in. The public samples work without keys.

## Review

1. Open /dashboard signed out and check that /signin opens.
2. Continue with Google. Confirm the prefilled identity, enter a name and category, then create a workspace.
3. Edit settings, refresh, sign out and sign back in. The existing workspace should open without setup.
4. Sign in with a second Google account and check that it sees its own setup and private data.

Auth.js verifies the Google profile. The business API checks the session for each request. Only the server supplies the owner identifier. MongoDB uses the Google subject as the unique business document ID. POST creates only on first submission. PATCH updates the signed-in owner's existing record.

Run `npm run lint`, `npm run typecheck`, `npm run build`, then `npm test`. The tests use Chrome, signed fixture sessions and a dedicated loopback MongoDB process. Set MONGOD_BINARY to the full path of mongod if it is not on PATH or in the detected Windows location. Ports 3158 and 31871 must be free. The test database resides in node_modules/.cache/orderx-test-db. Tests do not contact Google or use Atlas credentials.

References: [Google provider](https://next-auth.js.org/providers/google) · [Auth.js configuration](https://next-auth.js.org/configuration/options).

# Private sync for CFB Dynasty Tracker

Keep GitHub Pages and the public home page usable without login. Only the existing Cloudflare Worker at dynasty.sensed.fyi runs the private API.

## Before deploying

1. Export all dynasties on the device with the latest progress. Keep backups outside the repository.
2. In Cloudflare, create a D1 database named `dynasty-hq`. Copy its database ID. The Worker initializes the schema on its first authorized API request.
3. In Zero Trust → Access controls → Applications, add a self-hosted application called Dynasty HQ Sync. Choose public hostname `dynasty.sensed.fyi`, path `cloud/*`. Protect only that path. Add an Allow policy containing just your email under Include → Emails. Enable one-time PIN as a login method. Record the application audience (AUD) and your Zero Trust team domain.
4. In the sensed-dynasty Worker under Settings → Build, add the production **build variable** `D1_DATABASE_ID` with the database ID. The build generates the Worker configuration including the D1 binding. Leave the root at `/`. Change the build command to `npm run build` and the deploy command to `npx wrangler deploy`. Keep automatic dependency installation enabled. If the dashboard blocks build variables on a static-only Worker, deploy the new code without the ID first. This installs the Worker in browser-only mode.
5. After the first successful scripted deployment, Cloudflare enables runtime secrets. Until then, cloud requests are denied. In the existing `sensed-dynasty` Worker under Settings → Variables and Secrets, add three runtime secrets. Set `OWNER_EMAIL` to that email, `ACCESS_ISSUER` to your full team URL such as `https://your-team.cloudflareaccess.com`, and `ACCESS_AUD` to the application audience. Do not put them in a source file or a public message.
6. If the first deployment omitted the database ID, add D1_DATABASE_ID under Build variables and secrets and rebuild the latest commit.
7. Verify the public home page in a private window. The browser option must work without login. Visiting `https://dynasty.sensed.fyi/cloud/play` must require Access. Check the Worker’s DB binding, then try a throwaway dynasty before migrating your real save.

## Using sync

Choose Sign in with Cloudflare on the device with the latest save. In Cloud saves, choose Copy browser saves to cloud once, or import your JSON backup from the manager. Wait for Cloud · Synced. Use the same sign-in on the phone. Do not import a second time. The browser library remains independent. Open the sidebar sync button for version recovery, a manual refresh or sign-out.

The app checks on opening, returning to a tab and reconnecting. Edits are written to the device first. If you are offline, keep the page open and wait for sync after reconnecting. Opening the app offline from scratch is not supported. Finish edits before switching devices. If prompted, load newer data after finishing forms. Concurrent edits can create separate conflict copies. Check both and export before deleting either.

Each save can have six cloud revisions including the latest. Restoring creates a new dynasty. Deleting removes cloud revisions for that dynasty on sync and leaves a deletion marker. The API limits each upload to 1.8 MB. Custom logos and browser storage quotas may limit capacity. Keep regular JSON backups. This is a single-owner implementation. Do not repoint it to another user without replacing the database and clearing cached data.

Use trusted devices only. Browser storage is not encrypted by the app. Switching to local mode leaves cached cloud progress in that profile. Use Sign out and clear cloud cache when finished on a shared device. Only import trusted JSON files.

## Verification

With Node 22.13 or newer, run `npm ci` and `npm test`. Tests use in-memory SQLite and synthetic saves. `node test-saves.cjs "path-to-backup.json"` tests a private backup locally. Build from a clean checkout with the production build variable set. Run `npx wrangler deploy --dry-run` to check bundling without publishing.

# Open AIQ web dashboard

> **Documentation:** See the [unified Open AIQ documentation](https://docs.air-iq.net/) for
> dashboard usage, device guides, architecture, and API conventions. This README remains the source
> of truth for frontend setup.

## Clerk authentication

Set `VITE_CLERK_PUBLISHABLE_KEY` and `VITE_API_URL` in the appropriate Vite environment file (see
`.env.example`). In the Clerk Dashboard, enable Google, GitHub, and email/password sign-in; require
email verification; enable password reset; and register the production frontend origins and redirect
URLs. The matching origins must also be present in the backend's `CLERK_AUTHORIZED_PARTIES`.

## Public map

The public landing page and community map use MapLibre GL JS with OpenFreeMap's keyless public
Liberty style. No map account or API key is required. Set the optional `VITE_MAP_STYLE_URL` only
when overriding the basemap with another MapLibre-compatible style.
OpenFreeMap/OpenMapTiles/OpenStreetMap attribution is provided by the style and rendered by
MapLibre.

Public routes live at `/`, `/map`, and `/devices/:id`; the Clerk-protected dashboard lives below
`/app`. Firebase Hosting rewrites all routes to the Vite entrypoint.

## Look and feel

The dashboard follows the same Sand & Sage style as the docs site and the mobile app (see
`AGENTS.md` in the workspace root). Colors, shadows, radii, motion and AQI bands come from the
shared design tokens in `docs/src/data/tokens.json`. Change them there and run `make tokens:sync` in
`docs/`, which rewrites `src/styles/tokens.css` and `src/lib/aqi-bands.g.js`. Don't edit those files
by hand.

The docs site's visual playground page is the spec for the monitor card (`MonitorCard.jsx`), the
view inside a monitor (`readings.jsx`) and the shared states (`states.jsx`). In `make review`, the
**Playground** link shows the dashboard's versions so you can compare them. Use the
`surface-raised`, `surface-lift` and `surface-glow` utilities from `src/index.css` instead of
hard-coded colors.

Signed-in pages share one top bar, `AppShell.jsx`, to match the app's `AiqAppBar`. It shows a back
link or the wind mark, the title, an optional status chip and the avatar menu (`AccountMenu.jsx`).
The theme, account, links and sign out all live in that menu, so keep the bar itself that simple.
The visual playground page describes the full shell.

## Development, deployments and releases

Run `make help` for every command. The npm scripts still work; the Makefile wraps them so the
commands match the backend, app and firmware repositories.

```sh
make init          # check Node (.nvmrc), then npm ci
make review        # the real app with mock data, for visual review
make verify        # format-check, lint, test, build
make prototype:build  # the web half of the prototype into dist-prototype/
make deploy        # production build + firebase deploy --only hosting
```

There's no live dev server against a backend. The production Clerk key only works on the production
domain, so everything beyond visual review is tested live after a deploy.

`make review` runs the real pages and components with mock data. Under `--mode review`, Vite swaps
`@/lib/api` and `@clerk/react` for the stand-ins in `src/review/`, so you don't need a backend or
sign-in. A small panel in the corner switches between scenarios: mixed data, no monitors, all
offline, no readings yet, server error, always loading and signed out. It also links to every page.
To see the server's name error, rename a monitor to `422`. Production builds never include
`src/review/`. `make test` also renders every page with these mocks (in jsdom), so a page that
crashes fails the tests.

I also host review mode in the [prototype](https://docs.air-iq.net/prototype/) on the docs site,
next to the mobile app's gallery, so anyone can try both without signing in. One switch at the top
flips between Web and Mobile, and the **Screen** dropdown beside it opens a page on the active one:
dashboard pages on Web, and the app's real screens on mock data on Mobile (the app reads
`?screen=<key>`). The URL hash keeps your place, so you can link to `#web`, `#mobile`, or a screen
such as `#web/account` or `#mobile/account`. `make prototype:build` builds the web half: review mode
with the `/prototype/web/` base path, plus a copy of `index.html` for each page, since GitHub Pages
has no rewrites. Each release attaches it as `prototype-web-vX.Y.Z.tar.gz`, the app's releases
attach the mobile half, and the docs site downloads the latest of both when it builds. The switch
page itself lives in the docs repository, at `public/prototype/index.html`. For plain `<a href>`
links to the dashboard’s own pages, use `appPath()` from `src/lib/paths.js` so they keep working
under that base path.

`make deploy` builds and deploys your checkout directly, for the rare case you need it, and requires
an authenticated Firebase CLI with access to the configured project. Releases deploy through Actions
instead.

### Releases

`main` only takes PRs, and nothing on it ships by itself. A release is a branch: `make release` cuts
`release/vX.Y.Z`, and merging its PR into `deploy` ships it.

```sh
make release version=patch info="Social card"
make release version=0.4.7 info="Social card" commit=abc1234   # an older commit on main
```

Everything is built on your Mac:

1. **Checks.** You're on `main`, the commit is on `origin/main` and holds everything already on
   `deploy`, the version is new and higher, and its major.minor is in the docs
   [version registry](https://docs.air-iq.net/versions.json). A new major or minor has to be
   registered there first. `info` is the 1-3 word label on the releases page.
2. **A release branch.** A temporary worktree at that commit, on `release/vX.Y.Z`, with `deploy`
   merged in so the PR merges cleanly. Your checkout and its uncommitted work aren't touched.
3. **Build.** `package.json` and `package-lock.json` get the new version, then `make ci`, then the
   production build, packed as `frontend-vX.Y.Z.tar.gz`, and the web prototype, packed as
   `prototype-web-vX.Y.Z.tar.gz`.
4. **Tag and draft.** One commit, `Release vX.Y.Z: <info>`, and an annotated tag. Branch and tag are
   pushed together, and a draft GitHub release gets the files plus `SHA256SUMS`.

Actions then opens the PR into `deploy`, and its `release-guard` check makes sure it's a clean
release. Merge it with **Create a merge commit**: that publishes the release, deploys that exact
tarball to Firebase Hosting (it never rebuilds), and tells the docs site, which lists the release
with its label. To drop a release, close the PR instead; the tag stays, so the next release takes a
higher version. To roll back, run the **Deploy** workflow with an older tag.

Every stage runs through make, so Actions and your Mac run the same thing. `make ci` is what every
PR into `main` has to pass (`make ci:<step>` runs one step), and `make release` runs it too. After
the tag, Actions runs the `make cd:*` targets from [`scripts/cd.mk`](scripts/cd.mk); `make help`
lists them.

Once a release ships, Actions merges `deploy` back into `main` (`make cd:backmerge`), so `main` has
the release commit and the next release merges cleanly. Its message carries `[skip ci]`, so CI
doesn't run again on code it already checked.

`DRY_RUN=1 make release ...` runs every step up to the tag, then throws it away.
[`scripts/release.sh`](scripts/release.sh) is the same in every Open AIQ repository; this one's
settings and build steps are in [`scripts/release.config.sh`](scripts/release.config.sh). It needs
an authenticated [`gh`](https://cli.github.com) CLI.

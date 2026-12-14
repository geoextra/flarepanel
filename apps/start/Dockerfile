# Dashboard image. The build runs on bun; the runtime deliberately stays Node.
#
# Almost nothing of this image is ours: 84.5% is `node:${NODE_VERSION}-slim` (the Node runtime alone is 53%) and the
# application `.output` is 9 MB, so the only cuts available are the two apt ones below.
#
# The install is ONE FULL WORKSPACE INSTALL, not a list of member manifests: `apps/start` imports
# `@flarepanel/core/modules/*.constants`, and `vite-tsconfig-paths` then reads `packages/core/tsconfig.json`, whose
# `"extends": "@flarepanel/tsconfig/base.json"` cannot resolve unless `tooling/typescript` is installed as a workspace member.
ARG BUN_VERSION=1.4.4
ARG NODE_VERSION=24.22.1

# MANIFESTS — only what `bun install` reads (every `package.json`, the lockfile, `bunfig.toml`, the patches), cut out
# of the whole tree with `find` so the list cannot drift. Its output only changes when a manifest does, which keeps
# the install layer below cached across source-only changes. Same stage as apps/api/Dockerfile's.
FROM oven/bun:${BUN_VERSION}-slim AS manifests

WORKDIR /app

COPY . .

RUN find . \( -type f -o -type l \) ! -name package.json ! -name bun.lock ! -name bunfig.toml ! -path './patches/*' -delete && \
    find . -type d -empty -delete

# INSTALL — one full workspace install, exactly what bun.lock was resolved against. `bunfig.toml` rides along with the
# manifests and carries `[install] ignoreScripts = true` and `linker = "isolated"`; `--linker=isolated` is named here
# too so the layout is a property of the command, not only of a file.
#
# No apt block: the runner starts `FROM node:${NODE_VERSION}-slim` and copies only `.output`, so an apt block here
# shipped nothing. `bun install` needs TLS and `oven/bun:${BUN_VERSION}-slim` already ships `ca-certificates`.
FROM oven/bun:${BUN_VERSION}-slim AS install

WORKDIR /app

COPY --from=manifests /app ./

RUN bun install --frozen-lockfile --linker=isolated

COPY . .

# The tracking script the self-hosted dashboard serves (`/op1.js`, and
# `/op1-replay.js` for session replay). Built here from packages/sdks/web: the
# files are build output and not in the repository, so a clean checkout has
# none to copy.
RUN cd apps/landing && bun scripts/build-tracker.ts && \
    cp public/op1.js public/op1-replay.js ../start/public/ && \
    test -s ../start/public/op1.js && test -s ../start/public/op1-replay.js

# BUILD — Nitro's standalone server output. NITRO=1 selects the node-server
# preset over the Cloudflare one; SELF_HOSTED=1 is read at build time.
#
# No codegen step: the build succeeds with `packages/db/src/generated` absent, because every `@flarepanel/db` import in
# apps/start is `import type` and the `@flarepanel/core` imports are all `*.constants` subpaths.
FROM install AS build

ENV NITRO=1
ENV SELF_HOSTED=1

RUN cd apps/start && NITRO=1 SELF_HOSTED=1 bun run build

# RUNNER — node:${NODE_VERSION}-slim, and only `.output`.
#
# The Nitro output is standalone: the server's dependencies are bundled into `.output/server` (`esm-env`, which
# @number-flow/react imports at runtime, as its Node variant) and `.output/public` holds every asset `/login`
# references, so the workspace `node_modules` and source copies are dead weight.
#
# apt: `curl` for the CMD-SHELL HEALTHCHECKs, `ca-certificates` for it. `openssl` and `libssl3` are not named: `curl`
# pulls libssl3 and `ca-certificates` pulls openssl, and Node bundles its own OpenSSL and CA store.
# `ca-certificates` is kept because removing it would break any HTTPS `curl` inside the container.
FROM node:${NODE_VERSION}-slim AS runner

ENV NODE_ENV=production

RUN apt-get update && \
    apt-get install -y --no-install-recommends \
    ca-certificates \
    curl \
    && apt-get clean && \
    rm -rf /var/lib/apt/lists/*

WORKDIR /app/apps/start

COPY --from=build --chown=node:node /app/apps/start/.output ./.output

# The SSR server reads `.output` and writes nothing. `node` (uid 1000) is
# created by the base image.
USER node

EXPOSE 3000

# Start the Tanstack Start server
CMD ["node", ".output/server/index.mjs"]

# DevOps Pipeline

A Node.js static-site builder and twelve-factor HTTP service backed by PostgreSQL and served behind an `nginx` reverse proxy using Docker Compose.

## Requirements

- Node.js 24 (for local development and tests)
- Docker Desktop / Docker Engine with Compose v2

## Local Development & CI

Install dependencies, lint, build HTML pages from `src/*.md`, run all 27 unit tests, and package the tarball:

    make ci

Individual targets:

- `make lint` — run ESLint across the repository
- `make build` — compile `src/*.md` into `out/*.html`
- `make test` — run `node --test` (no database required)
- `make coverage` — run tests with coverage (`coverage/lcov.info`)
- `make serve` — run `node tools/server.js` directly

## Multi-Container Stack (Docker Compose)

1. Create a local `.env` file from `.env.example` (never commit `.env`):

       cp .env.example .env

2. Start PostgreSQL, the app service, and the `nginx` reverse proxy:

       docker compose up -d --build

3. Verify the endpoints through the single published port (`8080`):

       curl -s localhost:8080/health
       curl -s localhost:8080/visits

4. Scale the app to two replicas and refresh `nginx` DNS resolution:

       docker compose up -d --scale app=2
       docker compose restart proxy

5. Stop and remove containers (keep `pgdata` volume) or include `-v` to wipe the volume:

       docker compose down

## Project Structure

- `src/`: Source Markdown files
- `tools/`: Site builder (`build.js`), env config (`config.js`), PostgreSQL counter (`db.js`), and HTTP server (`server.js`)
- `test/`: Node `node:test` unit tests (using fake DB pools; no live PostgreSQL required)
- `Dockerfile` & `.dockerignore`: Non-root Alpine container build (`node:24-alpine`)
- `compose.yaml` & `nginx.conf`: Multi-container stack (`proxy` -> `app` -> `db`) with healthchecks
- `k8s/`: Kubernetes manifests (`db.yaml`, `site.yaml`, `staging.yaml`, `production.yaml`, `peek.yaml`)
- `scripts/check-secrets.sh`: Verifies no `.env*` files or secret values exist in Git history
- `Makefile` & `.github/workflows/ci.yml`: Build and CI pipeline automation

## Kubernetes Multi-Environment Deployment (Staging & Production)

1. Apply both environment namespaces and `ConfigMap` definitions:

       kubectl apply -f k8s/staging.yaml -f k8s/production.yaml

2. Generate local `.env.staging` and `.env.production` files (gitignored via `.env*`) and create each `site-db` Secret:

       for e in staging production; do
         echo "DB_PASSWORD=$(openssl rand -hex 16)" > .env.$e
         kubectl create secret generic site-db -n $e --from-env-file=.env.$e
       done

3. Deploy the same `k8s/db.yaml`, `k8s/site.yaml` (`devops-site:1.4.0`), and `k8s/peek.yaml` manifests to both namespaces:

       for e in staging production; do
         kubectl apply -n $e -f k8s/db.yaml -f k8s/site.yaml -f k8s/peek.yaml
       done

4. Verify no credentials exist in Git history before committing:

       bash scripts/check-secrets.sh

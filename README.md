# DevOps Pipeline

A Node.js static-site builder and twelve-factor HTTP service backed by PostgreSQL and served behind an `nginx` reverse proxy using Docker Compose or Kubernetes.

## Requirements

- Node.js 24 (for local development and tests)
- Docker Desktop / Docker Engine with Compose v2
- `kubectl` and Minikube (for Kubernetes deployments)

## Local Development & CI

Install dependencies, lint, build HTML pages from `src/*.md`, run all 32 unit tests, and package the tarball:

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

## Kubernetes: One Image, Two Environments (Minikube)

1. Build and load the single application image (`devops-site:1.4.0`) and `postgres:18-alpine` into Minikube:

       docker build -t devops-site:1.4.0 .
       minikube image load devops-site:1.4.0
       minikube image load postgres:18-alpine

2. Create the `staging` and `production` namespaces and their `site-config` ConfigMaps:

       kubectl apply -f k8s/staging.yaml -f k8s/production.yaml

3. Generate a separate untracked `.env.<env>` password file per environment (`.gitignore` ignores `.env*` except `.env.example`) and create each `site-db` Secret:

       for e in staging production; do
         echo "DB_PASSWORD=$(openssl rand -hex 16)" > .env.$e
         kubectl create secret generic site-db -n $e --from-env-file=.env.$e
       done

4. Deploy the shared manifests (`k8s/db.yaml`, `k8s/site.yaml`, `k8s/peek.yaml`) into both namespaces:

       for e in staging production; do
         kubectl apply -n $e -f k8s/db.yaml -f k8s/site.yaml -f k8s/peek.yaml
         kubectl rollout status deployment/db -n $e
         kubectl rollout status deployment/site -n $e
       done

5. Update configuration without rebuilding the image (`kubectl apply` + `kubectl rollout restart deployment/site -n <env>`), and verify no `.env*` secret ever entered Git history:

       bash scripts/check-secrets.sh

## Project Structure

- `src/`: Source Markdown files
- `tools/`: Site builder (`build.js`), env config (`config.js`), PostgreSQL counter (`db.js`), and HTTP server (`server.js`)
- `test/`: Node `node:test` unit tests (using fake DB pools and manifest checks; no live PostgreSQL required)
- `k8s/`: Environment-agnostic `site.yaml`, `db.yaml`, `peek.yaml`, plus `staging.yaml` and `production.yaml`
- `scripts/`: Secret history checker (`check-secrets.sh`)
- `Dockerfile` & `.dockerignore`: Non-root Alpine container build (`node:24-alpine`)
- `compose.yaml` & `nginx.conf`: Multi-container stack (`proxy` -> `app` -> `db`) with healthchecks
- `Makefile` & `.github/workflows/ci.yml`: Build and CI pipeline automation

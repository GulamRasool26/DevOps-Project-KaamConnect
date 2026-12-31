// test/k8s.test.js — sanity checks for multi-environment Kubernetes manifests and secret hygiene.
const { test } = require('node:test');
const assert = require('node:assert');
const fs = require('node:fs');
const path = require('node:path');

const rootDir = path.join(__dirname, '..');
const k8sDir = path.join(rootDir, 'k8s');

test('k8s manifests do not hardcode database passwords', () => {
  for (const name of ['db.yaml', 'site.yaml']) {
    const content = fs.readFileSync(path.join(k8sDir, name), 'utf8');
    assert.match(content, /secretKeyRef:\s*\{\s*name:\s*site-db,\s*key:\s*DB_PASSWORD\s*\}/);
    assert.doesNotMatch(content, /POSTGRES_PASSWORD:\s*["']?[^${\s]/);
  }
});

test('site.yaml is environment-agnostic and uses configMapRef', () => {
  const site = fs.readFileSync(path.join(k8sDir, 'site.yaml'), 'utf8');
  assert.doesNotMatch(site, /\b(staging|production)\b/i);
  assert.match(site, /configMapRef:\s*\{\s*name:\s*site-config\s*\}/);
  assert.match(site, /livenessProbe:\s*\n\s*httpGet:\s*\{\s*path:\s*\/health,/);
  assert.match(site, /readinessProbe:\s*\n\s*httpGet:\s*\{\s*path:\s*\/health,/);
});

test('staging.yaml and production.yaml isolate namespaces and ConfigMaps', () => {
  const staging = fs.readFileSync(path.join(k8sDir, 'staging.yaml'), 'utf8');
  const production = fs.readFileSync(path.join(k8sDir, 'production.yaml'), 'utf8');
  assert.match(staging, /kind:\s*Namespace[\s\S]*name:\s*staging/);
  assert.match(staging, /APP_ENV:\s*staging/);
  assert.match(production, /kind:\s*Namespace[\s\S]*name:\s*production/);
  assert.match(production, /APP_ENV:\s*production/);
});

test('db.yaml uses Recreate strategy and mounts PostgreSQL 18+ parent directory', () => {
  const db = fs.readFileSync(path.join(k8sDir, 'db.yaml'), 'utf8');
  assert.match(db, /strategy:\s*\{\s*type:\s*Recreate\s*\}/);
  assert.match(db, /mountPath:\s*\/var\/lib\/postgresql\s*$/m);
});

test('.gitignore and .dockerignore protect all .env* files except .env.example', () => {
  const gitignore = fs.readFileSync(path.join(rootDir, '.gitignore'), 'utf8');
  const dockerignore = fs.readFileSync(path.join(rootDir, '.dockerignore'), 'utf8');
  assert.match(gitignore, /^\.env\*$/m);
  assert.match(gitignore, /^!\.env\.example$/m);
  assert.match(dockerignore, /^\.env\*$/m);
});

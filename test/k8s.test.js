// test/k8s.test.js — sanity checks for Kubernetes manifests (no hardcoded secrets, valid probes/selectors).
const { test } = require('node:test');
const assert = require('node:assert');
const fs = require('node:fs');
const path = require('node:path');

const k8sDir = path.join(__dirname, '..', 'k8s');

test('k8s manifests do not hardcode database passwords', () => {
  for (const name of ['db.yaml', 'site.yaml']) {
    const content = fs.readFileSync(path.join(k8sDir, name), 'utf8');
    assert.match(content, /secretKeyRef:\s*\{\s*name:\s*site-db,\s*key:\s*DB_PASSWORD\s*\}/);
    assert.doesNotMatch(content, /POSTGRES_PASSWORD:\s*["']?[^${\s]/);
  }
});

test('site.yaml keeps livenessProbe on /health and matches selectors', () => {
  const site = fs.readFileSync(path.join(k8sDir, 'site.yaml'), 'utf8');
  assert.match(site, /livenessProbe:\s*\n\s*httpGet:\s*\{\s*path:\s*\/health,/);
  assert.match(site, /readinessProbe:\s*\n\s*httpGet:\s*\{\s*path:\s*\/health,/);
  const appMatches = site.match(/app:\s*site/g) || [];
  assert.ok(appMatches.length >= 3, 'Deployment selector, Pod template label, and Service selector must all use app: site');
});

test('db.yaml uses Recreate strategy and mounts PostgreSQL 18+ parent directory', () => {
  const db = fs.readFileSync(path.join(k8sDir, 'db.yaml'), 'utf8');
  assert.match(db, /strategy:\s*\{\s*type:\s*Recreate\s*\}/);
  assert.match(db, /mountPath:\s*\/var\/lib\/postgresql\s*$/m);
});

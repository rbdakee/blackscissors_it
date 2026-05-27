#!/usr/bin/env node
// scripts/hash-password.mjs
// Generate a pbkdf2$... hash string to set as ADMIN_PASSWORD_HASH.
//
// Usage:
//   node scripts/hash-password.mjs "<password>"
//
// Output: pbkdf2$<iterations>$<saltBase64url>$<hashBase64url>
//
// Uses global crypto.subtle + crypto.getRandomValues (Node 18+, no npm deps).
// The format and parameters MUST stay in sync with lib/auth.ts.

const PBKDF2_ALGO = 'SHA-256';
const PBKDF2_ITERATIONS = 150_000;
const PBKDF2_SALT_BYTES = 16;
const PBKDF2_HASH_BYTES = 32;

function toBase64url(bytes) {
  let binary = '';
  for (let i = 0; i < bytes.length; i++) binary += String.fromCharCode(bytes[i]);
  return Buffer.from(binary, 'binary')
    .toString('base64')
    .replace(/\+/g, '-')
    .replace(/\//g, '_')
    .replace(/=+$/, '');
}

async function hashPassword(password) {
  const enc = new TextEncoder();
  const salt = new Uint8Array(PBKDF2_SALT_BYTES);
  crypto.getRandomValues(salt);

  const keyMaterial = await crypto.subtle.importKey(
    'raw',
    enc.encode(password),
    { name: 'PBKDF2' },
    false,
    ['deriveBits'],
  );

  const bits = await crypto.subtle.deriveBits(
    {
      name: 'PBKDF2',
      hash: PBKDF2_ALGO,
      salt,
      iterations: PBKDF2_ITERATIONS,
    },
    keyMaterial,
    PBKDF2_HASH_BYTES * 8,
  );

  const derived = new Uint8Array(bits);
  return `pbkdf2$${PBKDF2_ITERATIONS}$${toBase64url(salt)}$${toBase64url(derived)}`;
}

const password = process.argv[2];

if (!password) {
  console.error('Usage: node scripts/hash-password.mjs "<password>"');
  console.error('');
  console.error('Generates a pbkdf2$... hash string to paste into ADMIN_PASSWORD_HASH.');
  process.exit(1);
}

const hash = await hashPassword(password);
console.log(hash);

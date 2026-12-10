'use strict';
/**
 * server/config.js: typed settings loaded from a separate env-repo folder.
 *
 * Same idea as the Python Settings class (pydantic-settings). Priority:
 *   1. real environment variables   (Render, systemd, your shell)
 *   2. <ENV_REPO>/<PROJECT>.env     (the env-repo file)
 *   3. defaults in SCHEMA below
 *
 * A missing env file is not an error (like pydantic). A missing required
 * value or a value of the wrong type is: the app refuses to start and the
 * message lists every problem at once.
 *
 * Usage:   const { settings } = require('./config');
 *          settings.PORT   // already a number
 *
 * To reuse in another JS project: copy this file, change PROJECT and SCHEMA.
 */
const fs = require('fs');
const path = require('path');
const dotenv = require('dotenv');

// ── Where the env file lives ───────────────────────────────────────
const PROJECT = 'viikkoruoka';                 // -> <ENV_REPO>/viikkoruoka.env
const ENV_REPO =
  process.env.ENV_REPO ||
  (process.platform === 'win32' ? 'C:/codebase/env-repo' : '/etc/env-repo');
const ENV_FILE = path.join(ENV_REPO, `${PROJECT}.env`);

// Libraries such as Express read NODE_ENV straight from process.env, so the
// loaded values are also copied there (only where nothing is set yet).
const EXPORT_TO_PROCESS_ENV = true;

// ── What the app needs ─────────────────────────────────────────────
// type: 'string' | 'int' | 'float' | 'bool'
// required: true means no default, startup fails if it is missing
// secret: true means hidden by redacted()
const SCHEMA = {

  AUTH_PASSWORD:  { type: 'string', required: true, secret: true },
  AUTH_USERNAME:  { type: 'string', required: true },
  DATABASE_URL:   { type: 'string', required: true, secret: true },
  JWT_EXPIRES_IN: { type: 'string' },
  JWT_SECRET:     { type: 'string', required: true, secret: true },
  NODE_ENV:       { type: 'string'},
  PORT:           { type: 'int'},
  TRUST_PROXY:    { type: 'int', default: 0 },  
};

// ── Loader ─────────────────────────────────────────────────────────
function readEnvFile(file) {
  try {
    return dotenv.parse(fs.readFileSync(file, 'utf8'));
  } catch (e) {
    if (e.code === 'ENOENT') return null;      // no file: fine, real env vars may supply everything
    throw e;
  }
}

const TRUE = new Set(['true', '1', 'yes', 'y', 'on', 't']);
const FALSE = new Set(['false', '0', 'no', 'n', 'off', 'f']);

function coerce(raw, spec) {
  let value;
  switch (spec.type) {
    case 'int':
      if (!/^[-+]?\d+$/.test(raw.trim())) throw new Error(`"${raw}" is not an integer`);
      value = parseInt(raw, 10);
      break;
    case 'float':
      value = Number(raw);
      if (raw.trim() === '' || Number.isNaN(value)) throw new Error(`"${raw}" is not a number`);
      break;
    case 'bool': {
      const v = raw.trim().toLowerCase();
      if (TRUE.has(v)) value = true;
      else if (FALSE.has(v)) value = false;
      else throw new Error(`"${raw}" is not a boolean (use true/false)`);
      break;
    }
    default:
      value = raw;
  }
  if (spec.choices && !spec.choices.includes(value)) {
    throw new Error(`"${raw}" is not one of: ${spec.choices.join(', ')}`);
  }
  return value;
}

function load(schema) {
  const fileValues = readEnvFile(ENV_FILE);
  const settings = {};
  const errors = [];

  for (const [key, spec] of Object.entries(schema)) {
    // case sensitive, like pydantic's case_sensitive = True; empty counts as not set
    const raw = [process.env[key], fileValues ? fileValues[key] : undefined]
      .find((v) => v != null && v !== '');

    if (raw === undefined) {
      if (spec.required) errors.push(`${key}: required but not set`);
      else settings[key] = spec.default;
      continue;
    }
    try {
      settings[key] = coerce(raw, spec);
    } catch (e) {
      errors.push(`${key}: ${e.message}`);
    }
  }

  if (errors.length) {
    const where = fileValues ? ENV_FILE : `${ENV_FILE} (file not found)`;
    throw new Error(
      `Invalid configuration. Env file: ${where}\n` + errors.map((e) => `  - ${e}`).join('\n')
    );
  }

  if (EXPORT_TO_PROCESS_ENV) {
    for (const [key, value] of Object.entries(settings)) {
      if (value !== '' && value != null && (process.env[key] === undefined || process.env[key] === '')) {
        process.env[key] = String(value);
      }
    }
  }
  return { settings: Object.freeze(settings), fileFound: fileValues !== null };
}

const { settings, fileFound } = load(SCHEMA);

/** Settings with secrets hidden, safe to log at startup. */
function redacted() {
  return Object.fromEntries(
    Object.entries(settings).map(([k, v]) => [k, SCHEMA[k].secret && v ? '***' : v])
  );
}

module.exports = { settings, redacted, ENV_FILE, ENV_FILE_FOUND: fileFound };
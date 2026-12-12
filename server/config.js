'use strict';

const fs = require('fs');
const path = require('path');
const dotenv = require('dotenv');
const os = require('os');


const ENV_REPO =
  process.env.ENV_REPO ||
  (process.platform === 'win32' ? 'C:/codebase/env-repo' : path.join(os.homedir(), 'codebase', 'env-repo'));
const ENV_FILE = path.join(ENV_REPO, '38_viikkoruoka.env');



// ── What the app needs ─────────────────────────────────────────────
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
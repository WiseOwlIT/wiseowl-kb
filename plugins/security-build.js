// Build-time security helpers for the Wise Owl site.
//
// 1. Script hashes: works out the SHA-256 of every file in static/scripts so
//    ScriptViewer can show it next to the download button, and writes
//    build/scripts/SHA256SUMS.txt.
// 2. Content-Security-Policy: Docusaurus puts a small inline script in every
//    page (it applies the light/dark theme before React loads). After the
//    build, this plugin hashes each inline script it finds in the HTML and
//    puts those hashes into the CSP in build/_headers, replacing the
//    __INLINE_SCRIPT_HASHES__ placeholder. That keeps 'unsafe-inline' out of
//    script-src without needing to update hashes by hand after upgrades.

const crypto = require('crypto');
const fs = require('fs');
const path = require('path');

const PLACEHOLDER = '__INLINE_SCRIPT_HASHES__';
// Cloudflare Pages ignores _headers lines longer than 2,000 characters.
const MAX_HEADER_LINE = 2000;

function scriptHashes(siteDir) {
  const dir = path.join(siteDir, 'static', 'scripts');
  if (!fs.existsSync(dir)) return {};
  const hashes = {};
  for (const name of fs.readdirSync(dir).sort()) {
    const file = path.join(dir, name);
    if (!fs.statSync(file).isFile()) continue;
    hashes[name] = crypto.createHash('sha256').update(fs.readFileSync(file)).digest('hex');
  }
  return hashes;
}

function htmlFiles(dir) {
  const out = [];
  for (const entry of fs.readdirSync(dir, {withFileTypes: true})) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) out.push(...htmlFiles(full));
    else if (entry.name.endsWith('.html')) out.push(full);
  }
  return out;
}

// Inline scripts that the browser executes: no src attribute, and either no
// type or a JavaScript type. JSON-LD data blocks are not executed, so CSP
// does not apply to them.
function inlineScriptHashes(outDir) {
  const hashes = new Set();
  const re = /<script\b([^>]*)>([\s\S]*?)<\/script>/gi;
  for (const file of htmlFiles(outDir)) {
    const html = fs.readFileSync(file, 'utf8');
    for (const [, attrs, body] of html.matchAll(re)) {
      if (/\bsrc\s*=/i.test(attrs) || !body) continue;
      const type = /\btype\s*=\s*["']?([^"'\s>]+)/i.exec(attrs);
      if (type && !/^(text|application)\/(javascript|ecmascript)$|^module$/i.test(type[1])) continue;
      hashes.add(`'sha256-${crypto.createHash('sha256').update(body, 'utf8').digest('base64')}'`);
    }
  }
  return [...hashes].sort();
}

module.exports = function securityBuildPlugin(context) {
  return {
    name: 'wiseowl-security-build',

    async loadContent() {
      return scriptHashes(context.siteDir);
    },

    async contentLoaded({content, actions}) {
      actions.setGlobalData({scriptHashes: content});
    },

    async postBuild({outDir, content}) {
      // SHA256SUMS.txt in the same format as sha256sum, for anyone verifying
      // downloads in bulk.
      const sums = Object.entries(content).map(([name, hash]) => `${hash}  ${name}`).join('\n');
      if (sums) fs.writeFileSync(path.join(outDir, 'scripts', 'SHA256SUMS.txt'), `${sums}\n`);

      const headersFile = path.join(outDir, '_headers');
      const headers = fs.readFileSync(headersFile, 'utf8');
      if (!headers.includes(PLACEHOLDER)) {
        throw new Error(`[security-build] ${PLACEHOLDER} not found in _headers; the CSP cannot be completed.`);
      }
      const updated = headers.replaceAll(PLACEHOLDER, inlineScriptHashes(outDir).join(' '));
      const tooLong = updated.split('\n').find((line) => line.length > MAX_HEADER_LINE);
      if (tooLong) {
        throw new Error(`[security-build] A _headers line is ${tooLong.length} characters; Cloudflare Pages allows ${MAX_HEADER_LINE}.`);
      }
      fs.writeFileSync(headersFile, updated);
    },
  };
};

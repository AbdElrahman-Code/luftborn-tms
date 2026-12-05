// Contract test between the production build and the Content-Security-Policy in nginx/default.conf.
//
// nginx serves the built index.html under a strict CSP. The build output only fits that policy
// while three things hold, and each of them breaks silently (a half-styled page, in the Docker
// image only) when an Angular upgrade changes what the build emits:
//   1. every inline event handler (Angular's critical-CSS loader) is allowed by hash;
//   2. there is no executable inline <script>, which `script-src 'self'` blocks;
//   3. every external origin the page references is listed in the policy.
//
// Usage: node .github/scripts/check-csp.mjs [path/to/index.html] [path/to/nginx.conf]

import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';

const [indexPath = 'dist/luftborn-tms/browser/index.html', confPath = 'nginx/default.conf'] =
  process.argv.slice(2);

const html = readFileSync(indexPath, 'utf8');
const conf = readFileSync(confPath, 'utf8');
const problems = [];

// 1. Inline event handlers must be allowed by `script-src-attr 'unsafe-hashes' 'sha256-...'`.
const handlers = [...html.matchAll(/\son[a-z]+="([^"]*)"/g)].map((match) => match[1]);
for (const handler of new Set(handlers)) {
  const source = `'sha256-${createHash('sha256').update(handler).digest('base64')}'`;
  if (!conf.includes(source)) {
    problems.push(
      `the inline handler "${handler}" is blocked by the CSP: add ${source} to script-src-attr in ${confPath}`,
    );
  }
}

// 2. Executable inline scripts are blocked by `script-src 'self'` (data blocks such as JSON are not).
for (const [, attributes, body] of html.matchAll(/<script\b([^>]*)>([\s\S]*?)<\/script>/g)) {
  const type = /\stype="([^"]*)"/.exec(attributes)?.[1] ?? 'text/javascript';
  const executable = type === 'module' || type === 'text/javascript';
  if (executable && !/\ssrc=/.test(attributes) && body.trim() !== '') {
    problems.push(
      `an inline <script> (starting "${body.trim().slice(0, 40)}") is blocked by script-src 'self'`,
    );
  }
}

// 3. Every external origin the page references has to be allowed by the policy.
const origins = new Set(html.match(/https:\/\/[a-z0-9.-]+/gi) ?? []);
for (const origin of origins) {
  if (!conf.includes(origin)) {
    problems.push(`${indexPath} references ${origin}, which the CSP in ${confPath} does not allow`);
  }
}

if (problems.length > 0) {
  for (const problem of problems) {
    console.error(process.env['GITHUB_ACTIONS'] ? `::error file=${confPath}::${problem}` : problem);
  }
  process.exit(1);
}

console.log(
  `CSP in ${confPath} fits ${indexPath}: ${new Set(handlers).size} inline handler(s) allowed by hash, ` +
    `no executable inline script, ${origins.size} external origin(s) listed.`,
);

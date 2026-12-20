import { copyFileSync, existsSync } from 'node:fs';

// Angular's server build names the client-only shell index.csr.html.
// Keep both entry points so static hosts and the Node server can serve deep links.
const browser = new URL('../dist/client-job-portal/browser/', import.meta.url);
const index = new URL('index.html', browser);
if (!existsSync(index)) {
  copyFileSync(new URL('index.csr.html', browser), index);
}

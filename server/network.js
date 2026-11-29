'use strict';
/** Helpers for running on a college LAN: local addresses and automatic backups. */
const os = require('node:os');
const fs = require('node:fs');
const path = require('node:path');

/** Private IPv4 addresses of this computer (what other lab computers type in). */
function lanAddresses() {
  const out = [];
  for (const [name, list] of Object.entries(os.networkInterfaces())) {
    for (const i of list || []) {
      if (i.family !== 'IPv4' || i.internal) continue;
      if (/^169\.254\./.test(i.address)) continue; // no DHCP lease (APIPA)
      if (/vEthernet|VirtualBox|VMware|docker|br-|veth|WSL/i.test(name)) continue; // virtual adapters
      out.push({ name, address: i.address, private: /^(10\.|192\.168\.|172\.(1[6-9]|2\d|3[01])\.)/.test(i.address) });
    }
  }
  return out.sort((a, b) => Number(b.private) - Number(a.private));
}

function urlsFor(port) {
  const suffix = port === 80 ? '' : `:${port}`;
  const urls = lanAddresses().map((a) => ({ label: a.name, url: `http://${a.address}${suffix}/` }));
  const host = os.hostname();
  if (host && !/localhost/i.test(host)) urls.push({ label: 'Computer name', url: `http://${host.toLowerCase()}${suffix}/` });
  return urls;
}

/**
 * Daily local backups (data/backups/feedback-YYYY-MM-DD.db), keeping the newest `keep`.
 * Free, automatic protection for a single-PC installation.
 */
function scheduleBackups(db, dbFile, { keep = 14 } = {}) {
  if (dbFile === ':memory:') return;
  const dir = path.join(path.dirname(dbFile), 'backups');
  const run = () => {
    try {
      fs.mkdirSync(dir, { recursive: true });
      const file = path.join(dir, `feedback-${new Date().toISOString().slice(0, 10)}.db`);
      if (!fs.existsSync(file)) {
        db.exec(`VACUUM INTO '${file.replace(/'/g, "''")}'`);
        console.log(`  Backup saved: ${path.relative(process.cwd(), file)}`);
      }
      const old = fs.readdirSync(dir).filter((f) => /^feedback-\d{4}-\d{2}-\d{2}\.db$/.test(f)).sort().reverse().slice(keep);
      for (const f of old) fs.rmSync(path.join(dir, f), { force: true });
    } catch (err) {
      console.error('  Backup failed:', err.message);
    }
  };
  run();
  setInterval(run, 60 * 60 * 1000).unref(); // checks hourly, writes once per day
}

module.exports = { lanAddresses, urlsFor, scheduleBackups };

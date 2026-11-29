'use strict';
const path = require('node:path');
const { open } = require('./db');
const { seed } = require('./seed');
const { createApp } = require('./app');
const { urlsFor, scheduleBackups } = require('./network');

const file = process.env.DB_FILE || path.join(__dirname, '..', 'data', 'feedback.db');
const db = open(file);
seed(db, { demo: process.env.SEED_DEMO !== '0' });
scheduleBackups(db, file);

const app = createApp(db, { secureCookies: process.env.SECURE_COOKIES === '1' });

// On a college LAN, port 80 lets students type just the address (http://192.168.1.20/).
// If port 80 is taken or not allowed, fall back to 3000. PORT=xxxx forces a specific port.
const ports = process.env.PORT ? [Number(process.env.PORT)] : [80, 3000, 8080];

function listen(i) {
  const port = ports[i];
  const server = app.listen(port, '0.0.0.0');
  server.once('error', (err) => {
    if ((err.code === 'EADDRINUSE' || err.code === 'EACCES') && i + 1 < ports.length) {
      console.log(`  Port ${port} is ${err.code === 'EADDRINUSE' ? 'already in use' : 'not available'}, trying ${ports[i + 1]}…`);
      return listen(i + 1);
    }
    console.error(`\n  Could not start the server on port ${port}: ${err.message}`);
    process.exit(1);
  });
  server.once('listening', () => {
    app.locals.port = port;
    const local = `http://localhost${port === 80 ? '' : ':' + port}`;
    const lan = urlsFor(port);
    console.log('');
    console.log('  ============================================================');
    console.log('   Anonymous Faculty Feedback System is running');
    console.log('  ============================================================');
    console.log('');
    if (lan.length) {
      console.log('   STUDENTS — on any computer or phone on this network, open:');
      for (const u of lan) console.log(`      ${u.url.padEnd(34)} (${u.label})`);
      console.log('');
    } else {
      console.log('   (No network connection found — only this computer can open it.)');
      console.log('');
    }
    console.log(`   On this computer:  ${local}/`);
    console.log(`   Faculty portal:    ${local}/faculty`);
    console.log(`   Admin portal:      ${local}/admin`);
    console.log('');
    console.log('   Admin → Dashboard → "Share with students" shows a QR code to project in the lab.');
    console.log('  ============================================================');
    if (process.env.AFS_URL_FILE) require('node:fs').writeFileSync(process.env.AFS_URL_FILE, `${local}/`);
  });
}
listen(0);

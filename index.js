import makeWASocket, { DisconnectReason, useMultiFileAuthState } from '@whiskeysockets/baileys';
import qrcode from 'qrcode-terminal';
import { menu, commandNames } from './commands/menu.js';

const OWNER = 'Ubaidullah';
const authDir = './auth_info_baileys';
const sleep = ms => new Promise(r => setTimeout(r, ms));

async function start() {
  const { state, saveCreds } = await useMultiFileAuthState(authDir);
  const sock = makeWASocket({ auth: state, markOnlineOnConnect: false, syncFullHistory: false });
  sock.ev.on('creds.update', saveCreds);

  sock.ev.on('connection.update', async ({ connection, lastDisconnect, qr }) => {
    if (qr) {
      console.log('WhatsApp > Linked devices > Link a device:');
      qrcode.generate(qr, { small: true });
    }
    if (connection === 'open') console.log('✅ BALOCH BOT connected!');
    if (connection === 'close') {
      if (lastDisconnect?.error?.output?.statusCode === DisconnectReason.loggedOut) {
        console.log('Logged out. Remove old session only if you intend to relink.');
      } else {
        await sleep(3000);
        start().catch(console.error);
      }
    }
  });

  sock.ev.on('messages.upsert', async ({ messages, type }) => {
    if (type !== 'notify') return;
    for (const msg of messages) {
      if (!msg.message || msg.key.fromMe) continue;
      const jid = msg.key.remoteJid;
      if (!jid || jid.endsWith('@broadcast')) continue;
      const body = (msg.message.conversation || msg.message.extendedTextMessage?.text || '').trim();
      if (!body.startsWith('.')) continue;
      const [cmd] = body.slice(1).trim().split(/\s+/);
      const c = (cmd || '').toLowerCase();
      let reply;
      if (c === 'menu' || c === 'help') reply = menu;
      else if (c === 'owner') reply = `👑 Bot Owner: ${OWNER}`;
      else if (c === 'ping') reply = '🏓 Pong! BALOCH BOT is online ❤️';
      else if (commandNames.includes(c)) reply = `⏳ .${c} مینیو میں شامل ہے، لیکن اس فیچر کا اصل کام ابھی تیار نہیں۔ اسے اگلے مرحلے میں فعال کریں گے۔`;
      else reply = '❓ کمانڈ نہیں ملی۔ تمام کمانڈز کے لیے .menu لکھیں۔';
      await sock.sendMessage(jid, { text: reply }, { quoted: msg }).catch(console.error);
    }
  });
}
start().catch(console.error);

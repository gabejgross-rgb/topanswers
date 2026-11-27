import os from 'node:os';
import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

const PORT = 5173;

/** First local-network address of this computer, e.g. http://192.168.1.20:5173 (dev only). */
function lanUrl() {
  const ips = Object.values(os.networkInterfaces())
    .flat()
    .filter((n) => n && n.family === 'IPv4' && !n.internal)
    .map((n) => n.address);
  const rank = (ip) => (ip.startsWith('192.168.') ? 0 : ip.startsWith('10.') ? 1 : /^172\.(1[6-9]|2\d|3[01])\./.test(ip) ? 2 : 3);
  const best = ips.sort((a, b) => rank(a) - rank(b))[0];
  return best ? `http://${best}:${PORT}` : null;
}

export default defineConfig(({ command }) => ({
  plugins: [react()],
  // Relative asset paths, so the built `dist/` folder works from any web host or sub-folder.
  base: './',
  // When the board is opened as "localhost" in dev, the phone-remote QR code uses this address
  // instead (a phone can't reach "localhost"). In production builds it is null.
  define: { __LAN_URL__: JSON.stringify(command === 'serve' ? lanUrl() : null) },
  // host: true listens on your local network, so phones/tablets/Macs on the same Wi-Fi can connect.
  server: { port: PORT, host: true },
  preview: { port: 4173, host: true },
}));

// Membuat sepasang kunci VAPID untuk Web Push. Jalankan: npm run vapid
import { generateKeyPairSync } from 'node:crypto';
const { privateKey } = generateKeyPairSync('ec', { namedCurve: 'prime256v1' });
const j = privateKey.export({ format: 'jwk' });
const pub = Buffer.concat([Buffer.from([4]), Buffer.from(j.x, 'base64url'), Buffer.from(j.y, 'base64url')]).toString('base64url');
console.log('Salin ke Environment Variables di Vercel:\n');
console.log(`VAPID_PUBLIC_KEY=${pub}`);
console.log(`VAPID_PRIVATE_KEY=${j.d}`);
console.log('VAPID_SUBJECT=mailto:email-anda@contoh.com');

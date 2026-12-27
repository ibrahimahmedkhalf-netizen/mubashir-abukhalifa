// توليد مفاتيح VAPID (P-256) — شغّله مرة واحدة: node gen-vapid.mjs
import crypto from 'node:crypto';
const { publicKey, privateKey } = crypto.generateKeyPairSync('ec', { namedCurve: 'prime256v1' });
const spki = publicKey.export({ format: 'der', type: 'spki' });
const raw = spki.subarray(spki.length - 65);
console.log('VAPID_PUBLIC_KEY (يتحط في notify.js كمان):');
console.log(raw.toString('base64url'));
console.log('');
console.log('VAPID_PRIVATE_JWK (سر — wrangler secret put VAPID_PRIVATE_JWK):');
console.log(JSON.stringify(privateKey.export({ format: 'jwk' })));

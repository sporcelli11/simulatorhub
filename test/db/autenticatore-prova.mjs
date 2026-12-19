// Un autenticatore WebAuthn finto per le prove (passkey della console, services/api/src/admin/): chiave ES256 vera,
// attestazione «none», firme vere. Fa quello che fa il browser con navigator.credentials.create() / .get(), così le
// prove passano dalla verifica vera di @simplewebauthn/server.
import { createHash, generateKeyPairSync, sign, randomBytes } from 'node:crypto';
import { encodeCBOR } from '@levischuck/tiny-cbor';

const b64u = (b) => Buffer.from(b).toString('base64url');
const sha = (b) => createHash('sha256').update(b).digest();

export class AutenticatoreProva {
  /** uv: verifica dell'utente (impronta, PIN) fatta; false simula un dispositivo senza verifica. */
  constructor({ uv = true } = {}){
    this.uv = uv;
    this.chiavi = new Map();          // id (base64url) → { privata, rpID, contatore, utente }
  }

  flag({ at = false } = {}){ return 0x01 | (this.uv ? 0x04 : 0) | (at ? 0x40 : 0); }

  /** navigator.credentials.create: opzioni dal server → risposta da mandare al server. origine: quella del browser. */
  crea(opzioni, origine){
    const { privateKey, publicKey } = generateKeyPairSync('ec', { namedCurve: 'P-256' });
    const jwk = publicKey.export({ format: 'jwk' });
    const cose = new Map([[1, 2], [3, -7], [-1, 1], [-2, Buffer.from(jwk.x, 'base64url')], [-3, Buffer.from(jwk.y, 'base64url')]]);
    const credId = randomBytes(32);
    const rpID = opzioni.rp.id;
    const len = Buffer.alloc(2); len.writeUInt16BE(credId.length);
    const authData = Buffer.concat([sha(rpID), Buffer.from([this.flag({ at: true })]), Buffer.alloc(4), Buffer.alloc(16), len, credId, Buffer.from(encodeCBOR(cose))]);
    const att = encodeCBOR(new Map([['fmt', 'none'], ['attStmt', new Map()], ['authData', new Uint8Array(authData)]]));
    const clientData = Buffer.from(JSON.stringify({ type: 'webauthn.create', challenge: opzioni.challenge, origin: origine, crossOrigin: false }));
    const id = b64u(credId);
    this.chiavi.set(id, { privata: privateKey, rpID, contatore: 0, utente: opzioni.user.id });
    return { id, rawId: id, type: 'public-key', clientExtensionResults: {}, authenticatorAttachment: 'platform',
      response: { clientDataJSON: b64u(clientData), attestationObject: b64u(att), transports: ['internal'] } };
  }

  /** navigator.credentials.get: firma la sfida con la passkey `id` (o la prima che va bene per il sito). */
  firma(opzioni, origine, { id, sfida = opzioni.challenge, rpID = opzioni.rpId } = {}){
    const scelta = id ?? [...this.chiavi].find(([, k]) => k.rpID === rpID)?.[0];
    const k = this.chiavi.get(scelta);
    if (!k) throw new Error('nessuna passkey per questo sito');
    k.contatore += 1;
    const cont = Buffer.alloc(4); cont.writeUInt32BE(k.contatore);
    const authData = Buffer.concat([sha(rpID), Buffer.from([this.flag()]), cont]);
    const clientData = Buffer.from(JSON.stringify({ type: 'webauthn.get', challenge: sfida, origin: origine, crossOrigin: false }));
    const firma = sign('sha256', Buffer.concat([authData, sha(clientData)]), k.privata);
    return { id: scelta, rawId: scelta, type: 'public-key', clientExtensionResults: {}, authenticatorAttachment: 'platform',
      response: { clientDataJSON: b64u(clientData), authenticatorData: b64u(authData), signature: b64u(firma), userHandle: k.utente } };
  }

  /** Riporta indietro il contatore di una passkey (per provare la difesa dalle passkey clonate). */
  indietro(id, n = 1){ this.chiavi.get(id).contatore -= n; }
}

// Signing — two things are signed per invoice:
//
//   1. the IIC: RSA-SHA256 over the invoice parameters with the taxpayer's
//      private key (.p12), then MD5 of that signature -> 32 hex.
//   2. a ds:Signature over Header + Invoice inside RegisterInvoiceRequest.
//
// The transport additionally expects WS-Security with the X.509 certificate
// (BinarySecurityToken + Timestamp); see cis.js, where it is optional and
// unverified because it needs the real certificate.
//
// FISCAL_SIGNER=dev is deliberately NOT CIS-valid: it produces the right
// shapes so the pipeline, retries and state machine can be built and tested
// before the certificate exists. Set FISCAL_SIGNER=pkcs8 + FISCAL_KEY_PEM +
// FISCAL_CERT_PEM for the real path (not implemented here on purpose — it must
// be written and proven against the sandbox, not guessed).

import { md5Hex } from './md5.js';

const DEV_KEY = 'fiscal-dev-signing-key';

async function hmacBytes(text, key = DEV_KEY) {
  const k = await crypto.subtle.importKey('raw', new TextEncoder().encode(key), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']);
  return new Uint8Array(await crypto.subtle.sign('HMAC', k, new TextEncoder().encode(text)));
}

function pemToDer(pem) {
  const b64 = String(pem).replace(/-----[^-]+-----/g, '').replace(/\s+/g, '');
  const bin = atob(b64);
  const out = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) out[i] = bin.charCodeAt(i);
  return out.buffer;
}

/** DEV: HMAC-SHA256 stands in for RSA-SHA256; the IIC is still md5(signature). */
function createDevSigner() {
  return {
    mode: 'dev',
    async signIicParams(params) {
      const sig = await hmacBytes(params);
      const hex = [...sig].map(b => b.toString(16).padStart(2, '0')).join('');
      return { iic: md5Hex(sig), iicSignature: hex.padEnd(512, '0') };
    },
    async signRequest(requestXml) {
      const digest = [...(await hmacBytes(requestXml))].map(b => b.toString(16).padStart(2, '0')).join('');
      return { digest, signatureXml: signatureBlock(digest) };
    },
  };
}

/** Real path: RSA-SHA256 with the PKCS#8 key from FISCAL_KEY_PEM. */
function createPkcs8Signer(env) {
  if (!env.FISCAL_KEY_PEM) throw new Error('fiscal: FISCAL_KEY_PEM missing for FISCAL_SIGNER=pkcs8');
  let keyPromise = null;
  const key = () => {
    if (!keyPromise) {
      keyPromise = crypto.subtle.importKey('pkcs8', pemToDer(env.FISCAL_KEY_PEM), { name: 'RSASSA-PKCS1-v1_5', hash: 'SHA-256' }, false, ['sign']);
    }
    return keyPromise;
  };

  return {
    mode: 'pkcs8',
    async signIicParams(params) {
      const sig = new Uint8Array(await crypto.subtle.sign('RSASSA-PKCS1-v1_5', await key(), new TextEncoder().encode(params)));
      const hex = [...sig].map(b => b.toString(16).padStart(2, '0')).join('');
      return { iic: md5Hex(sig), iicSignature: hex };
    },
    async signRequest(requestXml) {
      // NOTE: real XMLDSig needs exclusive C14N of Header+Invoice before this
      // digest is taken. Until that is implemented and proven against the
      // sandbox, treat this as structurally correct, cryptographically unproven.
      const sig = await crypto.subtle.sign('RSASSA-PKCS1-v1_5', await key(), new TextEncoder().encode(requestXml));
      const b64 = btoa(String.fromCharCode(...new Uint8Array(sig)));
      return { digest: b64, signatureXml: signatureBlock(b64) };
    },
  };
}

function signatureBlock(value) {
  return `<ds:Signature xmlns:ds="http://www.w3.org/2000/09/xmldsig#">` +
    `<ds:SignedInfo><ds:CanonicalizationMethod Algorithm="http://www.w3.org/2001/10/xml-exc-c14n#"/>` +
    `<ds:SignatureMethod Algorithm="http://www.w3.org/2001/04/xmldsig-more#rsa-sha256"/>` +
    `<ds:Reference URI="#Request"><ds:Transforms><ds:Transform Algorithm="http://www.w3.org/2000/09/xmldsig#enveloped-signature"/>` +
    `<ds:Transform Algorithm="http://www.w3.org/2001/10/xml-exc-c14n#"/></ds:Transforms>` +
    `<ds:DigestMethod Algorithm="http://www.w3.org/2001/04/xmlenc#sha256"/>` +
    `<ds:DigestValue>${value}</ds:DigestValue></ds:Reference></ds:SignedInfo>` +
    `<ds:SignatureValue>${value}</ds:SignatureValue>` +
    `<ds:KeyInfo><ds:X509Data><ds:X509SubjectName>DEV-UNAUTHENTICATED</ds:X509SubjectName></ds:X509Data></ds:KeyInfo>` +
    `</ds:Signature>`;
}

export function createSigner(env) {
  const mode = String(env.FISCAL_SIGNER ?? 'dev');
  if (mode === 'dev') return createDevSigner();
  if (mode === 'pkcs8') return createPkcs8Signer(env);
  throw new Error(`fiscal: unknown signer mode "${mode}"`);
}

// CIS client for FiscalizationService-v3 (SOAP 1.1, document/literal).
//
// Endpoints taken from the published WSDL:
//   test: https://efiskalizimi-test.tatime.gov.al/FiscalizationService-v3
// Every operation uses a SOAPAction of the service namespace + operation name.
//
// With FISCAL_FAKE=1 the call is served in-process by fakeCis(), so the whole
// pipeline (idempotency, retries, backoff, audit) is testable without a
// certificate or network access.

import { esc, uuid } from './xml.js';

const NS = 'https://eFiskalizimi.tatime.gov.al/FiscalizationService';
const NS_SCHEMA = 'https://eFiskalizimi.tatime.gov.al/FiscalizationService/schema';
const ENDPOINTS = {
  test: 'https://efiskalizimi-test.tatime.gov.al/FiscalizationService-v3',
  production: 'https://efiskalizimi.tatime.gov.al/FiscalizationService-v3',
};

export function endpoint(environment) {
  return ENDPOINTS[environment] || ENDPOINTS.test;
}

export function soapAction(operation) {
  return `${NS}/${operation}`;
}

/**
 * WS-Security header. The service expects the X.509 certificate presented this
 * way in addition to the signed payload. Only the shape is built here: filling
 * it needs the real certificate, so it stays off until FISCAL_WSSE=1.
 */
export function wsseHeader(certBase64, { validitySeconds = 300 } = {}) {
  const now = new Date();
  const created = now.toISOString();
  const expires = new Date(now.getTime() + validitySeconds * 1000).toISOString();
  const tokenId = 'X509-' + Math.random().toString(36).slice(2, 10);
  const xml =
    '<wsse:Security xmlns:wsse="http://docs.oasis-open.org/wss/2004/01/oasis-200401-wss-wssecurity-secext-1.0.xsd" ' +
    'xmlns:wsu="http://docs.oasis-open.org/wss/2004/01/oasis-200401-wss-wssecurity-utility-1.0.xsd">' +
    '<wsu:Timestamp><wsu:Created>' + created + '</wsu:Created><wsu:Expires>' + expires + '</wsu:Expires></wsu:Timestamp>' +
    '<wsse:BinarySecurityToken EncodingType="http://docs.oasis-open.org/wss/2004/01/oasis-200401-wss-soap-message-security-1.0#Base64Binary" ' +
    'ValueType="http://docs.oasis-open.org/wss/2004/01/oasis-200401-wss-x509-token-profile-1.0#X509v3" wsu:Id="' + tokenId + '">' +
    certBase64 + '</wsse:BinarySecurityToken></wsse:Security>';
  return { tokenId, xml };
}

export function envelope(bodyXml, headerXml = '') {
  return `<?xml version="1.0" encoding="UTF-8"?>
<soapenv:Envelope xmlns:soapenv="http://schemas.xmlsoap.org/soap/envelope/">
  <soapenv:Header>${headerXml}</soapenv:Header>
  <soapenv:Body>${bodyXml}</soapenv:Body>
</soapenv:Envelope>`;
}

/** Pull the fields we persist out of a RegisterInvoiceResponse envelope. */
export function parseInvoiceResponse(text) {
  const fic = /<(?:\w+:)?FIC>([^<]+)</.exec(text);
  const header = /<(?:\w+:)?Header\b([^>]*)>/.exec(text) || [];
  const attr = (src, name) => {
    const m = new RegExp(`${name}="([^"]*)"`).exec(src || '');
    return m ? m[1] : null;
  };
  const fault = /<(?:\w+:)?faultstring[^>]*>([^<]*)</.exec(text) || /<(?:\w+:)?Reason[^>]*>[\s\S]*?<(?:\w+:)?Text[^>]*>([^<]*)</.exec(text);
  if (fault) return { ok: false, error: fault[1].trim(), raw: text };
  if (!fic) return { ok: false, error: 'no_fic_in_response', raw: text };
  return {
    ok: true,
    fic: fic[1].trim(),
    cisUuid: attr(header[1], 'UUID'),
    requestUuid: attr(header[1], 'RequestUUID'),
    raw: text,
  };
}

/** RegisterTCR returns a TCRCode instead of a FIC. */
export function parseTcrResponse(text) {
  const code = /<(?:\w+:)?TCRCode>([^<]+)</.exec(text);
  const header = /<(?:\w+:)?Header\b([^>]*)>/.exec(text) || [];
  const attr = (src, name) => {
    const m = new RegExp(`${name}="([^"]*)"`).exec(src || '');
    return m ? m[1] : null;
  };
  const fault = /<(?:\w+:)?faultstring[^>]*>([^<]*)</.exec(text);
  if (fault) return { ok: false, error: fault[1].trim(), raw: text };
  if (!code) return { ok: false, error: 'no_tcr_code_in_response', raw: text };
  return { ok: true, tcrCode: code[1].trim(), cisUuid: attr(header[1], 'UUID'), raw: text };
}

function fakeCis(operation, bodyXml) {
  if (operation === 'RegisterTCR') {
    // 'failrej' exercises a rejected registration; 'rej' registers fine but
    // returns a TCR code whose invoices the CIS rejects (retry/backoff path).
    const registrationFault = /TCRIntID="[^"]*failrej/i.test(bodyXml);
    if (registrationFault) {
      return {
        status: 500,
        text: `<?xml version="1.0" encoding="UTF-8"?><soapenv:Envelope xmlns:soapenv="http://schemas.xmlsoap.org/soap/envelope/"><soapenv:Body><soapenv:Fault><faultcode>soapenv:Server</faultcode><faultstring>Simulated TCR registration rejection</faultstring></soapenv:Fault></soapenv:Body></soapenv:Envelope>`,
      };
    }
    const rej = /TCRIntID="[^"]*rej/i.test(bodyXml);
    return {
      status: 200,
      text: `<?xml version="1.0" encoding="UTF-8"?><soapenv:Envelope xmlns:soapenv="http://schemas.xmlsoap.org/soap/envelope/"><soapenv:Body><RegisterTCRResponse xmlns="${NS_SCHEMA}" Id="Response" Version="3"><Header UUID="${uuid()}" RequestUUID="${uuid()}" SendDateTime="${new Date().toISOString()}"/><TCRCode>${rej ? 'TEST-REJ' : 'TEST-TCR-1'}</TCRCode><ds:Signature xmlns:ds="http://www.w3.org/2000/09/xmldsig#"><ds:SignatureValue>FAKE</ds:SignatureValue></ds:Signature></RegisterTCRResponse></soapenv:Body></soapenv:Envelope>`,
    };
  }

  // Deterministic rejection path for tests: a TCR registered with this code
  // always faults, so the retry/backoff/terminal state can be exercised.
  if (String(bodyXml).includes('TCRCode="TEST-REJ"')) {
    return {
      status: 500,
      text: `<?xml version="1.0" encoding="UTF-8"?><soapenv:Envelope xmlns:soapenv="http://schemas.xmlsoap.org/soap/envelope/"><soapenv:Body><soapenv:Fault><faultcode>soapenv:Server</faultcode><faultstring>FIK-0001 Simulated rejection from fake CIS</faultstring></soapenv:Fault></soapenv:Body></soapenv:Envelope>`,
    };
  }
  const reqUuid = /UUID="([^"]+)"/.exec(bodyXml);
  const requestUuid = reqUuid ? reqUuid[1] : uuid();
  return {
    status: 200,
    text: `<?xml version="1.0" encoding="UTF-8"?>
<soapenv:Envelope xmlns:soapenv="http://schemas.xmlsoap.org/soap/envelope/"><soapenv:Body>
<RegisterInvoiceResponse xmlns="${NS_SCHEMA}" Id="Response" Version="3">
  <Header UUID="${uuid()}" RequestUUID="${requestUuid}" SendDateTime="${new Date().toISOString()}"/>
  <FIC>${uuid()}</FIC>
  <ds:Signature xmlns:ds="http://www.w3.org/2000/09/xmldsig#"><ds:SignedInfo><ds:CanonicalizationMethod Algorithm="http://www.w3.org/2001/10/xml-exc-c14n#"/></ds:SignedInfo><ds:SignatureValue>FAKE</ds:SignatureValue></ds:Signature>
</RegisterInvoiceResponse></soapenv:Body></soapenv:Envelope>`,
  };
}

export async function callCis(env, { operation, bodyXml, environment, timeoutMs = 8000 }) {
  if (String(env.FISCAL_FAKE ?? '') === '1') {
    const res = fakeCis(operation, bodyXml);
    const parsed = operation === 'RegisterTCR' ? parseTcrResponse(res.text) : parseInvoiceResponse(res.text);
    return { ...parsed, httpStatus: res.status, raw: res.text };
  }

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    const res = await fetch(endpoint(environment), {
      method: 'POST',
      headers: {
        'Content-Type': `text/xml; charset=utf-8`,
        SOAPAction: `"${soapAction(operation)}"`,
      },
      body: envelope(bodyXml, String(env.FISCAL_WSSE ?? '') === '1' && env.FISCAL_CERT_PEM
        ? wsseHeader(env.FISCAL_CERT_PEM.replace(/-----[^-]+-----/g, '').replace(/\s+/g, '')).xml
        : ''),
      signal: controller.signal,
    });
    const text = await res.text();
    return { ...parseInvoiceResponse(text), httpStatus: res.status, raw: text };
  } catch (err) {
    return { ok: false, error: err?.name === 'AbortError' ? 'timeout' : String(err?.message || err), httpStatus: 0, raw: '' };
  } finally {
    clearTimeout(timer);
  }
}

/** Build the RegisterInvoiceRequest envelope body. */
// SubseqDelivType is set when the invoice reaches CIS after issuance:
// NOINTERNET | BOUNDBOOK | SERVICE | TECHNICALERROR.
export function registerInvoiceBody({ requestId, headerUuid, sendDateTime, invoiceXml, signatureXml, subseqDelivType }) {
  const subseq = subseqDelivType ? ` SubseqDelivType="${esc(subseqDelivType)}"` : '';
  return `<al:RegisterInvoiceRequest xmlns:al="${NS}" xmlns:als="${NS_SCHEMA}" Id="${esc(requestId)}" Version="3">` +
    `<als:Header UUID="${esc(headerUuid)}" SendDateTime="${esc(sendDateTime)}"${subseq}/>` +
    invoiceXml + signatureXml +
    `</al:RegisterInvoiceRequest>`;
}

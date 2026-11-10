const crypto = require('crypto');

/**
 * Secret key used to sign dynamic QR tokens.
 * Falls back to JWT_SECRET if dedicated QR secret is not set.
 */
const QR_SECRET = process.env.QR_SECRET || process.env.JWT_SECRET || 'gym-dynamic-qr-fallback-secret-2026';

/**
 * Token validity lifetime in seconds.
 * 30 seconds rotation + 30 seconds grace period for network latency and camera capture = 60s total max age.
 */
const TOKEN_TTL_SECONDS = 60;
const CLIENT_ROTATION_INTERVAL_SECONDS = 30;

/**
 * Generates an anti-fraud dynamic QR payload.
 * Format: gym_totp_v1.<userId>.<timestamp>.<nonce>.<hmacSignature>
 * 
 * @param {string|ObjectId} userId
 * @returns {object} { token, expiresIn, generatedAt }
 */
function generateDynamicQrToken(userId) {
  const uid = userId.toString();
  const ts = Date.now();
  const nonce = crypto.randomBytes(4).toString('hex');
  
  const payloadToSign = `${uid}:${ts}:${nonce}`;
  const sig = crypto
    .createHmac('sha256', QR_SECRET)
    .update(payloadToSign)
    .digest('hex')
    .slice(0, 32); // 32-char hex is compact and fast to scan in QR

  const token = `gym_totp_v1.${uid}.${ts}.${nonce}.${sig}`;

  return {
    token,
    expiresIn: CLIENT_ROTATION_INTERVAL_SECONDS,
    maxValiditySeconds: TOKEN_TTL_SECONDS,
    generatedAt: new Date(ts).toISOString(),
  };
}

/**
 * Validates a dynamic QR token.
 * 
 * @param {string} tokenString 
 * @returns {object} { isValid: boolean, userId?: string, reason?: string, ageSeconds?: number, isDynamic: boolean }
 */
function verifyDynamicQrToken(tokenString) {
  if (!tokenString || typeof tokenString !== 'string') {
    return { isValid: false, reason: 'Empty or invalid token format', isDynamic: false };
  }

  // Check if token matches our dynamic prefix
  if (!tokenString.startsWith('gym_totp_v1.')) {
    return { isValid: false, reason: 'Not a dynamic QR token', isDynamic: false };
  }

  const parts = tokenString.split('.');
  if (parts.length !== 5) {
    return { isValid: false, reason: 'Malformed dynamic QR structure', isDynamic: true };
  }

  const [, uid, tsStr, nonce, sig] = parts;
  const ts = parseInt(tsStr, 10);

  if (isNaN(ts)) {
    return { isValid: false, reason: 'Invalid timestamp in token', isDynamic: true };
  }

  // 1. Verify cryptographic HMAC signature to prevent tampering
  const payloadToSign = `${uid}:${ts}:${nonce}`;
  const expectedSig = crypto
    .createHmac('sha256', QR_SECRET)
    .update(payloadToSign)
    .digest('hex')
    .slice(0, 32);

  // Timing safe comparison to prevent timing attacks
  const sigBuffer = Buffer.from(sig, 'utf8');
  const expectedBuffer = Buffer.from(expectedSig, 'utf8');
  if (sigBuffer.length !== expectedBuffer.length || !crypto.timingSafeEqual(sigBuffer, expectedBuffer)) {
    return { isValid: false, reason: 'Cryptographic signature mismatch (forged token detected)', isDynamic: true };
  }

  // 2. Check token age (anti-replay / screenshot fraud prevention)
  const now = Date.now();
  const ageMs = now - ts;
  const ageSeconds = Math.round(ageMs / 1000);

  // Reject tokens from the future beyond 5 seconds (clock drift tolerance)
  if (ageMs < -5000) {
    return { isValid: false, reason: 'Token timestamp is in the future. Check device clock.', isDynamic: true };
  }

  // Reject expired tokens
  if (ageSeconds > TOKEN_TTL_SECONDS) {
    return {
      isValid: false,
      reason: `QR token expired ${ageSeconds - TOKEN_TTL_SECONDS}s ago. Live dynamic QR required (screenshots are blocked).`,
      isDynamic: true,
      ageSeconds,
    };
  }

  return {
    isValid: true,
    userId: uid,
    ageSeconds,
    isDynamic: true,
  };
}

module.exports = {
  generateDynamicQrToken,
  verifyDynamicQrToken,
  CLIENT_ROTATION_INTERVAL_SECONDS,
  TOKEN_TTL_SECONDS,
};

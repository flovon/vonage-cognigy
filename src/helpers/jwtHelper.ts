import * as jwt from "jsonwebtoken";
import { v4 as uuidv4 } from "uuid";

/**
 * Normalises a PEM private key string to a valid multi-line PEM.
 *
 * Handles three common cases when a key is pasted into a Cognigy field:
 *   1. Properly formatted (multi-line) — returned as-is after trimming.
 *   2. Escaped newlines  "-----BEGIN …-----\nMIIE…\n-----END …-----"
 *      (env-var style) — \n sequences are replaced with real newlines.
 *   3. Single-line / newlines stripped  "-----BEGIN …-----MIIEpA…-----END …-----"
 *      — header and footer are split out and the base64 body is re-wrapped
 *        at 64 characters per line.
 */
function normalizePem(raw: string): string {
	// Step 1: replace escaped \n from env-var or JSON encoding
	let key = raw.replace(/\\n/g, "\n").trim();

	// Step 2: already has real newlines → done
	if (key.includes("\n")) return key;

	// Step 3: single-line — reconstruct proper PEM format
	const match = key.match(/^(-----BEGIN [^-]+-----)([A-Za-z0-9+/=]+)(-----END [^-]+-----)$/);
	if (match) {
		const header = match[1];
		const body   = match[2];
		const footer = match[3];
		const lines  = (body.match(/.{1,64}/g) ?? []).join("\n");
		return `${header}\n${lines}\n${footer}`;
	}

	// Fallback: return as-is and let jsonwebtoken report the error
	return key;
}

/**
 * Generates a Vonage Application JWT for use with the Messages API and Verify V2.
 * @param applicationId   Vonage Application UUID
 * @param privateKey      RSA private key PEM string — multi-line, \n-escaped, or single-line
 */
export function generateVonageJWT(applicationId: string, privateKey: string): string {
	const normalizedKey = normalizePem(privateKey);

	const now = Math.floor(Date.now() / 1000);
	const payload: jwt.JwtPayload = {
		application_id: applicationId,
		iat: now,
		nbf: now,
		exp: now + 3600,
		jti: uuidv4()
	};

	return jwt.sign(payload, normalizedKey, { algorithm: "RS256" });
}

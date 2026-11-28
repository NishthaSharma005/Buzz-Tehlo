import { OAuth2Client } from "google-auth-library";

/**
 * Verifies a Google Identity Services ID token against GOOGLE_CLIENT_ID.
 * Returns the verified token payload.
 */
export async function verifyGoogleIdToken(idToken) {
  const clientId = process.env.GOOGLE_CLIENT_ID;
  if (!clientId) {
    const error = new Error("Google Sign-In is not configured on the server.");
    error.statusCode = 503;
    throw error;
  }

  const client = new OAuth2Client(clientId);
  const ticket = await client.verifyIdToken({
    idToken,
    audience: clientId,
  });

  const payload = ticket.getPayload();
  if (!payload) {
    const error = new Error("Invalid Google ID token payload.");
    error.statusCode = 401;
    throw error;
  }

  return payload;
}

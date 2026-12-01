import { JWT_SECRET } from "astro:env/server";
import { errors, type JWTPayload, jwtVerify, SignJWT } from "jose";

const secret = new TextEncoder().encode(JWT_SECRET);
/** Symmetrisch signiert mit JWT_SECRET; ein Wechsel machte alle Cookies ungültig */
const ALGORITHM = "HS256";

/** Payload eines gültigen Tokens; `null` bei ungültigem oder abgelaufenem */
export async function decodeJwt(token: string): Promise<JWTPayload | null> {
  try {
    const { payload } = await jwtVerify(token, secret, {
      algorithms: [ALGORITHM],
    });
    return payload;
  } catch (error) {
    // kaputte, fremde oder abgelaufene Cookies sind normal und kein Fehler
    if (!(error instanceof errors.JOSEError)) {
      console.error("[jwt] unexpected error while decoding", error);
    }
    return null;
  }
}

export function encodeJwt(payload: JWTPayload): Promise<string> {
  return new SignJWT(payload)
    .setProtectedHeader({ alg: ALGORITHM })
    .setIssuedAt()
    .setExpirationTime("1y")
    .sign(secret);
}

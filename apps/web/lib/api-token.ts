// Mints the short-lived JWT web attaches as `Authorization: Bearer ...`
// when it calls the api — see auth.ts's top comment for why this exists
// instead of forwarding a provider token, and
// apps/api/app/core/auth.py for the other half (verifying it).
import { SignJWT } from "jose";
import { auth } from "@/auth";

const secret = () => {
  const value = process.env.API_JWT_SECRET;
  if (!value) {
    throw new Error("API_JWT_SECRET is not set — see apps/web/.env.example");
  }
  return new TextEncoder().encode(value);
};

// Call from a Server Component/Action right before fetching the api;
// returns null if there's no session (caller decides whether that's an
// error or just means "call an endpoint that doesn't need auth").
export async function getApiToken(): Promise<string | null> {
  const session = await auth();
  if (!session?.user) return null;

  return new SignJWT({
    email: session.user.email,
    name: session.user.name,
    roles: session.user.roles ?? ["user"],
  })
    .setProtectedHeader({ alg: "HS256" })
    .setSubject(session.user.id ?? session.user.email ?? "unknown")
    .setIssuedAt()
    .setIssuer("interview-assistant-web")
    .setAudience("interview-assistant-api")
    .setExpirationTime("5m")
    .sign(secret());
}

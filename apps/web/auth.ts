// Auth.js (next-auth v5) config. Still the BFF pattern from docs/auth.md:
// Next.js drives the login redirect/callback and holds the session as an
// httpOnly cookie. What changed from the original Entra External ID
// design: Google's access token is an opaque string, not a JWT the api
// can verify on its own against a public JWKS — so instead of forwarding
// a provider token, web mints its own short-lived JWT (see
// lib/api-token.ts) that api verifies with a shared secret. See
// docs/auth.md's "Why not Entra External ID" section for why.
// Only Google is supported for now; adding another provider (e.g. GitHub)
// is one more entry in the array below.
import NextAuth from "next-auth";
import Google from "next-auth/providers/google";

// Temporary stand-in for real role management: no Cosmos `users` container
// is wired up yet (apps/api/app/repositories/cosmos_repository.py is still
// a stub), so "admin" is just an env var allowlist by email for now. Once
// the repository layer exists, move this to a Cosmos lookup on first sign-in
// instead — see docs/auth.md's "User profile" section.
const adminEmails = (process.env.ADMIN_EMAILS ?? "")
  .split(",")
  .map((e) => e.trim().toLowerCase())
  .filter(Boolean);

export const { handlers, auth, signIn, signOut } = NextAuth({
  providers: [Google],
  session: {
    // No database for sessions: the Cosmos `users` document (once it
    // exists) is created lazily on first sign-in, it isn't the session
    // store.
    strategy: "jwt",
  },
  callbacks: {
    async jwt({ token }) {
      if (token.email) {
        token.roles = adminEmails.includes(token.email.toLowerCase())
          ? ["admin"]
          : ["user"];
      }
      return token;
    },
    async session({ session, token }) {
      // `token.sub` is the provider's stable user id (set by Auth.js
      // itself); surfaced here since the default Session type doesn't
      // include it.
      session.user.id = token.sub ?? "";
      session.user.roles = (token.roles as string[] | undefined) ?? ["user"];
      return session;
    },
  },
});

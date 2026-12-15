// Auth.js (next-auth v5) config. This is the whole OAuth client side of
// the design in docs/auth.md: Next.js drives the login redirect/callback,
// holds the session as an httpOnly cookie, and attaches the access token
// when it calls the api — the api itself never sees a login flow, only a
// bearer token (apps/api/app/core/auth.py).
import NextAuth from "next-auth";
import MicrosoftEntraID from "next-auth/providers/microsoft-entra-id";

export const { handlers, auth, signIn, signOut } = NextAuth({
  providers: [
    MicrosoftEntraID({
      // Requests the api's custom scope so the access token's `aud` claim
      // ends up being the api app registration's Application ID URI, not
      // this (web) app's client ID — see docs/auth.md's "Entra External
      // ID" section for why that distinction matters.
      authorization: {
        params: {
          scope: `openid profile email ${process.env.AUTH_API_SCOPE ?? ""}`.trim(),
        },
      },
    }),
  ],
  session: {
    // No database for sessions: the Cosmos `users` document is created
    // lazily on first sign-in (see docs/auth.md's "User profile" section),
    // it isn't the session store.
    strategy: "jwt",
  },
  callbacks: {
    // Carry the access token (to call the api with) and the Entra `oid` +
    // `roles` claims from the ID token onto our own session/JWT, so
    // Server Components/Actions can read them via `auth()` without
    // re-parsing a raw token.
    async jwt({ token, account, profile }) {
      if (account) {
        token.accessToken = account.access_token;
      }
      if (profile) {
        token.oid = (profile as { oid?: string }).oid;
        token.roles = (profile as { roles?: string[] }).roles ?? [];
      }
      return token;
    },
    async session({ session, token }) {
      session.accessToken = token.accessToken as string | undefined;
      session.user.oid = token.oid as string | undefined;
      session.user.roles = (token.roles as string[] | undefined) ?? [];
      return session;
    },
  },
});

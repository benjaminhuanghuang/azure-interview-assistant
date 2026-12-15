// Module augmentation: adds the `roles` field auth.ts's callbacks put onto
// the session/JWT to next-auth's own types, so the rest of the app gets
// type checking on it instead of `any`. The stable user id is just the
// standard `sub` claim (no custom field needed) — see auth.ts.
import type { DefaultSession } from "next-auth";

declare module "next-auth" {
  interface Session {
    user: DefaultSession["user"] & {
      id?: string;
      roles?: string[];
    };
  }
}

declare module "next-auth/jwt" {
  interface JWT {
    roles?: string[];
  }
}

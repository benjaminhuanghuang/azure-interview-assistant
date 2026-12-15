// Module augmentation: adds the fields auth.ts's callbacks put onto the
// session/JWT (access token, Entra `oid` and `roles`) to next-auth's own
// types, so the rest of the app gets type checking on them instead of `any`.
import type { DefaultSession } from "next-auth";

declare module "next-auth" {
  interface Session {
    accessToken?: string;
    user: DefaultSession["user"] & {
      oid?: string;
      roles?: string[];
    };
  }
}

declare module "next-auth/jwt" {
  interface JWT {
    accessToken?: string;
    oid?: string;
    roles?: string[];
  }
}

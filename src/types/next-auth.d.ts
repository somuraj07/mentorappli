import type { DefaultSession } from "next-auth";
import type { Role } from "@/modules/identity/domain/role";

declare module "next-auth" {
  interface User {
    role: Role;
    timezone: string;
  }

  interface Session {
    user: {
      id: string;
      role: Role;
      timezone: string;
    } & DefaultSession["user"];
  }
}

declare module "@auth/core/jwt" {
  interface JWT {
    id: string;
    role: Role;
    timezone: string;
  }
}

import "server-only";
import { cache } from "react";
import type { User, UserRole } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { createClient } from "@/lib/supabase/server";

export type SessionUser = User & {
  company: { id: string; name: string };
  employee: { id: string } | null;
};

/**
 * Resolves the current Supabase session to our application user,
 * including company (tenant) context. Cached per request.
 */
export const getCurrentUser = cache(async (): Promise<SessionUser | null> => {
  const supabase = await createClient();
  const {
    data: { user: authUser },
  } = await supabase.auth.getUser();
  if (!authUser) return null;

  const user = await prisma.user.findUnique({
    where: { authId: authUser.id },
    include: {
      company: { select: { id: true, name: true } },
      employee: { select: { id: true } },
    },
  });
  if (!user || !user.isActive) return null;
  return user;
});

const ROLE_RANK: Record<UserRole, number> = {
  EMPLOYEE: 0,
  MANAGER: 1,
  ADMIN: 2,
};

export function hasRole(user: { role: UserRole }, minimum: UserRole) {
  return ROLE_RANK[user.role] >= ROLE_RANK[minimum];
}

export class ApiError extends Error {
  constructor(
    public status: number,
    message: string
  ) {
    super(message);
  }
}

/** Throws 401/403 unless a user with at least `minimum` role is signed in. */
export async function requireUser(minimum: UserRole = "EMPLOYEE") {
  const user = await getCurrentUser();
  if (!user) throw new ApiError(401, "Not authenticated");
  if (!hasRole(user, minimum)) throw new ApiError(403, "Insufficient permissions");
  return user;
}

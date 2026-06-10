import { handler } from "@/lib/api";
import { requireUser } from "@/lib/auth";

/** GET /api/me – the signed-in user with company context. */
export const GET = handler(async () => {
  const user = await requireUser();
  return {
    id: user.id,
    name: user.name,
    email: user.email,
    role: user.role,
    locale: user.locale,
    company: user.company,
    employeeId: user.employee?.id ?? null,
  };
});

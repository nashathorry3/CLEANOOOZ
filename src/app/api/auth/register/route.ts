import { NextRequest, NextResponse } from "next/server";
import { addDays } from "date-fns";
import { handler } from "@/lib/api";
import { prisma } from "@/lib/prisma";
import { createAdminClient } from "@/lib/supabase/admin";
import { registerSchema } from "@/lib/validations";
import { TRIAL_DAYS } from "@/lib/plans";
import { audit } from "@/lib/audit";

/**
 * Registers a new company (tenant) with its first admin user.
 * Creates: Supabase auth user → Company → User (ADMIN) → trial Subscription.
 */
export const POST = handler(async (req: NextRequest) => {
  const body = registerSchema.parse(await req.json());

  const existing = await prisma.user.findUnique({ where: { email: body.email } });
  if (existing) {
    return NextResponse.json(
      { error: "An account with this email already exists" },
      { status: 409 }
    );
  }

  const admin = createAdminClient();
  const { data: created, error } = await admin.auth.admin.createUser({
    email: body.email,
    password: body.password,
    email_confirm: true,
    user_metadata: { name: body.name },
  });
  if (error || !created.user) {
    return NextResponse.json(
      { error: error?.message ?? "Could not create account" },
      { status: 400 }
    );
  }

  try {
    const company = await prisma.company.create({
      data: {
        name: body.companyName,
        email: body.email,
        users: {
          create: {
            authId: created.user.id,
            email: body.email,
            name: body.name,
            role: "ADMIN",
          },
        },
        subscription: {
          create: {
            plan: "TRIAL",
            status: "TRIALING",
            trialEndsAt: addDays(new Date(), TRIAL_DAYS),
          },
        },
      },
      include: { users: true },
    });

    await audit({
      companyId: company.id,
      userId: company.users[0].id,
      action: "company.created",
      entity: "Company",
      entityId: company.id,
      metadata: { name: company.name },
    });

    return { ok: true };
  } catch (e) {
    // Roll back the orphaned auth user so the email can be reused.
    await admin.auth.admin.deleteUser(created.user.id).catch(() => {});
    throw e;
  }
});

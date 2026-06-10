import "server-only";
import type { Prisma } from "@prisma/client";
import { prisma } from "@/lib/prisma";

/**
 * Writes an audit log entry. Fire-and-forget safe: failures are logged,
 * never thrown, so business operations are not blocked by audit issues.
 */
export async function audit(params: {
  companyId: string;
  userId?: string | null;
  action: string; // e.g. "client.created"
  entity: string; // e.g. "Client"
  entityId?: string | null;
  metadata?: Prisma.InputJsonValue;
}) {
  try {
    await prisma.auditLog.create({
      data: {
        companyId: params.companyId,
        userId: params.userId ?? undefined,
        action: params.action,
        entity: params.entity,
        entityId: params.entityId ?? undefined,
        metadata: params.metadata,
      },
    });
  } catch (error) {
    console.error("[audit] failed to write log", error);
  }
}

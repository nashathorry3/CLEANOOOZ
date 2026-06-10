import { startOfDay, endOfDay, startOfMonth, endOfMonth } from "date-fns";
import { handler } from "@/lib/api";
import { requireUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export const GET = handler(async () => {
  const user = await requireUser();
  const companyId = user.companyId;
  const now = new Date();

  const [
    totalClients,
    activeJobs,
    workingToday,
    paidThisMonth,
    upcomingJobs,
    recentActivity,
  ] = await Promise.all([
    prisma.client.count({ where: { companyId, isActive: true } }),
    prisma.job.count({
      where: { companyId, status: { in: ["SCHEDULED", "IN_PROGRESS"] } },
    }),
    prisma.attendance.findMany({
      where: {
        companyId,
        checkIn: { gte: startOfDay(now), lte: endOfDay(now) },
      },
      distinct: ["employeeId"],
      select: { employeeId: true },
    }),
    prisma.invoice.aggregate({
      where: {
        companyId,
        status: "PAID",
        paidAt: { gte: startOfMonth(now), lte: endOfMonth(now) },
      },
      _sum: { grossTotal: true },
    }),
    prisma.job.findMany({
      where: { companyId, status: "SCHEDULED", scheduledAt: { gte: now } },
      orderBy: { scheduledAt: "asc" },
      take: 6,
      include: {
        client: { select: { companyName: true } },
        assignments: {
          include: {
            employee: { select: { firstName: true, lastName: true } },
          },
        },
      },
    }),
    prisma.auditLog.findMany({
      where: { companyId },
      orderBy: { createdAt: "desc" },
      take: 10,
      include: { user: { select: { name: true } } },
    }),
  ]);

  return {
    totalClients,
    activeJobs,
    employeesWorkingToday: workingToday.length,
    monthlyRevenue: paidThisMonth._sum.grossTotal ?? 0,
    upcomingJobs,
    recentActivity,
  };
});

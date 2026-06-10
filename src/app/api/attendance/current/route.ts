import { handler } from "@/lib/api";
import { requireUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

/** GET /api/attendance/current – the signed-in employee's open record. */
export const GET = handler(async () => {
  const user = await requireUser();
  if (!user.employee) return { attendance: null, hasEmployeeProfile: false };

  const attendance = await prisma.attendance.findFirst({
    where: { employeeId: user.employee.id, checkOut: null },
    orderBy: { checkIn: "desc" },
    include: { job: { select: { id: true, title: true } } },
  });

  return { attendance, hasEmployeeProfile: true };
});

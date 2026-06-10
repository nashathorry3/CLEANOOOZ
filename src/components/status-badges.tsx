"use client";

import { useTranslations } from "next-intl";
import type { EmployeeStatus, InvoiceStatus, JobStatus } from "@prisma/client";
import { Badge } from "@/components/ui/badge";

const JOB_VARIANTS: Record<JobStatus, "info" | "warning" | "success" | "secondary"> = {
  SCHEDULED: "info",
  IN_PROGRESS: "warning",
  COMPLETED: "success",
  CANCELLED: "secondary",
};

const JOB_KEYS: Record<JobStatus, string> = {
  SCHEDULED: "statusScheduled",
  IN_PROGRESS: "statusInProgress",
  COMPLETED: "statusCompleted",
  CANCELLED: "statusCancelled",
};

export function JobStatusBadge({ status }: { status: JobStatus }) {
  const t = useTranslations("jobs");
  return <Badge variant={JOB_VARIANTS[status]}>{t(JOB_KEYS[status])}</Badge>;
}

const INVOICE_VARIANTS: Record<
  InvoiceStatus,
  "secondary" | "info" | "success" | "destructive"
> = {
  DRAFT: "secondary",
  SENT: "info",
  PAID: "success",
  OVERDUE: "destructive",
};

const INVOICE_KEYS: Record<InvoiceStatus, string> = {
  DRAFT: "statusDraft",
  SENT: "statusSent",
  PAID: "statusPaid",
  OVERDUE: "statusOverdue",
};

export function InvoiceStatusBadge({ status }: { status: InvoiceStatus }) {
  const t = useTranslations("invoices");
  return <Badge variant={INVOICE_VARIANTS[status]}>{t(INVOICE_KEYS[status])}</Badge>;
}

const EMPLOYEE_VARIANTS: Record<EmployeeStatus, "success" | "secondary" | "warning"> = {
  ACTIVE: "success",
  INACTIVE: "secondary",
  ON_LEAVE: "warning",
};

const EMPLOYEE_KEYS: Record<EmployeeStatus, string> = {
  ACTIVE: "statusActive",
  INACTIVE: "statusInactive",
  ON_LEAVE: "statusOnLeave",
};

export function EmployeeStatusBadge({ status }: { status: EmployeeStatus }) {
  const t = useTranslations("employees");
  return <Badge variant={EMPLOYEE_VARIANTS[status]}>{t(EMPLOYEE_KEYS[status])}</Badge>;
}

"use client";

import Link from "next/link";
import { useQuery } from "@tanstack/react-query";
import { useLocale, useTranslations } from "next-intl";
import { ClipboardList, Euro, Users, UserCheck } from "lucide-react";
import { api } from "@/lib/fetcher";
import { formatCurrency, formatDateTime } from "@/lib/utils";
import { PageHeader } from "@/components/layout/page-header";
import { JobStatusBadge } from "@/components/status-badges";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import type { JobStatus } from "@prisma/client";

type DashboardData = {
  totalClients: number;
  activeJobs: number;
  employeesWorkingToday: number;
  monthlyRevenue: string | number;
  upcomingJobs: {
    id: string;
    title: string;
    scheduledAt: string;
    status: JobStatus;
    client: { companyName: string };
    assignments: { employee: { firstName: string; lastName: string } }[];
  }[];
  recentActivity: {
    id: string;
    action: string;
    entity: string;
    createdAt: string;
    user: { name: string } | null;
    metadata: Record<string, unknown> | null;
  }[];
};

export default function DashboardPage() {
  const t = useTranslations("dashboard");
  const locale = useLocale();
  const { data, isLoading } = useQuery({
    queryKey: ["dashboard"],
    queryFn: () => api<DashboardData>("/api/dashboard"),
  });

  const stats = [
    { label: t("totalClients"), value: data?.totalClients, icon: Users },
    { label: t("activeJobs"), value: data?.activeJobs, icon: ClipboardList },
    { label: t("workingToday"), value: data?.employeesWorkingToday, icon: UserCheck },
    {
      label: t("monthlyRevenue"),
      value:
        data !== undefined
          ? formatCurrency(Number(data.monthlyRevenue), locale)
          : undefined,
      icon: Euro,
    },
  ];

  return (
    <div>
      <PageHeader title={t("title")} />

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {stats.map((stat) => (
          <Card key={stat.label}>
            <CardHeader className="flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium text-muted-foreground">
                {stat.label}
              </CardTitle>
              <stat.icon className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              {isLoading ? (
                <Skeleton className="h-8 w-20" />
              ) : (
                <div className="text-2xl font-bold">{stat.value ?? 0}</div>
              )}
            </CardContent>
          </Card>
        ))}
      </div>

      <div className="mt-6 grid gap-6 lg:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle>{t("upcomingJobs")}</CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            {isLoading && <Skeleton className="h-24 w-full" />}
            {!isLoading && !data?.upcomingJobs.length && (
              <p className="text-sm text-muted-foreground">{t("noUpcoming")}</p>
            )}
            {data?.upcomingJobs.map((job) => (
              <Link
                key={job.id}
                href={`/jobs/${job.id}`}
                className="flex items-center justify-between gap-3 rounded-lg border p-3 transition-colors hover:bg-accent"
              >
                <div className="min-w-0">
                  <p className="truncate font-medium">{job.title}</p>
                  <p className="truncate text-sm text-muted-foreground">
                    {job.client.companyName} · {formatDateTime(job.scheduledAt, locale)}
                  </p>
                </div>
                <JobStatusBadge status={job.status} />
              </Link>
            ))}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>{t("recentActivity")}</CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            {isLoading && <Skeleton className="h-24 w-full" />}
            {data?.recentActivity.map((entry) => (
              <div key={entry.id} className="flex items-start gap-3 text-sm">
                <div className="mt-1.5 h-2 w-2 shrink-0 rounded-full bg-primary" />
                <div className="min-w-0">
                  <p className="font-medium">
                    {entry.action}
                    {entry.metadata &&
                    typeof entry.metadata === "object" &&
                    ("title" in entry.metadata ||
                      "name" in entry.metadata ||
                      "companyName" in entry.metadata ||
                      "number" in entry.metadata)
                      ? ` – ${String(
                          (entry.metadata as Record<string, unknown>).title ??
                            (entry.metadata as Record<string, unknown>).name ??
                            (entry.metadata as Record<string, unknown>).companyName ??
                            (entry.metadata as Record<string, unknown>).number
                        )}`
                      : ""}
                  </p>
                  <p className="text-muted-foreground">
                    {entry.user?.name ?? "System"} ·{" "}
                    {formatDateTime(entry.createdAt, locale)}
                  </p>
                </div>
              </div>
            ))}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}

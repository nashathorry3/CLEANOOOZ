"use client";

import { useQuery } from "@tanstack/react-query";
import { useLocale, useTranslations } from "next-intl";
import { api } from "@/lib/fetcher";
import { formatDateTime } from "@/lib/utils";
import { PageHeader } from "@/components/layout/page-header";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";

type AuditEntry = {
  id: string;
  action: string;
  entity: string;
  entityId: string | null;
  metadata: Record<string, unknown> | null;
  createdAt: string;
  user: { name: string } | null;
};

function metadataSummary(metadata: AuditEntry["metadata"]) {
  if (!metadata || typeof metadata !== "object") return null;
  const value =
    metadata.title ?? metadata.name ?? metadata.companyName ?? metadata.number;
  return value ? String(value) : null;
}

export default function ActivityPage() {
  const t = useTranslations();
  const locale = useLocale();
  const { data: entries, isLoading } = useQuery({
    queryKey: ["activity"],
    queryFn: () => api<AuditEntry[]>("/api/activity"),
  });

  return (
    <div>
      <PageHeader title={t("activity.title")} />
      <Card>
        <CardContent className="p-6">
          {isLoading ? (
            <div className="space-y-3">
              <Skeleton className="h-12 w-full" />
              <Skeleton className="h-12 w-full" />
              <Skeleton className="h-12 w-full" />
            </div>
          ) : !entries?.length ? (
            <p className="text-center text-sm text-muted-foreground">
              {t("activity.empty")}
            </p>
          ) : (
            <ol className="relative space-y-6 border-l pl-6">
              {entries.map((entry) => {
                const summary = metadataSummary(entry.metadata);
                return (
                  <li key={entry.id} className="relative">
                    <span className="absolute -left-[1.85rem] top-1.5 h-3 w-3 rounded-full border-2 border-background bg-primary" />
                    <div className="flex flex-wrap items-center gap-2">
                      <code className="text-sm font-medium">{entry.action}</code>
                      <Badge variant="outline">{entry.entity}</Badge>
                      {summary && (
                        <span className="text-sm text-muted-foreground">{summary}</span>
                      )}
                    </div>
                    <p className="mt-0.5 text-xs text-muted-foreground">
                      {entry.user?.name ?? "System"} ·{" "}
                      {formatDateTime(entry.createdAt, locale)}
                    </p>
                  </li>
                );
              })}
            </ol>
          )}
        </CardContent>
      </Card>
    </div>
  );
}

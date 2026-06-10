"use client";

import { useState } from "react";
import Link from "next/link";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useLocale, useTranslations } from "next-intl";
import { MoreHorizontal, Plus } from "lucide-react";
import { toast } from "sonner";
import type { JobStatus } from "@prisma/client";
import { api } from "@/lib/fetcher";
import { formatDateTime } from "@/lib/utils";
import { PageHeader } from "@/components/layout/page-header";
import { JobStatusBadge } from "@/components/status-badges";
import { JobFormDialog, type JobForEdit } from "@/components/jobs/job-form-dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import { Card } from "@/components/ui/card";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";

type Job = Omit<JobForEdit, "assignments" | "client"> & {
  status: JobStatus;
  client: { id: string; companyName: string };
  assignments: {
    employee: { id: string; firstName: string; lastName: string };
  }[];
};

export default function JobsPage() {
  const t = useTranslations();
  const locale = useLocale();
  const queryClient = useQueryClient();
  const [search, setSearch] = useState("");
  const [status, setStatus] = useState("all");
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editing, setEditing] = useState<Job | null>(null);

  const { data: jobs, isLoading } = useQuery({
    queryKey: ["jobs", search, status],
    queryFn: () =>
      api<Job[]>(`/api/jobs?search=${encodeURIComponent(search)}&status=${status}`),
  });

  const deleteMutation = useMutation({
    mutationFn: (id: string) => api(`/api/jobs/${id}`, { method: "DELETE" }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["jobs"] });
      toast.success(t("common.deleted"));
    },
    onError: (e) => toast.error(e.message),
  });

  const statusMutation = useMutation({
    mutationFn: ({ id, status }: { id: string; status: JobStatus }) =>
      api(`/api/jobs/${id}`, { method: "PATCH", json: { status } }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["jobs"] });
      queryClient.invalidateQueries({ queryKey: ["dashboard"] });
      toast.success(t("common.saved"));
    },
    onError: (e) => toast.error(e.message),
  });

  return (
    <div>
      <PageHeader title={t("jobs.title")}>
        <Button
          onClick={() => {
            setEditing(null);
            setDialogOpen(true);
          }}
        >
          <Plus />
          {t("jobs.add")}
        </Button>
      </PageHeader>

      <div className="mb-4 flex flex-col gap-2 sm:flex-row">
        <Input
          placeholder={t("jobs.searchPlaceholder")}
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          className="sm:max-w-xs"
        />
        <Select value={status} onValueChange={setStatus}>
          <SelectTrigger className="sm:w-44">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">{t("common.all")}</SelectItem>
            <SelectItem value="SCHEDULED">{t("jobs.statusScheduled")}</SelectItem>
            <SelectItem value="IN_PROGRESS">{t("jobs.statusInProgress")}</SelectItem>
            <SelectItem value="COMPLETED">{t("jobs.statusCompleted")}</SelectItem>
            <SelectItem value="CANCELLED">{t("jobs.statusCancelled")}</SelectItem>
          </SelectContent>
        </Select>
      </div>

      <Card>
        {isLoading ? (
          <div className="space-y-2 p-4">
            <Skeleton className="h-10 w-full" />
            <Skeleton className="h-10 w-full" />
          </div>
        ) : !jobs?.length ? (
          <p className="p-8 text-center text-sm text-muted-foreground">
            {t("jobs.empty")}
          </p>
        ) : (
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead className="pl-4">{t("jobs.jobTitle")}</TableHead>
                <TableHead className="hidden md:table-cell">
                  {t("jobs.client")}
                </TableHead>
                <TableHead>{t("jobs.scheduledAt")}</TableHead>
                <TableHead className="hidden lg:table-cell">
                  {t("jobs.assignees")}
                </TableHead>
                <TableHead>{t("common.status")}</TableHead>
                <TableHead className="w-10" />
              </TableRow>
            </TableHeader>
            <TableBody>
              {jobs.map((job) => (
                <TableRow key={job.id}>
                  <TableCell className="pl-4 font-medium">
                    <Link href={`/jobs/${job.id}`} className="hover:underline">
                      {job.title}
                    </Link>
                  </TableCell>
                  <TableCell className="hidden md:table-cell">
                    {job.client.companyName}
                  </TableCell>
                  <TableCell className="whitespace-nowrap">
                    {formatDateTime(job.scheduledAt, locale)}
                  </TableCell>
                  <TableCell className="hidden lg:table-cell">
                    {job.assignments.length
                      ? job.assignments
                          .map((a) => `${a.employee.firstName} ${a.employee.lastName[0]}.`)
                          .join(", ")
                      : "–"}
                  </TableCell>
                  <TableCell>
                    <JobStatusBadge status={job.status} />
                  </TableCell>
                  <TableCell>
                    <DropdownMenu>
                      <DropdownMenuTrigger asChild>
                        <Button variant="ghost" size="icon">
                          <MoreHorizontal className="h-4 w-4" />
                        </Button>
                      </DropdownMenuTrigger>
                      <DropdownMenuContent align="end">
                        <DropdownMenuItem asChild>
                          <Link href={`/jobs/${job.id}`}>{t("jobs.details")}</Link>
                        </DropdownMenuItem>
                        <DropdownMenuItem
                          onClick={() => {
                            setEditing(job);
                            setDialogOpen(true);
                          }}
                        >
                          {t("common.edit")}
                        </DropdownMenuItem>
                        <DropdownMenuSeparator />
                        {job.status === "SCHEDULED" && (
                          <DropdownMenuItem
                            onClick={() =>
                              statusMutation.mutate({ id: job.id, status: "IN_PROGRESS" })
                            }
                          >
                            {t("jobs.markInProgress")}
                          </DropdownMenuItem>
                        )}
                        {(job.status === "SCHEDULED" || job.status === "IN_PROGRESS") && (
                          <>
                            <DropdownMenuItem
                              onClick={() =>
                                statusMutation.mutate({ id: job.id, status: "COMPLETED" })
                              }
                            >
                              {t("jobs.markCompleted")}
                            </DropdownMenuItem>
                            <DropdownMenuItem
                              onClick={() =>
                                statusMutation.mutate({ id: job.id, status: "CANCELLED" })
                              }
                            >
                              {t("jobs.markCancelled")}
                            </DropdownMenuItem>
                          </>
                        )}
                        <DropdownMenuSeparator />
                        <DropdownMenuItem
                          className="text-destructive"
                          onClick={() => {
                            if (confirm(t("common.confirmDelete"))) {
                              deleteMutation.mutate(job.id);
                            }
                          }}
                        >
                          {t("common.delete")}
                        </DropdownMenuItem>
                      </DropdownMenuContent>
                    </DropdownMenu>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        )}
      </Card>

      <JobFormDialog open={dialogOpen} onOpenChange={setDialogOpen} job={editing} />
    </div>
  );
}

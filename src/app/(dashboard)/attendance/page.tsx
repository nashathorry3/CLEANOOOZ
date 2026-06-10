"use client";

import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useLocale, useTranslations } from "next-intl";
import { Clock, LogIn, LogOut, MapPin } from "lucide-react";
import { toast } from "sonner";
import { api } from "@/lib/fetcher";
import { formatDateTime, formatMinutes, formatTime } from "@/lib/utils";
import { PageHeader } from "@/components/layout/page-header";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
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

type CurrentAttendance = {
  attendance: {
    id: string;
    checkIn: string;
    job: { id: string; title: string } | null;
  } | null;
  hasEmployeeProfile: boolean;
};

type AttendanceRecord = {
  id: string;
  checkIn: string;
  checkOut: string | null;
  workedMinutes: number | null;
  checkInLat: string | null;
  checkInLng: string | null;
  employee: { id: string; firstName: string; lastName: string };
  job: { id: string; title: string } | null;
};

type JobOption = { id: string; title: string; client: { companyName: string } };

function getPosition(): Promise<{ lat: number; lng: number } | null> {
  return new Promise((resolve) => {
    if (!("geolocation" in navigator)) return resolve(null);
    navigator.geolocation.getCurrentPosition(
      (pos) => resolve({ lat: pos.coords.latitude, lng: pos.coords.longitude }),
      () => resolve(null),
      { timeout: 5000 }
    );
  });
}

export default function AttendancePage() {
  const t = useTranslations();
  const locale = useLocale();
  const queryClient = useQueryClient();
  const [selectedJob, setSelectedJob] = useState<string>("none");

  const { data: current, isLoading: currentLoading } = useQuery({
    queryKey: ["attendance", "current"],
    queryFn: () => api<CurrentAttendance>("/api/attendance/current"),
  });

  const { data: history, isLoading: historyLoading } = useQuery({
    queryKey: ["attendance", "history"],
    queryFn: () => api<AttendanceRecord[]>("/api/attendance"),
  });

  const { data: jobs } = useQuery({
    queryKey: ["jobs", "", "all"],
    queryFn: () => api<JobOption[]>("/api/jobs?status=all"),
  });

  const checkInMutation = useMutation({
    mutationFn: async () => {
      const pos = await getPosition();
      return api("/api/attendance", {
        method: "POST",
        json: {
          jobId: selectedJob === "none" ? null : selectedJob,
          lat: pos?.lat ?? null,
          lng: pos?.lng ?? null,
        },
      });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["attendance"] });
      toast.success(t("attendance.checkedInSuccess"));
    },
    onError: (e) => toast.error(e.message),
  });

  const checkOutMutation = useMutation({
    mutationFn: async () => {
      const pos = await getPosition();
      return api("/api/attendance", {
        method: "PATCH",
        json: { lat: pos?.lat ?? null, lng: pos?.lng ?? null },
      });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["attendance"] });
      toast.success(t("attendance.checkedOutSuccess"));
    },
    onError: (e) => toast.error(e.message),
  });

  const open = current?.attendance;

  return (
    <div>
      <PageHeader title={t("attendance.title")} />

      {current?.hasEmployeeProfile !== false && (
        <Card className="mb-6">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Clock className="h-5 w-5" />
              {t("common.today")}
            </CardTitle>
          </CardHeader>
          <CardContent>
            {currentLoading ? (
              <Skeleton className="h-12 w-full" />
            ) : open ? (
              <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
                <div>
                  <p className="font-medium">
                    {t("attendance.checkedInAt", {
                      time: formatTime(open.checkIn, locale),
                    })}
                  </p>
                  {open.job && (
                    <p className="text-sm text-muted-foreground">
                      {t("attendance.job")}: {open.job.title}
                    </p>
                  )}
                </div>
                <Button
                  onClick={() => checkOutMutation.mutate()}
                  disabled={checkOutMutation.isPending}
                  variant="destructive"
                >
                  <LogOut />
                  {t("attendance.checkOut")}
                </Button>
              </div>
            ) : (
              <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
                <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
                  <p className="text-sm text-muted-foreground">
                    {t("attendance.notCheckedIn")}
                  </p>
                  <Select value={selectedJob} onValueChange={setSelectedJob}>
                    <SelectTrigger className="sm:w-64">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="none">{t("attendance.noJob")}</SelectItem>
                      {jobs
                        ?.filter((j) => j != null)
                        .map((job) => (
                          <SelectItem key={job.id} value={job.id}>
                            {job.title} – {job.client.companyName}
                          </SelectItem>
                        ))}
                    </SelectContent>
                  </Select>
                </div>
                <Button
                  onClick={() => checkInMutation.mutate()}
                  disabled={checkInMutation.isPending}
                >
                  <LogIn />
                  {t("attendance.checkIn")}
                </Button>
              </div>
            )}
          </CardContent>
        </Card>
      )}

      <Card>
        <CardHeader>
          <CardTitle>{t("attendance.history")}</CardTitle>
        </CardHeader>
        <CardContent className="p-0">
          {historyLoading ? (
            <div className="space-y-2 p-4">
              <Skeleton className="h-10 w-full" />
              <Skeleton className="h-10 w-full" />
            </div>
          ) : !history?.length ? (
            <p className="p-8 text-center text-sm text-muted-foreground">
              {t("common.noResults")}
            </p>
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead className="pl-4">{t("attendance.employee")}</TableHead>
                  <TableHead>{t("attendance.checkIn")}</TableHead>
                  <TableHead className="hidden md:table-cell">
                    {t("attendance.checkOut")}
                  </TableHead>
                  <TableHead>{t("attendance.workedHours")}</TableHead>
                  <TableHead className="hidden lg:table-cell">
                    {t("attendance.job")}
                  </TableHead>
                  <TableHead className="hidden lg:table-cell">GPS</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {history.map((record) => (
                  <TableRow key={record.id}>
                    <TableCell className="pl-4 font-medium">
                      {record.employee.firstName} {record.employee.lastName}
                    </TableCell>
                    <TableCell className="whitespace-nowrap">
                      {formatDateTime(record.checkIn, locale)}
                    </TableCell>
                    <TableCell className="hidden whitespace-nowrap md:table-cell">
                      {record.checkOut ? formatDateTime(record.checkOut, locale) : "–"}
                    </TableCell>
                    <TableCell>
                      {record.workedMinutes != null ? (
                        formatMinutes(record.workedMinutes)
                      ) : (
                        <Badge variant="warning">{t("attendance.open")}</Badge>
                      )}
                    </TableCell>
                    <TableCell className="hidden lg:table-cell">
                      {record.job?.title ?? "–"}
                    </TableCell>
                    <TableCell className="hidden lg:table-cell">
                      {record.checkInLat != null ? (
                        <span
                          className="inline-flex items-center gap-1 text-muted-foreground"
                          title={`${record.checkInLat}, ${record.checkInLng}`}
                        >
                          <MapPin className="h-3.5 w-3.5" />
                        </span>
                      ) : (
                        "–"
                      )}
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          )}
        </CardContent>
      </Card>
    </div>
  );
}

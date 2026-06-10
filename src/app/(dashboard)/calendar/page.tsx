"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useLocale, useTranslations } from "next-intl";
import {
  addDays,
  addMonths,
  addWeeks,
  eachDayOfInterval,
  endOfMonth,
  endOfWeek,
  format,
  isSameDay,
  isSameMonth,
  isToday,
  startOfMonth,
  startOfWeek,
} from "date-fns";
import { de, enUS } from "date-fns/locale";
import { ChevronLeft, ChevronRight, Plus } from "lucide-react";
import { toast } from "sonner";
import type { JobStatus } from "@prisma/client";
import { api } from "@/lib/fetcher";
import { cn, formatTime } from "@/lib/utils";
import { PageHeader } from "@/components/layout/page-header";
import { JobFormDialog } from "@/components/jobs/job-form-dialog";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";

type CalendarJob = {
  id: string;
  title: string;
  status: JobStatus;
  scheduledAt: string;
  client: { companyName: string };
};

const STATUS_COLORS: Record<JobStatus, string> = {
  SCHEDULED: "border-sky-400 bg-sky-50 text-sky-900 dark:bg-sky-950 dark:text-sky-200",
  IN_PROGRESS:
    "border-amber-400 bg-amber-50 text-amber-900 dark:bg-amber-950 dark:text-amber-200",
  COMPLETED:
    "border-emerald-400 bg-emerald-50 text-emerald-900 dark:bg-emerald-950 dark:text-emerald-200",
  CANCELLED:
    "border-zinc-300 bg-zinc-50 text-zinc-500 line-through dark:bg-zinc-900 dark:text-zinc-500",
};

export default function CalendarPage() {
  const t = useTranslations();
  const locale = useLocale();
  const dfLocale = locale === "de" ? de : enUS;
  const queryClient = useQueryClient();

  const [view, setView] = useState<"week" | "month">("week");
  const [anchor, setAnchor] = useState(() => new Date());
  const [createOpen, setCreateOpen] = useState(false);
  const [createDate, setCreateDate] = useState<Date | undefined>();
  const [dragOverDay, setDragOverDay] = useState<string | null>(null);

  const range = useMemo(() => {
    if (view === "week") {
      const start = startOfWeek(anchor, { weekStartsOn: 1 });
      return { start, end: endOfWeek(anchor, { weekStartsOn: 1 }) };
    }
    return {
      start: startOfWeek(startOfMonth(anchor), { weekStartsOn: 1 }),
      end: endOfWeek(endOfMonth(anchor), { weekStartsOn: 1 }),
    };
  }, [view, anchor]);

  const days = useMemo(
    () => eachDayOfInterval({ start: range.start, end: range.end }),
    [range]
  );

  const { data: jobs } = useQuery({
    queryKey: ["jobs", "calendar", range.start.toISOString(), range.end.toISOString()],
    queryFn: () =>
      api<CalendarJob[]>(
        `/api/jobs?from=${range.start.toISOString()}&to=${range.end.toISOString()}`
      ),
  });

  const rescheduleMutation = useMutation({
    mutationFn: ({ id, scheduledAt }: { id: string; scheduledAt: string }) =>
      api(`/api/jobs/${id}`, { method: "PATCH", json: { scheduledAt } }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["jobs"] });
      toast.success(t("common.saved"));
    },
    onError: (e) => toast.error(e.message),
  });

  function navigate(direction: -1 | 1) {
    setAnchor((d) =>
      view === "week" ? addWeeks(d, direction) : addMonths(d, direction)
    );
  }

  function jobsForDay(day: Date) {
    return (jobs ?? [])
      .filter((job) => isSameDay(new Date(job.scheduledAt), day))
      .sort(
        (a, b) =>
          new Date(a.scheduledAt).getTime() - new Date(b.scheduledAt).getTime()
      );
  }

  function onDrop(e: React.DragEvent, day: Date) {
    e.preventDefault();
    setDragOverDay(null);
    const jobId = e.dataTransfer.getData("text/job-id");
    const job = jobs?.find((j) => j.id === jobId);
    if (!job) return;
    const old = new Date(job.scheduledAt);
    if (isSameDay(old, day)) return;
    const next = new Date(day);
    next.setHours(old.getHours(), old.getMinutes(), 0, 0);
    rescheduleMutation.mutate({ id: jobId, scheduledAt: next.toISOString() });
  }

  function dayCell(day: Date, compact: boolean) {
    const key = day.toISOString();
    const dayJobs = jobsForDay(day);
    return (
      <div
        key={key}
        onDragOver={(e) => {
          e.preventDefault();
          setDragOverDay(key);
        }}
        onDragLeave={() => setDragOverDay((d) => (d === key ? null : d))}
        onDrop={(e) => onDrop(e, day)}
        className={cn(
          "flex min-h-28 flex-col rounded-md border bg-card p-1.5 transition-colors",
          compact && "min-h-24",
          !compact && "min-h-40",
          view === "month" && !isSameMonth(day, anchor) && "opacity-50",
          dragOverDay === key && "border-primary bg-primary/5"
        )}
      >
        <div className="mb-1 flex items-center justify-between">
          <span
            className={cn(
              "text-xs font-medium",
              isToday(day) &&
                "flex h-5 w-5 items-center justify-center rounded-full bg-primary text-primary-foreground"
            )}
          >
            {format(day, "d")}
          </span>
          <button
            type="button"
            className="text-muted-foreground opacity-0 transition-opacity hover:text-foreground [div:hover>div>&]:opacity-100"
            onClick={() => {
              const date = new Date(day);
              date.setHours(9, 0, 0, 0);
              setCreateDate(date);
              setCreateOpen(true);
            }}
            aria-label={t("jobs.add")}
          >
            <Plus className="h-3.5 w-3.5" />
          </button>
        </div>
        <div className="flex flex-1 flex-col gap-1 overflow-y-auto">
          {dayJobs.map((job) => (
            <Link
              key={job.id}
              href={`/jobs/${job.id}`}
              draggable
              onDragStart={(e) => {
                e.dataTransfer.setData("text/job-id", job.id);
                e.dataTransfer.effectAllowed = "move";
              }}
              className={cn(
                "cursor-grab rounded border-l-2 px-1.5 py-1 text-xs leading-tight active:cursor-grabbing",
                STATUS_COLORS[job.status]
              )}
            >
              <span className="font-medium">{formatTime(job.scheduledAt, locale)}</span>{" "}
              {job.title}
              {!compact && (
                <p className="truncate text-[10px] opacity-75">
                  {job.client.companyName}
                </p>
              )}
            </Link>
          ))}
        </div>
      </div>
    );
  }

  const weekdayLabels = days
    .slice(0, 7)
    .map((d) => format(d, "EEE", { locale: dfLocale }));

  return (
    <div>
      <PageHeader title={t("calendar.title")} description={t("calendar.dragHint")}>
        <Tabs value={view} onValueChange={(v) => setView(v as "week" | "month")}>
          <TabsList>
            <TabsTrigger value="week">{t("calendar.week")}</TabsTrigger>
            <TabsTrigger value="month">{t("calendar.month")}</TabsTrigger>
          </TabsList>
        </Tabs>
      </PageHeader>

      <div className="mb-4 flex items-center gap-2">
        <Button variant="outline" size="icon" onClick={() => navigate(-1)}>
          <ChevronLeft />
        </Button>
        <Button variant="outline" size="icon" onClick={() => navigate(1)}>
          <ChevronRight />
        </Button>
        <Button variant="outline" onClick={() => setAnchor(new Date())}>
          {t("calendar.today")}
        </Button>
        <h2 className="ml-2 text-lg font-semibold capitalize">
          {view === "week"
            ? `${format(range.start, "d. MMM", { locale: dfLocale })} – ${format(
                addDays(range.start, 6),
                "d. MMM yyyy",
                { locale: dfLocale }
              )}`
            : format(anchor, "MMMM yyyy", { locale: dfLocale })}
        </h2>
      </div>

      <Card className="overflow-x-auto p-3">
        <div className="min-w-[700px]">
          <div className="mb-1 grid grid-cols-7 gap-1.5">
            {weekdayLabels.map((label) => (
              <div
                key={label}
                className="px-1 text-center text-xs font-medium uppercase text-muted-foreground"
              >
                {label}
              </div>
            ))}
          </div>
          <div className="grid grid-cols-7 gap-1.5">
            {days.map((day) => dayCell(day, view === "month"))}
          </div>
        </div>
      </Card>

      <JobFormDialog
        open={createOpen}
        onOpenChange={setCreateOpen}
        defaultDate={createDate}
      />
    </div>
  );
}

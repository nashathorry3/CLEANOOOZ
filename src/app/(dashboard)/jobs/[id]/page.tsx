"use client";

import { use, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useLocale, useTranslations } from "next-intl";
import { ArrowLeft, Camera, Download, FileText, Pencil } from "lucide-react";
import { toast } from "sonner";
import type { JobStatus, PhotoType } from "@prisma/client";
import { api } from "@/lib/fetcher";
import { formatCurrency, formatDateTime } from "@/lib/utils";
import { PageHeader } from "@/components/layout/page-header";
import { JobStatusBadge } from "@/components/status-badges";
import { JobFormDialog, type JobForEdit } from "@/components/jobs/job-form-dialog";
import { SignaturePad } from "@/components/reports/signature-pad";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Skeleton } from "@/components/ui/skeleton";
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";

type JobDetail = Omit<JobForEdit, "assignments" | "client"> & {
  status: JobStatus;
  client: {
    id: string;
    companyName: string;
    contactPerson: string | null;
    address: string | null;
    city: string | null;
    zip: string | null;
  };
  assignments: {
    employee: { id: string; firstName: string; lastName: string };
  }[];
  report: {
    id: string;
    employeeNotes: string | null;
    signedBy: string | null;
    signaturePath: string | null;
  } | null;
};

type PhotoWithUrl = {
  id: string;
  type: PhotoType;
  url: string | null;
  caption: string | null;
};

function PhotoSection({
  jobId,
  type,
  title,
  photos,
}: {
  jobId: string;
  type: PhotoType;
  title: string;
  photos: PhotoWithUrl[];
}) {
  const t = useTranslations("reports");
  const queryClient = useQueryClient();
  const inputRef = useRef<HTMLInputElement>(null);

  const uploadMutation = useMutation({
    mutationFn: async (file: File) => {
      const form = new FormData();
      form.append("file", file);
      form.append("type", type);
      const res = await fetch(`/api/jobs/${jobId}/photos`, {
        method: "POST",
        body: form,
      });
      if (!res.ok) {
        const body = await res.json().catch(() => null);
        throw new Error(body?.error ?? "Upload failed");
      }
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["job-photos", jobId] });
    },
    onError: (e) => toast.error(e.message),
  });

  return (
    <div>
      <div className="mb-2 flex items-center justify-between">
        <h3 className="text-sm font-medium">{title}</h3>
        <Button
          type="button"
          variant="outline"
          size="sm"
          disabled={uploadMutation.isPending}
          onClick={() => inputRef.current?.click()}
        >
          <Camera />
          {t("uploadPhoto")}
        </Button>
        <input
          ref={inputRef}
          type="file"
          accept="image/jpeg,image/png,image/webp"
          className="hidden"
          onChange={(e) => {
            const file = e.target.files?.[0];
            if (file) uploadMutation.mutate(file);
            e.target.value = "";
          }}
        />
      </div>
      {photos.length === 0 ? (
        <p className="text-sm text-muted-foreground">{t("noPhotos")}</p>
      ) : (
        <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
          {photos.map((photo) =>
            photo.url ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                key={photo.id}
                src={photo.url}
                alt={photo.caption ?? title}
                className="aspect-[4/3] w-full rounded-md border object-cover"
              />
            ) : null
          )}
        </div>
      )}
    </div>
  );
}

export default function JobDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = use(params);
  const t = useTranslations();
  const locale = useLocale();
  const router = useRouter();
  const queryClient = useQueryClient();
  const [editOpen, setEditOpen] = useState(false);
  const [employeeNotes, setEmployeeNotes] = useState<string | null>(null);
  const [signedBy, setSignedBy] = useState<string | null>(null);
  const [signature, setSignature] = useState<string | null>(null);

  const { data: job, isLoading } = useQuery({
    queryKey: ["job", id],
    queryFn: () => api<JobDetail>(`/api/jobs/${id}`),
  });

  const { data: photos } = useQuery({
    queryKey: ["job-photos", id],
    queryFn: () => api<PhotoWithUrl[]>(`/api/jobs/${id}/photos`),
  });

  const statusMutation = useMutation({
    mutationFn: (status: JobStatus) =>
      api(`/api/jobs/${id}`, { method: "PATCH", json: { status } }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["job", id] });
      queryClient.invalidateQueries({ queryKey: ["jobs"] });
      toast.success(t("common.saved"));
    },
    onError: (e) => toast.error(e.message),
  });

  const reportMutation = useMutation({
    mutationFn: () =>
      api(`/api/jobs/${id}/report`, {
        method: "PUT",
        json: {
          employeeNotes: employeeNotes ?? job?.report?.employeeNotes ?? null,
          signedBy: signedBy ?? job?.report?.signedBy ?? null,
          signatureDataUrl: signature,
        },
      }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["job", id] });
      toast.success(t("reports.reportSaved"));
    },
    onError: (e) => toast.error(e.message),
  });

  const invoiceMutation = useMutation({
    mutationFn: () =>
      api<{ id: string }>("/api/invoices/from-job", {
        method: "POST",
        json: { jobId: id },
      }),
    onSuccess: (invoice) => {
      toast.success(t("common.saved"));
      router.push(`/invoices/${invoice.id}`);
    },
    onError: (e) => toast.error(e.message),
  });

  if (isLoading || !job) {
    return (
      <div className="space-y-4">
        <Skeleton className="h-10 w-64" />
        <Skeleton className="h-48 w-full" />
      </div>
    );
  }

  return (
    <div>
      <div className="mb-4">
        <Button variant="ghost" size="sm" asChild>
          <Link href="/jobs">
            <ArrowLeft />
            {t("common.back")}
          </Link>
        </Button>
      </div>

      <PageHeader title={job.title} description={job.client.companyName}>
        <JobStatusBadge status={job.status} />
        <Button variant="outline" onClick={() => setEditOpen(true)}>
          <Pencil />
          {t("common.edit")}
        </Button>
        {job.status === "SCHEDULED" && (
          <Button onClick={() => statusMutation.mutate("IN_PROGRESS")}>
            {t("jobs.markInProgress")}
          </Button>
        )}
        {job.status === "IN_PROGRESS" && (
          <Button onClick={() => statusMutation.mutate("COMPLETED")}>
            {t("jobs.markCompleted")}
          </Button>
        )}
        {job.status === "COMPLETED" && (
          <Button
            onClick={() => invoiceMutation.mutate()}
            disabled={invoiceMutation.isPending}
          >
            <FileText />
            {t("jobs.createInvoice")}
          </Button>
        )}
      </PageHeader>

      <div className="grid gap-6 lg:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle>{t("jobs.details")}</CardTitle>
          </CardHeader>
          <CardContent className="space-y-3 text-sm">
            <div className="grid grid-cols-2 gap-2">
              <span className="text-muted-foreground">{t("jobs.scheduledAt")}</span>
              <span>{formatDateTime(job.scheduledAt, locale)}</span>
              {job.endAt && (
                <>
                  <span className="text-muted-foreground">{t("jobs.endAt")}</span>
                  <span>{formatDateTime(job.endAt, locale)}</span>
                </>
              )}
              <span className="text-muted-foreground">{t("common.address")}</span>
              <span>{job.address ?? job.client.address ?? "–"}</span>
              {job.price != null && (
                <>
                  <span className="text-muted-foreground">{t("jobs.price")}</span>
                  <span>{formatCurrency(Number(job.price), locale)}</span>
                </>
              )}
              <span className="text-muted-foreground">{t("jobs.assignees")}</span>
              <span>
                {job.assignments.length
                  ? job.assignments
                      .map((a) => `${a.employee.firstName} ${a.employee.lastName}`)
                      .join(", ")
                  : "–"}
              </span>
            </div>
            {job.description && (
              <div>
                <p className="text-muted-foreground">{t("jobs.description")}</p>
                <p>{job.description}</p>
              </div>
            )}
            {job.clientNotes && (
              <div>
                <p className="text-muted-foreground">{t("jobs.clientNotes")}</p>
                <p>{job.clientNotes}</p>
              </div>
            )}
            {job.internalNotes && (
              <div>
                <p className="text-muted-foreground">{t("jobs.internalNotes")}</p>
                <p>{job.internalNotes}</p>
              </div>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex-row items-center justify-between space-y-0">
            <CardTitle>{t("reports.title")}</CardTitle>
            {job.report && (
              <Button variant="outline" size="sm" asChild>
                <a href={`/api/jobs/${job.id}/report/pdf`}>
                  <Download />
                  PDF
                </a>
              </Button>
            )}
          </CardHeader>
          <CardContent className="space-y-6">
            <PhotoSection
              jobId={job.id}
              type="BEFORE"
              title={t("reports.beforePhotos")}
              photos={photos?.filter((p) => p.type === "BEFORE") ?? []}
            />
            <PhotoSection
              jobId={job.id}
              type="AFTER"
              title={t("reports.afterPhotos")}
              photos={photos?.filter((p) => p.type === "AFTER") ?? []}
            />

            <div className="space-y-2">
              <Label htmlFor="employeeNotes">{t("reports.employeeNotes")}</Label>
              <Textarea
                id="employeeNotes"
                value={employeeNotes ?? job.report?.employeeNotes ?? ""}
                onChange={(e) => setEmployeeNotes(e.target.value)}
              />
            </div>

            <div className="space-y-2">
              <Label>{t("reports.signature")}</Label>
              {job.report?.signaturePath && !signature ? (
                <p className="text-sm text-muted-foreground">
                  ✓ {t("reports.signedBy")}: {job.report.signedBy ?? "–"}
                </p>
              ) : null}
              <SignaturePad onChange={setSignature} />
              <Input
                placeholder={t("reports.signedBy")}
                value={signedBy ?? job.report?.signedBy ?? ""}
                onChange={(e) => setSignedBy(e.target.value)}
              />
            </div>

            <Button
              onClick={() => reportMutation.mutate()}
              disabled={reportMutation.isPending}
              className="w-full"
            >
              {t("reports.saveReport")}
            </Button>
          </CardContent>
        </Card>
      </div>

      <JobFormDialog open={editOpen} onOpenChange={setEditOpen} job={job} />
    </div>
  );
}

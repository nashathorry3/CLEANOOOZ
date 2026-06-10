"use client";

import { useEffect, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useTranslations } from "next-intl";
import { toast } from "sonner";
import { api } from "@/lib/fetcher";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

export type JobForEdit = {
  id: string;
  title: string;
  description: string | null;
  scheduledAt: string;
  endAt: string | null;
  address: string | null;
  clientNotes: string | null;
  internalNotes: string | null;
  price: string | number | null;
  client: { id: string };
  assignments: { employee: { id: string } }[];
};

type Option = { id: string; label: string };

function toDatetimeLocal(value: string | Date) {
  const d = new Date(value);
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

export function JobFormDialog({
  open,
  onOpenChange,
  job,
  defaultDate,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  job?: JobForEdit | null;
  defaultDate?: Date;
}) {
  const t = useTranslations();
  const queryClient = useQueryClient();

  const [title, setTitle] = useState("");
  const [clientId, setClientId] = useState("");
  const [scheduledAt, setScheduledAt] = useState("");
  const [endAt, setEndAt] = useState("");
  const [price, setPrice] = useState("");
  const [address, setAddress] = useState("");
  const [description, setDescription] = useState("");
  const [clientNotes, setClientNotes] = useState("");
  const [internalNotes, setInternalNotes] = useState("");
  const [employeeIds, setEmployeeIds] = useState<string[]>([]);

  const { data: clients } = useQuery({
    queryKey: ["clients", "", "active"],
    queryFn: () => api<{ id: string; companyName: string }[]>("/api/clients?status=active"),
    enabled: open,
  });
  const { data: employees } = useQuery({
    queryKey: ["employees", "", "ACTIVE"],
    queryFn: () =>
      api<{ id: string; firstName: string; lastName: string }[]>(
        "/api/employees?status=ACTIVE"
      ),
    enabled: open,
  });

  useEffect(() => {
    if (!open) return;
    if (job) {
      setTitle(job.title);
      setClientId(job.client.id);
      setScheduledAt(toDatetimeLocal(job.scheduledAt));
      setEndAt(job.endAt ? toDatetimeLocal(job.endAt) : "");
      setPrice(job.price != null ? String(Number(job.price)) : "");
      setAddress(job.address ?? "");
      setDescription(job.description ?? "");
      setClientNotes(job.clientNotes ?? "");
      setInternalNotes(job.internalNotes ?? "");
      setEmployeeIds(job.assignments.map((a) => a.employee.id));
    } else {
      setTitle("");
      setClientId("");
      setScheduledAt(toDatetimeLocal(defaultDate ?? new Date()));
      setEndAt("");
      setPrice("");
      setAddress("");
      setDescription("");
      setClientNotes("");
      setInternalNotes("");
      setEmployeeIds([]);
    }
  }, [open, job, defaultDate]);

  const saveMutation = useMutation({
    mutationFn: () => {
      const payload = {
        title,
        clientId,
        scheduledAt: new Date(scheduledAt).toISOString(),
        endAt: endAt ? new Date(endAt).toISOString() : null,
        price: price ? Number(price) : null,
        address: address || null,
        description: description || null,
        clientNotes: clientNotes || null,
        internalNotes: internalNotes || null,
        employeeIds,
      };
      return job
        ? api(`/api/jobs/${job.id}`, { method: "PATCH", json: payload })
        : api("/api/jobs", { method: "POST", json: payload });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["jobs"] });
      queryClient.invalidateQueries({ queryKey: ["job"] });
      queryClient.invalidateQueries({ queryKey: ["dashboard"] });
      toast.success(t("common.saved"));
      onOpenChange(false);
    },
    onError: (e) => toast.error(e.message),
  });

  const employeeOptions: Option[] =
    employees?.map((e) => ({ id: e.id, label: `${e.firstName} ${e.lastName}` })) ?? [];

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-xl">
        <DialogHeader>
          <DialogTitle>{job ? t("jobs.edit") : t("jobs.add")}</DialogTitle>
        </DialogHeader>
        <form
          className="space-y-4"
          onSubmit={(e) => {
            e.preventDefault();
            saveMutation.mutate();
          }}
        >
          <div className="space-y-2">
            <Label htmlFor="title">{t("jobs.jobTitle")}</Label>
            <Input
              id="title"
              required
              value={title}
              onChange={(e) => setTitle(e.target.value)}
            />
          </div>
          <div className="space-y-2">
            <Label>{t("jobs.client")}</Label>
            <Select value={clientId} onValueChange={setClientId} required>
              <SelectTrigger>
                <SelectValue placeholder={t("jobs.client")} />
              </SelectTrigger>
              <SelectContent>
                {clients?.map((c) => (
                  <SelectItem key={c.id} value={c.id}>
                    {c.companyName}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-2">
              <Label htmlFor="scheduledAt">{t("jobs.scheduledAt")}</Label>
              <Input
                id="scheduledAt"
                type="datetime-local"
                required
                value={scheduledAt}
                onChange={(e) => setScheduledAt(e.target.value)}
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="endAt">
                {t("jobs.endAt")}{" "}
                <span className="text-muted-foreground">({t("common.optional")})</span>
              </Label>
              <Input
                id="endAt"
                type="datetime-local"
                value={endAt}
                onChange={(e) => setEndAt(e.target.value)}
              />
            </div>
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-2">
              <Label htmlFor="price">{t("jobs.price")}</Label>
              <Input
                id="price"
                type="number"
                step="0.01"
                min="0"
                value={price}
                onChange={(e) => setPrice(e.target.value)}
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="address">{t("common.address")}</Label>
              <Input
                id="address"
                value={address}
                onChange={(e) => setAddress(e.target.value)}
              />
            </div>
          </div>
          <div className="space-y-2">
            <Label>{t("jobs.assignees")}</Label>
            <div className="flex max-h-36 flex-wrap gap-2 overflow-y-auto rounded-md border p-2">
              {employeeOptions.length === 0 && (
                <span className="text-sm text-muted-foreground">
                  {t("employees.empty")}
                </span>
              )}
              {employeeOptions.map((option) => {
                const selected = employeeIds.includes(option.id);
                return (
                  <button
                    key={option.id}
                    type="button"
                    onClick={() =>
                      setEmployeeIds((ids) =>
                        selected
                          ? ids.filter((id) => id !== option.id)
                          : [...ids, option.id]
                      )
                    }
                    className={`rounded-full border px-3 py-1 text-sm transition-colors ${
                      selected
                        ? "border-primary bg-primary text-primary-foreground"
                        : "hover:bg-accent"
                    }`}
                  >
                    {option.label}
                  </button>
                );
              })}
            </div>
          </div>
          <div className="space-y-2">
            <Label htmlFor="description">{t("jobs.description")}</Label>
            <Textarea
              id="description"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
            />
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-2">
              <Label htmlFor="clientNotes">{t("jobs.clientNotes")}</Label>
              <Textarea
                id="clientNotes"
                value={clientNotes}
                onChange={(e) => setClientNotes(e.target.value)}
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="internalNotes">{t("jobs.internalNotes")}</Label>
              <Textarea
                id="internalNotes"
                value={internalNotes}
                onChange={(e) => setInternalNotes(e.target.value)}
              />
            </div>
          </div>
          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
              {t("common.cancel")}
            </Button>
            <Button type="submit" disabled={saveMutation.isPending || !clientId}>
              {t("common.save")}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}

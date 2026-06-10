"use client";

import { useState } from "react";
import Link from "next/link";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useLocale, useTranslations } from "next-intl";
import { Download, MoreHorizontal, Plus, Trash2 } from "lucide-react";
import { addDays, format } from "date-fns";
import { toast } from "sonner";
import type { InvoiceStatus } from "@prisma/client";
import { api } from "@/lib/fetcher";
import { formatCurrency, formatDate } from "@/lib/utils";
import { PageHeader } from "@/components/layout/page-header";
import { InvoiceStatusBadge } from "@/components/status-badges";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Skeleton } from "@/components/ui/skeleton";
import { Card } from "@/components/ui/card";
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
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

type Invoice = {
  id: string;
  number: string;
  status: InvoiceStatus;
  issueDate: string;
  dueDate: string;
  grossTotal: string;
  client: { id: string; companyName: string };
};

type Item = { description: string; quantity: string; unitPrice: string };

export default function InvoicesPage() {
  const t = useTranslations();
  const locale = useLocale();
  const queryClient = useQueryClient();
  const [status, setStatus] = useState("all");
  const [search, setSearch] = useState("");
  const [dialogOpen, setDialogOpen] = useState(false);

  const [clientId, setClientId] = useState("");
  const [dueDate, setDueDate] = useState(format(addDays(new Date(), 14), "yyyy-MM-dd"));
  const [notes, setNotes] = useState("");
  const [items, setItems] = useState<Item[]>([
    { description: "", quantity: "1", unitPrice: "0" },
  ]);

  const { data: invoices, isLoading } = useQuery({
    queryKey: ["invoices", search, status],
    queryFn: () =>
      api<Invoice[]>(
        `/api/invoices?search=${encodeURIComponent(search)}&status=${status}`
      ),
  });

  const { data: clients } = useQuery({
    queryKey: ["clients", "", "active"],
    queryFn: () =>
      api<{ id: string; companyName: string }[]>("/api/clients?status=active"),
    enabled: dialogOpen,
  });

  const createMutation = useMutation({
    mutationFn: () =>
      api("/api/invoices", {
        method: "POST",
        json: {
          clientId,
          dueDate: new Date(dueDate).toISOString(),
          notes: notes || null,
          items: items
            .filter((i) => i.description.trim())
            .map((i) => ({
              description: i.description,
              quantity: Number(i.quantity),
              unitPrice: Number(i.unitPrice),
            })),
        },
      }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["invoices"] });
      toast.success(t("common.saved"));
      setDialogOpen(false);
      setClientId("");
      setNotes("");
      setItems([{ description: "", quantity: "1", unitPrice: "0" }]);
    },
    onError: (e) => toast.error(e.message),
  });

  const statusMutation = useMutation({
    mutationFn: ({ id, status }: { id: string; status: InvoiceStatus }) =>
      api(`/api/invoices/${id}`, { method: "PATCH", json: { status } }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["invoices"] });
      queryClient.invalidateQueries({ queryKey: ["dashboard"] });
      toast.success(t("common.saved"));
    },
    onError: (e) => toast.error(e.message),
  });

  const deleteMutation = useMutation({
    mutationFn: (id: string) => api(`/api/invoices/${id}`, { method: "DELETE" }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["invoices"] });
      toast.success(t("common.deleted"));
    },
    onError: (e) => toast.error(e.message),
  });

  function setItem(index: number, field: keyof Item, value: string) {
    setItems((list) =>
      list.map((item, i) => (i === index ? { ...item, [field]: value } : item))
    );
  }

  const netTotal = items.reduce(
    (sum, i) => sum + (Number(i.quantity) || 0) * (Number(i.unitPrice) || 0),
    0
  );

  return (
    <div>
      <PageHeader title={t("invoices.title")}>
        <Button onClick={() => setDialogOpen(true)}>
          <Plus />
          {t("invoices.add")}
        </Button>
      </PageHeader>

      <div className="mb-4 flex flex-col gap-2 sm:flex-row">
        <Input
          placeholder={t("common.search")}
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
            <SelectItem value="DRAFT">{t("invoices.statusDraft")}</SelectItem>
            <SelectItem value="SENT">{t("invoices.statusSent")}</SelectItem>
            <SelectItem value="PAID">{t("invoices.statusPaid")}</SelectItem>
            <SelectItem value="OVERDUE">{t("invoices.statusOverdue")}</SelectItem>
          </SelectContent>
        </Select>
      </div>

      <Card>
        {isLoading ? (
          <div className="space-y-2 p-4">
            <Skeleton className="h-10 w-full" />
            <Skeleton className="h-10 w-full" />
          </div>
        ) : !invoices?.length ? (
          <p className="p-8 text-center text-sm text-muted-foreground">
            {t("invoices.empty")}
          </p>
        ) : (
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead className="pl-4">{t("invoices.number")}</TableHead>
                <TableHead>{t("invoices.client")}</TableHead>
                <TableHead className="hidden md:table-cell">
                  {t("invoices.issueDate")}
                </TableHead>
                <TableHead className="hidden md:table-cell">
                  {t("invoices.dueDate")}
                </TableHead>
                <TableHead>{t("invoices.grossTotal")}</TableHead>
                <TableHead>{t("common.status")}</TableHead>
                <TableHead className="w-10" />
              </TableRow>
            </TableHeader>
            <TableBody>
              {invoices.map((invoice) => (
                <TableRow key={invoice.id}>
                  <TableCell className="pl-4 font-medium">
                    <Link href={`/invoices/${invoice.id}`} className="hover:underline">
                      {invoice.number}
                    </Link>
                  </TableCell>
                  <TableCell>{invoice.client.companyName}</TableCell>
                  <TableCell className="hidden md:table-cell">
                    {formatDate(invoice.issueDate, locale)}
                  </TableCell>
                  <TableCell className="hidden md:table-cell">
                    {formatDate(invoice.dueDate, locale)}
                  </TableCell>
                  <TableCell className="font-medium">
                    {formatCurrency(Number(invoice.grossTotal), locale)}
                  </TableCell>
                  <TableCell>
                    <InvoiceStatusBadge status={invoice.status} />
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
                          <a href={`/api/invoices/${invoice.id}/pdf`}>
                            <Download />
                            {t("invoices.downloadPdf")}
                          </a>
                        </DropdownMenuItem>
                        <DropdownMenuSeparator />
                        {invoice.status === "DRAFT" && (
                          <DropdownMenuItem
                            onClick={() =>
                              statusMutation.mutate({ id: invoice.id, status: "SENT" })
                            }
                          >
                            {t("invoices.markSent")}
                          </DropdownMenuItem>
                        )}
                        {(invoice.status === "SENT" ||
                          invoice.status === "OVERDUE") && (
                          <DropdownMenuItem
                            onClick={() =>
                              statusMutation.mutate({ id: invoice.id, status: "PAID" })
                            }
                          >
                            {t("invoices.markPaid")}
                          </DropdownMenuItem>
                        )}
                        <DropdownMenuSeparator />
                        <DropdownMenuItem
                          className="text-destructive"
                          onClick={() => {
                            if (confirm(t("common.confirmDelete"))) {
                              deleteMutation.mutate(invoice.id);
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

      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <DialogContent className="max-w-2xl">
          <DialogHeader>
            <DialogTitle>{t("invoices.add")}</DialogTitle>
          </DialogHeader>
          <form
            className="space-y-4"
            onSubmit={(e) => {
              e.preventDefault();
              createMutation.mutate();
            }}
          >
            <div className="grid gap-4 sm:grid-cols-2">
              <div className="space-y-2">
                <Label>{t("invoices.client")}</Label>
                <Select value={clientId} onValueChange={setClientId}>
                  <SelectTrigger>
                    <SelectValue placeholder={t("invoices.client")} />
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
              <div className="space-y-2">
                <Label htmlFor="dueDate">{t("invoices.dueDate")}</Label>
                <Input
                  id="dueDate"
                  type="date"
                  required
                  value={dueDate}
                  onChange={(e) => setDueDate(e.target.value)}
                />
              </div>
            </div>

            <div className="space-y-2">
              <Label>{t("invoices.items")}</Label>
              <div className="space-y-2">
                {items.map((item, index) => (
                  <div key={index} className="flex gap-2">
                    <Input
                      placeholder={t("invoices.description")}
                      value={item.description}
                      onChange={(e) => setItem(index, "description", e.target.value)}
                      className="flex-1"
                    />
                    <Input
                      type="number"
                      min="0"
                      step="0.01"
                      value={item.quantity}
                      onChange={(e) => setItem(index, "quantity", e.target.value)}
                      className="w-20"
                      aria-label={t("invoices.quantity")}
                    />
                    <Input
                      type="number"
                      min="0"
                      step="0.01"
                      value={item.unitPrice}
                      onChange={(e) => setItem(index, "unitPrice", e.target.value)}
                      className="w-28"
                      aria-label={t("invoices.unitPrice")}
                    />
                    <Button
                      type="button"
                      variant="ghost"
                      size="icon"
                      disabled={items.length === 1}
                      onClick={() =>
                        setItems((list) => list.filter((_, i) => i !== index))
                      }
                    >
                      <Trash2 className="h-4 w-4" />
                    </Button>
                  </div>
                ))}
              </div>
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() =>
                  setItems((list) => [
                    ...list,
                    { description: "", quantity: "1", unitPrice: "0" },
                  ])
                }
              >
                <Plus />
                {t("invoices.addItem")}
              </Button>
              <p className="text-right text-sm font-medium">
                {t("invoices.netTotal")}: {formatCurrency(netTotal, locale)}
              </p>
            </div>

            <div className="space-y-2">
              <Label htmlFor="notes">{t("common.notes")}</Label>
              <Textarea
                id="notes"
                placeholder={t("invoices.notesPlaceholder")}
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
              />
            </div>

            <DialogFooter>
              <Button
                type="button"
                variant="outline"
                onClick={() => setDialogOpen(false)}
              >
                {t("common.cancel")}
              </Button>
              <Button type="submit" disabled={createMutation.isPending || !clientId}>
                {t("common.create")}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}

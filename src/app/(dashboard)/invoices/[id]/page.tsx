"use client";

import { use } from "react";
import Link from "next/link";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useLocale, useTranslations } from "next-intl";
import { ArrowLeft, Download } from "lucide-react";
import { toast } from "sonner";
import type { InvoiceStatus } from "@prisma/client";
import { api } from "@/lib/fetcher";
import { formatCurrency, formatDate } from "@/lib/utils";
import { PageHeader } from "@/components/layout/page-header";
import { InvoiceStatusBadge } from "@/components/status-badges";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";

type InvoiceDetail = {
  id: string;
  number: string;
  status: InvoiceStatus;
  issueDate: string;
  dueDate: string;
  netTotal: string;
  vatRate: string;
  vatAmount: string;
  grossTotal: string;
  notes: string | null;
  client: {
    companyName: string;
    contactPerson: string | null;
    address: string | null;
    zip: string | null;
    city: string | null;
  };
  items: {
    id: string;
    description: string;
    quantity: string;
    unitPrice: string;
    amount: string;
    job: { id: string; title: string } | null;
  }[];
};

export default function InvoiceDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = use(params);
  const t = useTranslations();
  const locale = useLocale();
  const queryClient = useQueryClient();

  const { data: invoice, isLoading } = useQuery({
    queryKey: ["invoice", id],
    queryFn: () => api<InvoiceDetail>(`/api/invoices/${id}`),
  });

  const statusMutation = useMutation({
    mutationFn: (status: InvoiceStatus) =>
      api(`/api/invoices/${id}`, { method: "PATCH", json: { status } }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["invoice", id] });
      queryClient.invalidateQueries({ queryKey: ["invoices"] });
      toast.success(t("common.saved"));
    },
    onError: (e) => toast.error(e.message),
  });

  if (isLoading || !invoice) {
    return (
      <div className="space-y-4">
        <Skeleton className="h-10 w-64" />
        <Skeleton className="h-64 w-full" />
      </div>
    );
  }

  return (
    <div>
      <div className="mb-4">
        <Button variant="ghost" size="sm" asChild>
          <Link href="/invoices">
            <ArrowLeft />
            {t("common.back")}
          </Link>
        </Button>
      </div>

      <PageHeader
        title={invoice.number}
        description={invoice.client.companyName}
      >
        <InvoiceStatusBadge status={invoice.status} />
        <Button variant="outline" asChild>
          <a href={`/api/invoices/${invoice.id}/pdf`}>
            <Download />
            {t("invoices.downloadPdf")}
          </a>
        </Button>
        {invoice.status === "DRAFT" && (
          <Button onClick={() => statusMutation.mutate("SENT")}>
            {t("invoices.markSent")}
          </Button>
        )}
        {(invoice.status === "SENT" || invoice.status === "OVERDUE") && (
          <Button onClick={() => statusMutation.mutate("PAID")}>
            {t("invoices.markPaid")}
          </Button>
        )}
      </PageHeader>

      <div className="grid gap-6 lg:grid-cols-3">
        <Card className="lg:col-span-2">
          <CardHeader>
            <CardTitle>{t("invoices.items")}</CardTitle>
          </CardHeader>
          <CardContent className="p-0">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead className="pl-4">{t("invoices.description")}</TableHead>
                  <TableHead className="text-right">{t("invoices.quantity")}</TableHead>
                  <TableHead className="text-right">
                    {t("invoices.unitPrice")}
                  </TableHead>
                  <TableHead className="pr-4 text-right">
                    {t("invoices.amount")}
                  </TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {invoice.items.map((item) => (
                  <TableRow key={item.id}>
                    <TableCell className="pl-4">
                      {item.description}
                      {item.job && (
                        <p className="text-xs text-muted-foreground">
                          {t("invoices.fromJob")}:{" "}
                          <Link href={`/jobs/${item.job.id}`} className="underline">
                            {item.job.title}
                          </Link>
                        </p>
                      )}
                    </TableCell>
                    <TableCell className="text-right">
                      {Number(item.quantity)}
                    </TableCell>
                    <TableCell className="text-right">
                      {formatCurrency(Number(item.unitPrice), locale)}
                    </TableCell>
                    <TableCell className="pr-4 text-right">
                      {formatCurrency(Number(item.amount), locale)}
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
            <div className="space-y-1 border-t p-4 text-sm">
              <div className="flex justify-between">
                <span className="text-muted-foreground">{t("invoices.netTotal")}</span>
                <span>{formatCurrency(Number(invoice.netTotal), locale)}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-muted-foreground">
                  {t("invoices.vat")} ({Number(invoice.vatRate)}%)
                </span>
                <span>{formatCurrency(Number(invoice.vatAmount), locale)}</span>
              </div>
              <div className="flex justify-between text-base font-semibold">
                <span>{t("invoices.grossTotal")}</span>
                <span>{formatCurrency(Number(invoice.grossTotal), locale)}</span>
              </div>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>{t("invoices.client")}</CardTitle>
          </CardHeader>
          <CardContent className="space-y-3 text-sm">
            <div>
              <p className="font-medium">{invoice.client.companyName}</p>
              {invoice.client.contactPerson && <p>{invoice.client.contactPerson}</p>}
              {invoice.client.address && <p>{invoice.client.address}</p>}
              <p>
                {[invoice.client.zip, invoice.client.city].filter(Boolean).join(" ")}
              </p>
            </div>
            <div className="grid grid-cols-2 gap-2">
              <span className="text-muted-foreground">{t("invoices.issueDate")}</span>
              <span>{formatDate(invoice.issueDate, locale)}</span>
              <span className="text-muted-foreground">{t("invoices.dueDate")}</span>
              <span>{formatDate(invoice.dueDate, locale)}</span>
            </div>
            {invoice.notes && (
              <div>
                <p className="text-muted-foreground">{t("common.notes")}</p>
                <p>{invoice.notes}</p>
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}

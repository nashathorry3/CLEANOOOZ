"use client";

import { useEffect, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useTranslations } from "next-intl";
import { toast } from "sonner";
import { api } from "@/lib/fetcher";
import { PageHeader } from "@/components/layout/page-header";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Skeleton } from "@/components/ui/skeleton";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";

type Company = {
  id: string;
  name: string;
  email: string | null;
  phone: string | null;
  address: string | null;
  city: string | null;
  zip: string | null;
  taxId: string | null;
  vatRate: string;
  iban: string | null;
  bic: string | null;
};

type CompanyForm = {
  name: string;
  email: string;
  phone: string;
  address: string;
  zip: string;
  city: string;
  taxId: string;
  vatRate: string;
  iban: string;
  bic: string;
};

export default function SettingsPage() {
  const t = useTranslations();
  const queryClient = useQueryClient();
  const [form, setForm] = useState<CompanyForm | null>(null);

  const { data: company, isLoading } = useQuery({
    queryKey: ["company"],
    queryFn: () => api<Company>("/api/company"),
  });

  useEffect(() => {
    if (company && !form) {
      setForm({
        name: company.name,
        email: company.email ?? "",
        phone: company.phone ?? "",
        address: company.address ?? "",
        zip: company.zip ?? "",
        city: company.city ?? "",
        taxId: company.taxId ?? "",
        vatRate: String(Number(company.vatRate)),
        iban: company.iban ?? "",
        bic: company.bic ?? "",
      });
    }
  }, [company, form]);

  const saveMutation = useMutation({
    mutationFn: (data: CompanyForm) =>
      api("/api/company", {
        method: "PATCH",
        json: { ...data, vatRate: Number(data.vatRate) },
      }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["company"] });
      toast.success(t("common.saved"));
    },
    onError: (e) => toast.error(e.message),
  });

  function set(field: keyof CompanyForm) {
    return (e: React.ChangeEvent<HTMLInputElement>) =>
      setForm((f) => (f ? { ...f, [field]: e.target.value } : f));
  }

  return (
    <div>
      <PageHeader title={t("settings.title")} />

      <Card className="max-w-2xl">
        <CardHeader>
          <CardTitle>{t("settings.company")}</CardTitle>
          <CardDescription>{t("settings.companyDesc")}</CardDescription>
        </CardHeader>
        <CardContent>
          {isLoading || !form ? (
            <div className="space-y-3">
              <Skeleton className="h-9 w-full" />
              <Skeleton className="h-9 w-full" />
              <Skeleton className="h-9 w-full" />
            </div>
          ) : (
            <form
              className="space-y-4"
              onSubmit={(e) => {
                e.preventDefault();
                saveMutation.mutate(form);
              }}
            >
              <div className="space-y-2">
                <Label htmlFor="name">{t("auth.companyName")}</Label>
                <Input id="name" required value={form.name} onChange={set("name")} />
              </div>
              <div className="grid gap-4 sm:grid-cols-2">
                <div className="space-y-2">
                  <Label htmlFor="email">{t("common.email")}</Label>
                  <Input
                    id="email"
                    type="email"
                    value={form.email}
                    onChange={set("email")}
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="phone">{t("common.phone")}</Label>
                  <Input id="phone" value={form.phone} onChange={set("phone")} />
                </div>
              </div>
              <div className="space-y-2">
                <Label htmlFor="address">{t("common.address")}</Label>
                <Input id="address" value={form.address} onChange={set("address")} />
              </div>
              <div className="grid gap-4 sm:grid-cols-2">
                <div className="space-y-2">
                  <Label htmlFor="zip">{t("common.zip")}</Label>
                  <Input id="zip" value={form.zip} onChange={set("zip")} />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="city">{t("common.city")}</Label>
                  <Input id="city" value={form.city} onChange={set("city")} />
                </div>
              </div>
              <div className="grid gap-4 sm:grid-cols-2">
                <div className="space-y-2">
                  <Label htmlFor="taxId">{t("settings.taxId")}</Label>
                  <Input id="taxId" value={form.taxId} onChange={set("taxId")} />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="vatRate">{t("settings.vatRate")}</Label>
                  <Input
                    id="vatRate"
                    type="number"
                    min="0"
                    max="100"
                    step="0.01"
                    value={form.vatRate}
                    onChange={set("vatRate")}
                  />
                </div>
              </div>
              <div className="grid gap-4 sm:grid-cols-2">
                <div className="space-y-2">
                  <Label htmlFor="iban">{t("settings.iban")}</Label>
                  <Input id="iban" value={form.iban} onChange={set("iban")} />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="bic">{t("settings.bic")}</Label>
                  <Input id="bic" value={form.bic} onChange={set("bic")} />
                </div>
              </div>
              <Button type="submit" disabled={saveMutation.isPending}>
                {t("common.save")}
              </Button>
            </form>
          )}
        </CardContent>
      </Card>
    </div>
  );
}

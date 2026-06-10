"use client";

import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useTranslations } from "next-intl";
import { MoreHorizontal, Plus } from "lucide-react";
import { toast } from "sonner";
import { api } from "@/lib/fetcher";
import { PageHeader } from "@/components/layout/page-header";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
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

type Client = {
  id: string;
  companyName: string;
  contactPerson: string | null;
  email: string | null;
  phone: string | null;
  address: string | null;
  city: string | null;
  zip: string | null;
  notes: string | null;
  isActive: boolean;
  _count: { jobs: number };
};

type ClientForm = {
  companyName: string;
  contactPerson: string;
  email: string;
  phone: string;
  address: string;
  city: string;
  zip: string;
  notes: string;
};

const EMPTY_FORM: ClientForm = {
  companyName: "",
  contactPerson: "",
  email: "",
  phone: "",
  address: "",
  city: "",
  zip: "",
  notes: "",
};

export default function ClientsPage() {
  const t = useTranslations();
  const queryClient = useQueryClient();
  const [search, setSearch] = useState("");
  const [status, setStatus] = useState("all");
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editing, setEditing] = useState<Client | null>(null);
  const [form, setForm] = useState<ClientForm>(EMPTY_FORM);

  const { data: clients, isLoading } = useQuery({
    queryKey: ["clients", search, status],
    queryFn: () =>
      api<Client[]>(
        `/api/clients?search=${encodeURIComponent(search)}&status=${status}`
      ),
  });

  const saveMutation = useMutation({
    mutationFn: (data: ClientForm) =>
      editing
        ? api(`/api/clients/${editing.id}`, { method: "PATCH", json: data })
        : api("/api/clients", { method: "POST", json: data }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["clients"] });
      toast.success(t("common.saved"));
      setDialogOpen(false);
    },
    onError: (e) => toast.error(e.message),
  });

  const deleteMutation = useMutation({
    mutationFn: (id: string) => api(`/api/clients/${id}`, { method: "DELETE" }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["clients"] });
      toast.success(t("clients.deleteSuccess"));
    },
    onError: (e) => toast.error(e.message),
  });

  function openCreate() {
    setEditing(null);
    setForm(EMPTY_FORM);
    setDialogOpen(true);
  }

  function openEdit(client: Client) {
    setEditing(client);
    setForm({
      companyName: client.companyName,
      contactPerson: client.contactPerson ?? "",
      email: client.email ?? "",
      phone: client.phone ?? "",
      address: client.address ?? "",
      city: client.city ?? "",
      zip: client.zip ?? "",
      notes: client.notes ?? "",
    });
    setDialogOpen(true);
  }

  function set(field: keyof ClientForm) {
    return (
      e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>
    ) => setForm((f) => ({ ...f, [field]: e.target.value }));
  }

  return (
    <div>
      <PageHeader title={t("clients.title")}>
        <Button onClick={openCreate}>
          <Plus />
          {t("clients.add")}
        </Button>
      </PageHeader>

      <div className="mb-4 flex flex-col gap-2 sm:flex-row">
        <Input
          placeholder={t("clients.searchPlaceholder")}
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          className="sm:max-w-xs"
        />
        <Select value={status} onValueChange={setStatus}>
          <SelectTrigger className="sm:w-40">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">{t("common.all")}</SelectItem>
            <SelectItem value="active">{t("clients.active")}</SelectItem>
            <SelectItem value="inactive">{t("clients.inactive")}</SelectItem>
          </SelectContent>
        </Select>
      </div>

      <Card>
        {isLoading ? (
          <div className="space-y-2 p-4">
            <Skeleton className="h-10 w-full" />
            <Skeleton className="h-10 w-full" />
            <Skeleton className="h-10 w-full" />
          </div>
        ) : !clients?.length ? (
          <p className="p-8 text-center text-sm text-muted-foreground">
            {t("clients.empty")}
          </p>
        ) : (
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead className="pl-4">{t("clients.companyName")}</TableHead>
                <TableHead className="hidden md:table-cell">
                  {t("clients.contactPerson")}
                </TableHead>
                <TableHead className="hidden lg:table-cell">
                  {t("common.phone")}
                </TableHead>
                <TableHead className="hidden lg:table-cell">
                  {t("common.city")}
                </TableHead>
                <TableHead>{t("clients.jobs")}</TableHead>
                <TableHead>{t("common.status")}</TableHead>
                <TableHead className="w-10" />
              </TableRow>
            </TableHeader>
            <TableBody>
              {clients.map((client) => (
                <TableRow key={client.id}>
                  <TableCell className="pl-4 font-medium">
                    {client.companyName}
                    {client.email && (
                      <p className="text-xs text-muted-foreground">{client.email}</p>
                    )}
                  </TableCell>
                  <TableCell className="hidden md:table-cell">
                    {client.contactPerson ?? "–"}
                  </TableCell>
                  <TableCell className="hidden lg:table-cell">
                    {client.phone ?? "–"}
                  </TableCell>
                  <TableCell className="hidden lg:table-cell">
                    {client.city ?? "–"}
                  </TableCell>
                  <TableCell>{client._count.jobs}</TableCell>
                  <TableCell>
                    <Badge variant={client.isActive ? "success" : "secondary"}>
                      {client.isActive ? t("clients.active") : t("clients.inactive")}
                    </Badge>
                  </TableCell>
                  <TableCell>
                    <DropdownMenu>
                      <DropdownMenuTrigger asChild>
                        <Button variant="ghost" size="icon">
                          <MoreHorizontal className="h-4 w-4" />
                        </Button>
                      </DropdownMenuTrigger>
                      <DropdownMenuContent align="end">
                        <DropdownMenuItem onClick={() => openEdit(client)}>
                          {t("common.edit")}
                        </DropdownMenuItem>
                        <DropdownMenuItem
                          className="text-destructive"
                          onClick={() => {
                            if (confirm(t("common.confirmDelete"))) {
                              deleteMutation.mutate(client.id);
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
        <DialogContent>
          <DialogHeader>
            <DialogTitle>
              {editing ? t("clients.edit") : t("clients.add")}
            </DialogTitle>
          </DialogHeader>
          <form
            className="space-y-4"
            onSubmit={(e) => {
              e.preventDefault();
              saveMutation.mutate(form);
            }}
          >
            <div className="space-y-2">
              <Label htmlFor="companyName">{t("clients.companyName")}</Label>
              <Input
                id="companyName"
                required
                value={form.companyName}
                onChange={set("companyName")}
              />
            </div>
            <div className="grid gap-4 sm:grid-cols-2">
              <div className="space-y-2">
                <Label htmlFor="contactPerson">{t("clients.contactPerson")}</Label>
                <Input
                  id="contactPerson"
                  value={form.contactPerson}
                  onChange={set("contactPerson")}
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="phone">{t("common.phone")}</Label>
                <Input id="phone" value={form.phone} onChange={set("phone")} />
              </div>
            </div>
            <div className="space-y-2">
              <Label htmlFor="email">{t("common.email")}</Label>
              <Input id="email" type="email" value={form.email} onChange={set("email")} />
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
            <div className="space-y-2">
              <Label htmlFor="notes">{t("common.notes")}</Label>
              <Textarea id="notes" value={form.notes} onChange={set("notes")} />
            </div>
            <DialogFooter>
              <Button
                type="button"
                variant="outline"
                onClick={() => setDialogOpen(false)}
              >
                {t("common.cancel")}
              </Button>
              <Button type="submit" disabled={saveMutation.isPending}>
                {t("common.save")}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}

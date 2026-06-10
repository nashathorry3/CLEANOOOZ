"use client";

import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useLocale, useTranslations } from "next-intl";
import { MoreHorizontal, Plus } from "lucide-react";
import { toast } from "sonner";
import type { EmployeeStatus } from "@prisma/client";
import { api } from "@/lib/fetcher";
import { formatCurrency } from "@/lib/utils";
import { PageHeader } from "@/components/layout/page-header";
import { EmployeeStatusBadge } from "@/components/status-badges";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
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

type Employee = {
  id: string;
  firstName: string;
  lastName: string;
  email: string | null;
  phone: string | null;
  position: string | null;
  hourlyRate: string;
  status: EmployeeStatus;
};

type EmployeeForm = {
  firstName: string;
  lastName: string;
  email: string;
  phone: string;
  position: string;
  hourlyRate: string;
  status: EmployeeStatus;
};

const EMPTY_FORM: EmployeeForm = {
  firstName: "",
  lastName: "",
  email: "",
  phone: "",
  position: "",
  hourlyRate: "0",
  status: "ACTIVE",
};

export default function EmployeesPage() {
  const t = useTranslations();
  const locale = useLocale();
  const queryClient = useQueryClient();
  const [search, setSearch] = useState("");
  const [status, setStatus] = useState("all");
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editing, setEditing] = useState<Employee | null>(null);
  const [form, setForm] = useState<EmployeeForm>(EMPTY_FORM);

  const { data: employees, isLoading } = useQuery({
    queryKey: ["employees", search, status],
    queryFn: () =>
      api<Employee[]>(
        `/api/employees?search=${encodeURIComponent(search)}&status=${status}`
      ),
  });

  const saveMutation = useMutation({
    mutationFn: (data: EmployeeForm) => {
      const payload = { ...data, hourlyRate: Number(data.hourlyRate) };
      return editing
        ? api(`/api/employees/${editing.id}`, { method: "PATCH", json: payload })
        : api("/api/employees", { method: "POST", json: payload });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["employees"] });
      toast.success(t("common.saved"));
      setDialogOpen(false);
    },
    onError: (e) => toast.error(e.message),
  });

  const deleteMutation = useMutation({
    mutationFn: (id: string) => api(`/api/employees/${id}`, { method: "DELETE" }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["employees"] });
      toast.success(t("common.deleted"));
    },
    onError: (e) => toast.error(e.message),
  });

  function openCreate() {
    setEditing(null);
    setForm(EMPTY_FORM);
    setDialogOpen(true);
  }

  function openEdit(employee: Employee) {
    setEditing(employee);
    setForm({
      firstName: employee.firstName,
      lastName: employee.lastName,
      email: employee.email ?? "",
      phone: employee.phone ?? "",
      position: employee.position ?? "",
      hourlyRate: String(Number(employee.hourlyRate)),
      status: employee.status,
    });
    setDialogOpen(true);
  }

  function set(field: keyof EmployeeForm) {
    return (e: React.ChangeEvent<HTMLInputElement>) =>
      setForm((f) => ({ ...f, [field]: e.target.value }));
  }

  return (
    <div>
      <PageHeader title={t("employees.title")}>
        <Button onClick={openCreate}>
          <Plus />
          {t("employees.add")}
        </Button>
      </PageHeader>

      <div className="mb-4 flex flex-col gap-2 sm:flex-row">
        <Input
          placeholder={t("employees.searchPlaceholder")}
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
            <SelectItem value="ACTIVE">{t("employees.statusActive")}</SelectItem>
            <SelectItem value="INACTIVE">{t("employees.statusInactive")}</SelectItem>
            <SelectItem value="ON_LEAVE">{t("employees.statusOnLeave")}</SelectItem>
          </SelectContent>
        </Select>
      </div>

      <Card>
        {isLoading ? (
          <div className="space-y-2 p-4">
            <Skeleton className="h-10 w-full" />
            <Skeleton className="h-10 w-full" />
          </div>
        ) : !employees?.length ? (
          <p className="p-8 text-center text-sm text-muted-foreground">
            {t("employees.empty")}
          </p>
        ) : (
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead className="pl-4">{t("common.name")}</TableHead>
                <TableHead className="hidden md:table-cell">
                  {t("employees.position")}
                </TableHead>
                <TableHead className="hidden lg:table-cell">
                  {t("common.phone")}
                </TableHead>
                <TableHead className="hidden md:table-cell">
                  {t("employees.hourlyRate")}
                </TableHead>
                <TableHead>{t("common.status")}</TableHead>
                <TableHead className="w-10" />
              </TableRow>
            </TableHeader>
            <TableBody>
              {employees.map((employee) => (
                <TableRow key={employee.id}>
                  <TableCell className="pl-4 font-medium">
                    {employee.firstName} {employee.lastName}
                    {employee.email && (
                      <p className="text-xs text-muted-foreground">{employee.email}</p>
                    )}
                  </TableCell>
                  <TableCell className="hidden md:table-cell">
                    {employee.position ?? "–"}
                  </TableCell>
                  <TableCell className="hidden lg:table-cell">
                    {employee.phone ?? "–"}
                  </TableCell>
                  <TableCell className="hidden md:table-cell">
                    {formatCurrency(Number(employee.hourlyRate), locale)}
                  </TableCell>
                  <TableCell>
                    <EmployeeStatusBadge status={employee.status} />
                  </TableCell>
                  <TableCell>
                    <DropdownMenu>
                      <DropdownMenuTrigger asChild>
                        <Button variant="ghost" size="icon">
                          <MoreHorizontal className="h-4 w-4" />
                        </Button>
                      </DropdownMenuTrigger>
                      <DropdownMenuContent align="end">
                        <DropdownMenuItem onClick={() => openEdit(employee)}>
                          {t("common.edit")}
                        </DropdownMenuItem>
                        <DropdownMenuItem
                          className="text-destructive"
                          onClick={() => {
                            if (confirm(t("common.confirmDelete"))) {
                              deleteMutation.mutate(employee.id);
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
              {editing ? t("employees.edit") : t("employees.add")}
            </DialogTitle>
          </DialogHeader>
          <form
            className="space-y-4"
            onSubmit={(e) => {
              e.preventDefault();
              saveMutation.mutate(form);
            }}
          >
            <div className="grid gap-4 sm:grid-cols-2">
              <div className="space-y-2">
                <Label htmlFor="firstName">{t("employees.firstName")}</Label>
                <Input
                  id="firstName"
                  required
                  value={form.firstName}
                  onChange={set("firstName")}
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="lastName">{t("employees.lastName")}</Label>
                <Input
                  id="lastName"
                  required
                  value={form.lastName}
                  onChange={set("lastName")}
                />
              </div>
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
            <div className="grid gap-4 sm:grid-cols-2">
              <div className="space-y-2">
                <Label htmlFor="position">{t("employees.position")}</Label>
                <Input id="position" value={form.position} onChange={set("position")} />
              </div>
              <div className="space-y-2">
                <Label htmlFor="hourlyRate">{t("employees.hourlyRate")}</Label>
                <Input
                  id="hourlyRate"
                  type="number"
                  step="0.01"
                  min="0"
                  value={form.hourlyRate}
                  onChange={set("hourlyRate")}
                />
              </div>
            </div>
            <div className="space-y-2">
              <Label>{t("employees.status")}</Label>
              <Select
                value={form.status}
                onValueChange={(v) =>
                  setForm((f) => ({ ...f, status: v as EmployeeStatus }))
                }
              >
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="ACTIVE">{t("employees.statusActive")}</SelectItem>
                  <SelectItem value="INACTIVE">
                    {t("employees.statusInactive")}
                  </SelectItem>
                  <SelectItem value="ON_LEAVE">
                    {t("employees.statusOnLeave")}
                  </SelectItem>
                </SelectContent>
              </Select>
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

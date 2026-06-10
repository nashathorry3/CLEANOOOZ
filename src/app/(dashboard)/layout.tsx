import { redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/auth";
import { Sidebar } from "@/components/layout/sidebar";
import { Header } from "@/components/layout/header";

export default async function DashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const user = await getCurrentUser();
  if (!user) redirect("/login");

  const sessionUser = {
    name: user.name,
    email: user.email,
    role: user.role,
    companyName: user.company.name,
    hasEmployeeProfile: !!user.employee,
  };

  return (
    <div className="flex min-h-screen">
      <Sidebar role={user.role} companyName={user.company.name} />
      <div className="flex min-w-0 flex-1 flex-col">
        <Header user={sessionUser} />
        <main className="flex-1 bg-muted/30 p-4 md:p-6 lg:p-8">{children}</main>
      </div>
    </div>
  );
}

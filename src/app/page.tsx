import Link from "next/link";
import { getTranslations } from "next-intl/server";
import {
  Calendar,
  CheckCircle2,
  ClipboardList,
  Clock,
  FileText,
  Sparkles,
  Users,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { PLANS } from "@/lib/plans";

export default async function LandingPage() {
  const t = await getTranslations();

  const features = [
    { icon: Users, key: "nav.clients" },
    { icon: ClipboardList, key: "nav.jobs" },
    { icon: Calendar, key: "nav.calendar" },
    { icon: Clock, key: "nav.attendance" },
    { icon: FileText, key: "nav.invoices" },
    { icon: CheckCircle2, key: "jobs.report" },
  ];

  return (
    <main className="min-h-screen bg-background">
      <header className="border-b">
        <div className="container flex h-16 items-center justify-between">
          <div className="flex items-center gap-2 text-primary">
            <Sparkles className="h-6 w-6" />
            <span className="text-xl font-bold text-foreground">CleanFlow</span>
          </div>
          <nav className="flex items-center gap-2">
            <Button variant="ghost" asChild>
              <Link href="/login">{t("landing.login")}</Link>
            </Button>
            <Button asChild>
              <Link href="/register">{t("landing.cta")}</Link>
            </Button>
          </nav>
        </div>
      </header>

      <section className="container py-24 text-center">
        <h1 className="mx-auto max-w-3xl text-4xl font-bold tracking-tight sm:text-5xl">
          {t("landing.headline")}
        </h1>
        <p className="mx-auto mt-6 max-w-2xl text-lg text-muted-foreground">
          {t("landing.subheadline")}
        </p>
        <div className="mt-8 flex justify-center gap-3">
          <Button size="lg" asChild>
            <Link href="/register">{t("landing.cta")}</Link>
          </Button>
          <Button size="lg" variant="outline" asChild>
            <Link href="/login">{t("landing.login")}</Link>
          </Button>
        </div>
      </section>

      <section className="container pb-24">
        <h2 className="mb-10 text-center text-3xl font-bold">
          {t("landing.featuresTitle")}
        </h2>
        <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {features.map(({ icon: Icon, key }) => (
            <Card key={key}>
              <CardHeader className="flex-row items-center gap-3 space-y-0">
                <div className="rounded-lg bg-primary/10 p-2 text-primary">
                  <Icon className="h-5 w-5" />
                </div>
                <CardTitle className="text-base">{t(key)}</CardTitle>
              </CardHeader>
            </Card>
          ))}
        </div>
      </section>

      <section className="container pb-24">
        <h2 className="mb-10 text-center text-3xl font-bold">
          {t("landing.pricingTitle")}
        </h2>
        <div className="grid gap-6 md:grid-cols-3">
          {PLANS.map((plan) => (
            <Card key={plan.id} className={plan.id === "TEAM" ? "border-primary" : ""}>
              <CardHeader>
                <CardTitle>{plan.name}</CardTitle>
                <p className="text-3xl font-bold">
                  €{plan.priceMonthly}
                  <span className="text-sm font-normal text-muted-foreground">
                    {t("billing.perMonth")}
                  </span>
                </p>
              </CardHeader>
              <CardContent className="space-y-3">
                <ul className="space-y-2 text-sm">
                  {plan.features.map((feature) => (
                    <li key={feature} className="flex items-center gap-2">
                      <CheckCircle2 className="h-4 w-4 text-primary" />
                      {t(feature)}
                    </li>
                  ))}
                </ul>
                <Button className="w-full" asChild>
                  <Link href="/register">{t("landing.cta")}</Link>
                </Button>
              </CardContent>
            </Card>
          ))}
        </div>
      </section>

      <footer className="border-t py-8 text-center text-sm text-muted-foreground">
        © {new Date().getFullYear()} CleanFlow
      </footer>
    </main>
  );
}

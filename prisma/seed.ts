/**
 * Seed data for CleanFlow.
 *
 * Prerequisite: create a Supabase auth user first (Dashboard → Authentication
 * → Add user, or via the register flow) and set SEED_ADMIN_AUTH_ID +
 * SEED_ADMIN_EMAIL below or via env vars. Run with: npm run db:seed
 */
import { PrismaClient } from "@prisma/client";
import { addDays, addHours, setHours, subDays } from "date-fns";

const prisma = new PrismaClient();

const SEED_ADMIN_AUTH_ID =
  process.env.SEED_ADMIN_AUTH_ID ?? "00000000-0000-0000-0000-000000000000";
const SEED_ADMIN_EMAIL = process.env.SEED_ADMIN_EMAIL ?? "admin@cleanflow.example";

async function main() {
  console.log("Seeding CleanFlow demo data…");

  const company = await prisma.company.create({
    data: {
      name: "Blitzblank Reinigung GmbH",
      email: "info@blitzblank.example",
      phone: "+49 30 1234567",
      address: "Hauptstraße 12",
      city: "Berlin",
      zip: "10115",
      taxId: "DE123456789",
      vatRate: 19,
      iban: "DE89 3704 0044 0532 0130 00",
      bic: "COBADEFFXXX",
      subscription: {
        create: {
          plan: "TRIAL",
          status: "TRIALING",
          trialEndsAt: addDays(new Date(), 14),
        },
      },
    },
  });

  const admin = await prisma.user.create({
    data: {
      authId: SEED_ADMIN_AUTH_ID,
      email: SEED_ADMIN_EMAIL,
      name: "Anna Admin",
      role: "ADMIN",
      companyId: company.id,
    },
  });

  const [meyer, schmidt, praxis] = await Promise.all([
    prisma.client.create({
      data: {
        companyId: company.id,
        companyName: "Meyer Immobilien GmbH",
        contactPerson: "Thomas Meyer",
        email: "t.meyer@meyer-immobilien.example",
        phone: "+49 30 5550101",
        address: "Friedrichstraße 100",
        city: "Berlin",
        zip: "10117",
        notes: "Schlüssel beim Hausmeister abholen.",
      },
    }),
    prisma.client.create({
      data: {
        companyId: company.id,
        companyName: "Schmidt & Partner Steuerberatung",
        contactPerson: "Julia Schmidt",
        email: "office@schmidt-partner.example",
        phone: "+49 30 5550202",
        address: "Kurfürstendamm 45",
        city: "Berlin",
        zip: "10719",
      },
    }),
    prisma.client.create({
      data: {
        companyId: company.id,
        companyName: "Zahnarztpraxis Dr. Weber",
        contactPerson: "Dr. Sabine Weber",
        email: "praxis@dr-weber.example",
        phone: "+49 30 5550303",
        address: "Alexanderplatz 3",
        city: "Berlin",
        zip: "10178",
        notes: "Hygienestandards beachten – Desinfektionsprotokoll erforderlich.",
      },
    }),
  ]);

  const [maria, ahmet, lena] = await Promise.all([
    prisma.employee.create({
      data: {
        companyId: company.id,
        firstName: "Maria",
        lastName: "Kowalski",
        email: "maria.k@blitzblank.example",
        phone: "+49 151 11111111",
        position: "Teamleiterin",
        hourlyRate: 18.5,
        status: "ACTIVE",
      },
    }),
    prisma.employee.create({
      data: {
        companyId: company.id,
        firstName: "Ahmet",
        lastName: "Yilmaz",
        email: "ahmet.y@blitzblank.example",
        phone: "+49 151 22222222",
        position: "Reinigungskraft",
        hourlyRate: 14,
        status: "ACTIVE",
      },
    }),
    prisma.employee.create({
      data: {
        companyId: company.id,
        firstName: "Lena",
        lastName: "Hoffmann",
        email: "lena.h@blitzblank.example",
        phone: "+49 151 33333333",
        position: "Reinigungskraft",
        hourlyRate: 14.5,
        status: "ON_LEAVE",
      },
    }),
  ]);

  const tomorrow9 = setHours(addDays(new Date(), 1), 9);
  const in3days14 = setHours(addDays(new Date(), 3), 14);
  const yesterday8 = setHours(subDays(new Date(), 1), 8);
  const lastWeek10 = setHours(subDays(new Date(), 7), 10);

  const completedJob = await prisma.job.create({
    data: {
      companyId: company.id,
      clientId: meyer.id,
      title: "Büroreinigung Friedrichstraße",
      description: "Komplette Büroetage, 450 m²",
      status: "COMPLETED",
      scheduledAt: lastWeek10,
      endAt: addHours(lastWeek10, 4),
      address: "Friedrichstraße 100, 10117 Berlin",
      price: 380,
      clientNotes: "Bitte Konferenzraum besonders gründlich.",
      internalNotes: "Zugang über Hintereingang.",
      assignments: {
        create: [{ employeeId: maria.id }, { employeeId: ahmet.id }],
      },
      report: {
        create: {
          employeeNotes: "Alles erledigt, Teppich im Flur stark abgenutzt.",
          signedBy: "Thomas Meyer",
          signedAt: addHours(lastWeek10, 4),
        },
      },
    },
  });

  await prisma.job.create({
    data: {
      companyId: company.id,
      clientId: schmidt.id,
      title: "Unterhaltsreinigung Kanzlei",
      status: "IN_PROGRESS",
      scheduledAt: yesterday8,
      endAt: addHours(yesterday8, 3),
      address: "Kurfürstendamm 45, 10719 Berlin",
      price: 210,
      recurring: true,
      assignments: { create: [{ employeeId: ahmet.id }] },
    },
  });

  await prisma.job.create({
    data: {
      companyId: company.id,
      clientId: praxis.id,
      title: "Praxisreinigung mit Desinfektion",
      status: "SCHEDULED",
      scheduledAt: tomorrow9,
      endAt: addHours(tomorrow9, 2),
      address: "Alexanderplatz 3, 10178 Berlin",
      price: 165,
      clientNotes: "Nur nach 19 Uhr oder vor 7 Uhr.",
      assignments: { create: [{ employeeId: maria.id }] },
    },
  });

  await prisma.job.create({
    data: {
      companyId: company.id,
      clientId: meyer.id,
      title: "Treppenhausreinigung Wohnanlage",
      status: "SCHEDULED",
      scheduledAt: in3days14,
      price: 120,
      assignments: { create: [{ employeeId: ahmet.id }, { employeeId: lena.id }] },
    },
  });

  await prisma.attendance.create({
    data: {
      companyId: company.id,
      employeeId: maria.id,
      jobId: completedJob.id,
      checkIn: lastWeek10,
      checkOut: addHours(lastWeek10, 4),
      workedMinutes: 240,
      checkInLat: 52.52,
      checkInLng: 13.405,
    },
  });

  await prisma.invoice.create({
    data: {
      companyId: company.id,
      clientId: meyer.id,
      number: `RE-${new Date().getFullYear()}-0001`,
      status: "SENT",
      issueDate: subDays(new Date(), 5),
      dueDate: addDays(new Date(), 9),
      sentAt: subDays(new Date(), 5),
      netTotal: 380,
      vatRate: 19,
      vatAmount: 72.2,
      grossTotal: 452.2,
      items: {
        create: [
          {
            description: "Büroreinigung Friedrichstraße",
            quantity: 1,
            unitPrice: 380,
            amount: 380,
            jobId: completedJob.id,
          },
        ],
      },
    },
  });

  await prisma.auditLog.createMany({
    data: [
      {
        companyId: company.id,
        userId: admin.id,
        action: "company.created",
        entity: "Company",
        entityId: company.id,
        metadata: { name: company.name },
      },
      {
        companyId: company.id,
        userId: admin.id,
        action: "job.created",
        entity: "Job",
        entityId: completedJob.id,
        metadata: { title: completedJob.title },
      },
    ],
  });

  console.log("Seed complete.");
  console.log(`Company: ${company.name}`);
  console.log(
    `Admin user row created for auth id ${SEED_ADMIN_AUTH_ID} (${SEED_ADMIN_EMAIL}).`
  );
  console.log(
    "If you used the placeholder auth id, update users.auth_id to your real Supabase auth user id."
  );
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());

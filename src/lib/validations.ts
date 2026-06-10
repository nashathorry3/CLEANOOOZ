import { z } from "zod";

// Shared Zod schemas – used by API routes (authoritative) and client forms.

export const registerSchema = z.object({
  companyName: z.string().min(2).max(100),
  name: z.string().min(2).max(100),
  email: z.string().email(),
  password: z.string().min(8).max(72),
});

export const clientSchema = z.object({
  companyName: z.string().min(1).max(200),
  contactPerson: z.string().max(200).optional().nullable(),
  email: z.string().email().optional().nullable().or(z.literal("")),
  phone: z.string().max(50).optional().nullable(),
  address: z.string().max(300).optional().nullable(),
  city: z.string().max(100).optional().nullable(),
  zip: z.string().max(10).optional().nullable(),
  notes: z.string().max(5000).optional().nullable(),
  isActive: z.boolean().optional(),
});

export const employeeSchema = z.object({
  firstName: z.string().min(1).max(100),
  lastName: z.string().min(1).max(100),
  email: z.string().email().optional().nullable().or(z.literal("")),
  phone: z.string().max(50).optional().nullable(),
  position: z.string().max(100).optional().nullable(),
  hourlyRate: z.coerce.number().min(0).max(10000).optional(),
  status: z.enum(["ACTIVE", "INACTIVE", "ON_LEAVE"]).optional(),
  notes: z.string().max(5000).optional().nullable(),
});

export const jobSchema = z.object({
  title: z.string().min(1).max(200),
  description: z.string().max(5000).optional().nullable(),
  clientId: z.string().min(1),
  scheduledAt: z.coerce.date(),
  endAt: z.coerce.date().optional().nullable(),
  address: z.string().max(300).optional().nullable(),
  clientNotes: z.string().max(5000).optional().nullable(),
  internalNotes: z.string().max(5000).optional().nullable(),
  price: z.coerce.number().min(0).max(1_000_000).optional().nullable(),
  employeeIds: z.array(z.string()).optional(),
});

export const jobUpdateSchema = jobSchema.partial().extend({
  status: z.enum(["SCHEDULED", "IN_PROGRESS", "COMPLETED", "CANCELLED"]).optional(),
});

export const checkInSchema = z.object({
  jobId: z.string().optional().nullable(),
  lat: z.coerce.number().min(-90).max(90).optional().nullable(),
  lng: z.coerce.number().min(-180).max(180).optional().nullable(),
});

export const checkOutSchema = z.object({
  lat: z.coerce.number().min(-90).max(90).optional().nullable(),
  lng: z.coerce.number().min(-180).max(180).optional().nullable(),
});

export const invoiceItemSchema = z.object({
  description: z.string().min(1).max(500),
  quantity: z.coerce.number().min(0).max(100000),
  unitPrice: z.coerce.number().min(0).max(1_000_000),
  jobId: z.string().optional().nullable(),
});

export const invoiceSchema = z.object({
  clientId: z.string().min(1),
  dueDate: z.coerce.date(),
  notes: z.string().max(5000).optional().nullable(),
  vatRate: z.coerce.number().min(0).max(100).optional(),
  items: z.array(invoiceItemSchema).min(1),
});

export const invoiceUpdateSchema = z.object({
  status: z.enum(["DRAFT", "SENT", "PAID", "OVERDUE"]).optional(),
  dueDate: z.coerce.date().optional(),
  notes: z.string().max(5000).optional().nullable(),
});

export const reportSchema = z.object({
  employeeNotes: z.string().max(10000).optional().nullable(),
  signedBy: z.string().max(200).optional().nullable(),
  // data URL of the signature PNG drawn on the canvas
  signatureDataUrl: z.string().startsWith("data:image/png").optional().nullable(),
});

export const companySchema = z.object({
  name: z.string().min(1).max(200),
  email: z.string().email().optional().nullable().or(z.literal("")),
  phone: z.string().max(50).optional().nullable(),
  address: z.string().max(300).optional().nullable(),
  city: z.string().max(100).optional().nullable(),
  zip: z.string().max(10).optional().nullable(),
  taxId: z.string().max(50).optional().nullable(),
  vatRate: z.coerce.number().min(0).max(100).optional(),
  iban: z.string().max(50).optional().nullable(),
  bic: z.string().max(20).optional().nullable(),
});

export const checkoutSchema = z.object({
  plan: z.enum(["BASIC", "TEAM", "BUSINESS"]),
});

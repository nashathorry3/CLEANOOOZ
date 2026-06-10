import "server-only";

/**
 * WhatsApp notification architecture (integration-ready stub).
 *
 * Intended production setup: WhatsApp Business Cloud API (Meta) or a
 * provider such as Twilio. Wire it up by:
 *  1. Adding WHATSAPP_API_TOKEN / WHATSAPP_PHONE_NUMBER_ID env vars
 *  2. Implementing `CloudApiWhatsAppProvider` below
 *  3. Calling `notifyJobAssigned` / `notifyJobReminder` from the job routes
 *     (ideally via a queue – e.g. Supabase cron, QStash or Inngest – so user
 *     requests never wait for the WhatsApp API)
 */

export type WhatsAppMessage = {
  to: string; // E.164, e.g. +4915123456789
  template: "job_assigned" | "job_reminder" | "invoice_sent";
  params: Record<string, string>;
};

export interface WhatsAppProvider {
  send(message: WhatsAppMessage): Promise<void>;
}

/** Default no-op provider: logs instead of sending. */
class LoggingWhatsAppProvider implements WhatsAppProvider {
  async send(message: WhatsAppMessage): Promise<void> {
    console.info("[whatsapp:stub]", message.template, "→", message.to, message.params);
  }
}

let provider: WhatsAppProvider = new LoggingWhatsAppProvider();

export function setWhatsAppProvider(p: WhatsAppProvider) {
  provider = p;
}

export async function notifyJobAssigned(params: {
  phone: string;
  employeeName: string;
  jobTitle: string;
  scheduledAt: Date;
}) {
  await provider.send({
    to: params.phone,
    template: "job_assigned",
    params: {
      name: params.employeeName,
      job: params.jobTitle,
      date: params.scheduledAt.toISOString(),
    },
  });
}

export async function notifyJobReminder(params: {
  phone: string;
  jobTitle: string;
  scheduledAt: Date;
}) {
  await provider.send({
    to: params.phone,
    template: "job_reminder",
    params: { job: params.jobTitle, date: params.scheduledAt.toISOString() },
  });
}

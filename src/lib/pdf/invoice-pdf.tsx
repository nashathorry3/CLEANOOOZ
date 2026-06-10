import "server-only";
import {
  Document,
  Page,
  Text,
  View,
  StyleSheet,
  renderToBuffer,
} from "@react-pdf/renderer";
import type { Company, Client, Invoice, InvoiceItem } from "@prisma/client";

const eur = (v: unknown) =>
  new Intl.NumberFormat("de-DE", { style: "currency", currency: "EUR" }).format(
    Number(v)
  );
const date = (d: Date) =>
  new Intl.DateTimeFormat("de-DE", { dateStyle: "medium" }).format(new Date(d));

const styles = StyleSheet.create({
  page: { padding: 48, fontSize: 10, fontFamily: "Helvetica", color: "#111" },
  senderLine: { fontSize: 8, color: "#666", marginBottom: 4 },
  header: { flexDirection: "row", justifyContent: "space-between", marginBottom: 32 },
  brand: { fontSize: 18, fontFamily: "Helvetica-Bold" },
  meta: { textAlign: "right", color: "#444" },
  title: { fontSize: 14, fontFamily: "Helvetica-Bold", marginBottom: 12 },
  table: { marginTop: 16 },
  row: {
    flexDirection: "row",
    borderBottomWidth: 0.5,
    borderBottomColor: "#ddd",
    paddingVertical: 6,
  },
  headRow: {
    flexDirection: "row",
    borderBottomWidth: 1,
    borderBottomColor: "#111",
    paddingVertical: 6,
    fontFamily: "Helvetica-Bold",
  },
  colDesc: { flex: 5 },
  colQty: { flex: 1, textAlign: "right" },
  colPrice: { flex: 2, textAlign: "right" },
  colAmount: { flex: 2, textAlign: "right" },
  totals: { marginTop: 12, alignSelf: "flex-end", width: 220 },
  totalRow: { flexDirection: "row", justifyContent: "space-between", paddingVertical: 3 },
  grand: {
    flexDirection: "row",
    justifyContent: "space-between",
    paddingVertical: 6,
    borderTopWidth: 1,
    borderTopColor: "#111",
    fontFamily: "Helvetica-Bold",
    fontSize: 12,
  },
  footer: {
    position: "absolute",
    bottom: 32,
    left: 48,
    right: 48,
    borderTopWidth: 0.5,
    borderTopColor: "#ccc",
    paddingTop: 8,
    fontSize: 8,
    color: "#666",
    flexDirection: "row",
    justifyContent: "space-between",
  },
});

export type InvoiceWithRelations = Invoice & {
  items: InvoiceItem[];
  client: Client;
};

function InvoicePdf({
  invoice,
  company,
}: {
  invoice: InvoiceWithRelations;
  company: Company;
}) {
  const companyAddress = [company.address, `${company.zip ?? ""} ${company.city ?? ""}`.trim()]
    .filter(Boolean)
    .join(" · ");

  return (
    <Document>
      <Page size="A4" style={styles.page}>
        <View style={styles.header}>
          <View>
            <Text style={styles.brand}>{company.name}</Text>
            {companyAddress ? <Text style={{ color: "#444" }}>{companyAddress}</Text> : null}
            {company.taxId ? (
              <Text style={{ color: "#444" }}>USt-IdNr.: {company.taxId}</Text>
            ) : null}
          </View>
          <View style={styles.meta}>
            <Text>Rechnungsnr.: {invoice.number}</Text>
            <Text>Rechnungsdatum: {date(invoice.issueDate)}</Text>
            <Text>Fällig am: {date(invoice.dueDate)}</Text>
          </View>
        </View>

        <Text style={styles.senderLine}>
          {company.name}
          {companyAddress ? ` · ${companyAddress}` : ""}
        </Text>
        <View style={{ marginBottom: 24 }}>
          <Text style={{ fontFamily: "Helvetica-Bold" }}>{invoice.client.companyName}</Text>
          {invoice.client.contactPerson ? <Text>{invoice.client.contactPerson}</Text> : null}
          {invoice.client.address ? <Text>{invoice.client.address}</Text> : null}
          <Text>
            {[invoice.client.zip, invoice.client.city].filter(Boolean).join(" ")}
          </Text>
        </View>

        <Text style={styles.title}>Rechnung {invoice.number}</Text>

        <View style={styles.table}>
          <View style={styles.headRow}>
            <Text style={styles.colDesc}>Beschreibung</Text>
            <Text style={styles.colQty}>Menge</Text>
            <Text style={styles.colPrice}>Einzelpreis</Text>
            <Text style={styles.colAmount}>Betrag</Text>
          </View>
          {invoice.items.map((item) => (
            <View key={item.id} style={styles.row}>
              <Text style={styles.colDesc}>{item.description}</Text>
              <Text style={styles.colQty}>{Number(item.quantity)}</Text>
              <Text style={styles.colPrice}>{eur(item.unitPrice)}</Text>
              <Text style={styles.colAmount}>{eur(item.amount)}</Text>
            </View>
          ))}
        </View>

        <View style={styles.totals}>
          <View style={styles.totalRow}>
            <Text>Nettobetrag</Text>
            <Text>{eur(invoice.netTotal)}</Text>
          </View>
          <View style={styles.totalRow}>
            <Text>zzgl. {Number(invoice.vatRate)}% USt.</Text>
            <Text>{eur(invoice.vatAmount)}</Text>
          </View>
          <View style={styles.grand}>
            <Text>Gesamtbetrag</Text>
            <Text>{eur(invoice.grossTotal)}</Text>
          </View>
        </View>

        {invoice.notes ? (
          <Text style={{ marginTop: 24, color: "#444" }}>{invoice.notes}</Text>
        ) : null}

        <Text style={{ marginTop: 24 }}>
          Bitte überweisen Sie den Gesamtbetrag bis zum {date(invoice.dueDate)}.
        </Text>

        <View style={styles.footer}>
          <View>
            <Text>{company.name}</Text>
            {company.email ? <Text>{company.email}</Text> : null}
            {company.phone ? <Text>{company.phone}</Text> : null}
          </View>
          <View>
            {company.iban ? <Text>IBAN: {company.iban}</Text> : null}
            {company.bic ? <Text>BIC: {company.bic}</Text> : null}
            {company.taxId ? <Text>USt-IdNr.: {company.taxId}</Text> : null}
          </View>
        </View>
      </Page>
    </Document>
  );
}

export async function renderInvoicePdf(
  invoice: InvoiceWithRelations,
  company: Company
): Promise<Buffer> {
  return renderToBuffer(<InvoicePdf invoice={invoice} company={company} />);
}

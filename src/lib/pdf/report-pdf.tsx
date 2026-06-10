import "server-only";
import {
  Document,
  Page,
  Text,
  View,
  Image,
  StyleSheet,
  renderToBuffer,
} from "@react-pdf/renderer";
import type { Client, Company, Job, JobReport } from "@prisma/client";

const dateTime = (d: Date) =>
  new Intl.DateTimeFormat("de-DE", { dateStyle: "medium", timeStyle: "short" }).format(
    new Date(d)
  );

const styles = StyleSheet.create({
  page: { padding: 48, fontSize: 10, fontFamily: "Helvetica", color: "#111" },
  brand: { fontSize: 16, fontFamily: "Helvetica-Bold" },
  title: { fontSize: 13, fontFamily: "Helvetica-Bold", marginTop: 24, marginBottom: 8 },
  label: { color: "#666", marginTop: 8 },
  section: { marginTop: 4 },
  photoGrid: { flexDirection: "row", flexWrap: "wrap", gap: 8, marginTop: 8 },
  photo: { width: 160, height: 120, objectFit: "cover", borderRadius: 4 },
  signature: { width: 220, height: 80, marginTop: 8, borderWidth: 0.5, borderColor: "#ccc" },
});

export type ReportPdfData = {
  job: Job & { client: Client };
  report: JobReport;
  company: Company;
  beforeUrls: string[];
  afterUrls: string[];
  signatureUrl: string | null;
};

function ReportPdf({ data }: { data: ReportPdfData }) {
  const { job, report, company, beforeUrls, afterUrls, signatureUrl } = data;
  return (
    <Document>
      <Page size="A4" style={styles.page}>
        <Text style={styles.brand}>{company.name}</Text>
        <Text style={styles.title}>Abschlussbericht – {job.title}</Text>

        <Text style={styles.label}>Kunde</Text>
        <Text style={styles.section}>{job.client.companyName}</Text>
        <Text style={styles.label}>Einsatzort</Text>
        <Text style={styles.section}>{job.address ?? job.client.address ?? "–"}</Text>
        <Text style={styles.label}>Geplant am</Text>
        <Text style={styles.section}>{dateTime(job.scheduledAt)}</Text>
        <Text style={styles.label}>Abgeschlossen am</Text>
        <Text style={styles.section}>{dateTime(report.completedAt)}</Text>

        {report.employeeNotes ? (
          <>
            <Text style={styles.label}>Notizen</Text>
            <Text style={styles.section}>{report.employeeNotes}</Text>
          </>
        ) : null}

        {beforeUrls.length > 0 ? (
          <>
            <Text style={styles.title}>Fotos vorher</Text>
            <View style={styles.photoGrid}>
              {beforeUrls.map((url) => (
                // eslint-disable-next-line jsx-a11y/alt-text
                <Image key={url} src={url} style={styles.photo} />
              ))}
            </View>
          </>
        ) : null}

        {afterUrls.length > 0 ? (
          <>
            <Text style={styles.title}>Fotos nachher</Text>
            <View style={styles.photoGrid}>
              {afterUrls.map((url) => (
                // eslint-disable-next-line jsx-a11y/alt-text
                <Image key={url} src={url} style={styles.photo} />
              ))}
            </View>
          </>
        ) : null}

        {signatureUrl ? (
          <>
            <Text style={styles.title}>Kundenunterschrift</Text>
            {/* eslint-disable-next-line jsx-a11y/alt-text */}
            <Image src={signatureUrl} style={styles.signature} />
            {report.signedBy ? (
              <Text style={styles.section}>
                {report.signedBy}
                {report.signedAt ? `, ${dateTime(report.signedAt)}` : ""}
              </Text>
            ) : null}
          </>
        ) : null}
      </Page>
    </Document>
  );
}

export async function renderReportPdf(data: ReportPdfData): Promise<Buffer> {
  return renderToBuffer(<ReportPdf data={data} />);
}

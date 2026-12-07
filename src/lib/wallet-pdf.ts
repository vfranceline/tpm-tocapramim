import type { jsPDF } from "jspdf";
import type { Athlete } from "@/data/demo";

export const WALLET_PDF_FOOTER_TEXT = "Documento demonstrativo · gerado localmente no dispositivo";

export type WalletCardData = {
  athleteId: string;
  name: string;
  initials: string;
  position: string;
  category: string;
  club: string;
  birthDate: string;
  tpmCode: string;
  year: string;
  bloodType: string;
  allergies: string;
  emergencyContact: string;
  responsibleProfessional: string;
};

type WalletAthleteMetadata = Omit<WalletCardData, "athleteId" | "name" | "initials" | "position">;

const DEFAULT_WALLET_METADATA: WalletAthleteMetadata = {
  category: "Sub-20",
  club: "Clube Exemplo FC",
  birthDate: "Não informada",
  tpmCode: "TPM00000",
  year: "2026",
  bloodType: "Não informado",
  allergies: "Nenhuma informada",
  emergencyContact: "Não informado",
  responsibleProfessional: "Equipe de Saúde TPM",
};

const ATHLETE_WALLET_METADATA: Record<string, WalletAthleteMetadata> = {
  camila: {
    category: "Sub-20",
    club: "Clube Exemplo FC",
    birthDate: "17/03/2006",
    tpmCode: "0RLD7MOY",
    year: "2026",
    bloodType: "O+",
    allergies: "Nenhuma informada",
    emergencyContact: "Responsável · (71) 99999-0000",
    responsibleProfessional: "Dra. Helena Duarte · Fisioterapia",
  },
  beatriz: {
    category: "Sub-20",
    club: "Clube Exemplo FC",
    birthDate: "04/08/2005",
    tpmCode: "4KBM9P2X",
    year: "2026",
    bloodType: "A+",
    allergies: "Nenhuma informada",
    emergencyContact: "Responsável · (11) 98888-1204",
    responsibleProfessional: "Dra. Helena Duarte · Fisioterapia",
  },
  larissa: {
    category: "Sub-20",
    club: "Clube Exemplo FC",
    birthDate: "22/11/2006",
    tpmCode: "7LPZ3Q8W",
    year: "2026",
    bloodType: "B+",
    allergies: "Nenhuma informada",
    emergencyContact: "Responsável · (21) 98765-4321",
    responsibleProfessional: "Dra. Helena Duarte · Fisioterapia",
  },
  dandara: {
    category: "Sub-20",
    club: "Clube Exemplo FC",
    birthDate: "09/05/2007",
    tpmCode: "9DLN6V4T",
    year: "2026",
    bloodType: "AB+",
    allergies: "Poeira e pólen (leve)",
    emergencyContact: "Responsável · (31) 99444-5566",
    responsibleProfessional: "Dra. Helena Duarte · Fisioterapia",
  },
  rafaela: {
    category: "Sub-20",
    club: "Clube Exemplo FC",
    birthDate: "14/02/2006",
    tpmCode: "2RGF8K1M",
    year: "2026",
    bloodType: "O-",
    allergies: "Nenhuma informada",
    emergencyContact: "Responsável · (71) 99111-2020",
    responsibleProfessional: "Dra. Helena Duarte · Fisioterapia",
  },
  isabela: {
    category: "Sub-20",
    club: "Clube Exemplo FC",
    birthDate: "28/07/2006",
    tpmCode: "5ISN3W7C",
    year: "2026",
    bloodType: "A+",
    allergies: "Nenhuma informada",
    emergencyContact: "Responsável · (11) 99222-3030",
    responsibleProfessional: "Dra. Helena Duarte · Fisioterapia",
  },
  mariana: {
    category: "Sub-20",
    club: "Clube Exemplo FC",
    birthDate: "03/10/2005",
    tpmCode: "8MRT4J9P",
    year: "2026",
    bloodType: "B+",
    allergies: "Nenhuma informada",
    emergencyContact: "Responsável · (21) 99333-4040",
    responsibleProfessional: "Dra. Helena Duarte · Fisioterapia",
  },
  fernanda: {
    category: "Sub-20",
    club: "Clube Exemplo FC",
    birthDate: "19/04/2006",
    tpmCode: "3FRR6H2Z",
    year: "2026",
    bloodType: "O+",
    allergies: "Nenhuma informada",
    emergencyContact: "Responsável · (31) 99444-5050",
    responsibleProfessional: "Dra. Helena Duarte · Fisioterapia",
  },
  juliana: {
    category: "Sub-20",
    club: "Clube Exemplo FC",
    birthDate: "11/09/2006",
    tpmCode: "6JLA5N8B",
    year: "2026",
    bloodType: "A-",
    allergies: "Anti-inflamatório AINE (leve)",
    emergencyContact: "Responsável · (41) 99555-6060",
    responsibleProfessional: "Dra. Helena Duarte · Fisioterapia",
  },
  gabriela: {
    category: "Sub-20",
    club: "Clube Exemplo FC",
    birthDate: "25/01/2007",
    tpmCode: "1GBC7Y4D",
    year: "2026",
    bloodType: "O+",
    allergies: "Nenhuma informada",
    emergencyContact: "Responsável · (51) 99666-7070",
    responsibleProfessional: "Dra. Helena Duarte · Fisioterapia",
  },
  sofia: {
    category: "Sub-20",
    club: "Clube Exemplo FC",
    birthDate: "07/06/2006",
    tpmCode: "4SFV9L3Q",
    year: "2026",
    bloodType: "AB-",
    allergies: "Nenhuma informada",
    emergencyContact: "Responsável · (61) 99777-8080",
    responsibleProfessional: "Dra. Helena Duarte · Fisioterapia",
  },
  helena: {
    category: "Sub-20",
    club: "Clube Exemplo FC",
    birthDate: "30/12/2005",
    tpmCode: "7HLK2M5R",
    year: "2026",
    bloodType: "B-",
    allergies: "Nenhuma informada",
    emergencyContact: "Responsável · (71) 99888-9090",
    responsibleProfessional: "Dra. Helena Duarte · Fisioterapia",
  },
  vitoria: {
    category: "Sub-20",
    club: "Clube Exemplo FC",
    birthDate: "16/03/2007",
    tpmCode: "2VTF8P6X",
    year: "2026",
    bloodType: "A+",
    allergies: "Nenhuma informada",
    emergencyContact: "Responsável · (81) 99123-4567",
    responsibleProfessional: "Dra. Helena Duarte · Fisioterapia",
  },
  aline: {
    category: "Sub-20",
    club: "Clube Exemplo FC",
    birthDate: "21/07/2006",
    tpmCode: "5ALB3T9W",
    year: "2026",
    bloodType: "O+",
    allergies: "Nenhuma informada",
    emergencyContact: "Responsável · (85) 99234-5678",
    responsibleProfessional: "Dra. Helena Duarte · Fisioterapia",
  },
  leticia: {
    category: "Sub-20",
    club: "Clube Exemplo FC",
    birthDate: "12/11/2007",
    tpmCode: "9LTO4V1N",
    year: "2026",
    bloodType: "B+",
    allergies: "Nenhuma informada",
    emergencyContact: "Responsável · (62) 99345-6789",
    responsibleProfessional: "Dra. Helena Duarte · Fisioterapia",
  },
};

export function getWalletCardData(
  athlete?: Pick<Athlete, "id" | "name" | "initials" | "position"> | null,
): WalletCardData {
  const athleteId = athlete?.id?.trim() || "atleta";
  const metadata = ATHLETE_WALLET_METADATA[athleteId] ?? DEFAULT_WALLET_METADATA;

  return {
    athleteId,
    name: athlete?.name?.trim() || "Atleta",
    initials: athlete?.initials?.trim() || "AT",
    position: athlete?.position?.trim() || "Elenco",
    ...metadata,
  };
}

export function getWalletPdfFilename(athleteId: string): string {
  const sanitized = athleteId
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9_-]+/g, "-")
    .replace(/^-+|-+$/g, "");
  return `carteira-tpm-${sanitized || "atleta"}.pdf`;
}

export type BuildWalletPdfOptions = {
  includeHealthSummary: boolean;
};

export type GenerateWalletPdfOptions = BuildWalletPdfOptions & {
  download?: boolean;
};

export type GeneratedWalletPdf = {
  blob: Blob;
  filename: string;
  pageCount: number;
  includeHealthSummary: boolean;
};

const PALETTE = {
  pageBg: [250, 248, 245] as const,
  cardBg: [255, 255, 255] as const,
  ink: [24, 24, 27] as const,
  muted: [95, 95, 102] as const,
  border: [212, 212, 216] as const,
  rose: [200, 70, 115] as const,
  blue: [46, 125, 166] as const,
  green: [29, 122, 95] as const,
};

function drawVectorQr(doc: jsPDF, x: number, y: number, size: number, seedText: string) {
  doc.setFillColor(...PALETTE.cardBg);
  doc.setDrawColor(...PALETTE.border);
  doc.setLineWidth(0.35);
  doc.roundedRect(x, y, size, size, 2.5, 2.5, "FD");

  const grid = 9;
  const padding = 2.6;
  const cell = (size - padding * 2) / grid;
  const isFinder = (r: number, c: number) =>
    (r < 3 && c < 3) || (r < 3 && c >= grid - 3) || (r >= grid - 3 && c < 3);

  let hash = 7;
  for (let i = 0; i < seedText.length; i++) {
    hash = (hash * 31 + seedText.charCodeAt(i)) % 997;
  }

  doc.setFillColor(...PALETTE.ink);
  for (let row = 0; row < grid; row++) {
    for (let col = 0; col < grid; col++) {
      const finder = isFinder(row, col);
      const centerFinderHole =
        (row === 1 && col === 1) ||
        (row === 1 && col === grid - 2) ||
        (row === grid - 2 && col === 1);
      const pseudoBit = (row * 13 + col * 7 + hash) % 5 < 2;
      if ((finder && !centerFinderHole) || (!finder && pseudoBit)) {
        doc.rect(x + padding + col * cell, y + padding + row * cell, cell * 0.88, cell * 0.88, "F");
      }
    }
  }
}

function drawPageChrome(doc: jsPDF, subtitle: string) {
  doc.setFillColor(...PALETTE.pageBg);
  doc.rect(0, 0, 210, 297, "F");

  doc.setFont("helvetica", "bold");
  doc.setFontSize(9.5);
  doc.setTextColor(...PALETTE.rose);
  doc.text("TPM · TOCA PRA MIM", 30, 22);

  doc.setFont("helvetica", "normal");
  doc.setFontSize(9.5);
  doc.setTextColor(...PALETTE.muted);
  doc.text(subtitle, 30, 28);

  doc.setFont("helvetica", "normal");
  doc.setFontSize(8.5);
  doc.setTextColor(...PALETTE.muted);
  doc.text(WALLET_PDF_FOOTER_TEXT, 105, 278, { align: "center" });
}

function drawCardShell(doc: jsPDF, yearBadge?: string) {
  doc.setFillColor(...PALETTE.cardBg);
  doc.setDrawColor(...PALETTE.border);
  doc.setLineWidth(0.45);
  doc.roundedRect(30, 38, 150, 206, 6, 6, "FD");

  // Subtle top color stripe honoring TPM palette
  doc.setFillColor(...PALETTE.rose);
  doc.roundedRect(30, 38, 150, 3.2, 2, 2, "F");
  doc.setFillColor(...PALETTE.cardBg);
  doc.rect(30, 40, 150, 2, "F");

  // Brand mark
  doc.setDrawColor(...PALETTE.border);
  doc.setFillColor(...PALETTE.pageBg);
  doc.roundedRect(42, 50, 10, 10, 2.2, 2.2, "FD");
  doc.setDrawColor(...PALETTE.rose);
  doc.setLineWidth(0.6);
  doc.line(44.2, 55.2, 46, 55.2);
  doc.line(46, 55.2, 47, 52.8);
  doc.line(47, 52.8, 48.2, 57.2);
  doc.line(48.2, 57.2, 49.8, 55.2);

  doc.setFont("times", "bold");
  doc.setFontSize(14);
  doc.setTextColor(...PALETTE.ink);
  doc.text("TPM", 55, 57);

  if (yearBadge) {
    doc.setDrawColor(...PALETTE.blue);
    doc.setLineWidth(0.5);
    doc.circle(160, 55, 8.5, "S");
    doc.setFont("courier", "bold");
    doc.setFontSize(9.5);
    doc.setTextColor(...PALETTE.blue);
    doc.text(yearBadge, 160, 56.2, { align: "center" });
  } else {
    doc.setFont("helvetica", "bold");
    doc.setFontSize(8.5);
    doc.setTextColor(...PALETTE.green);
    doc.text("DADOS SENSÍVEIS · LGPD", 168, 56.2, { align: "right" });
  }
}

function drawFrontPage(doc: jsPDF, cardData: WalletCardData, includeHealthSummary: boolean) {
  drawPageChrome(doc, "Portabilidade e Identidade Esportiva");
  drawCardShell(doc, cardData.year);

  doc.setFont("times", "bold");
  doc.setFontSize(16);
  doc.setTextColor(...PALETTE.ink);
  doc.text("Carteira de Saúde Esportiva", 42, 76);

  // Initials photo block
  doc.setFillColor(...PALETTE.pageBg);
  doc.setDrawColor(...PALETTE.blue);
  doc.setLineWidth(0.45);
  doc.roundedRect(42, 86, 36, 48, 4, 4, "FD");

  doc.setFont("times", "bold");
  doc.setFontSize(22);
  doc.setTextColor(...PALETTE.blue);
  doc.text(cardData.initials, 60, 113, { align: "center" });

  // Athlete identification block
  doc.setFont("times", "bold");
  doc.setFontSize(16);
  doc.setTextColor(...PALETTE.ink);
  const nameLines = doc.splitTextToSize(cardData.name, 82) as string[];
  doc.text(nameLines, 86, 94);

  let infoY = 94 + nameLines.length * 7 + 2;
  doc.setFont("helvetica", "normal");
  doc.setFontSize(10.5);
  doc.setTextColor(...PALETTE.muted);

  const metaLines = [
    `${cardData.position} · ${cardData.category}`,
    cardData.club,
    `Nasc. ${cardData.birthDate}`,
  ];
  for (const line of metaLines) {
    const wrapped = doc.splitTextToSize(line, 82) as string[];
    doc.text(wrapped, 86, infoY);
    infoY += wrapped.length * 5.6;
  }

  // Divider
  doc.setDrawColor(...PALETTE.border);
  doc.setLineWidth(0.3);
  doc.line(42, 148, 168, 148);

  // Validation block
  drawVectorQr(doc, 42, 158, 32, `${cardData.athleteId}:${cardData.tpmCode}`);

  doc.setFont("helvetica", "bold");
  doc.setFontSize(8.5);
  doc.setTextColor(...PALETTE.muted);
  doc.text("CÓD. TPM", 82, 167);

  doc.setFont("courier", "bold");
  doc.setFontSize(15);
  doc.setTextColor(...PALETTE.ink);
  doc.text(cardData.tpmCode, 82, 175);

  doc.setFont("helvetica", "normal");
  doc.setFontSize(8.5);
  doc.setTextColor(...PALETTE.muted);
  doc.text("Identificação esportiva local para demonstração", 82, 183);

  // LGPD scope pill
  const scopeLabel = includeHealthSummary
    ? "Escopo: identificação (frente) + resumo de saúde (verso)"
    : "Minimização LGPD: somente frente de identificação";
  const scopeColor = includeHealthSummary ? PALETTE.green : PALETTE.blue;

  doc.setFillColor(...PALETTE.pageBg);
  doc.setDrawColor(...scopeColor);
  doc.setLineWidth(0.35);
  doc.roundedRect(42, 206, 126, 12, 3, 3, "FD");
  doc.setFont("helvetica", "bold");
  doc.setFontSize(8.5);
  doc.setTextColor(...scopeColor);
  doc.text(scopeLabel, 105, 213.4, { align: "center" });

  doc.setFont("helvetica", "normal");
  doc.setFontSize(8);
  doc.setTextColor(...PALETTE.muted);
  doc.text("Documento portátil · Protegido pelo seu consentimento", 105, 232, { align: "center" });
}

function drawBackPage(doc: jsPDF, cardData: WalletCardData) {
  doc.addPage();
  drawPageChrome(doc, "Verso · Dados de segurança e saúde");
  drawCardShell(doc);

  doc.setFont("times", "bold");
  doc.setFontSize(15.5);
  doc.setTextColor(...PALETTE.ink);
  doc.text("Resumo de segurança e saúde", 42, 76);

  const fields: Array<{ label: string; value: string }> = [
    { label: "Tipo sanguíneo", value: cardData.bloodType },
    { label: "Alergias / Observações", value: cardData.allergies },
    { label: "Contato de emergência", value: cardData.emergencyContact },
    { label: "Profissional responsável", value: cardData.responsibleProfessional },
  ];

  let currentY = 88;
  for (const field of fields) {
    const valueLines = doc.splitTextToSize(field.value, 114) as string[];
    const boxHeight = Math.max(22, 12 + valueLines.length * 5.2);

    doc.setFillColor(...PALETTE.pageBg);
    doc.setDrawColor(...PALETTE.border);
    doc.setLineWidth(0.35);
    doc.roundedRect(42, currentY, 126, boxHeight, 3.2, 3.2, "FD");

    doc.setFont("helvetica", "normal");
    doc.setFontSize(8.5);
    doc.setTextColor(...PALETTE.muted);
    doc.text(field.label, 48, currentY + 7);

    doc.setFont("helvetica", "bold");
    doc.setFontSize(10.5);
    doc.setTextColor(...PALETTE.ink);
    doc.text(valueLines, 48, currentY + 14.5);

    currentY += boxHeight + 6;
  }

  doc.setFont("helvetica", "normal");
  doc.setFontSize(8);
  doc.setTextColor(...PALETTE.muted);
  doc.text("Documento portátil · Protegido pelo seu consentimento", 105, 232, { align: "center" });
}

export async function buildWalletPdfDocument(
  cardData: WalletCardData,
  options: BuildWalletPdfOptions,
): Promise<jsPDF> {
  const { jsPDF } = await import("jspdf");
  const doc = new jsPDF({
    orientation: "portrait",
    unit: "mm",
    format: "a4",
  });

  doc.setProperties({
    title: `Carteira da Atleta · ${cardData.name}`,
    subject: "Carteira de Saúde Esportiva (TPM)",
    creator: "TPM · Toca Pra Mim",
  });

  drawFrontPage(doc, cardData, options.includeHealthSummary);
  if (options.includeHealthSummary) {
    drawBackPage(doc, cardData);
  }

  return doc;
}

export async function createWalletPdfBlob(
  cardData: WalletCardData,
  options: BuildWalletPdfOptions,
): Promise<{ blob: Blob; filename: string; pageCount: number }> {
  const doc = await buildWalletPdfDocument(cardData, options);
  const blob = doc.output("blob");
  const filename = getWalletPdfFilename(cardData.athleteId);
  const pageCount = doc.getNumberOfPages();
  return { blob, filename, pageCount };
}

export function triggerWalletPdfDownload(blob: Blob, filename: string): void {
  const url = URL.createObjectURL(blob);
  try {
    const link = document.createElement("a");
    link.href = url;
    link.download = filename;
    link.rel = "noopener";
    link.style.display = "none";
    document.body.appendChild(link);
    link.click();
    link.remove();
  } finally {
    URL.revokeObjectURL(url);
  }
}

export async function generateWalletPdf(
  cardData: WalletCardData,
  options: GenerateWalletPdfOptions,
): Promise<GeneratedWalletPdf> {
  const { blob, filename, pageCount } = await createWalletPdfBlob(cardData, {
    includeHealthSummary: options.includeHealthSummary,
  });

  if (options.download !== false) {
    triggerWalletPdfDownload(blob, filename);
  }

  return {
    blob,
    filename,
    pageCount,
    includeHealthSummary: options.includeHealthSummary,
  };
}

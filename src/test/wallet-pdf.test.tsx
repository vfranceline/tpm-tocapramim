import type { ReactNode } from "react";
import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { createSeed, migrateDemoState } from "@/data/demo";
import { AthleteApp } from "@/features/tpm/athlete";
import { DemoProvider } from "@/features/tpm/store";
import * as walletPdf from "@/lib/wallet-pdf";
import { createWalletPdfBlob, getWalletCardData } from "@/lib/wallet-pdf";

vi.mock("@tanstack/react-router", () => ({
  Link: ({ children, to, ...props }: { children: ReactNode; to?: string }) => (
    <a href={to} {...props}>
      {children}
    </a>
  ),
  useNavigate: () => vi.fn(),
  ClientOnly: ({ children }: { children: ReactNode }) => <>{children}</>,
}));

vi.mock("@/lib/wallet-pdf", async (importOriginal) => {
  const original = await importOriginal<typeof import("@/lib/wallet-pdf")>();
  return {
    ...original,
    generateWalletPdf: vi.fn(original.generateWalletPdf),
  };
});

const originalCreateObjectURL = Object.getOwnPropertyDescriptor(URL, "createObjectURL");
const originalRevokeObjectURL = Object.getOwnPropertyDescriptor(URL, "revokeObjectURL");

let downloadedBlob: Blob | undefined;
let downloadedFilename = "";

function openWallet() {
  fireEvent.click(screen.getByRole("button", { name: "Identidade" }));
  fireEvent.click(screen.getByRole("button", { name: "Acessar carteira" }));
}

function walletFor(athleteId: string) {
  const athlete = createSeed().athletes.find((item) => item.id === athleteId);
  expect(athlete).toBeDefined();
  return getWalletCardData(athlete);
}

function readBlobText(blob: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      if (!(reader.result instanceof ArrayBuffer)) {
        reject(new Error("PDF Blob não pôde ser lido."));
        return;
      }
      resolve(new TextDecoder("windows-1252").decode(reader.result));
    };
    reader.onerror = () => reject(reader.error);
    reader.readAsArrayBuffer(blob);
  });
}

beforeEach(() => {
  downloadedBlob = undefined;
  downloadedFilename = "";
  Object.defineProperty(URL, "createObjectURL", {
    configurable: true,
    writable: true,
    value: vi.fn((blob: Blob) => {
      downloadedBlob = blob;
      return "blob:wallet-pdf";
    }),
  });
  Object.defineProperty(URL, "revokeObjectURL", {
    configurable: true,
    writable: true,
    value: vi.fn(),
  });
  vi.spyOn(HTMLAnchorElement.prototype, "click").mockImplementation(function (
    this: HTMLAnchorElement,
  ) {
    downloadedFilename = this.download;
  });
});

afterEach(() => {
  cleanup();
  localStorage.clear();
  vi.restoreAllMocks();
  vi.mocked(walletPdf.generateWalletPdf).mockClear();

  if (originalCreateObjectURL) {
    Object.defineProperty(URL, "createObjectURL", originalCreateObjectURL);
  } else {
    Reflect.deleteProperty(URL, "createObjectURL");
  }
  if (originalRevokeObjectURL) {
    Object.defineProperty(URL, "revokeObjectURL", originalRevokeObjectURL);
  } else {
    Reflect.deleteProperty(URL, "revokeObjectURL");
  }
});

describe("athlete wallet PDF export", () => {
  it("migrates new and existing access-log event types", () => {
    const seed = createSeed();
    const migrated = migrateDemoState(
      {
        ...seed,
        accessLog: [
          {
            id: "export-1",
            athleteId: "camila",
            viewer: "Camila · Atleta",
            dataViewed: "Carteira PDF",
            accessedAt: "2026-12-07T10:00:00.000Z",
            event: "exported",
          },
          {
            id: "consent-1",
            athleteId: "camila",
            viewer: "Camila",
            dataViewed: "Consentimento atualizado",
            accessedAt: "2026-12-07T09:00:00.000Z",
            event: "consent",
          },
        ],
      },
      2,
    );

    expect(migrated?.accessLog.map((item) => item.event)).toEqual(["exported", "consent"]);
  });

  it("downloads a real, two-page PDF for the active athlete and logs the export", async () => {
    render(
      <DemoProvider>
        <AthleteApp />
      </DemoProvider>,
    );
    openWallet();

    const downloadButton = screen.getByRole("button", { name: "Baixar carteira em PDF" });
    expect(screen.queryByRole("button", { name: /PDF assinado/i })).not.toBeInTheDocument();

    fireEvent.click(downloadButton);
    expect(downloadButton).toHaveAttribute("aria-busy", "true");
    expect(downloadButton).toBeDisabled();
    const notice = await screen.findByText("Carteira em PDF baixada no dispositivo.");
    expect(notice.closest('[role="status"]')).toHaveAttribute("aria-live", "polite");
    expect(downloadButton).toHaveAttribute("aria-busy", "false");
    expect(downloadButton).toBeEnabled();

    const cardData = walletFor("camila");
    expect(downloadedFilename).toBe("carteira-tpm-camila.pdf");
    expect(downloadedBlob).toBeInstanceOf(Blob);
    expect(downloadedBlob).toBeDefined();
    const downloadedContent = await readBlobText(downloadedBlob as Blob);
    expect(downloadedContent.startsWith("%PDF-")).toBe(true);

    const generated = await createWalletPdfBlob(cardData, { includeHealthSummary: true });
    const fullDocument = await readBlobText(generated.blob);
    expect(generated.pageCount).toBe(2);
    expect(fullDocument).toContain(cardData.name);
    expect(fullDocument).toContain(cardData.tpmCode);
    expect(fullDocument).toContain(cardData.bloodType);
    expect(fullDocument).toContain("99999-0000");
    expect(fullDocument).toContain("Responsável");
    expect(fullDocument).toContain("Documento demonstrativo");
    expect(generated.filename).toBe("carteira-tpm-camila.pdf");

    await waitFor(() => {
      const saved = JSON.parse(localStorage.getItem("tpm-demo-v2") ?? "{}") as {
        accessLog: Array<Record<string, string>>;
      };
      expect(saved.accessLog).toContainEqual(
        expect.objectContaining({
          athleteId: "camila",
          viewer: `${cardData.name} · Atleta`,
          event: "exported",
          dataViewed: expect.stringContaining("frente e resumo de saúde"),
        }),
      );
    });
  });

  it("omits all health and emergency details when the privacy option is unchecked", async () => {
    render(
      <DemoProvider>
        <AthleteApp />
      </DemoProvider>,
    );
    openWallet();
    const option = screen.getByRole("checkbox", {
      name: "Incluir resumo de saúde e contato de emergência (verso)",
    });
    fireEvent.click(option);
    expect(option).toHaveAttribute("data-state", "unchecked");

    fireEvent.click(screen.getByRole("button", { name: "Baixar carteira em PDF" }));
    await screen.findByText("Carteira em PDF baixada no dispositivo.");

    const cardData = walletFor("camila");
    const generated = await createWalletPdfBlob(cardData, { includeHealthSummary: false });
    const documentText = await readBlobText(generated.blob);
    expect(generated.pageCount).toBe(1);
    expect(documentText).toContain(cardData.name);
    expect(documentText).toContain(cardData.tpmCode);
    expect(documentText).not.toContain(cardData.bloodType);
    expect(documentText).not.toContain(cardData.allergies);
    expect(documentText).not.toContain(cardData.emergencyContact);
    expect(documentText).not.toContain(cardData.responsibleProfessional);
    expect(documentText).toContain("Documento demonstrativo");
  });

  it("updates the visible card and exported PDF data when the active athlete changes", async () => {
    render(
      <DemoProvider>
        <AthleteApp />
      </DemoProvider>,
    );

    fireEvent.change(screen.getByRole("combobox", { name: "Selecionar atleta da demonstração" }), {
      target: { value: "dandara" },
    });
    openWallet();
    const cardData = walletFor("dandara");
    expect(screen.getAllByText(cardData.name).length).toBeGreaterThan(0);
    fireEvent.click(screen.getByRole("button", { name: "Mostrar verso da carteira" }));
    expect(screen.getByText("Poeira e pólen (leve)")).toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: "Baixar carteira em PDF" }));
    await screen.findByText("Carteira em PDF baixada no dispositivo.");

    expect(downloadedFilename).toBe("carteira-tpm-dandara.pdf");
    expect(downloadedBlob).toBeDefined();
    const downloadedContent = await readBlobText(downloadedBlob as Blob);
    expect(downloadedContent).toContain(cardData.name);
    expect(downloadedContent).toContain(cardData.tpmCode);
  });

  it("announces generation errors and restores the download button", async () => {
    vi.mocked(walletPdf.generateWalletPdf).mockRejectedValueOnce(new Error("jsPDF unavailable"));
    render(
      <DemoProvider>
        <AthleteApp />
      </DemoProvider>,
    );
    openWallet();

    const downloadButton = screen.getByRole("button", { name: "Baixar carteira em PDF" });
    fireEvent.click(downloadButton);
    expect(downloadButton).toHaveAttribute("aria-busy", "true");

    expect(await screen.findByRole("alert")).toHaveTextContent(
      "Não foi possível gerar o PDF da carteira neste dispositivo. Tente novamente.",
    );
    expect(downloadButton).toHaveAttribute("aria-busy", "false");
    expect(downloadButton).toBeEnabled();
  });

  it("provides unique wallet card metadata for all 15 seeded athletes", () => {
    const seed = createSeed();
    expect(seed.athletes).toHaveLength(15);

    const cards = seed.athletes.map((athlete) => getWalletCardData(athlete));
    for (const card of cards) {
      expect(card.tpmCode).not.toBe("TPM00000");
      expect(card.birthDate).not.toBe("Não informada");
      expect(card.bloodType).not.toBe("Não informado");
      expect(card.emergencyContact).not.toBe("Não informado");
    }
    expect(new Set(cards.map((card) => card.tpmCode)).size).toBe(15);
  });
});

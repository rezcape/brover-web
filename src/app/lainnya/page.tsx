"use client";

import React, { Suspense, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import {
  ArrowLeft,
  Bell,
  BookOpen,
  Check,
  ChevronRight,
  CloudOff,
  FileText,
  House,
  LogOut,
  MapPin,
  MessageCircle,
  Moon,
  OctagonAlert,
  Pencil,
  Play,
  Plus,
  Printer,
  Radio,
  Search,
  Settings,
  ShieldCheck,
  Smartphone,
  Sparkles,
  Sun,
  Trash2,
  User,
  WifiOff,
  X,
} from "lucide-react";
import { LogoMark } from "@/components/brand/Logo";
import { RoverControlModal } from "@/components/domain/RoverControlSheet";
import {
  Button,
  InputField,
  type RiskStatus,
  StatusBadge,
} from "@/components/ui/primitives";
import { computeBarnSummary } from "@/lib/brover-ai";
import {
  type BarnProfile,
  type BroilerStrain,
  type HouseType,
  getBarnZoneTelemetry,
  getCycleDayFromDoc,
  getStrainStandardByAge,
  useBroverStore,
} from "@/lib/store";

type SectionTab = "menu" | "kandang" | "laporan" | "kamus" | "akun";

const STRAIN_OPTIONS: BroilerStrain[] = ["Cobb 500", "Ross 308"];
const HOUSE_TYPE_OPTIONS: HouseType[] = ["Closed house", "Open house"];

type GuideCategory =
  | "Feses Berdarah"
  | "Feses Cair & Sekam"
  | "Warna Abnormal";

type DiseaseGuide = {
  slug: string;
  name: string;
  category: GuideCategory;
  shortSign: string;
  visibleSigns: string[];
  fieldSteps: string[];
  urgentWhen: string[];
};

/**
 * Validated Feces & Litter Triage Dictionary (Manual Penyakit Unggas Ditjen PKH Kementan RI
 * & Dr. drh. Atin Supiyani, M.Si., RGB floor camera indicators, strict zero antibiotic dosing).
 */
const DISEASE_GUIDES: DiseaseGuide[] = [
  {
    slug: "koksidiosis",
    name: "Koksidiosis (Feses Berdarah)",
    category: "Feses Berdarah",
    shortSign:
      "Bercak merah segar atau cokelat kemerahan berlendir pada feses di atas sekam",
    visibleSigns: [
      "Feses bercampur bercak merah segar, merah bata, atau lendir kemerahan di lantai sekam",
      "Sering teramati di sekitar area sekam yang mulai basah atau padat dekat jalur minum",
      "Jumlah titik feses kemerahan bertambah pada beberapa petak zona yang berdekatan",
    ],
    fieldSteps: [
      "Periksa langsung titik feses kemerahan di zona yang ditandai kamera RGB",
      "Cek apakah bercak serupa muncul di zona lain serta periksa kebersihan air minum",
      "Angkat sekam basah, tambahkan sekam kering bersih, dan catat sebaran titik untuk dokter hewan",
    ],
    urgentWhen: [
      "Kandidat feses berdarah ditemukan di lebih dari satu zona kandang",
      "Sebaran bercak merah segar meluas cepat disertai kenaikan jumlah ayam mati dibanding kemarin",
    ],
  },
  {
    slug: "kolibasilosis",
    name: "Diare Cair & Sekam Lembap (Kolibasilosis)",
    category: "Feses Cair & Sekam",
    shortSign:
      "Feses encer kekuningan atau keputihan yang cepat membuat sekam basah dan menggumpal",
    visibleSigns: [
      "Feses tampak sangat encer kekuningan atau berair tanpa bentuk padat normal",
      "Sekam di sekitar titik temuan cepat gelap, lembap, dan menggumpal basah",
      "Tren amonia lantai cenderung meningkat saat sekam basah tidak segera diganti",
    ],
    fieldSteps: [
      "Cek kebocoran nipple atau tempat minum serta kebersihan air minum hari ini",
      "Angkat gumpalan sekam basah lalu taburi sekam kering yang bersih secara merata",
      "Pantau kondisi feses 2 sampai 3 jam berikutnya dan simpan bukti RGB untuk dokter hewan",
    ],
    urgentWhen: [
      "Feses cair dan sekam basah meluas di banyak jalur meski tempat minum tidak bocor",
      "Bau kandang berubah asam menyengat disertai penurunan konsumsi pakan harian",
    ],
  },
  {
    slug: "nd",
    name: "Kotoran Hijau Encer (Indikasi ND / Pencernaan)",
    category: "Warna Abnormal",
    shortSign:
      "Feses encer berwarna hijau tua atau putih-kehijauan tidak wajar di lantai sekam",
    visibleSigns: [
      "Feses encer berwarna hijau tua atau hijau kekuningan bercampur cairan putih",
      "Beberapa titik feses kehijauan muncul berdekatan pada jalur kandang yang sama",
      "Sisa pakan di tempat pakan berkurang lebih lambat dari target umur hari ini",
    ],
    fieldSteps: [
      "Batasi keluar-masuk orang ke zona temuan dan jangan memindahkan alat antar kandang",
      "Dokumentasikan beberapa titik feses hijau encer lewat konsol Inspeksi Live RGB",
      "Siapkan catatan umur hari DOC dan riwayat vaksinasi lengkap untuk dokter hewan",
    ],
    urgentWhen: [
      "Kotoran hijau encer ditemukan serentak di beberapa zona dalam satu hari",
      "Terjadi lonjakan kematian mendadak dalam hitungan jam di kandang yang sama",
    ],
  },
  {
    slug: "gumboro",
    name: "Kotoran Putih Kapur (Indikasi Gumboro / IBD)",
    category: "Warna Abnormal",
    shortSign:
      "Feses encer keputihan seperti air kapur pada ayam broiler umur 2 sampai 4 minggu",
    visibleSigns: [
      "Feses tampak encer putih keruh seperti kapur atau berlendir putih di permukaan sekam",
      "Sering teramati terkumpul di area istirahat pada umur 14 sampai 28 hari",
      "Permukaan sekam tampak kotor bercak putih menyebar di beberapa petak zona",
    ],
    fieldSteps: [
      "Jaga suhu dan kelembapan kandang tetap nyaman sesuai standar umur strain",
      "Pastikan air minum bersih mudah dijangkau dan tambahkan sekam kering di area lembap",
      "Catat hari ke-berapa ciri feses putih kapur mulai muncul untuk konsultasi dokter hewan",
    ],
    urgentWhen: [
      "Bercak feses putih kapur muncul serentak di banyak zona pada umur 14 sampai 28 hari",
      "Angka deplesi harian meningkat tajam dalam 24 jam terakhir",
    ],
  },
];

function deriveBarnStatus(barn: BarnProfile): RiskStatus {
  const zones = getBarnZoneTelemetry(barn).flat();
  if (zones.some((z) => z.status === "Bahaya")) return "Bahaya";
  if (zones.some((z) => z.status === "Waspada")) return "Waspada";
  return "Aman";
}

function formatIdDecimal(val: number, digits = 1): string {
  return val.toFixed(digits).replace(".", ",");
}

/* ============================================================================
 * LOCK-SCREEN PHONE NOTIFICATION PREVIEW MODAL
 * ============================================================================ */
function LockScreenPreviewModal({
  open,
  onClose,
}: {
  open: boolean;
  onClose: () => void;
}) {
  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [open, onClose]);

  if (!open) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Contoh notifikasi HP terkunci"
      onClick={onClose}
      className="fixed inset-0 z-50 bg-[#0E1A14]/65 backdrop-blur-xs flex items-center justify-center p-4"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-[360px] rounded-[36px] bg-gradient-to-b from-[#132A1F] via-[#1B3B2B] to-[#0F2118] border-4 border-[#2D4B3B] p-6 text-white shadow-2xl flex flex-col gap-6"
      >
        <div className="flex items-center justify-between text-[12px] text-white/80">
          <span>07.33</span>
          <button
            type="button"
            onClick={onClose}
            className="min-h-11 px-4 rounded-full bg-white/15 hover:bg-white/25 text-white text-[12px] font-semibold transition-colors duration-200 cursor-pointer focus-ring-on-dark"
          >
            Tutup
          </button>
        </div>

        <div className="text-center py-2">
          <p className="text-[13px] text-[#CFE2D4] font-medium">
            Rabu, 25 November
          </p>
          <p className="font-display font-extrabold text-[54px] leading-none tracking-tight mt-1">
            07.33
          </p>
        </div>

        {/* Notification Card */}
        <Link
          href="/temuan?zona=B"
          onClick={onClose}
          className="rounded-[22px] bg-[var(--bg-surface)] text-[var(--text-primary)] p-4 shadow-lg flex flex-col gap-2 transition-colors duration-200 focus-ring-on-dark"
        >
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <LogoMark size="sm" />
              <span className="text-[12px] font-extrabold tracking-tight text-[var(--text-brand)]">
                BROVER
              </span>
            </div>
            <span className="text-[11px] text-[var(--text-secondary)]">
              sekarang
            </span>
          </div>
          <p className="font-display font-bold text-[15px] text-[var(--text-primary)]">
            Zona B perlu dicek pagi ini
          </p>
          <p className="text-[13px] leading-5 text-[var(--text-secondary)]">
            Ditemukan kandidat kotoran berdarah di 3 titik berdekatan. Ketuk
            untuk melihat video RGB & langkah cek.
          </p>
        </Link>

        <p className="text-center text-[11px] text-white/75 leading-4">
          Hanya temuan penting & cuaca terik yang membunyikan HP. Temuan ringan
          disimpan tenang di aplikasi.
        </p>
      </div>
    </div>
  );
}

/* ============================================================================
 * MAIN LAINNYA SINGLE-ROUTE COMPONENT
 * ============================================================================ */
function LainnyaView() {
  const router = useRouter();
  const searchParams = useSearchParams();

  const rawTab = searchParams.get("buka") as SectionTab | null;
  const activeTab: SectionTab =
    rawTab && ["menu", "kandang", "laporan", "kamus", "akun"].includes(rawTab)
      ? rawTab
      : "menu";
  const topicParam = searchParams.get("topik");

  const {
    theme,
    toggleTheme,
    user,
    logout,
    barns,
    activeBarnId,
    setActiveBarnId,
    updateBarn,
    deleteBarn,
    updateAbkNote,
    findings,
    vetContact,
    saveVetContact,
    offlineSimulated,
    setOfflineSimulated,
    toggleEmptyDemoState,
    notificationPrefs,
    updateNotificationPrefs,
    activeLearningCount,
    offlineQueueCount,
  } = useBroverStore();

  const activeBarn =
    barns.find((b) => b.id === activeBarnId) ?? barns[0] ?? null;

  // Sub-states
  const [roverOpen, setRoverOpen] = useState(false);
  const [lockPreviewOpen, setLockPreviewOpen] = useState(false);

  // Barn edit / delete states
  const [editingBarn, setEditingBarn] = useState<BarnProfile | null>(null);
  const [editingBirdCountInput, setEditingBirdCountInput] = useState("");
  const [barnToDelete, setBarnToDelete] = useState<BarnProfile | null>(null);
  const [abkSavedToast, setAbkSavedToast] = useState(false);

  const startEditingBarn = (barn: BarnProfile) => {
    setEditingBarn(barn);
    setEditingBirdCountInput(String(barn.birdCount));
  };

  // Report states
  const [reportBarnId, setReportBarnId] = useState(activeBarn?.id ?? "kandang-a");
  const [reportPeriod, setReportPeriod] = useState<"ini" | "lalu">("ini");

  // Dictionary states
  const [searchQuery, setSearchQuery] = useState("");
  const [categoryFilter, setCategoryFilter] = useState<
    "Semua" | GuideCategory
  >("Semua");
  const initialSlug =
    topicParam && DISEASE_GUIDES.some((g) => g.slug === topicParam)
      ? topicParam
      : "koksidiosis";
  const [selectedSlug, setSelectedSlug] = useState<string>(initialSlug);
  const [mobileShowGuideDetail, setMobileShowGuideDetail] = useState(
    Boolean(topicParam && DISEASE_GUIDES.some((g) => g.slug === topicParam))
  );

  // Vet contact quick edit in Akun
  const [vetNameInput, setVetNameInput] = useState(
    vetContact?.name ?? "Dr. drh. Atin Supiyani, M.Si."
  );
  const [vetWaInput, setVetWaInput] = useState(
    vetContact?.whatsapp ?? "6281380002026"
  );
  const [vetError, setVetError] = useState("");
  const [vetSavedToast, setVetSavedToast] = useState(false);

  useEffect(() => {
    if (vetContact) {
      setVetNameInput(vetContact.name);
      setVetWaInput(vetContact.whatsapp);
    }
  }, [vetContact]);

  useEffect(() => {
    if (topicParam && DISEASE_GUIDES.some((g) => g.slug === topicParam)) {
      setSelectedSlug(topicParam);
      setMobileShowGuideDetail(true);
    }
  }, [topicParam]);

  useEffect(() => {
    if (activeBarn) setReportBarnId(activeBarn.id);
  }, [activeBarn]);

  useEffect(() => {
    if (!barnToDelete) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") setBarnToDelete(null);
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [barnToDelete]);

  const navigateTab = (next: SectionTab, extraTopic?: string) => {
    if (next === "menu") {
      router.push("/lainnya");
    } else if (extraTopic) {
      router.push(`/lainnya?buka=${next}&topik=${extraTopic}`);
    } else {
      router.push(`/lainnya?buka=${next}`);
    }
  };

  const filteredGuides = useMemo(() => {
    return DISEASE_GUIDES.filter((g) => {
      const matchCat =
        categoryFilter === "Semua" || g.category === categoryFilter;
      const q = searchQuery.trim().toLowerCase();
      const matchQ =
        !q ||
        g.name.toLowerCase().includes(q) ||
        g.shortSign.toLowerCase().includes(q) ||
        g.visibleSigns.some((s) => s.toLowerCase().includes(q));
      return matchCat && matchQ;
    });
  }, [categoryFilter, searchQuery]);

  const activeGuide =
    filteredGuides.find((g) => g.slug === selectedSlug) ??
    DISEASE_GUIDES.find((g) => g.slug === selectedSlug) ??
    DISEASE_GUIDES[0];

  const reportBarn = useMemo(
    () => barns.find((b) => b.id === reportBarnId) ?? activeBarn,
    [barns, reportBarnId, activeBarn]
  );

  const reportZones = useMemo(
    () => (reportBarn ? getBarnZoneTelemetry(reportBarn).flat() : []),
    [reportBarn]
  );

  const reportBarnFindings = useMemo(
    () =>
      reportBarn ? findings.filter((f) => f.barnId === reportBarn.id) : [],
    [findings, reportBarn]
  );

  const reportSummary = useMemo(() => {
    if (!reportBarn) return null;
    return computeBarnSummary(reportBarn, reportZones, reportBarnFindings);
  }, [reportBarn, reportZones, reportBarnFindings]);

  if (!activeBarn || !reportBarn || !reportSummary) return null;

  const reportDay = getCycleDayFromDoc(reportBarn.docEntryDate);
  const reportAgeStandard = getStrainStandardByAge(reportDay, reportBarn.strain);
  const ageStandard = getStrainStandardByAge(
    getCycleDayFromDoc(activeBarn.docEntryDate),
    activeBarn.strain
  );

  const sanitationDoneCount = [
    reportBarn.sanitation.brushedLitter,
    reportBarn.sanitation.sprayedDisinfectant,
    reportBarn.sanitation.driedBeforeDock,
  ].filter(Boolean).length;

  const askVetAboutGuide = (guide: DiseaseGuide) => {
    const phone = vetContact?.whatsapp ?? "6281380002026";
    const text = `Selamat pagi, Dok. Saya ingin konsultasi tanda awal "${guide.name}" untuk ${activeBarn.name} (${activeBarn.strain}, hari ke-${getCycleDayFromDoc(
      activeBarn.docEntryDate
    )}). Mohon arahannya, Dok.`;
    window.open(
      `https://wa.me/${phone}?text=${encodeURIComponent(text)}`,
      "_blank",
      "noopener,noreferrer"
    );
  };

  const shareReportViaWa = () => {
    const phone = vetContact?.whatsapp ?? "";
    const findingsText =
      reportBarnFindings.length > 0
        ? reportBarnFindings
            .slice(0, 5)
            .map((f) => `  - Zona ${f.zone}: ${f.title} (${f.shortMeta})`)
            .join("\n")
        : "  - Tidak ada temuan abnormal tercatat.";

    const text =
      `Ringkasan Pemantauan ${reportBarn.name} (${reportBarn.location}) · ${reportBarn.strain} (${reportBarn.houseType}) · Hari ke-${reportDay}, populasi ${reportBarn.birdCount.toLocaleString("id-ID")} ekor:\n` +
      `• Temuan perlu dicek: ${reportSummary.pendingCount} dari ${reportBarnFindings.length} catatan\n` +
      `• Suhu rata-rata: ${formatIdDecimal(reportSummary.avgTempC)} °C (puncak ${formatIdDecimal(reportSummary.peakTempC)} °C di Zona ${reportSummary.peakZoneCode}, ${reportSummary.overallThermalFit})\n` +
      `• Kelembapan rata-rata: ${reportSummary.avgHumidityPct}% · THI puncak: ${formatIdDecimal(reportSummary.maxThi)} (${reportSummary.thiInfo.label})\n` +
      `• Tren NH3: ${reportSummary.worstAmmoniaTrend} · Estimasi FCR: ${formatIdDecimal(reportSummary.fcrEstimate, 2)}\n` +
      `• Catatan harian: deplesi ${reportBarn.abkNote.depletionBirds} ekor, sampel bobot ${reportBarn.abkNote.sampledWeightG} g (target ${reportAgeStandard.targetWeightG} g)\n` +
      `• Daftar temuan:\n${findingsText}`;

    const base = phone ? `https://wa.me/${phone}` : "https://wa.me/";
    window.open(
      `${base}?text=${encodeURIComponent(text)}`,
      "_blank",
      "noopener,noreferrer"
    );
  };

  return (
    <div className="flex flex-col gap-6">
      {/* SUB-PAGE BACK BREADCRUMB WHEN INSIDE A PANEL */}
      {activeTab !== "menu" && (
        <div className="flex items-center justify-between gap-3 print:hidden">
          <button
            type="button"
            onClick={() => navigateTab("menu")}
            className="min-h-11 pr-4 rounded-full text-[14px] font-semibold text-[var(--text-secondary)] hover:text-[var(--text-primary)] inline-flex items-center gap-2 transition-colors duration-200 cursor-pointer focus-ring-brand"
          >
            <ArrowLeft className="size-4" />
            <span>Kembali ke Menu Lainnya</span>
          </button>

          {/* Quick horizontal switcher on desktop */}
          <div className="hidden md:inline-flex items-center gap-1 p-1 rounded-full bg-[var(--bg-surface)] border border-[var(--border-subtle)]">
            {(
              [
                { id: "kandang", label: "Kandang Saya" },
                { id: "laporan", label: "Laporan" },
                { id: "kamus", label: "Kamus Gejala" },
                { id: "akun", label: "Akun & Pengaturan" },
              ] as const
            ).map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => navigateTab(item.id)}
                className={`h-9 px-3.5 rounded-full text-[12px] font-semibold transition-colors duration-200 cursor-pointer focus-ring-brand ${
                  activeTab === item.id
                    ? "bg-[var(--bg-brand)] text-[var(--text-on-brand)]"
                    : "text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
                }`}
              >
                {item.label}
              </button>
            ))}
          </div>
        </div>
      )}

      {/* ====================================================================
       * MENU LAINNYA HUB (5 Calm Tactile Cards)
       * ==================================================================== */}
      {activeTab === "menu" && (
        <div className="flex flex-col gap-6">
          <div className="px-1">
            <p className="text-[13px] font-medium text-[var(--text-secondary)]">
              Kelola kandang, ringkasan siklus, & panduan gejala
            </p>
            <h1 className="font-display font-extrabold text-[30px] sm:text-[34px] leading-tight tracking-[-0.6px] text-[var(--text-primary)]">
              Lainnya
            </h1>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {[
              {
                title: "Kandang Saya",
                desc: `${barns.length} kandang terdaftar · ubah info, strain & catatan harian`,
                Icon: House,
                tone: "bg-[var(--status-aman-bg)] text-[var(--status-aman-fg)]",
                onClick: () => navigateTab("kandang"),
              },
              {
                title: "Laporan Siklus",
                desc: "Ringkasan dinamis untuk dokter hewan atau mitra",
                Icon: FileText,
                tone: "bg-[var(--bg-brand-subtle)] text-[var(--text-brand)]",
                onClick: () => navigateTab("laporan"),
              },
              {
                title: "Kamus Gejala Feses & Sekam",
                desc: "Ciri feses abnormal & langkah cek di kandang (Kementan RI)",
                Icon: BookOpen,
                tone: "bg-[var(--surface-tint-sekam)] text-[var(--text-sekam-strong)]",
                onClick: () => navigateTab("kamus"),
              },
              {
                title: "Rover Kandang",
                desc: `Baterai ${activeBarn.deviceBattery ?? 84}% · diperbarui ${
                  activeBarn.lastSyncedAt ?? "07.42"
                }`,
                Icon: Radio,
                tone: "bg-[#163A2A] text-[#6EE7B7]",
                onClick: () => setRoverOpen(true),
              },
              {
                title: "Akun & Pengaturan",
                desc: "Kontak dokter hewan, kalibrasi AI, & mode tanpa internet",
                Icon: Settings,
                tone: "bg-[var(--bg-subtle)] text-[var(--text-primary)]",
                onClick: () => navigateTab("akun"),
              },
            ].map((card) => {
              const CardIcon = card.Icon;
              return (
                <button
                  key={card.title}
                  type="button"
                  onClick={card.onClick}
                  className="group rounded-[26px] bg-[var(--bg-surface)] border border-[var(--border-subtle)] hover:border-[var(--hijau-400)] p-6 text-left elevation-card flex flex-col justify-between gap-5 transition-colors duration-200 cursor-pointer focus-ring-brand"
                >
                  <div className="flex items-center justify-between w-full">
                    <div
                      className={`size-12 rounded-full flex items-center justify-center ${card.tone}`}
                    >
                      <CardIcon className="size-5" aria-hidden="true" />
                    </div>
                    <span className="size-8 rounded-full bg-[var(--bg-subtle)] group-hover:bg-[var(--bg-brand-subtle)] flex items-center justify-center text-[var(--text-secondary)] group-hover:text-[var(--text-brand)] transition-colors">
                      <ChevronRight className="size-4" />
                    </span>
                  </div>
                  <div>
                    <h2 className="font-display font-bold text-[19px] text-[var(--text-primary)]">
                      {card.title}
                    </h2>
                    <p className="text-[13px] leading-5 text-[var(--text-secondary)] mt-1">
                      {card.desc}
                    </p>
                  </div>
                </button>
              );
            })}
          </div>
        </div>
      )}

      {/* ====================================================================
       * KANDANG SAYA + EDIT (WITH STRAIN & HOUSE TYPE) + DELETE + DAILY NOTE
       * ==================================================================== */}
      {activeTab === "kandang" && (
        <div className="flex flex-col gap-6">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3 px-1">
            <div>
              <p className="text-[13px] text-[var(--text-secondary)]">
                {barns.length} kandang tersimpan
              </p>
              <h1 className="font-display font-extrabold text-[28px] sm:text-[32px] text-[var(--text-primary)]">
                Kandang Saya
              </h1>
            </div>
            <Link
              href="/setup/kandang"
              className="inline-flex items-center justify-center gap-2 h-11 px-4 rounded-[var(--radius-md)] bg-[var(--bg-brand)] hover:bg-[var(--bg-brand-hover)] active:bg-[var(--bg-brand-hover)] text-[var(--text-on-brand)] text-[14px] leading-5 font-semibold transition-colors duration-200 select-none focus-ring-brand"
            >
              <Plus className="size-4 shrink-0" aria-hidden="true" />
              <span>Tambah Kandang</span>
            </Link>
          </div>

          {/* Inline Edit Form */}
          {editingBarn ? (
            <div className="rounded-[var(--radius-2xl)] bg-[var(--bg-surface)] border border-[var(--border-subtle)] p-6 sm:p-8 max-w-[680px] shadow-[0_12px_32px_-16px_rgba(24,34,29,0.06)] flex flex-col gap-5">
              <div className="flex items-center justify-between">
                <h2 className="font-display font-bold text-[22px] text-[var(--text-primary)]">
                  Ubah {editingBarn.name}
                </h2>
                <button
                  type="button"
                  aria-label="Tutup form ubah kandang"
                  onClick={() => setEditingBarn(null)}
                  className="size-11 rounded-full bg-[var(--bg-canvas)] hover:bg-[var(--bg-subtle)] flex items-center justify-center text-[var(--text-primary)] transition-colors duration-200 cursor-pointer focus-ring-brand"
                >
                  <X className="size-4" />
                </button>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <InputField
                  label="Nama kandang"
                  value={editingBarn.name}
                  onChange={(e) =>
                    setEditingBarn({ ...editingBarn, name: e.target.value })
                  }
                />
                <InputField
                  label="Lokasi"
                  value={editingBarn.location}
                  rightIcon={<MapPin className="size-4" />}
                  onChange={(e) =>
                    setEditingBarn({ ...editingBarn, location: e.target.value })
                  }
                />
                <InputField
                  label="Jumlah ayam (ekor)"
                  type="number"
                  min={100}
                  inputMode="numeric"
                  value={editingBirdCountInput}
                  onChange={(e) => {
                    const raw = e.target.value;
                    setEditingBirdCountInput(raw);
                    setEditingBarn({
                      ...editingBarn,
                      birdCount: Number.parseInt(raw, 10) || 0,
                    });
                  }}
                />
                <InputField
                  label="Tanggal ayam masuk (DOC)"
                  type="date"
                  value={editingBarn.docEntryDate}
                  onChange={(e) =>
                    setEditingBarn({
                      ...editingBarn,
                      docEntryDate: e.target.value,
                    })
                  }
                />

                {/* Strain Selector */}
                <div className="flex flex-col gap-1.5">
                  <span className="text-[14px] leading-5 font-semibold text-[var(--text-primary)]">
                    Bibit ayam (Strain)
                  </span>
                  <div
                    role="group"
                    aria-label="Bibit ayam strain"
                    className="grid grid-cols-2 gap-1.5 p-1 rounded-[12px] bg-[var(--bg-subtle)] border border-[var(--border-subtle)]"
                  >
                    {STRAIN_OPTIONS.map((strain) => {
                      const active = editingBarn.strain === strain;
                      return (
                        <button
                          key={strain}
                          type="button"
                          aria-pressed={active}
                          onClick={() =>
                            setEditingBarn({ ...editingBarn, strain })
                          }
                          className={`min-h-11 px-3 rounded-[9px] text-[13px] font-semibold transition-colors duration-200 cursor-pointer focus-ring-brand ${
                            active
                              ? "bg-[var(--bg-brand)] text-[var(--text-on-brand)] shadow-xs"
                              : "text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
                          }`}
                        >
                          {strain}
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* House Type Selector */}
                <div className="flex flex-col gap-1.5">
                  <span className="text-[14px] leading-5 font-semibold text-[var(--text-primary)]">
                    Tipe kandang
                  </span>
                  <div
                    role="group"
                    aria-label="Tipe kandang"
                    className="grid grid-cols-2 gap-1.5 p-1 rounded-[12px] bg-[var(--bg-subtle)] border border-[var(--border-subtle)]"
                  >
                    {HOUSE_TYPE_OPTIONS.map((houseType) => {
                      const active = editingBarn.houseType === houseType;
                      return (
                        <button
                          key={houseType}
                          type="button"
                          aria-pressed={active}
                          onClick={() =>
                            setEditingBarn({ ...editingBarn, houseType })
                          }
                          className={`min-h-11 px-3 rounded-[9px] text-[13px] font-semibold transition-colors duration-200 cursor-pointer focus-ring-brand ${
                            active
                              ? "bg-[var(--bg-brand)] text-[var(--text-on-brand)] shadow-xs"
                              : "text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
                          }`}
                        >
                          {houseType}
                        </button>
                      );
                    })}
                  </div>
                </div>
              </div>

              <div className="pt-2 border-t border-[var(--border-subtle)] flex flex-wrap items-center justify-between gap-3">
                {barns.length > 1 ? (
                  <Button
                    type="button"
                    variant="Ghost"
                    leftIcon={
                      <Trash2 className="size-4 text-[var(--status-bahaya-fg)]" />
                    }
                    onClick={() => {
                      setBarnToDelete(editingBarn);
                      setEditingBarn(null);
                    }}
                    className="!text-[var(--status-bahaya-fg)]"
                  >
                    Hapus kandang ini
                  </Button>
                ) : (
                  <span />
                )}

                <div className="flex items-center gap-2.5">
                  <Button
                    type="button"
                    variant="Outline"
                    onClick={() => setEditingBarn(null)}
                  >
                    Batal
                  </Button>
                  <Button
                    type="button"
                    variant="Primary"
                    leftIcon={<Check className="size-4" />}
                    onClick={() => {
                      const parsedCount =
                        Number.parseInt(editingBirdCountInput, 10) || 0;
                      updateBarn(editingBarn.id, {
                        name: editingBarn.name.trim() || "Kandang",
                        location: editingBarn.location.trim() || "Bogor",
                        birdCount: Math.max(100, parsedCount),
                        docEntryDate: editingBarn.docEntryDate,
                        strain: editingBarn.strain,
                        houseType: editingBarn.houseType,
                      });
                      setEditingBarn(null);
                    }}
                  >
                    Simpan Perubahan
                  </Button>
                </div>
              </div>
            </div>
          ) : (
            /* Barn Cards List (Status derived dynamically from getBarnZoneTelemetry) */
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {barns.map((b) => {
                const isCurrent = b.id === activeBarn.id;
                const day = getCycleDayFromDoc(b.docEntryDate);
                const status = deriveBarnStatus(b);
                return (
                  <div
                    key={b.id}
                    className={`rounded-[26px] bg-[var(--bg-surface)] border p-6 flex flex-col justify-between gap-5 shadow-[0_8px_24px_-14px_rgba(24,34,29,0.05)] ${
                      isCurrent
                        ? "border-[var(--bg-brand)] ring-2 ring-[var(--bg-brand)]/15"
                        : "border-[var(--border-subtle)]"
                    }`}
                  >
                    <div className="flex items-start justify-between gap-3">
                      <div className="flex items-start gap-3.5">
                        <div className="size-11 rounded-full bg-[var(--bg-brand-subtle)] text-[var(--text-brand)] flex items-center justify-center shrink-0 mt-0.5">
                          <House className="size-5" aria-hidden="true" />
                        </div>
                        <div>
                          <div className="flex items-center gap-2 flex-wrap">
                            <h2 className="font-display font-bold text-[19px] text-[var(--text-primary)]">
                              {b.name}
                            </h2>
                            {isCurrent && (
                              <span className="px-2.5 py-0.5 rounded-full bg-[var(--bg-brand)] text-[var(--text-on-brand)] text-[11px] font-semibold">
                                Sedang dibuka
                              </span>
                            )}
                          </div>
                          <p className="text-[13px] text-[var(--text-secondary)] mt-1">
                            Hari ke-{day} · {b.strain} · {b.houseType}
                          </p>
                          <p className="text-[12px] text-[var(--text-secondary)] mt-0.5">
                            {b.birdCount.toLocaleString("id-ID")} ekor ·{" "}
                            {b.location}
                          </p>
                        </div>
                      </div>
                      <StatusBadge status={status} />
                    </div>

                    <div className="flex flex-wrap items-center gap-2.5 pt-2 border-t border-[var(--border-subtle)]">
                      {!isCurrent && (
                        <Button
                          type="button"
                          variant="Secondary"
                          size="Small"
                          onClick={() => setActiveBarnId(b.id)}
                        >
                          Buka Kandang
                        </Button>
                      )}
                      <Button
                        type="button"
                        variant="Outline"
                        size="Small"
                        leftIcon={<Pencil className="size-3.5" />}
                        onClick={() => startEditingBarn(b)}
                      >
                        Ubah
                      </Button>
                      {barns.length > 1 && (
                        <Button
                          type="button"
                          variant="Ghost"
                          size="Small"
                          leftIcon={
                            <Trash2 className="size-3.5 text-[var(--status-bahaya-fg)]" />
                          }
                          onClick={() => setBarnToDelete(b)}
                          className="!text-[var(--status-bahaya-fg)]"
                        >
                          Hapus
                        </Button>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          )}

          {/* Optional Simple Daily Worker Note */}
          <div className="rounded-[var(--radius-2xl)] bg-[var(--bg-surface)] border border-[var(--border-subtle)] p-6 sm:p-7 flex flex-col gap-4">
            <div className="flex items-start justify-between gap-3 flex-wrap">
              <div>
                <h2 className="font-display font-bold text-[19px] text-[var(--text-primary)]">
                  Catatan Harian Kandang (Opsional)
                </h2>
                <p className="text-[13px] text-[var(--text-secondary)]">
                  Untuk {activeBarn.name} ({activeBarn.strain}) · Target bobot
                  umur ini sekitar{" "}
                  <strong>{ageStandard.targetWeightG} gram/ekor</strong> (pakan{" "}
                  {ageStandard.feedType})
                </p>
              </div>
              {abkSavedToast && (
                <span
                  role="status"
                  aria-live="polite"
                  className="px-3 py-1 rounded-full bg-[var(--status-aman-bg)] text-[var(--status-aman-fg)] text-[12px] font-semibold"
                >
                  Tersimpan otomatis
                </span>
              )}
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <InputField
                label="Ayam mati / afkir hari ini (ekor)"
                type="number"
                value={String(activeBarn.abkNote.depletionBirds)}
                onChange={(e) => {
                  updateAbkNote({
                    depletionBirds: Math.max(0, Number(e.target.value) || 0),
                  });
                  setAbkSavedToast(true);
                }}
              />
              <InputField
                label="Rata-rata timbang sampel (gram)"
                type="number"
                value={String(activeBarn.abkNote.sampledWeightG)}
                onChange={(e) => {
                  updateAbkNote({
                    sampledWeightG: Math.max(0, Number(e.target.value) || 0),
                  });
                  setAbkSavedToast(true);
                }}
              />
              <InputField
                label="Pakan terpakai hari ini (kg)"
                type="number"
                value={String(activeBarn.abkNote.feedKgToday)}
                onChange={(e) => {
                  updateAbkNote({
                    feedKgToday: Math.max(0, Number(e.target.value) || 0),
                  });
                  setAbkSavedToast(true);
                }}
              />
            </div>
          </div>
        </div>
      )}

      {/* ====================================================================
       * LAPORAN SIKLUS (100% Dynamic Settings Left + Printable Preview Right)
       * ==================================================================== */}
      {activeTab === "laporan" && (
        <div className="grid grid-cols-1 lg:grid-cols-[360px_1fr] gap-6 items-start">
          {/* Left Controls (Hidden when printing) */}
          <div className="rounded-[var(--radius-2xl)] bg-[var(--bg-surface)] border border-[var(--border-subtle)] p-6 flex flex-col gap-5 print:hidden">
            <div>
              <h1 className="font-display font-extrabold text-[26px] text-[var(--text-primary)]">
                Laporan Siklus
              </h1>
              <p className="text-[13px] text-[var(--text-secondary)] mt-0.5">
                Ringkasan dinamis dari telemetri dan temuan terbaru untuk dokter
                hewan atau pemilik kandang
              </p>
            </div>

            <div className="flex flex-col gap-1.5">
              <label
                htmlFor="report-barn"
                className="text-[13px] font-semibold text-[var(--text-primary)]"
              >
                Pilih kandang
              </label>
              <select
                id="report-barn"
                value={reportBarn.id}
                onChange={(e) => setReportBarnId(e.target.value)}
                className="h-11 px-3.5 rounded-[12px] border border-[var(--border-input)] bg-[var(--bg-surface)] text-[14px] font-medium text-[var(--text-primary)] cursor-pointer focus-ring-brand"
              >
                {barns.map((b) => (
                  <option key={b.id} value={b.id}>
                    {b.name} ({b.strain} · {b.location})
                  </option>
                ))}
              </select>
            </div>

            <div className="flex flex-col gap-1.5">
              <span className="text-[13px] font-semibold text-[var(--text-primary)]">
                Periode
              </span>
              <div className="grid grid-cols-2 gap-1.5 p-1 rounded-[14px] bg-[var(--bg-subtle)]">
                {(
                  [
                    { id: "ini", label: "Siklus ini" },
                    { id: "lalu", label: "Siklus lalu" },
                  ] as const
                ).map((p) => (
                  <button
                    key={p.id}
                    type="button"
                    onClick={() => setReportPeriod(p.id)}
                    className={`min-h-11 rounded-[10px] text-[13px] font-semibold transition-colors duration-200 cursor-pointer focus-ring-brand ${
                      reportPeriod === p.id
                        ? "bg-[var(--bg-surface)] text-[var(--text-brand)] shadow-xs"
                        : "text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
                    }`}
                  >
                    {p.label}
                  </button>
                ))}
              </div>
            </div>

            <div className="flex flex-col gap-2.5 pt-2">
              <Button
                type="button"
                variant="Primary"
                fullWidth
                leftIcon={<MessageCircle className="size-4" />}
                onClick={shareReportViaWa}
              >
                Kirim via WhatsApp
              </Button>
              <Button
                type="button"
                variant="Outline"
                fullWidth
                leftIcon={<Printer className="size-4" />}
                onClick={() => window.print()}
              >
                Cetak / Simpan PDF
              </Button>
            </div>
          </div>

          {/* Right Live Printable Sheet (100% Dynamic) */}
          <div className="rounded-[var(--radius-2xl)] bg-[var(--bg-surface)] border border-[var(--border-subtle)] p-6 sm:p-9 shadow-[0_14px_36px_-18px_rgba(24,34,29,0.06)] print:border-0 print:shadow-none print:p-0 flex flex-col gap-6">
            <div className="flex items-start justify-between gap-4 pb-5 border-b border-[var(--border-subtle)] flex-wrap">
              <div className="flex items-center gap-3">
                <LogoMark size="md" />
                <div>
                  <p className="text-[12px] font-bold uppercase tracking-wider text-[var(--text-brand)]">
                    Ringkasan Pemantauan Kandang
                  </p>
                  <h2 className="font-display font-extrabold text-[24px] text-[var(--text-primary)]">
                    {reportBarn.name} ·{" "}
                    {reportPeriod === "ini"
                      ? `Hari ke-${reportDay}`
                      : "Arsip Siklus Sebelumnya"}
                  </h2>
                  <p className="text-[12px] text-[var(--text-secondary)] mt-0.5">
                    {reportBarn.strain} · {reportBarn.houseType} · Fase{" "}
                    {reportAgeStandard.phase} (pakan{" "}
                    {reportAgeStandard.feedType})
                  </p>
                </div>
              </div>
              <div className="text-right">
                <span className="text-[12px] font-semibold text-[var(--text-primary)] block">
                  {reportBarn.location}
                </span>
                <span className="text-[11px] text-[var(--text-secondary)]">
                  Sinkron terakhir: {reportBarn.lastSyncedAt ?? "Belum sinkron"}
                </span>
              </div>
            </div>

            {reportPeriod === "lalu" && (
              <div className="rounded-[16px] bg-[var(--surface-tint-sekam)] border border-[var(--border-tint-sekam)] px-4 py-3 text-[13px] text-[var(--text-sekam-strong)]">
                Arsip siklus panen sebelumnya belum tersimpan di perangkat
                lokal ini. Data aktif di bawah tetap menampilkan profil serta
                telemetri siklus berjalan untuk {reportBarn.name}.
              </div>
            )}

            {/* 4 Dynamic Summary Metrics */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
              {[
                {
                  val: `${reportSummary.pendingCount} / ${reportBarnFindings.length}`,
                  label: "Temuan perlu dicek",
                },
                {
                  val: formatIdDecimal(reportSummary.maxThi),
                  label: `THI puncak (${reportSummary.thiInfo.status})`,
                },
                {
                  val: formatIdDecimal(reportSummary.fcrEstimate, 2),
                  label: `Estimasi FCR (${reportBarn.strain})`,
                },
                {
                  val: `${sanitationDoneCount}/3`,
                  label: "Sanitasi roda Rover",
                },
              ].map((stat) => (
                <div
                  key={stat.label}
                  className="rounded-[18px] bg-[var(--bg-canvas)] border border-[var(--border-subtle)] p-4"
                >
                  <p className="font-display font-extrabold text-[22px] sm:text-[24px] text-[var(--text-primary)]">
                    {stat.val}
                  </p>
                  <p className="text-[12px] text-[var(--text-secondary)] mt-0.5">
                    {stat.label}
                  </p>
                </div>
              ))}
            </div>

            {/* Dynamic Findings & Comfort Summary */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="rounded-[20px] border border-[var(--border-subtle)] bg-[var(--bg-canvas)]/50 p-4 flex flex-col gap-2">
                <h3 className="font-display font-bold text-[15px] text-[var(--text-primary)]">
                  Temuan Feses & Sekam Tercatat ({reportBarnFindings.length})
                </h3>
                {reportBarnFindings.length === 0 ? (
                  <p className="text-[13px] leading-6 text-[var(--text-secondary)]">
                    Belum ada temuan gejala abnormal tercatat untuk{" "}
                    {reportBarn.name}.
                  </p>
                ) : (
                  <ul className="text-[13px] leading-6 text-[var(--text-primary)] list-disc pl-4 flex flex-col gap-1">
                    {reportBarnFindings.map((f) => {
                      const valNote =
                        f.validation === "normal"
                          ? " · Terlihat normal"
                          : f.validation === "dilaporkan"
                            ? " · Dilaporkan"
                            : f.validation === "akan-dicek"
                              ? " · Akan dicek"
                              : "";
                      return (
                        <li key={f.id}>
                          <strong>Zona {f.zone}:</strong> {f.title} (
                          {f.shortMeta}) · {f.status} · {f.time}
                          {valNote}
                        </li>
                      );
                    })}
                  </ul>
                )}
              </div>

              <div className="rounded-[20px] border border-[var(--border-subtle)] bg-[var(--bg-canvas)]/50 p-4 flex flex-col gap-2">
                <h3 className="font-display font-bold text-[15px] text-[var(--text-primary)]">
                  Kondisi Udara, THI & Catatan Harian
                </h3>
                <ul className="text-[13px] leading-6 text-[var(--text-primary)] list-disc pl-4 flex flex-col gap-1">
                  <li>
                    Suhu rata-rata:{" "}
                    <strong>{formatIdDecimal(reportSummary.avgTempC)} °C</strong>{" "}
                    (puncak {formatIdDecimal(reportSummary.peakTempC)} °C di
                    Zona {reportSummary.peakZoneCode} ·{" "}
                    {reportSummary.overallThermalFit})
                  </li>
                  <li>
                    Kelembapan rata-rata:{" "}
                    <strong>{reportSummary.avgHumidityPct}%</strong> · THI
                    puncak: <strong>{formatIdDecimal(reportSummary.maxThi)}</strong>{" "}
                    ({reportSummary.thiInfo.label})
                  </li>
                  <li>
                    Tren gas NH3:{" "}
                    <strong>{reportSummary.worstAmmoniaTrend}</strong> · Zona
                    prioritas:{" "}
                    {reportSummary.criticalZones.length > 0
                      ? reportSummary.criticalZones.join(", ")
                      : "Semua zona aman"}
                  </li>
                  <li>
                    Bibit {reportBarn.strain} ({reportBarn.houseType}) ·
                    Populasi {reportBarn.birdCount.toLocaleString("id-ID")} ekor
                    · Deplesi {reportBarn.abkNote.depletionBirds} ekor · Sampel{" "}
                    {reportBarn.abkNote.sampledWeightG} g (target{" "}
                    {reportAgeStandard.targetWeightG} g) · Estimasi FCR{" "}
                    {formatIdDecimal(reportSummary.fcrEstimate, 2)}
                  </li>
                </ul>
              </div>
            </div>

            <p className="text-[12px] text-[var(--text-secondary)] pt-2 border-t border-[var(--border-subtle)]">
              Catatan: Ringkasan pemantauan awal kandang untuk membantu
              pemeriksaan dokter hewan, bukan hasil diagnosis laboratorium.
            </p>
          </div>
        </div>
      )}

      {/* ====================================================================
       * KAMUS GEJALA PENYAKIT (Master-Detail, Zero Dosing)
       * ==================================================================== */}
      {activeTab === "kamus" && (
        <div className="flex flex-col gap-5">
          <div
            className={`flex flex-col gap-4 ${
              mobileShowGuideDetail ? "hidden lg:flex" : "flex"
            }`}
          >
            <div className="px-1">
              <p className="text-[13px] text-[var(--text-secondary)]">
                Sumber: Manual Penyakit Unggas Kementan RI · Bukan pengganti
                dokter hewan
              </p>
              <h1 className="font-display font-extrabold text-[28px] sm:text-[32px] text-[var(--text-primary)]">
                Kamus Gejala Feses & Sekam
              </h1>
            </div>

            {/* Search + Category Pills */}
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="relative flex-1 max-w-[420px]">
                <Search className="size-4 text-[var(--text-secondary)] absolute left-4 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  type="search"
                  aria-label="Cari ciri feses atau indikasi"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Cari ciri feses, misal: berdarah, hijau, encer, putih..."
                  className="w-full h-11 pl-10 pr-4 rounded-full bg-[var(--bg-surface)] border border-[var(--border-input)] text-[14px] text-[var(--text-primary)] placeholder:text-[var(--text-secondary)] focus:outline-none focus:border-2 focus:border-[var(--ring)]"
                />
              </div>

              <div className="flex items-center gap-1.5 flex-wrap">
                {(
                  [
                    "Semua",
                    "Feses Berdarah",
                    "Feses Cair & Sekam",
                    "Warna Abnormal",
                  ] as const
                ).map(
                  (cat) => (
                    <button
                      key={cat}
                      type="button"
                      onClick={() => setCategoryFilter(cat)}
                      className={`min-h-11 px-4 rounded-full text-[13px] font-semibold transition-colors duration-200 cursor-pointer focus-ring-brand ${
                        categoryFilter === cat
                          ? "bg-[var(--bg-brand)] text-[var(--text-on-brand)]"
                          : "bg-[var(--bg-surface)] border border-[var(--border-subtle)] text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
                      }`}
                    >
                      {cat}
                    </button>
                  )
                )}
              </div>
            </div>
          </div>

          {/* Master-Detail Grid */}
          <div className="grid grid-cols-1 lg:grid-cols-[360px_1fr] gap-6 items-start">
            {/* List */}
            <div
              className={`flex flex-col gap-2.5 ${
                mobileShowGuideDetail ? "hidden lg:flex" : "flex"
              }`}
            >
              {filteredGuides.length === 0 ? (
                <div className="rounded-[22px] bg-[var(--bg-surface)] border border-[var(--border-subtle)] p-6 text-center flex flex-col items-center gap-3">
                  <p className="font-display font-bold text-[16px] text-[var(--text-primary)]">
                    Gejala tidak ditemukan
                  </p>
                  <p className="text-[13px] leading-5 text-[var(--text-secondary)]">
                    Tidak ada panduan penyakit yang cocok dengan kata kunci atau
                    kategori yang dipilih.
                  </p>
                  <Button
                    type="button"
                    variant="Outline"
                    size="Small"
                    onClick={() => {
                      setSearchQuery("");
                      setCategoryFilter("Semua");
                    }}
                  >
                    Reset pencarian
                  </Button>
                </div>
              ) : (
                filteredGuides.map((g) => {
                  const selected = activeGuide.slug === g.slug;
                  return (
                    <button
                      key={g.slug}
                      type="button"
                      onClick={() => {
                        setSelectedSlug(g.slug);
                        setMobileShowGuideDetail(true);
                      }}
                      className={`w-full text-left rounded-[22px] p-4 border transition-colors duration-200 flex items-center justify-between gap-3 cursor-pointer focus-ring-brand ${
                        selected
                          ? "bg-[var(--bg-surface)] border-[var(--bg-brand)] ring-2 ring-[var(--bg-brand)]/15 shadow-xs"
                          : "bg-[var(--bg-surface)] border-[var(--border-subtle)] hover:border-[var(--hijau-400)]"
                      }`}
                    >
                      <div className="min-w-0">
                        <span className="inline-block px-2.5 py-0.5 rounded-full bg-[var(--bg-subtle)] text-[11px] font-semibold text-[var(--text-secondary)] mb-1.5">
                          {g.category}
                        </span>
                        <p className="font-display font-bold text-[16px] text-[var(--text-primary)]">
                          {g.name}
                        </p>
                        <p className="text-[12px] text-[var(--text-secondary)] mt-0.5 line-clamp-2">
                          {g.shortSign}
                        </p>
                      </div>
                      <ChevronRight className="size-4 text-[var(--text-secondary)] shrink-0" />
                    </button>
                  );
                })
              )}
            </div>

            {/* Detail (3 Calm Blocks: Tanda, Langkah Cek, Kapan Hubungi Dokter) */}
            <div
              key={activeGuide.slug}
              className={`rounded-[var(--radius-2xl)] bg-[var(--bg-surface)] border border-[var(--border-subtle)] p-6 sm:p-8 shadow-[0_14px_36px_-16px_rgba(24,34,29,0.06)] flex-col gap-5 animate-enter ${
                mobileShowGuideDetail ? "flex" : "hidden lg:flex"
              }`}
            >
              <button
                type="button"
                onClick={() => setMobileShowGuideDetail(false)}
                className="lg:hidden self-start min-h-11 pr-3 text-[13px] font-semibold text-[var(--text-brand)] inline-flex items-center gap-1.5 cursor-pointer focus-ring-brand"
              >
                <ArrowLeft className="size-4" />
                <span>Semua daftar kamus</span>
              </button>

              <div>
                <span className="px-3 py-1 rounded-full bg-[var(--bg-brand-subtle)] text-[var(--text-brand)] text-[12px] font-semibold">
                  Kategori {activeGuide.category}
                </span>
                <h2 className="font-display font-extrabold text-[24px] sm:text-[28px] text-[var(--text-primary)] mt-2">
                  {activeGuide.name}
                </h2>
                <p className="text-[14px] text-[var(--text-secondary)] mt-1">
                  {activeGuide.shortSign}
                </p>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="rounded-[20px] bg-[var(--bg-canvas)] border border-[var(--border-subtle)] p-5 flex flex-col gap-2.5">
                  <h3 className="font-display font-bold text-[16px] text-[var(--text-primary)]">
                    Tanda yang terlihat
                  </h3>
                  <ul className="flex flex-col gap-2 text-[14px] leading-5 text-[var(--text-primary)] list-disc pl-4">
                    {activeGuide.visibleSigns.map((s, idx) => (
                      <li key={idx}>{s}</li>
                    ))}
                  </ul>
                </div>

                <div className="rounded-[20px] bg-[var(--bg-canvas)] border border-[var(--border-subtle)] p-5 flex flex-col gap-2.5">
                  <h3 className="font-display font-bold text-[16px] text-[var(--text-primary)]">
                    Langkah cek di kandang
                  </h3>
                  <ol className="flex flex-col gap-2.5">
                    {activeGuide.fieldSteps.map((step, idx) => (
                      <li
                        key={idx}
                        className="flex items-start gap-2.5 text-[14px] leading-5 text-[var(--text-primary)]"
                      >
                        <span className="size-5 rounded-full bg-[var(--bg-brand)] text-[var(--text-on-brand)] text-[11px] font-bold flex items-center justify-center shrink-0 mt-0.5">
                          {idx + 1}
                        </span>
                        <span>{step}</span>
                      </li>
                    ))}
                  </ol>
                </div>
              </div>

              <div className="rounded-[20px] bg-[var(--status-bahaya-bg)] border border-[var(--status-bahaya-solid)]/35 p-5 flex flex-col gap-2">
                <p className="font-display font-bold text-[15px] text-[var(--status-bahaya-fg)] inline-flex items-center gap-2">
                  <OctagonAlert className="size-4 shrink-0" aria-hidden="true" />
                  <span>Hubungi dokter hewan segera jika:</span>
                </p>
                <ul className="flex flex-col gap-1.5 text-[14px] text-[var(--status-bahaya-fg)] list-disc pl-5">
                  {activeGuide.urgentWhen.map((u, idx) => (
                    <li key={idx}>{u}</li>
                  ))}
                </ul>
              </div>

              <div className="pt-2 border-t border-[var(--border-subtle)] flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <p className="text-[12px] text-[var(--text-secondary)]">
                  Sumber: Manual Penyakit Unggas Ditjen PKH Kementan RI (tanpa
                  resep obat/antibiotik mandiri).
                </p>
                <Button
                  type="button"
                  variant="Primary"
                  leftIcon={<MessageCircle className="size-4" />}
                  onClick={() => askVetAboutGuide(activeGuide)}
                >
                  Tanya Dokter Hewan
                </Button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ====================================================================
       * AKUN, KONTAK DOKTER, KALIBRASI AI, PENGINGAT & SIMULASI STATE SISTEM
       * ==================================================================== */}
      {activeTab === "akun" && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 items-start">
          {/* Left Column: Profile + Vet Contact + AI Calibration & Offline Queue */}
          <div className="flex flex-col gap-5">
            <div className="rounded-[var(--radius-2xl)] bg-[var(--bg-surface)] border border-[var(--border-subtle)] p-6 flex items-center justify-between gap-4">
              <div className="flex items-center gap-3.5 min-w-0">
                <div className="size-12 rounded-full bg-[var(--bg-brand-subtle)] text-[var(--text-brand)] flex items-center justify-center shrink-0">
                  <User className="size-5" aria-hidden="true" />
                </div>
                <div className="min-w-0">
                  <h1 className="font-display font-bold text-[19px] text-[var(--text-primary)] truncate">
                    {user?.name ?? "Pak Hendra"}
                  </h1>
                  <p className="text-[13px] text-[var(--text-secondary)] truncate">
                    {user?.email ?? "hendra.farm@brover.id"}
                  </p>
                </div>
              </div>

              <Button
                type="button"
                variant="Outline"
                size="Small"
                leftIcon={<LogOut className="size-4" />}
                onClick={() => {
                  logout();
                  router.push("/masuk");
                }}
              >
                Keluar
              </Button>
            </div>

            {/* Active-Learning AI Calibration & Offline Queue Status + Live Console CTA */}
            <div className="rounded-[var(--radius-2xl)] bg-[var(--bg-surface)] border border-[var(--border-subtle)] p-6 flex flex-col gap-4">
              <div className="flex items-center gap-2">
                <Sparkles
                  className="size-4 text-[var(--text-brand)]"
                  aria-hidden="true"
                />
                <h2 className="font-display font-bold text-[18px] text-[var(--text-primary)]">
                  Kalibrasi AI & Konsol Inspeksi
                </h2>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="rounded-[18px] bg-[var(--bg-canvas)] border border-[var(--border-subtle)] p-4 flex flex-col gap-1">
                  <span className="text-[12px] font-semibold text-[var(--text-secondary)]">
                    Kalibrasi AI dari verifikasi Terlihat Normal
                  </span>
                  <p className="font-display font-extrabold text-[24px] text-[var(--text-brand)]">
                    {activeLearningCount}{" "}
                    <span className="text-[13px] font-semibold text-[var(--text-secondary)]">
                      sampel lokal
                    </span>
                  </p>
                </div>

                <div className="rounded-[18px] bg-[var(--bg-canvas)] border border-[var(--border-subtle)] p-4 flex flex-col gap-1">
                  <span className="text-[12px] font-semibold text-[var(--text-secondary)] inline-flex items-center gap-1.5">
                    <CloudOff className="size-3.5" aria-hidden="true" />
                    <span>Antrean sinkronisasi offline</span>
                  </span>
                  <p className="font-display font-extrabold text-[24px] text-[var(--text-primary)]">
                    {offlineQueueCount}{" "}
                    <span className="text-[13px] font-semibold text-[var(--text-secondary)]">
                      {offlineQueueCount === 0
                        ? "tersinkron"
                        : "menunggu sinyal"}
                    </span>
                  </p>
                </div>
              </div>

              <Link
                href="/inspeksi"
                className="min-h-11 px-4 rounded-[var(--radius-md)] bg-[var(--bg-brand)] hover:bg-[var(--bg-brand-hover)] text-[var(--text-on-brand)] text-[14px] font-semibold inline-flex items-center justify-center gap-2 transition-colors duration-200 focus-ring-brand"
              >
                <Radio className="size-4" aria-hidden="true" />
                <span>Buka Konsol Inspeksi Live</span>
              </Link>
            </div>

            {/* Saved Vet Contact */}
            <div className="rounded-[var(--radius-2xl)] bg-[var(--bg-surface)] border border-[var(--border-subtle)] p-6 flex flex-col gap-4">
              <div className="flex items-center justify-between gap-2">
                <div>
                  <h2 className="font-display font-bold text-[18px] text-[var(--text-primary)]">
                    Kontak Dokter Hewan
                  </h2>
                  <p className="text-[12px] text-[var(--text-secondary)]">
                    Dipakai otomatis saat mengirim temuan ke WhatsApp
                  </p>
                </div>
                {vetSavedToast && (
                  <span
                    role="status"
                    aria-live="polite"
                    className="px-2.5 py-1 rounded-full bg-[var(--status-aman-bg)] text-[var(--status-aman-fg)] text-[11px] font-semibold"
                  >
                    Tersimpan
                  </span>
                )}
              </div>

              <InputField
                label="Nama dokter hewan"
                value={vetNameInput}
                onChange={(e) => {
                  setVetNameInput(e.target.value);
                  setVetError("");
                }}
              />
              <InputField
                label="Nomor WhatsApp"
                type="tel"
                value={vetWaInput}
                onChange={(e) => {
                  setVetWaInput(e.target.value);
                  setVetError("");
                }}
              />

              {vetError && (
                <p
                  role="alert"
                  className="text-[12px] font-semibold text-[var(--status-bahaya-fg)]"
                >
                  {vetError}
                </p>
              )}

              <div className="flex justify-end">
                <Button
                  type="button"
                  variant="Primary"
                  size="Small"
                  onClick={() => {
                    const digits = vetWaInput.replace(/\D/g, "");
                    const cleanPhone = !digits
                      ? ""
                      : digits.startsWith("0")
                        ? `62${digits.slice(1)}`
                        : digits.startsWith("62")
                          ? digits
                          : `62${digits}`;

                    if (!vetNameInput.trim() || cleanPhone.length < 10) {
                      setVetError(
                        "Isi nama dokter dan nomor WhatsApp aktif minimal 10 digit."
                      );
                      return;
                    }

                    setVetError("");
                    saveVetContact({
                      name: vetNameInput.trim(),
                      whatsapp: cleanPhone,
                    });
                    setVetWaInput(cleanPhone);
                    setVetSavedToast(true);
                    window.setTimeout(() => setVetSavedToast(false), 2000);
                  }}
                >
                  Simpan Kontak
                </Button>
              </div>
            </div>
          </div>

          {/* Right Column: Notification Preferences + Field System States */}
          <div className="flex flex-col gap-5">
            <div className="rounded-[var(--radius-2xl)] bg-[var(--bg-surface)] border border-[var(--border-subtle)] p-6 flex flex-col gap-4">
              <div className="flex items-center gap-2">
                <Bell className="size-4 text-[var(--text-brand)]" />
                <h2 className="font-display font-bold text-[18px] text-[var(--text-primary)]">
                  Pengingat di HP
                </h2>
              </div>

              {[
                {
                  key: "bahayaPush" as const,
                  title: "Temuan penting (Bahaya)",
                  sub: "Bunyi & tampil di layar kunci HP",
                },
                {
                  key: "cuacaPagi" as const,
                  title: "Peringatan cuaca terik pagi hari",
                  sub: "Pengingat buka tirai sebelum siang",
                },
                {
                  key: "waspadaInAppOnly" as const,
                  title: "Temuan ringan tetap hening",
                  sub: "Disimpan di tab Dicatat tanpa mengganggu",
                },
              ].map((item) => {
                const enabled = notificationPrefs[item.key];
                return (
                  <div
                    key={item.key}
                    className="flex items-center justify-between gap-3 py-2 border-b last:border-b-0 border-[var(--border-subtle)]"
                  >
                    <div>
                      <p className="text-[14px] font-semibold text-[var(--text-primary)]">
                        {item.title}
                      </p>
                      <p className="text-[12px] text-[var(--text-secondary)]">
                        {item.sub}
                      </p>
                    </div>
                    <button
                      type="button"
                      role="switch"
                      aria-checked={enabled}
                      aria-label={item.title}
                      onClick={() =>
                        updateNotificationPrefs({ [item.key]: !enabled })
                      }
                      className="min-h-11 px-1 inline-flex items-center cursor-pointer shrink-0 rounded-full focus-ring-brand"
                    >
                      <span
                        className={`w-12 h-7 rounded-full p-1 transition-colors duration-200 block ${
                          enabled ? "bg-[var(--bg-brand)]" : "bg-[var(--bg-strong)]"
                        }`}
                      >
                        <span
                          className={`block size-5 rounded-full bg-pure-white transition-transform duration-200 ${
                            enabled ? "translate-x-5" : "translate-x-0"
                          }`}
                        />
                      </span>
                    </button>
                  </div>
                );
              })}
            </div>

            {/* Field Resilience / Demo Controls */}
            <div className="rounded-[var(--radius-2xl)] bg-[var(--bg-brand-subtle)] border border-[var(--border-subtle)] p-6 flex flex-col gap-3.5">
              <div className="flex items-center gap-2">
                <ShieldCheck className="size-4 text-[var(--text-brand)]" />
                <h2 className="font-display font-bold text-[17px] text-[var(--text-primary)]">
                  Simulasi Kondisi Kandang
                </h2>
              </div>
              <p className="text-[12px] leading-5 text-[var(--text-secondary)]">
                Uji tampilan aplikasi saat sinyal internet di kandang hilang,
                notifikasi masuk, atau kandang baru mulai siklus.
              </p>

              <div className="flex flex-wrap gap-2.5 pt-1">
                <button
                  type="button"
                  onClick={toggleTheme}
                  className="min-h-11 px-4 rounded-full bg-[var(--bg-surface)] hover:bg-[var(--bg-subtle)] border border-[var(--border-subtle)] text-[13px] font-semibold text-[var(--text-primary)] inline-flex items-center gap-2 transition-colors duration-200 cursor-pointer focus-ring-brand"
                >
                  {theme === "dark" ? (
                    <Sun className="size-4 text-[#FCD34D]" />
                  ) : (
                    <Moon className="size-4 text-[var(--text-brand)]" />
                  )}
                  <span>
                    {theme === "dark"
                      ? "Matikan Mode Malam Kandang"
                      : "Aktifkan Mode Malam Kandang"}
                  </span>
                </button>

                <button
                  type="button"
                  onClick={() =>
                    window.dispatchEvent(new Event("brover:replay-intro"))
                  }
                  className="min-h-11 px-4 rounded-full bg-[var(--bg-surface)] hover:bg-[var(--bg-subtle)] border border-[var(--border-subtle)] text-[13px] font-semibold text-[var(--text-primary)] inline-flex items-center gap-2 transition-colors duration-200 cursor-pointer focus-ring-brand"
                >
                  <Play className="size-4 text-[var(--text-brand)]" />
                  <span>Putar Animasi Buka Website</span>
                </button>

                <button
                  type="button"
                  onClick={() => setOfflineSimulated(!offlineSimulated)}
                  className={`min-h-11 px-4 rounded-full text-[13px] font-semibold inline-flex items-center gap-2 transition-colors duration-200 cursor-pointer border focus-ring-brand ${
                    offlineSimulated
                      ? "bg-[var(--status-waspada-solid)] text-[#122019] border-[var(--status-waspada-solid)]"
                      : "bg-[var(--bg-surface)] hover:bg-[var(--bg-subtle)] text-[var(--text-primary)] border-[var(--border-subtle)]"
                  }`}
                >
                  <WifiOff className="size-4" />
                  <span>
                    {offlineSimulated
                      ? "Matikan Mode Tanpa Internet"
                      : "Coba Mode Tanpa Internet"}
                  </span>
                </button>

                <button
                  type="button"
                  onClick={() => setLockPreviewOpen(true)}
                  className="min-h-11 px-4 rounded-full bg-[var(--bg-surface)] hover:bg-[var(--bg-subtle)] border border-[var(--border-subtle)] text-[13px] font-semibold text-[var(--text-primary)] inline-flex items-center gap-2 transition-colors duration-200 cursor-pointer focus-ring-brand"
                >
                  <Smartphone className="size-4 text-[var(--text-brand)]" />
                  <span>Contoh Notifikasi HP</span>
                </button>

                <button
                  type="button"
                  onClick={toggleEmptyDemoState}
                  className="min-h-11 px-4 rounded-full bg-[var(--bg-surface)] hover:bg-[var(--bg-subtle)] border border-[var(--border-subtle)] text-[13px] font-semibold text-[var(--text-primary)] inline-flex items-center gap-2 transition-colors duration-200 cursor-pointer focus-ring-brand"
                >
                  <span>
                    {activeBarn.hasSyncedData
                      ? "Coba Tampilan Kandang Kosong"
                      : "Kembalikan Data Contoh"}
                  </span>
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* DELETE BARN CONFIRMATION MODAL */}
      {barnToDelete && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Konfirmasi hapus kandang"
          onClick={() => setBarnToDelete(null)}
          className="fixed inset-0 z-50 bg-[#0E1712]/60 backdrop-blur-xs flex items-center justify-center p-4"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-[420px] rounded-[var(--radius-2xl)] bg-[var(--bg-surface)] border border-[var(--border-subtle)] p-6 shadow-xl flex flex-col gap-4"
          >
            <div className="size-12 rounded-full bg-[var(--status-bahaya-bg)] text-[var(--status-bahaya-fg)] flex items-center justify-center">
              <Trash2 className="size-5" aria-hidden="true" />
            </div>
            <div>
              <h2 className="font-display font-bold text-[20px] text-[var(--text-primary)]">
                Hapus {barnToDelete.name}?
              </h2>
              <p className="text-[14px] leading-6 text-[var(--text-secondary)] mt-1">
                Semua catatan temuan, foto, dan ringkasan untuk{" "}
                <strong>{barnToDelete.name}</strong> akan ikut dihapus dan tidak
                bisa dikembalikan.
              </p>
            </div>
            <div className="flex items-center justify-end gap-2.5 pt-2">
              <Button
                type="button"
                variant="Outline"
                onClick={() => setBarnToDelete(null)}
              >
                Batal
              </Button>
              <Button
                type="button"
                variant="Destructive"
                leftIcon={<Trash2 className="size-4" />}
                onClick={() => {
                  deleteBarn(barnToDelete.id);
                  setBarnToDelete(null);
                }}
              >
                Hapus
              </Button>
            </div>
          </div>
        </div>
      )}

      <RoverControlModal
        open={roverOpen}
        initialTab="control"
        onClose={() => setRoverOpen(false)}
      />

      <LockScreenPreviewModal
        open={lockPreviewOpen}
        onClose={() => setLockPreviewOpen(false)}
      />
    </div>
  );
}

export default function LainnyaPage() {
  return (
    <Suspense
      fallback={
        <div className="rounded-[var(--radius-2xl)] bg-[var(--bg-surface)] border border-[var(--border-subtle)] p-8 text-center text-[14px] text-[var(--text-secondary)]">
          Memuat menu...
        </div>
      }
    >
      <LainnyaView />
    </Suspense>
  );
}

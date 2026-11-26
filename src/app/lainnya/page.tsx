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
  Sun,
  Trash2,
  User,
  WifiOff,
  X,
} from "lucide-react";
import { LogoMark } from "@/components/brand/Logo";
import { RoverControlModal } from "@/components/domain/RoverControlSheet";
import { Button, InputField, StatusBadge } from "@/components/ui/primitives";
import {
  type BarnProfile,
  getCycleDayFromDoc,
  getStrainStandardByAge,
  useBroverStore,
} from "@/lib/store";

type SectionTab = "menu" | "kandang" | "laporan" | "kamus" | "akun";

type DiseaseGuide = {
  slug: string;
  name: string;
  category: "Kotoran" | "Pernapasan" | "Perilaku";
  shortSign: string;
  visibleSigns: string[];
  fieldSteps: string[];
  urgentWhen: string[];
};

/**
 * Validated Symptom Triage Dictionary (Manual Penyakit Unggas Ditjen PKH Kementan RI
 * & Dr. drh. Atin Supiyani, M.Si. — strict zero antibiotic dosing).
 */
const DISEASE_GUIDES: DiseaseGuide[] = [
  {
    slug: "koksidiosis",
    name: "Koksidiosis (Berak Darah)",
    category: "Kotoran",
    shortSign: "Kotoran kemerahan atau berlendir, ayam tampak pucat & lesu",
    visibleSigns: [
      "Kotoran bercampur bercak merah segar atau cokelat kemerahan di sekam",
      "Ayam duduk bergerombol, sayap agak terkulai, dan nafsu makan turun",
      "Sering muncul di sekitar sekam yang basah atau lembap",
    ],
    fieldSteps: [
      "Hitung berapa ekor ayam yang tampak lesu di sekitar titik temuan",
      "Periksa apakah bercak kotoran serupa muncul di petak zona lain",
      "Pisahkan ayam yang lemas ke petak isolasi dan tambahkan sekam kering",
    ],
    urgentWhen: [
      "Kotoran berdarah ditemukan di lebih dari satu zona kandang",
      "Jumlah ayam mati bertambah dibanding hari kemarin",
    ],
  },
  {
    slug: "crd",
    name: "Ngorok / Gangguan Napas (CRD)",
    category: "Pernapasan",
    shortSign: "Suara ngorok saat hening, bersin, atau mata tampak berair",
    visibleSigns: [
      "Terdengar suara ngorok atau serak terutama pagi dan malam hari",
      "Ayam sering menggelengkan kepala atau paruh sedikit terbuka saat bernapas",
      "Kelopak mata tampak basah atau berbusa ringan",
    ],
    fieldSteps: [
      "Dengarkan langsung ayam di zona yang ditandai saat kipas tidak bising",
      "Periksa aliran udara dan pastikan bau amonia tidak menyengat di lantai",
      "Pisahkan ayam yang ngorok berat agar tidak menular lewat tempat minum",
    ],
    urgentWhen: [
      "Suara ngorok menyebar cepat ke jalur sebelahnya dalam 24 jam",
      "Ayam tampak kesulitan bernapas dengan leher menjulur",
    ],
  },
  {
    slug: "kolibasilosis",
    name: "Diare & Sekam Lembap (Kolibasilosis)",
    category: "Kotoran",
    shortSign: "Kotoran cair kekuningan/putih, bulu sekitar kloaka kotor",
    visibleSigns: [
      "Kotoran encer membuat sekam cepat basah dan menggumpal",
      "Bulu bagian belakang ayam tampak kotor dan lengket",
      "Ayam lebih banyak minum tetapi malas bergerak ke tempat pakan",
    ],
    fieldSteps: [
      "Cek kebocoran tempat minum dan kebersihan air minum hari ini",
      "Angkat gumpalan sekam basah lalu taburi sekam kering yang bersih",
      "Pisahkan ayam yang tampak sangat lemas ke petak terpisah",
    ],
    urgentWhen: [
      "Banyak ayam tampak kurus mendadak dan enggan berdiri",
      "Bau kandang berubah asam atau menyengat meski tirai sudah dibuka",
    ],
  },
  {
    slug: "nd",
    name: "Tetelo / Gangguan Napas & Saraf (ND)",
    category: "Perilaku",
    shortSign: "Napas tersengal, kotoran kehijauan, atau leher tampak miring",
    visibleSigns: [
      "Napas berbunyi keras disertai kotoran encer berwarna putih-kehijauan",
      "Sebagian ayam berjalan sempoyongan, gemetar, atau leher terpuntir",
      "Penurunan aktivitas makan terjadi sangat cepat dalam satu lorong",
    ],
    fieldSteps: [
      "Segera pisahkan ayam bergejala dan batasi keluar-masuk orang ke kandang",
      "Jangan memindahkan peralatan dari kandang ini ke kandang lain",
      "Siapkan catatan umur ayam dan riwayat vaksinasi untuk dokter hewan",
    ],
    urgentWhen: [
      "Ada satu saja ayam dengan gejala leher terpuntir atau lumpuh mendadak",
      "Terjadi lonjakan kematian mendadak dalam hitungan jam",
    ],
  },
  {
    slug: "gumboro",
    name: "Lesu & Kotoran Putih (Gumboro / IBD)",
    category: "Perilaku",
    shortSign: "Ayam umur 2–4 minggu tampak gemetar, bulu kusam, kotoran putih",
    visibleSigns: [
      "Ayam duduk menunduk dengan bulu berdiri kusam dan tampak menggigil",
      "Kotoran encer keputihan seperti kapur di sekitar tempat istirahat",
      "Ayam sering mematuk bagian belakang tubuhnya sendiri karena iritasi",
    ],
    fieldSteps: [
      "Jaga suhu kandang tetap nyaman agar ayam tidak kedinginan",
      "Pastikan air minum bersih mudah dijangkau ayam yang lemas",
      "Catat umur hari ke-berapa gejala mulai terlihat",
    ],
    urgentWhen: [
      "Lebih dari beberapa ekor duduk bergerombol tidak mau bangun saat didekati",
      "Gejala muncul serentak pada ayam berumur 14–28 hari",
    ],
  },
];

/* ============================================================================
 * LOCK-SCREEN PHONE NOTIFICATION PREVIEW MODAL (Figma F3)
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

        {/* Notification Card (F3: Tap -> opens C2/Temuan; stable hover without scale shift) */}
        <Link
          href="/temuan?zona=B"
          onClick={onClose}
          className="rounded-[22px] bg-white/95 hover:bg-white text-[#18221D] p-4 shadow-lg flex flex-col gap-2 transition-colors duration-200 focus-ring-on-dark"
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
            Ditemukan kotoran berdarah di 3 titik berdekatan. Ketuk untuk
            melihat foto & langkah cek.
          </p>
        </Link>

        <p className="text-center text-[11px] text-white/65 leading-4">
          Hanya temuan penting & cuaca terik yang membunyikan HP. Temuan ringan
          disimpan tenang di aplikasi.
        </p>
      </div>
    </div>
  );
}

/* ============================================================================
 * MAIN LAINNYA SINGLE-ROUTE COMPONENT (D1–D8 & GD1–GD8 + F1/F3)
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
  } = useBroverStore();

  const activeBarn =
    barns.find((b) => b.id === activeBarnId) ?? barns[0] ?? null;

  // Sub-states
  const [roverOpen, setRoverOpen] = useState(false);
  const [lockPreviewOpen, setLockPreviewOpen] = useState(false);

  // Barn edit / delete states (D3 & D4)
  const [editingBarn, setEditingBarn] = useState<BarnProfile | null>(null);
  const [barnToDelete, setBarnToDelete] = useState<BarnProfile | null>(null);
  const [abkSavedToast, setAbkSavedToast] = useState(false);

  // Report states (D5)
  const [reportBarnId, setReportBarnId] = useState(activeBarn?.id ?? "kandang-a");
  const [reportPeriod, setReportPeriod] = useState<"ini" | "lalu">("ini");

  // Dictionary states (D6 & D7)
  const [searchQuery, setSearchQuery] = useState("");
  const [categoryFilter, setCategoryFilter] = useState<
    "Semua" | "Kotoran" | "Pernapasan" | "Perilaku"
  >("Semua");
  const [selectedSlug, setSelectedSlug] = useState<string>(
    topicParam ?? "koksidiosis"
  );
  const [mobileShowGuideDetail, setMobileShowGuideDetail] = useState(
    Boolean(topicParam)
  );

  // Vet contact quick edit in Akun (D8)
  const [vetNameInput, setVetNameInput] = useState(
    vetContact?.name ?? "Dr. drh. Atin Supiyani, M.Si."
  );
  const [vetWaInput, setVetWaInput] = useState(
    vetContact?.whatsapp ?? "6281380002026"
  );
  const [vetSavedToast, setVetSavedToast] = useState(false);

  useEffect(() => {
    if (topicParam) {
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
        g.shortSign.toLowerCase().includes(q);
      return matchCat && matchQ;
    });
  }, [categoryFilter, searchQuery]);

  const activeGuide =
    filteredGuides.find((g) => g.slug === selectedSlug) ??
    DISEASE_GUIDES.find((g) => g.slug === selectedSlug) ??
    DISEASE_GUIDES[0];

  if (!activeBarn) return null;

  const reportBarn =
    barns.find((b) => b.id === reportBarnId) ?? activeBarn;
  const reportDay = getCycleDayFromDoc(reportBarn.docEntryDate);
  const ageStandard = getStrainStandardByAge(
    getCycleDayFromDoc(activeBarn.docEntryDate),
    activeBarn.strain
  );

  const askVetAboutGuide = (guide: DiseaseGuide) => {
    const phone = vetContact?.whatsapp ?? "6281380002026";
    const text = `Selamat pagi, Dok. Saya ingin konsultasi tanda awal "${guide.name}" untuk ${activeBarn.name} (hari ke-${getCycleDayFromDoc(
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
    const text = `Ringkasan Pemantauan ${reportBarn.name} (${
      reportBarn.location
    }) — Hari ke-${reportDay}, populasi ${reportBarn.birdCount.toLocaleString(
      "id-ID"
    )} ekor:\n• Temuan perlu dicek: ${
      findings.filter((f) => f.bucket === "perlu-dicek").length
    } titik\n• Suhu rata-rata: 28,9 °C · Kelembapan: 72% · Udara: cenderung naik di jalur tengah\n• Catatan harian: deplesi ${
      reportBarn.abkNote.depletionBirds
    } ekor, rata-rata bobot ${reportBarn.abkNote.sampledWeightG} g.`;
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
          <div className="hidden md:inline-flex items-center gap-1 p-1 rounded-full bg-white border border-[var(--border-subtle)]">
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
                    ? "bg-[var(--bg-brand)] text-white"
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
       * D1 / GD1: MENU LAINNYA HUB (5 Calm Tactile Cards)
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
                desc: `${barns.length} kandang terdaftar · ubah info & catatan harian`,
                Icon: House,
                tone: "bg-[#E1F1E6] text-[#1F5A37]",
                onClick: () => navigateTab("kandang"),
              },
              {
                title: "Laporan Siklus",
                desc: "Ringkasan rapi untuk dokter hewan atau mitra",
                Icon: FileText,
                tone: "bg-[#EEF5EF] text-[#1D4A36]",
                onClick: () => navigateTab("laporan"),
              },
              {
                title: "Kamus Gejala Penyakit",
                desc: "Tanda awal & langkah cek di kandang (Kementan RI)",
                Icon: BookOpen,
                tone: "bg-[#FAF0DF] text-[#7A5304]",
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
                desc: "Kontak dokter hewan, pengingat HP, & mode tanpa internet",
                Icon: Settings,
                tone: "bg-[#ECEFEA] text-[#334036]",
                onClick: () => navigateTab("akun"),
              },
            ].map((card) => {
              const CardIcon = card.Icon;
              return (
                <button
                  key={card.title}
                  type="button"
                  onClick={card.onClick}
                  className="group rounded-[26px] bg-white border border-[var(--border-subtle)] hover:border-[var(--hijau-400)] p-6 text-left elevation-card flex flex-col justify-between gap-5 transition-colors duration-200 cursor-pointer focus-ring-brand"
                >
                  <div className="flex items-center justify-between w-full">
                    <div
                      className={`size-12 rounded-full flex items-center justify-center ${card.tone}`}
                    >
                      <CardIcon className="size-5" />
                    </div>
                    <span className="size-8 rounded-full bg-[#F5F7F4] group-hover:bg-[#E7F0E9] flex items-center justify-center text-[var(--text-secondary)] group-hover:text-[var(--text-brand)] transition-colors">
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
       * D2–D4 / GD2–GD4: KANDANG SAYA + EDIT + DELETE + OPTIONAL DAILY NOTE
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
            <Link href="/setup/kandang">
              <Button
                type="button"
                variant="Primary"
                leftIcon={<Plus className="size-4" />}
              >
                Tambah Kandang
              </Button>
            </Link>
          </div>

          {/* Inline Edit Form (D3 / GD3) */}
          {editingBarn ? (
            <div className="rounded-[var(--radius-2xl)] bg-white border border-[var(--border-subtle)] p-6 sm:p-8 max-w-[680px] shadow-[0_12px_32px_-16px_rgba(24,34,29,0.06)] flex flex-col gap-5">
              <div className="flex items-center justify-between">
                <h2 className="font-display font-bold text-[22px] text-[var(--text-primary)]">
                  Ubah {editingBarn.name}
                </h2>
                <button
                  type="button"
                  aria-label="Tutup form ubah kandang"
                  onClick={() => setEditingBarn(null)}
                  className="size-11 rounded-full bg-[var(--bg-canvas)] hover:bg-[var(--bg-subtle)] flex items-center justify-center transition-colors duration-200 cursor-pointer focus-ring-brand"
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
                  value={String(editingBarn.birdCount)}
                  onChange={(e) =>
                    setEditingBarn({
                      ...editingBarn,
                      birdCount: Math.max(100, Number(e.target.value) || 0),
                    })
                  }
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
              </div>

              <div className="pt-2 border-t border-[#EEF1EC] flex flex-wrap items-center justify-between gap-3">
                {barns.length > 1 ? (
                  <Button
                    type="button"
                    variant="Ghost"
                    leftIcon={<Trash2 className="size-4 text-[#C2352B]" />}
                    onClick={() => {
                      setBarnToDelete(editingBarn);
                      setEditingBarn(null);
                    }}
                    className="!text-[#C2352B]"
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
                      updateBarn(editingBarn.id, {
                        name: editingBarn.name.trim() || "Kandang",
                        location: editingBarn.location.trim() || "Bogor",
                        birdCount: editingBarn.birdCount,
                        docEntryDate: editingBarn.docEntryDate,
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
            /* Barn Cards List (D2 / GD2 — Direct Ubah & Hapus buttons visible) */
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {barns.map((b) => {
                const isCurrent = b.id === activeBarn.id;
                const day = getCycleDayFromDoc(b.docEntryDate);
                const status = b.id === "kandang-a" ? "Bahaya" : "Aman";
                return (
                  <div
                    key={b.id}
                    className={`rounded-[26px] bg-white border p-6 flex flex-col justify-between gap-5 shadow-[0_8px_24px_-14px_rgba(24,34,29,0.05)] ${
                      isCurrent
                        ? "border-[var(--bg-brand)] ring-2 ring-[var(--bg-brand)]/10"
                        : "border-[var(--border-subtle)]"
                    }`}
                  >
                    <div className="flex items-start justify-between gap-3">
                      <div className="flex items-start gap-3.5">
                        <div className="size-11 rounded-full bg-[#EEF5EF] text-[var(--text-brand)] flex items-center justify-center shrink-0 mt-0.5">
                          <House className="size-5" />
                        </div>
                        <div>
                          <div className="flex items-center gap-2 flex-wrap">
                            <h2 className="font-display font-bold text-[19px] text-[var(--text-primary)]">
                              {b.name}
                            </h2>
                            {isCurrent && (
                              <span className="px-2.5 py-0.5 rounded-full bg-[var(--bg-brand)] text-white text-[11px] font-semibold">
                                Sedang dibuka
                              </span>
                            )}
                          </div>
                          <p className="text-[13px] text-[var(--text-secondary)] mt-1">
                            Hari ke-{day} ·{" "}
                            {b.birdCount.toLocaleString("id-ID")} ekor ·{" "}
                            {b.location}
                          </p>
                        </div>
                      </div>
                      <StatusBadge status={status} />
                    </div>

                    <div className="flex flex-wrap items-center gap-2.5 pt-1 border-t border-[#F0F3EE]">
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
                        onClick={() => setEditingBarn(b)}
                      >
                        Ubah
                      </Button>
                      {barns.length > 1 && (
                        <Button
                          type="button"
                          variant="Ghost"
                          size="Small"
                          leftIcon={<Trash2 className="size-3.5 text-[#C2352B]" />}
                          onClick={() => setBarnToDelete(b)}
                          className="!text-[#C2352B]"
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

          {/* Optional Simple Daily Worker Note (Kept out of Beranda so Home stays calm) */}
          <div className="rounded-[var(--radius-2xl)] bg-white border border-[var(--border-subtle)] p-6 sm:p-7 flex flex-col gap-4">
            <div className="flex items-start justify-between gap-3 flex-wrap">
              <div>
                <h2 className="font-display font-bold text-[19px] text-[var(--text-primary)]">
                  Catatan Harian Kandang (Opsional)
                </h2>
                <p className="text-[13px] text-[var(--text-secondary)]">
                  Untuk {activeBarn.name} · Target bobot umur ini sekitar{" "}
                  <strong>{ageStandard.targetWeightG} gram/ekor</strong> (pakan{" "}
                  {ageStandard.feedType})
                </p>
              </div>
              {abkSavedToast && (
                <span
                  role="status"
                  aria-live="polite"
                  className="px-3 py-1 rounded-full bg-[#E1F1E6] text-[#1F5A37] text-[12px] font-semibold"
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
       * D5 / GD5: LAPORAN SIKLUS (Settings Left + Printable Preview Right)
       * ==================================================================== */}
      {activeTab === "laporan" && (
        <div className="grid grid-cols-1 lg:grid-cols-[360px_1fr] gap-6 items-start">
          {/* Left Controls (Hidden when printing) */}
          <div className="rounded-[var(--radius-2xl)] bg-white border border-[var(--border-subtle)] p-6 flex flex-col gap-5 print:hidden">
            <div>
              <h1 className="font-display font-extrabold text-[26px] text-[var(--text-primary)]">
                Laporan Siklus
              </h1>
              <p className="text-[13px] text-[var(--text-secondary)] mt-0.5">
                Ringkasan rapi untuk dokter hewan atau pemilik kandang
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
                className="h-11 px-3.5 rounded-[12px] border border-[var(--border-input)] bg-white text-[14px] font-medium text-[var(--text-primary)] cursor-pointer focus-ring-brand"
              >
                {barns.map((b) => (
                  <option key={b.id} value={b.id}>
                    {b.name} ({b.location})
                  </option>
                ))}
              </select>
            </div>

            <div className="flex flex-col gap-1.5">
              <span className="text-[13px] font-semibold text-[var(--text-primary)]">
                Periode
              </span>
              <div className="grid grid-cols-2 gap-1.5 p-1 rounded-[14px] bg-[var(--bg-canvas)]">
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
                        ? "bg-white text-[var(--text-brand)] shadow-xs"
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

          {/* Right Live Printable Sheet */}
          <div className="rounded-[var(--radius-2xl)] bg-white border border-[var(--border-subtle)] p-6 sm:p-9 shadow-[0_14px_36px_-18px_rgba(24,34,29,0.06)] print:border-0 print:shadow-none print:p-0 flex flex-col gap-6">
            <div className="flex items-start justify-between gap-4 pb-5 border-b border-[#E6ECE4]">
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
                      : "Siklus Lalu (Panen Hari ke-34)"}
                  </h2>
                </div>
              </div>
              <span className="text-[12px] text-[var(--text-secondary)]">
                {reportBarn.location}
              </span>
            </div>

            {/* 3 Clean Summary Metrics */}
            <div className="grid grid-cols-3 gap-3">
              {[
                {
                  val: reportPeriod === "ini" ? "2 titik" : "4 titik",
                  label: "Temuan penting",
                },
                {
                  val: reportPeriod === "ini" ? "18×" : "34×",
                  label: "Keliling kandang",
                },
                {
                  val: reportPeriod === "ini" ? "16/18" : "34/34",
                  label: "Bersih roda selesai",
                },
              ].map((stat) => (
                <div
                  key={stat.label}
                  className="rounded-[18px] bg-[#F7F8F5] border border-[#E6EBE4] p-4"
                >
                  <p className="font-display font-extrabold text-[22px] sm:text-[26px] text-[var(--text-primary)]">
                    {stat.val}
                  </p>
                  <p className="text-[12px] text-[var(--text-secondary)] mt-0.5">
                    {stat.label}
                  </p>
                </div>
              ))}
            </div>

            {/* Findings & Comfort Summary */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="rounded-[20px] border border-[var(--border-subtle)] p-4 flex flex-col gap-2">
                <h3 className="font-display font-bold text-[15px] text-[var(--text-primary)]">
                  Temuan Gejala Tercatat
                </h3>
                <ul className="text-[13px] leading-6 text-[var(--text-primary)] list-disc pl-4">
                  <li>Zona B: Kotoran berdarah (3 titik berdekatan)</li>
                  <li>Zona B: Ayam menyendiri disertai suara ngorok</li>
                  <li>Zona F: Sekam lembap di bawah jalur minum</li>
                </ul>
              </div>

              <div className="rounded-[20px] border border-[var(--border-subtle)] p-4 flex flex-col gap-2">
                <h3 className="font-display font-bold text-[15px] text-[var(--text-primary)]">
                  Kondisi Udara & Catatan Harian
                </h3>
                <ul className="text-[13px] leading-6 text-[var(--text-primary)] list-disc pl-4">
                  <li>Suhu rata-rata: 28,9 °C (Zona B sempat 31,8 °C)</li>
                  <li>Kelembapan: 72% · Bau amonia: cenderung naik siang hari</li>
                  <li>
                    Populasi awal {reportBarn.birdCount.toLocaleString("id-ID")}{" "}
                    ekor · rata-rata sampel {reportBarn.abkNote.sampledWeightG} g
                  </li>
                </ul>
              </div>
            </div>

            <p className="text-[12px] text-[var(--text-secondary)] pt-2 border-t border-[#EEF1EC]">
              Catatan: Ringkasan pemantauan awal kandang untuk membantu
              pemeriksaan dokter hewan, bukan hasil diagnosis laboratorium.
            </p>
          </div>
        </div>
      )}

      {/* ====================================================================
       * D6–D7 / GD6–GD7: KAMUS GEJALA PENYAKIT (Master-Detail, Zero Dosing)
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
                Kamus Gejala Penyakit
              </h1>
            </div>

            {/* Search + Category Pills */}
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="relative flex-1 max-w-[420px]">
                <Search className="size-4 text-[var(--text-secondary)] absolute left-4 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  type="search"
                  aria-label="Cari gejala atau nama penyakit"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Cari gejala, misal: ngorok, berdarah, lesu…"
                  className="w-full h-11 pl-10 pr-4 rounded-full bg-white border border-[#DCE3DA] text-[14px] text-[var(--text-primary)] focus:outline-none focus:border-2 focus:border-[var(--ring)]"
                />
              </div>

              <div className="flex items-center gap-1.5 flex-wrap">
                {(["Semua", "Kotoran", "Pernapasan", "Perilaku"] as const).map(
                  (cat) => (
                    <button
                      key={cat}
                      type="button"
                      onClick={() => setCategoryFilter(cat)}
                      className={`min-h-11 px-4 rounded-full text-[13px] font-semibold transition-colors duration-200 cursor-pointer focus-ring-brand ${
                        categoryFilter === cat
                          ? "bg-[var(--bg-brand)] text-white"
                          : "bg-white border border-[var(--border-subtle)] text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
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
            {/* List (D6) */}
            <div
              className={`flex flex-col gap-2.5 ${
                mobileShowGuideDetail ? "hidden lg:flex" : "flex"
              }`}
            >
              {filteredGuides.map((g) => {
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
                        ? "bg-white border-[var(--bg-brand)] ring-2 ring-[var(--bg-brand)]/12 shadow-xs"
                        : "bg-white border-[var(--border-subtle)] hover:border-[var(--hijau-400)]"
                    }`}
                  >
                    <div className="min-w-0">
                      <span className="inline-block px-2.5 py-0.5 rounded-full bg-[#F2F5F1] text-[11px] font-semibold text-[var(--text-secondary)] mb-1.5">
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
              })}
            </div>

            {/* Detail (D7 / GD7 — 3 Calm Blocks: Tanda, Langkah Cek, Kapan Hubungi Dokter) */}
            <div
              key={activeGuide.slug}
              className={`rounded-[var(--radius-2xl)] bg-white border border-[var(--border-subtle)] p-6 sm:p-8 shadow-[0_14px_36px_-16px_rgba(24,34,29,0.06)] flex-col gap-5 animate-enter ${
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
                <span className="px-3 py-1 rounded-full bg-[#EEF5EF] text-[var(--text-brand)] text-[12px] font-semibold">
                  Gejala {activeGuide.category}
                </span>
                <h2 className="font-display font-extrabold text-[24px] sm:text-[28px] text-[var(--text-primary)] mt-2">
                  {activeGuide.name}
                </h2>
                <p className="text-[14px] text-[var(--text-secondary)] mt-1">
                  {activeGuide.shortSign}
                </p>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="rounded-[20px] bg-[#F7F8F5] border border-[#E5EAE3] p-5 flex flex-col gap-2.5">
                  <h3 className="font-display font-bold text-[16px] text-[var(--text-primary)]">
                    Tanda yang terlihat
                  </h3>
                  <ul className="flex flex-col gap-2 text-[14px] leading-5 text-[var(--text-primary)] list-disc pl-4">
                    {activeGuide.visibleSigns.map((s, idx) => (
                      <li key={idx}>{s}</li>
                    ))}
                  </ul>
                </div>

                <div className="rounded-[20px] bg-[#F7F8F5] border border-[#E5EAE3] p-5 flex flex-col gap-2.5">
                  <h3 className="font-display font-bold text-[16px] text-[var(--text-primary)]">
                    Langkah cek di kandang
                  </h3>
                  <ol className="flex flex-col gap-2.5">
                    {activeGuide.fieldSteps.map((step, idx) => (
                      <li
                        key={idx}
                        className="flex items-start gap-2.5 text-[14px] leading-5 text-[var(--text-primary)]"
                      >
                        <span className="size-5 rounded-full bg-[var(--bg-brand)] text-white text-[11px] font-bold flex items-center justify-center shrink-0 mt-0.5">
                          {idx + 1}
                        </span>
                        <span>{step}</span>
                      </li>
                    ))}
                  </ol>
                </div>
              </div>

              <div className="rounded-[20px] bg-[#FDF3F2] border border-[#F2C6C2] p-5 flex flex-col gap-2">
                <p className="font-display font-bold text-[15px] text-[#8A2019] inline-flex items-center gap-2">
                  <OctagonAlert className="size-4 shrink-0" />
                  <span>Hubungi dokter hewan segera jika:</span>
                </p>
                <ul className="flex flex-col gap-1.5 text-[14px] text-[#5F1914] list-disc pl-5">
                  {activeGuide.urgentWhen.map((u, idx) => (
                    <li key={idx}>{u}</li>
                  ))}
                </ul>
              </div>

              <div className="pt-2 border-t border-[#EEF1EC] flex flex-col sm:flex-row sm:items-center justify-between gap-3">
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
       * D8 / GD8: AKUN, KONTAK DOKTER, PENGINGAT & SIMULASI STATE SISTEM (F1/F3)
       * ==================================================================== */}
      {activeTab === "akun" && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 items-start">
          {/* Left Column: Profile + Vet Contact */}
          <div className="flex flex-col gap-5">
            <div className="rounded-[var(--radius-2xl)] bg-white border border-[var(--border-subtle)] p-6 flex items-center justify-between gap-4">
              <div className="flex items-center gap-3.5 min-w-0">
                <div className="size-12 rounded-full bg-[#EEF5EF] text-[var(--text-brand)] flex items-center justify-center shrink-0">
                  <User className="size-5" />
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

            {/* Saved Vet Contact (D8) */}
            <div className="rounded-[var(--radius-2xl)] bg-white border border-[var(--border-subtle)] p-6 flex flex-col gap-4">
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
                    className="px-2.5 py-1 rounded-full bg-[#E1F1E6] text-[#1F5A37] text-[11px] font-semibold"
                  >
                    Tersimpan
                  </span>
                )}
              </div>

              <InputField
                label="Nama dokter hewan"
                value={vetNameInput}
                onChange={(e) => setVetNameInput(e.target.value)}
              />
              <InputField
                label="Nomor WhatsApp"
                type="tel"
                value={vetWaInput}
                onChange={(e) => setVetWaInput(e.target.value)}
              />

              <div className="flex justify-end">
                <Button
                  type="button"
                  variant="Primary"
                  size="Small"
                  onClick={() => {
                    const digits = vetWaInput.replace(/\D/g, "");
                    const normalized = digits.startsWith("0")
                      ? `62${digits.slice(1)}`
                      : digits;
                    saveVetContact({
                      name: vetNameInput.trim() || "Dokter Hewan",
                      whatsapp: normalized || "6281380002026",
                    });
                    setVetSavedToast(true);
                    window.setTimeout(() => setVetSavedToast(false), 2000);
                  }}
                >
                  Simpan Kontak
                </Button>
              </div>
            </div>
          </div>

          {/* Right Column: Notification Preferences + Field System States (F1–F3) */}
          <div className="flex flex-col gap-5">
            <div className="rounded-[var(--radius-2xl)] bg-white border border-[var(--border-subtle)] p-6 flex flex-col gap-4">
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
                    className="flex items-center justify-between gap-3 py-2 border-b last:border-b-0 border-[#F0F3EE]"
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
                          enabled ? "bg-[var(--bg-brand)]" : "bg-[#CBD5C8]"
                        }`}
                      >
                        <span
                          className={`block size-5 rounded-full bg-white transition-transform duration-200 ${
                            enabled ? "translate-x-5" : "translate-x-0"
                          }`}
                        />
                      </span>
                    </button>
                  </div>
                );
              })}
            </div>

            {/* Field Resilience / Demo Controls (Section F: F1, B2, F3) */}
            <div className="rounded-[var(--radius-2xl)] bg-[#EEF5EF]/75 border border-[#CFE2D4] p-6 flex flex-col gap-3.5">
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
                  className="min-h-11 px-4 rounded-full bg-white hover:bg-[#F5F7F4] border border-[#D5E2D7] text-[13px] font-semibold text-[var(--text-primary)] inline-flex items-center gap-2 transition-colors duration-200 cursor-pointer focus-ring-brand"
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
                  className="min-h-11 px-4 rounded-full bg-white hover:bg-[#F5F7F4] border border-[#D5E2D7] text-[13px] font-semibold text-[var(--text-primary)] inline-flex items-center gap-2 transition-colors duration-200 cursor-pointer focus-ring-brand"
                >
                  <Play className="size-4 text-[var(--text-brand)]" />
                  <span>Putar Animasi Buka Website</span>
                </button>

                <button
                  type="button"
                  onClick={() => setOfflineSimulated(!offlineSimulated)}
                  className={`min-h-11 px-4 rounded-full text-[13px] font-semibold inline-flex items-center gap-2 transition-colors duration-200 cursor-pointer border focus-ring-brand ${
                    offlineSimulated
                      ? "bg-[#7A5304] text-white border-[#7A5304]"
                      : "bg-white hover:bg-[#F5F7F4] text-[var(--text-primary)] border-[#D5E2D7]"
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
                  className="min-h-11 px-4 rounded-full bg-white hover:bg-[#F5F7F4] border border-[#D5E2D7] text-[13px] font-semibold text-[var(--text-primary)] inline-flex items-center gap-2 transition-colors duration-200 cursor-pointer focus-ring-brand"
                >
                  <Smartphone className="size-4 text-[var(--text-brand)]" />
                  <span>Contoh Notifikasi HP</span>
                </button>

                <button
                  type="button"
                  onClick={toggleEmptyDemoState}
                  className="min-h-11 px-4 rounded-full bg-white hover:bg-[#F5F7F4] border border-[#D5E2D7] text-[13px] font-semibold text-[var(--text-primary)] inline-flex items-center gap-2 transition-colors duration-200 cursor-pointer focus-ring-brand"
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

      {/* DELETE BARN CONFIRMATION MODAL (D4 / GD4) */}
      {barnToDelete && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Konfirmasi hapus kandang"
          onClick={() => setBarnToDelete(null)}
          className="fixed inset-0 z-50 bg-[#122019]/50 backdrop-blur-xs flex items-center justify-center p-4"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-[420px] rounded-[var(--radius-2xl)] bg-white border border-[var(--border-subtle)] p-6 shadow-xl flex flex-col gap-4"
          >
            <div className="size-12 rounded-full bg-[#F8E1DE] text-[#C2352B] flex items-center justify-center">
              <Trash2 className="size-5" />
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
        <div className="rounded-[var(--radius-2xl)] bg-white border border-[var(--border-subtle)] p-8 text-center text-[14px] text-[var(--text-secondary)]">
          Memuat menu...
        </div>
      }
    >
      <LainnyaView />
    </Suspense>
  );
}

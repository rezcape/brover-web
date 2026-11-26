"use client";

import React, { Suspense, useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import {
  ArrowLeft,
  AudioLines,
  BookOpen,
  Camera,
  Check,
  ChevronRight,
  Copy,
  MapPin,
  MessageCircle,
  Pause,
  Play,
  Share2,
  Thermometer,
  UserCheck,
  X,
} from "lucide-react";
import { Illustration } from "@/components/brand/Illustration";
import { Button, InputField, StatusBadge } from "@/components/ui/primitives";
import {
  type FindingBucket,
  type FindingItem,
  getCycleDayFromDoc,
  useBroverStore,
} from "@/lib/store";

/* ============================================================================
 * CALM ILLUSTRATED EVIDENCE PREVIEW (No gore, high clarity in barn lighting)
 * ============================================================================ */
function FindingVisualFrame({
  finding,
  photoIdx,
  onChangePhoto,
}: {
  finding: FindingItem;
  photoIdx: number;
  onChangePhoto: (idx: number) => void;
}) {
  const isFeses = finding.visualKind === "feses-merah";
  const isLesu = finding.visualKind === "ayam-lesu";

  return (
    <div className="relative overflow-hidden rounded-[22px] bg-[#1D2A22] border border-[#2C3E33] aspect-[16/9] sm:aspect-[21/10] flex flex-col justify-between p-4 sm:p-5 text-white select-none">
      {/* Subtle warm barn litter & beam backdrop */}
      <svg
        viewBox="0 0 640 300"
        fill="none"
        aria-hidden="true"
        className="absolute inset-0 w-full h-full object-cover"
      >
        <defs>
          <linearGradient id="barnFloor" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#1B2A21" />
            <stop offset="55%" stopColor="#28382D" />
            <stop offset="100%" stopColor="#3B3326" />
          </linearGradient>
        </defs>
        <rect width="640" height="300" fill="url(#barnFloor)" />
        {/* Warm sekam litter strokes */}
        <g stroke="#B8894F" strokeOpacity="0.28" strokeWidth="3" strokeLinecap="round">
          <line x1="60" y1="230" x2="140" y2="230" />
          <line x1="210" y1="248" x2="310" y2="248" />
          <line x1="390" y1="234" x2="485" y2="234" />
          <line x1="490" y1="262" x2="570" y2="262" />
          <line x1="120" y1="266" x2="185" y2="266" />
        </g>

        {isFeses && (
          <g transform={`translate(${photoIdx * -14}, 0)`}>
            {/* Three clustered reddish droppings + clean focus boxes */}
            <ellipse cx="295" cy="176" rx="22" ry="12" fill="#9E3B31" />
            <ellipse cx="332" cy="192" rx="16" ry="9" fill="#B5473C" />
            <ellipse cx="242" cy="206" rx="15" ry="9" fill="#8E352C" />
            <rect
              x="258"
              y="146"
              width="106"
              height="68"
              rx="12"
              stroke="#FCD34D"
              strokeWidth="2.5"
              strokeDasharray="6 4"
              className="animate-focus-box"
            />
            <rect
              x="216"
              y="184"
              width="56"
              height="44"
              rx="10"
              stroke="#FCD34D"
              strokeOpacity="0.7"
              strokeWidth="2"
              strokeDasharray="5 4"
            />
          </g>
        )}

        {isLesu && (
          <g transform={`translate(${photoIdx * 10}, 0)`}>
            {/* Crouched isolated bird silhouette + acoustic waves */}
            <path
              d="M250 198C250 162 280 144 318 144C330 130 348 128 358 140C368 152 366 170 360 184C366 206 348 224 312 224C272 224 250 214 250 198Z"
              fill="#DCEADF"
              fillOpacity="0.9"
            />
            <path
              d="M372 146C379 154 379 166 372 174"
              stroke="#FCD34D"
              strokeWidth="3"
              strokeLinecap="round"
            />
            <path
              d="M384 138C394 150 394 170 384 182"
              stroke="#FCD34D"
              strokeWidth="3"
              strokeLinecap="round"
            />
            <rect
              x="232"
              y="114"
              width="174"
              height="126"
              rx="16"
              stroke="#FCD34D"
              strokeWidth="2.5"
              strokeDasharray="6 4"
              className="animate-focus-box"
            />
          </g>
        )}

        {!isFeses && !isLesu && (
          <g>
            {/* Damp litter under drinker line */}
            <line x1="120" y1="88" x2="520" y2="88" stroke="#9DB5A5" strokeWidth="4" />
            <circle cx="260" cy="96" r="5" fill="#DCEADF" />
            <circle cx="380" cy="96" r="5" fill="#DCEADF" />
            <ellipse cx="320" cy="208" rx="78" ry="26" fill="#524636" />
            <rect
              x="224"
              y="168"
              width="192"
              height="78"
              rx="14"
              stroke="#FCD34D"
              strokeWidth="2"
              strokeDasharray="6 4"
            />
          </g>
        )}
      </svg>

      {/* Top overlay pill */}
      <div className="relative z-10 flex items-center justify-between gap-2">
        <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-black/45 backdrop-blur-xs text-[12px] font-semibold text-[#FDE68A]">
          <Camera className="size-3.5" />
          <span>
            {isFeses
              ? "Titik kotoran ditandai"
              : isLesu
                ? "Ayam tampak menyendiri"
                : "Sekam lembap ditandai"}
          </span>
        </span>
        <span className="px-2.5 py-1 rounded-full bg-black/45 backdrop-blur-xs text-[12px] font-medium text-white/90">
          Zona {finding.zone} · {finding.time}
        </span>
      </div>

      {/* Bottom photo switcher */}
      {finding.photoCount > 1 && (
        <div className="relative z-10 flex items-center justify-between gap-2">
          <span className="text-[12px] text-white/80 font-medium">
            Foto {photoIdx + 1} dari {finding.photoCount}
          </span>
          <div className="inline-flex items-center gap-1.5 bg-black/45 backdrop-blur-xs p-1 rounded-full">
            {Array.from({ length: finding.photoCount }).map((_, idx) => (
              <button
                key={idx}
                type="button"
                onClick={() => onChangePhoto(idx)}
                className={`h-9 min-w-10 px-3 rounded-full text-[12px] font-semibold transition-colors duration-200 cursor-pointer focus-ring-on-dark ${
                  photoIdx === idx
                    ? "bg-white text-[#18221D]"
                    : "text-white/85 hover:text-white"
                }`}
              >
                #{idx + 1}
              </button>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}

/* ============================================================================
 * PLAYABLE 5-SECOND BARN AUDIO CLIP (Web Audio API — Works 100% Offline)
 * ============================================================================ */
function BarnAudioPlayer({
  label,
  hasSnore,
}: {
  label: string;
  hasSnore: boolean;
}) {
  const [playing, setPlaying] = useState(false);
  const [progress, setProgress] = useState(0);
  const stopRef = useRef<(() => void) | null>(null);

  useEffect(() => {
    return () => {
      stopRef.current?.();
    };
  }, []);

  const togglePlay = () => {
    if (playing) {
      stopRef.current?.();
      return;
    }

    setPlaying(true);
    setProgress(0);

    let audioCtx: AudioContext | null = null;
    try {
      const Ctx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext })
          .webkitAudioContext;
      audioCtx = new Ctx();

      // Gentle ambient barn noise + soft rhythmic respiratory rattle when hasSnore is true
      const durationSec = 5;
      const bufferSize = audioCtx.sampleRate * durationSec;
      const noiseBuffer = audioCtx.createBuffer(
        1,
        bufferSize,
        audioCtx.sampleRate
      );
      const data = noiseBuffer.getChannelData(0);
      for (let i = 0; i < bufferSize; i++) {
        const t = i / audioCtx.sampleRate;
        const base = (Math.random() * 2 - 1) * 0.05;
        if (hasSnore) {
          // 3 gentle snore/rale bursts across 5 seconds
          const env = Math.max(0, Math.sin(t * Math.PI * 1.35));
          const rattle = Math.sin(2 * Math.PI * 165 * t) * 0.12 * env;
          data[i] = base + rattle;
        } else {
          data[i] = base * 0.65;
        }
      }

      const source = audioCtx.createBufferSource();
      source.buffer = noiseBuffer;

      const filter = audioCtx.createBiquadFilter();
      filter.type = "bandpass";
      filter.frequency.value = hasSnore ? 420 : 650;

      const gain = audioCtx.createGain();
      gain.gain.value = 0.55;

      source.connect(filter);
      filter.connect(gain);
      gain.connect(audioCtx.destination);
      source.start();
    } catch {
      // Fallback visual playback if browser blocks AudioContext
    }

    const startedAt = Date.now();
    const timer = window.setInterval(() => {
      const elapsed = (Date.now() - startedAt) / 5000;
      if (elapsed >= 1) {
        cleanup();
      } else {
        setProgress(elapsed);
      }
    }, 80);

    const cleanup = () => {
      window.clearInterval(timer);
      setPlaying(false);
      setProgress(0);
      if (audioCtx && audioCtx.state !== "closed") {
        audioCtx.close().catch(() => {});
      }
      stopRef.current = null;
    };

    stopRef.current = cleanup;
  };

  const bars = [35, 65, 48, 88, 74, 42, 92, 60, 45, 80, 52, 68, 38, 56];

  return (
    <div className="rounded-[18px] bg-[#F5F7F4] border border-[#E2E8E0] p-3.5 flex items-center gap-3.5">
      <button
        type="button"
        onClick={togglePlay}
        aria-label={playing ? "Hentikan rekaman suara" : "Putar rekaman suara"}
        className="size-11 rounded-full bg-[var(--bg-brand)] hover:bg-[var(--bg-brand-hover)] text-white flex items-center justify-center shrink-0 transition-colors cursor-pointer focus-ring-brand"
      >
        {playing ? (
          <Pause className="size-4" />
        ) : (
          <Play className="size-4 ml-0.5" />
        )}
      </button>

      <div className="flex-1 min-w-0">
        <div className="flex items-center justify-between gap-2 mb-1.5">
          <p className="text-[13px] font-semibold text-[var(--text-primary)] truncate">
            {label}
          </p>
          <span className="text-[12px] font-medium text-[var(--text-secondary)] shrink-0">
            0:0{playing ? Math.min(5, Math.ceil(progress * 5)) : 5}
          </span>
        </div>

        {/* Pill waveform bars (Fairm / biobot.farm style) */}
        <div className="flex items-center gap-1 h-5" aria-hidden="true">
          {bars.map((h, i) => {
            const activeBar = playing && i / bars.length <= progress;
            return (
              <span
                key={i}
                style={{ height: `${h}%` }}
                className={`flex-1 rounded-full transition-colors ${
                  activeBar
                    ? "bg-[var(--bg-brand)]"
                    : hasSnore && i % 3 === 1
                      ? "bg-[#C98A0B]/70"
                      : "bg-[#CBD5C8]"
                }`}
              />
            );
          })}
        </div>
      </div>
    </div>
  );
}

/* ============================================================================
 * SEND TO VETERINARIAN MODAL / SHEET (Figma C3 & GC3)
 * ============================================================================ */
function SendToVetModal({
  open,
  finding,
  barnName,
  cycleDay,
  birdCount,
  onClose,
}: {
  open: boolean;
  finding: FindingItem;
  barnName: string;
  cycleDay: number;
  birdCount: number;
  onClose: () => void;
}) {
  const { vetContact, saveVetContact } = useBroverStore();
  const [editingContact, setEditingContact] = useState(!vetContact);
  const [vetName, setVetName] = useState(vetContact?.name ?? "");
  const [vetWa, setVetWa] = useState(vetContact?.whatsapp ?? "");
  const [contactError, setContactError] = useState("");
  const [copied, setCopied] = useState(false);

  const defaultMessage = useMemo(
    () =>
      `Selamat pagi, Dok. Di ${barnName} (hari ke-${cycleDay}, ${birdCount.toLocaleString(
        "id-ID"
      )} ekor) ada temuan ${finding.title.toLowerCase()} di Zona ${
        finding.zone
      } (${finding.shortMeta}, suhu ${finding.tempC
        .toFixed(1)
        .replace(".", ",")} °C). Ayam yang tampak lesu sedang kami pisahkan. Mohon arahannya, Dok.`,
    [barnName, cycleDay, birdCount, finding]
  );

  const [message, setMessage] = useState(defaultMessage);

  useEffect(() => {
    setMessage(defaultMessage);
  }, [defaultMessage]);

  useEffect(() => {
    setEditingContact(!vetContact);
    if (vetContact) {
      setVetName(vetContact.name);
      setVetWa(vetContact.whatsapp);
    }
  }, [vetContact, open]);

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [open, onClose]);

  if (!open) return null;

  const normalizePhone = (raw: string) => {
    const digits = raw.replace(/\D/g, "");
    if (!digits) return "";
    if (digits.startsWith("0")) return `62${digits.slice(1)}`;
    if (digits.startsWith("62")) return digits;
    return `62${digits}`;
  };

  const handleOpenWhatsApp = () => {
    const cleanPhone = normalizePhone(vetWa);
    if (!vetName.trim() || cleanPhone.length < 10) {
      setEditingContact(true);
      setContactError("Isi nama dokter dan nomor WhatsApp aktif terlebih dahulu.");
      return;
    }

    setContactError("");
    saveVetContact({ name: vetName.trim(), whatsapp: cleanPhone });
    setEditingContact(false);

    const url = `https://wa.me/${cleanPhone}?text=${encodeURIComponent(
      message
    )}`;
    window.open(url, "_blank", "noopener,noreferrer");
    onClose();
  };

  const handleCopyMessage = async () => {
    try {
      await navigator.clipboard.writeText(message);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      // Ignore clipboard errors
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Kirim ke dokter hewan"
      onClick={onClose}
      className="fixed inset-0 z-50 bg-[#122019]/50 backdrop-blur-xs flex items-end sm:items-center justify-center p-0 sm:p-4"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-[560px] max-h-[92vh] overflow-y-auto rounded-t-[var(--radius-2xl)] sm:rounded-[var(--radius-2xl)] bg-white border border-[var(--border-subtle)] p-6 sm:p-7 shadow-[0_24px_60px_-16px_rgba(18,32,25,0.35)] flex flex-col gap-5 animate-modal"
      >
        <div className="flex items-center justify-between gap-3">
          <div>
            <h2 className="font-display font-bold text-[22px] leading-7 text-[var(--text-primary)]">
              Kirim ke Dokter Hewan
            </h2>
            <p className="text-[13px] text-[var(--text-secondary)]">
              Ringkasan dibuka di WhatsApp, kamu yang menekan kirim.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Tutup dialog"
            className="size-11 rounded-full bg-[#F5F7F4] hover:bg-[#E8ECE6] flex items-center justify-center text-[var(--text-primary)] transition-colors duration-200 cursor-pointer focus-ring-brand"
          >
            <X className="size-5" />
          </button>
        </div>

        {/* Contact Block: First-time form OR compact saved pill (Figma C3 / GC3) */}
        {editingContact ? (
          <div className="rounded-[20px] bg-[#F7F8F5] border border-[var(--border-subtle)] p-4 sm:p-5 flex flex-col gap-3.5">
            <div className="flex items-start justify-between gap-2 flex-wrap">
              <div>
                <p className="text-[15px] font-bold text-[var(--text-primary)]">
                  {vetContact ? "Ubah kontak dokter hewan" : "Kontak dokter hewan"}
                </p>
                <p className="text-[12px] text-[var(--text-secondary)]">
                  Isi sekali saja, otomatis tersimpan untuk kiriman berikutnya.
                </p>
              </div>
              <button
                type="button"
                onClick={() => {
                  setVetName("Dr. drh. Atin Supiyani, M.Si.");
                  setVetWa("081380002026");
                  setContactError("");
                }}
                className="min-h-11 px-3.5 rounded-full bg-[var(--bg-brand-subtle)] hover:bg-[var(--bg-brand-subtle-pressed)] text-[var(--text-brand)] text-[12px] font-semibold transition-colors duration-200 cursor-pointer focus-ring-brand"
              >
                Isi Dokter Pendamping
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <InputField
                label="Nama dokter"
                placeholder="Contoh: drh. Atin"
                value={vetName}
                onChange={(e) => setVetName(e.target.value)}
              />
              <InputField
                label="Nomor WhatsApp"
                type="tel"
                placeholder="0813 xxxx xxxx"
                value={vetWa}
                onChange={(e) => setVetWa(e.target.value)}
              />
            </div>

            {contactError && (
              <p
                role="alert"
                className="text-[12px] font-semibold text-[var(--status-bahaya-fg)]"
              >
                {contactError}
              </p>
            )}
          </div>
        ) : (
          <div className="rounded-[18px] bg-[#EEF5EF] border border-[#CFE2D4] px-4 py-3 flex items-center justify-between gap-3">
            <div className="flex items-center gap-3 min-w-0">
              <div className="size-10 rounded-full bg-white text-[var(--text-brand)] flex items-center justify-center shrink-0">
                <UserCheck className="size-5" />
              </div>
              <div className="min-w-0">
                <p className="text-[14px] font-bold text-[var(--text-primary)] truncate">
                  {vetContact?.name}
                </p>
                <p className="text-[12px] text-[var(--text-secondary)]">
                  +{vetContact?.whatsapp}
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => setEditingContact(true)}
              className="min-h-11 px-3 rounded-full text-[13px] font-semibold text-[var(--text-brand)] hover:bg-white/60 hover:underline transition-colors duration-200 cursor-pointer shrink-0 focus-ring-brand"
            >
              Ubah
            </button>
          </div>
        )}

        {/* Included summary chips */}
        <div className="flex flex-col gap-2">
          <span className="text-[12px] font-semibold text-[var(--text-secondary)]">
            Ringkasan yang disertakan
          </span>
          <div className="flex flex-wrap gap-2">
            {[
              `Foto (${finding.photoCount})`,
              "Rekaman suara",
              "Suhu & udara kandang",
              `Info ${barnName}`,
            ].map((chip) => (
              <span
                key={chip}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-[#F5F7F4] border border-[var(--border-subtle)] text-[12px] font-medium text-[var(--text-primary)]"
              >
                <Check className="size-3.5 text-[var(--text-brand)]" />
                {chip}
              </span>
            ))}
          </div>
        </div>

        {/* Editable plain message */}
        <div className="flex flex-col gap-1.5">
          <div className="flex items-center justify-between">
            <label
              htmlFor="wa-vet-message"
              className="text-[14px] font-semibold text-[var(--text-primary)]"
            >
              Pesan untuk dokter
            </label>
            <button
              type="button"
              onClick={handleCopyMessage}
              className="min-h-11 px-3 rounded-full inline-flex items-center gap-1.5 text-[12px] font-semibold text-[var(--text-brand)] hover:bg-[var(--hijau-50)] transition-colors duration-200 cursor-pointer focus-ring-brand"
            >
              <Copy className="size-3.5" />
              <span>{copied ? "Tersalin" : "Salin teks"}</span>
            </button>
          </div>
          <textarea
            id="wa-vet-message"
            rows={4}
            value={message}
            onChange={(e) => setMessage(e.target.value)}
            className="w-full rounded-[16px] border border-[var(--border-input)] bg-white p-3.5 text-[14px] leading-6 text-[var(--text-primary)] focus:outline-none focus:border-2 focus:border-[var(--ring)]"
          />
        </div>

        <div className="flex flex-col-reverse sm:flex-row items-stretch sm:items-center justify-end gap-2.5 pt-1">
          <Button type="button" variant="Ghost" onClick={onClose}>
            Batal
          </Button>
          <Button
            type="button"
            variant="Primary"
            leftIcon={<MessageCircle className="size-4" />}
            onClick={handleOpenWhatsApp}
          >
            Buka WhatsApp
          </Button>
        </div>
      </div>
    </div>
  );
}

/* ============================================================================
 * MAIN TEMUAN VIEW (Responsive Master-Detail: C1+C2 Mobile & GC1+GC2 Desktop)
 * ============================================================================ */
function TemuanView() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const zoneParam = searchParams.get("zona")?.toUpperCase() ?? null;

  const { barns, activeBarnId, findings, updateFinding } = useBroverStore();
  const activeBarn =
    barns.find((b) => b.id === activeBarnId) ?? barns[0] ?? null;

  const [activeBucket, setActiveBucket] =
    useState<FindingBucket>("perlu-dicek");
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [mobileShowDetail, setMobileShowDetail] = useState(false);
  const [photoIdx, setPhotoIdx] = useState(0);
  const [vetModalOpen, setVetModalOpen] = useState(false);

  // Filter findings for active barn (fallback to default kandang-a preset so demo barns always have rich examples)
  const barnFindings = useMemo(() => {
    const direct = findings.filter((f) => f.barnId === activeBarn?.id);
    return direct.length > 0
      ? direct
      : findings.filter((f) => f.barnId === "kandang-a");
  }, [findings, activeBarn?.id]);

  // Zone-filtered findings
  const zoneFiltered = useMemo(() => {
    if (!zoneParam) return barnFindings;
    return barnFindings.filter((f) => f.zone === zoneParam);
  }, [barnFindings, zoneParam]);

  // Auto-switch bucket if ?zona=F only has items in "dicatat"
  useEffect(() => {
    if (!zoneParam) return;
    const inCurrent = zoneFiltered.some((f) => f.bucket === activeBucket);
    if (!inCurrent && zoneFiltered.length > 0) {
      setActiveBucket(zoneFiltered[0].bucket);
    }
  }, [zoneParam, zoneFiltered, activeBucket]);

  const counts = useMemo(
    () => ({
      "perlu-dicek": zoneFiltered.filter((f) => f.bucket === "perlu-dicek")
        .length,
      dicatat: zoneFiltered.filter((f) => f.bucket === "dicatat").length,
      selesai: zoneFiltered.filter((f) => f.bucket === "selesai").length,
    }),
    [zoneFiltered]
  );

  const visibleList = useMemo(
    () => zoneFiltered.filter((f) => f.bucket === activeBucket),
    [zoneFiltered, activeBucket]
  );

  const selectedFinding = useMemo(
    () =>
      visibleList.find((f) => f.id === selectedId) ?? visibleList[0] ?? null,
    [visibleList, selectedId]
  );

  useEffect(() => {
    setPhotoIdx(0);
  }, [selectedFinding?.id]);

  if (!activeBarn) return null;

  const cycleDay = getCycleDayFromDoc(activeBarn.docEntryDate);

  const clearZoneFilter = () => {
    router.replace("/temuan");
  };

  const handleSelectCard = (item: FindingItem) => {
    setSelectedId(item.id);
    setMobileShowDetail(true);
  };

  const handleMarkChecked = (item: FindingItem) => {
    updateFinding(item.id, {
      bucket: "selesai",
      validation: item.validation === "belum" ? "benar" : item.validation,
    });
    setMobileShowDetail(false);
  };

  // Empty state if barn hasn't synced yet
  if (!activeBarn.hasSyncedData) {
    return (
      <div className="max-w-[640px] mx-auto py-6">
        <div className="rounded-[var(--radius-2xl)] bg-white border border-[var(--border-subtle)] p-8 sm:p-12 text-center flex flex-col items-center gap-4 shadow-[0_12px_32px_-16px_rgba(24,34,29,0.06)]">
          <Illustration variant="buku-kosong" className="w-44" />
          <h1 className="font-display font-bold text-[24px] text-[var(--text-primary)]">
            Belum ada catatan temuan
          </h1>
          <p className="text-[14px] leading-6 text-[var(--text-secondary)] max-w-[380px]">
            Jalankan Rover di Beranda terlebih dahulu untuk melihat bagian
            kandang yang perlu dicek hari ini.
          </p>
          <Link href="/">
            <Button type="button" variant="Primary">
              Kembali ke Beranda
            </Button>
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-6">
      {/* 1. PAGE HEADER */}
      <div
        className={`flex flex-col sm:flex-row sm:items-end justify-between gap-3 px-1 ${
          mobileShowDetail ? "hidden lg:flex" : "flex"
        }`}
      >
        <div>
          <p className="text-[13px] font-medium text-[var(--text-secondary)]">
            Keliling {activeBarn.lastSyncedAt ?? "07.42"} · {activeBarn.name}
          </p>
          <h1 className="font-display font-extrabold text-[28px] sm:text-[34px] leading-tight tracking-[-0.6px] text-[var(--text-primary)]">
            Temuan Kandang
          </h1>
        </div>

        {/* Zone filter chip (GC2 / C1 — 44px touch target) */}
        <div className="flex items-center gap-2 flex-wrap">
          {zoneParam ? (
            <button
              type="button"
              onClick={clearZoneFilter}
              className="h-11 pl-4 pr-3 rounded-full bg-[var(--bg-brand)] hover:bg-[var(--bg-brand-hover)] text-white text-[13px] font-semibold inline-flex items-center gap-2 transition-colors duration-200 cursor-pointer shadow-xs focus-ring-brand"
            >
              <span>Zona {zoneParam}</span>
              <span className="size-5 rounded-full bg-white/20 flex items-center justify-center">
                <X className="size-3.5" />
              </span>
            </button>
          ) : (
            <span className="h-11 px-4 rounded-full bg-white border border-[var(--border-subtle)] text-[13px] font-semibold text-[var(--text-secondary)] inline-flex items-center gap-1.5">
              <MapPin className="size-3.5 text-[var(--text-brand)]" />
              Semua zona
            </span>
          )}
        </div>
      </div>

      {/* 2. FILTER PILL TABS (375px-safe padding & 44px touch target) */}
      <div
        className={`flex items-center justify-between gap-3 flex-wrap ${
          mobileShowDetail ? "hidden lg:flex" : "flex"
        }`}
      >
        <div
          role="tablist"
          aria-label="Kategori temuan"
          className="inline-flex flex-wrap items-center gap-1 p-1 rounded-full bg-white border border-[var(--border-subtle)] shadow-[0_2px_8px_rgba(24,34,29,0.03)] max-w-full"
        >
          {(
            [
              {
                key: "perlu-dicek",
                label: `Perlu dicek (${counts["perlu-dicek"]})`,
              },
              { key: "dicatat", label: `Dicatat (${counts.dicatat})` },
              {
                key: "selesai",
                label:
                  counts.selesai > 0 ? `Selesai (${counts.selesai})` : "Selesai",
              },
            ] as const
          ).map((tab) => {
            const active = activeBucket === tab.key;
            return (
              <button
                key={tab.key}
                role="tab"
                type="button"
                aria-selected={active}
                onClick={() => {
                  setActiveBucket(tab.key);
                  setMobileShowDetail(false);
                }}
                className={`min-h-11 px-3 sm:px-4 rounded-full text-[13px] font-semibold transition-colors duration-200 cursor-pointer focus-ring-brand ${
                  active
                    ? "bg-[var(--bg-brand)] text-white shadow-xs"
                    : "text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
                }`}
              >
                {tab.label}
              </button>
            );
          })}
        </div>
      </div>

      {/* 3. IF FILTERED ZONE IS COMPLETELY SAFE (e.g. ?zona=A) */}
      {zoneParam && zoneFiltered.length === 0 ? (
        <div className="rounded-[var(--radius-2xl)] bg-white border border-[var(--border-subtle)] p-8 sm:p-12 text-center flex flex-col items-center gap-4 shadow-[0_10px_30px_-14px_rgba(24,34,29,0.05)]">
          <div className="rounded-[22px] bg-[#EEF5EF] p-4">
            <Illustration variant="ayam-sehat" className="w-40" />
          </div>
          <h2 className="font-display font-bold text-[22px] text-[var(--text-primary)]">
            Zona {zoneParam} terpantau aman
          </h2>
          <p className="text-[14px] leading-6 text-[var(--text-secondary)] max-w-[380px]">
            Tidak ada tanda kotoran berdarah, ayam menyendiri, maupun suara
            ngorok di bagian ini.
          </p>
          <Button type="button" variant="Outline" onClick={clearZoneFilter}>
            Lihat Semua Zona
          </Button>
        </div>
      ) : (
        /* 4. MASTER–DETAIL GRID (GC1 Desktop Side-by-Side / C1→C2 Mobile) */
        <div className="grid grid-cols-1 lg:grid-cols-[380px_1fr] gap-6 items-start">
          {/* LEFT: FINDING LIST */}
          <div
            className={`flex flex-col gap-3 ${
              mobileShowDetail ? "hidden lg:flex" : "flex"
            }`}
          >
            {visibleList.length === 0 ? (
              <div className="rounded-[24px] bg-white border border-[var(--border-subtle)] p-7 text-center flex flex-col items-center gap-3">
                <Illustration variant="ayam-sehat" className="w-32" />
                <p className="font-display font-bold text-[18px] text-[var(--text-primary)]">
                  {activeBucket === "perlu-dicek"
                    ? "Semua temuan penting sudah dicek"
                    : activeBucket === "selesai"
                      ? "Belum ada temuan yang ditandai selesai"
                      : "Tidak ada catatan tambahan"}
                </p>
                <p className="text-[13px] text-[var(--text-secondary)]">
                  {activeBucket === "perlu-dicek"
                    ? "Cek tab Selesai untuk melihat riwayat pemeriksaan pagi ini."
                    : "Temuan yang sudah kamu periksa di kandang akan muncul di sini."}
                </p>
              </div>
            ) : (
              visibleList.map((item) => {
                const active = selectedFinding?.id === item.id;
                const IconThumb =
                  item.visualKind === "ayam-lesu" ? AudioLines : Camera;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => handleSelectCard(item)}
                    className={`w-full text-left rounded-[22px] p-4 border transition-colors duration-200 flex items-center gap-3.5 cursor-pointer focus-ring-brand ${
                      active
                        ? "bg-white border-[var(--bg-brand)] ring-2 ring-[var(--bg-brand)]/15 shadow-[0_10px_26px_-14px_rgba(22,58,42,0.2)]"
                        : "bg-white border-[var(--border-subtle)] hover:border-[var(--hijau-400)]"
                    }`}
                  >
                    <div
                      className={`size-14 rounded-[16px] flex flex-col items-center justify-center shrink-0 font-display font-bold ${
                        item.status === "Bahaya"
                          ? "bg-[#F8E1DE] text-[#8A2019]"
                          : "bg-[#FBF0D6] text-[#7A5304]"
                      }`}
                    >
                      <IconThumb className="size-5 mb-0.5" />
                      <span className="text-[11px] leading-none">
                        Zona {item.zone}
                      </span>
                    </div>

                    <div className="flex-1 min-w-0">
                      <div className="flex items-center justify-between gap-2">
                        <p className="font-bold text-[15px] leading-5 text-[var(--text-primary)] truncate">
                          {item.title}
                        </p>
                      </div>
                      <p className="text-[12px] text-[var(--text-secondary)] mt-1 truncate">
                        Zona {item.zone} · {item.shortMeta} · {item.time}
                      </p>
                      <div className="flex items-center gap-2 mt-2">
                        <StatusBadge
                          status={
                            item.bucket === "selesai" ? "Aman" : item.status
                          }
                          label={
                            item.bucket === "selesai" ? "Sudah dicek" : undefined
                          }
                          className="!text-[12px] !py-0.5 !pl-2 !pr-2.5"
                        />
                        {item.validation === "benar" && (
                          <span className="text-[11px] font-semibold text-[var(--text-brand)]">
                            · Sesuai
                          </span>
                        )}
                        {item.validation === "bukan" && (
                          <span className="text-[11px] font-semibold text-[var(--text-secondary)]">
                            · Normal
                          </span>
                        )}
                      </div>
                    </div>

                    <ChevronRight className="size-4 text-[var(--text-secondary)] shrink-0 lg:hidden" />
                  </button>
                );
              })
            )}

            {/* Quiet reassuring note from Figma C1/GC1 */}
            {activeBucket === "perlu-dicek" && counts.dicatat > 0 && (
              <div className="rounded-[18px] bg-[#EEF5EF]/70 border border-[#D7E6DB] px-4 py-3 text-[12px] leading-5 text-[var(--text-secondary)]">
                Temuan ringan ({counts.dicatat}) disimpan tenang di tab{" "}
                <button
                  type="button"
                  onClick={() => setActiveBucket("dicatat")}
                  className="font-bold text-[var(--text-brand)] underline cursor-pointer"
                >
                  Dicatat
                </button>{" "}
                agar HP tidak terus berbunyi.
              </div>
            )}
          </div>

          {/* RIGHT: SELECTED FINDING DETAIL (C2 / GC1) */}
          {selectedFinding && (
            <div
              key={selectedFinding.id}
              className={`rounded-[var(--radius-2xl)] bg-white border border-[var(--border-subtle)] p-5 sm:p-7 shadow-[0_14px_36px_-16px_rgba(24,34,29,0.06)] flex-col gap-5 animate-enter ${
                mobileShowDetail ? "flex" : "hidden lg:flex"
              }`}
            >
              {/* Mobile Back Bar (C2 — 44px touch targets) */}
              <div className="flex lg:hidden items-center justify-between gap-2 pb-1 border-b border-[#EEF1EC]">
                <button
                  type="button"
                  onClick={() => setMobileShowDetail(false)}
                  className="min-h-11 pr-3 rounded-full text-[14px] font-semibold text-[var(--text-primary)] inline-flex items-center gap-1.5 cursor-pointer focus-ring-brand"
                >
                  <ArrowLeft className="size-4" />
                  <span>Daftar temuan</span>
                </button>
                <button
                  type="button"
                  onClick={() => setVetModalOpen(true)}
                  aria-label="Bagikan ke dokter hewan"
                  className="size-11 rounded-full bg-[#F5F7F4] hover:bg-[#EAEFE8] flex items-center justify-center text-[var(--text-brand)] transition-colors duration-200 cursor-pointer focus-ring-brand"
                >
                  <Share2 className="size-4" />
                </button>
              </div>

              {/* Evidence Visual */}
              <FindingVisualFrame
                finding={selectedFinding}
                photoIdx={photoIdx}
                onChangePhoto={setPhotoIdx}
              />

              {/* Title + Location */}
              <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3">
                <div>
                  <h2 className="font-display font-extrabold text-[24px] sm:text-[26px] leading-8 text-[var(--text-primary)]">
                    {selectedFinding.title}
                  </h2>
                  <p className="text-[13px] text-[var(--text-secondary)] mt-1 inline-flex items-center gap-1.5 flex-wrap">
                    <MapPin className="size-3.5 text-[var(--text-brand)]" />
                    <span>
                      Zona {selectedFinding.zone} ·{" "}
                      {selectedFinding.distanceLabel} · {selectedFinding.time}
                    </span>
                  </p>
                </div>
                <StatusBadge
                  status={
                    selectedFinding.bucket === "selesai"
                      ? "Aman"
                      : selectedFinding.status
                  }
                  label={
                    selectedFinding.bucket === "selesai"
                      ? "Sudah dicek"
                      : undefined
                  }
                />
              </div>

              {/* 1-Tap Farmer Verification Bar (Placed right under photo per Figma C2) */}
              <div className="rounded-[20px] bg-[#F7F8F5] border border-[#E4EAE2] px-4 py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div>
                  <p className="text-[14px] font-bold text-[var(--text-primary)]">
                    Apakah sesuai saat dicek di kandang?
                  </p>
                  <p className="text-[12px] text-[var(--text-secondary)]">
                    Bantu catat kondisi sebenarnya di lapangan
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() =>
                      updateFinding(selectedFinding.id, { validation: "benar" })
                    }
                    className={`h-11 px-4 rounded-full text-[13px] font-semibold inline-flex items-center gap-1.5 transition-colors duration-200 cursor-pointer focus-ring-brand ${
                      selectedFinding.validation === "benar"
                        ? "bg-[var(--bg-brand)] text-white"
                        : "bg-white border border-[#D5DDD3] text-[var(--text-primary)] hover:bg-[#EEF5EF]"
                    }`}
                  >
                    <Check className="size-4" />
                    <span>Benar</span>
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      updateFinding(selectedFinding.id, {
                        validation: "bukan",
                        bucket: "selesai",
                      })
                    }
                    className={`h-11 px-4 rounded-full text-[13px] font-semibold inline-flex items-center gap-1.5 transition-colors duration-200 cursor-pointer focus-ring-brand ${
                      selectedFinding.validation === "bukan"
                        ? "bg-[#18221D] text-white"
                        : "bg-white border border-[#D5DDD3] text-[var(--text-primary)] hover:bg-[#F1F3EF]"
                    }`}
                  >
                    <X className="size-4" />
                    <span>Bukan masalah</span>
                  </button>
                </div>
              </div>

              {/* 2-Column Calm Detail Cards: Why Flagged + Field Steps */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {/* Left: Kenapa ditandai + Playable Audio */}
                <div className="rounded-[22px] bg-white border border-[var(--border-subtle)] p-5 flex flex-col justify-between gap-4">
                  <div className="flex flex-col gap-3">
                    <h3 className="font-display font-bold text-[16px] text-[var(--text-primary)]">
                      Apa yang terlihat
                    </h3>
                    <div className="flex items-start gap-2.5 text-[14px] leading-5 text-[var(--text-primary)]">
                      <Camera className="size-4 text-[var(--text-brand)] shrink-0 mt-0.5" />
                      <span>{selectedFinding.evidenceSummary}</span>
                    </div>
                    <div className="flex items-start gap-2.5 text-[14px] leading-5 text-[var(--text-primary)]">
                      <Thermometer className="size-4 text-[#B8894F] shrink-0 mt-0.5" />
                      <span>
                        Suhu sekitar{" "}
                        <strong>
                          {selectedFinding.tempC.toFixed(1).replace(".", ",")} °C
                        </strong>{" "}
                        · lembap <strong>{selectedFinding.humidityPct}%</strong>
                      </span>
                    </div>
                  </div>

                  <BarnAudioPlayer
                    label={selectedFinding.audioLabel}
                    hasSnore={selectedFinding.hasSnoreAudio}
                  />
                </div>

                {/* Right: Langkah cek di kandang */}
                <div className="rounded-[22px] bg-white border border-[var(--border-subtle)] p-5 flex flex-col justify-between gap-4">
                  <div className="flex flex-col gap-3">
                    <h3 className="font-display font-bold text-[16px] text-[var(--text-primary)]">
                      Langkah cek di kandang
                    </h3>
                    <ol className="flex flex-col gap-2.5">
                      {selectedFinding.steps.map((step, i) => (
                        <li
                          key={i}
                          className="flex items-start gap-3 text-[14px] leading-5 text-[var(--text-primary)]"
                        >
                          <span className="size-6 rounded-full bg-[#EEF5EF] text-[var(--text-brand)] text-[12px] font-bold flex items-center justify-center shrink-0">
                            {i + 1}
                          </span>
                          <span className="pt-0.5">{step}</span>
                        </li>
                      ))}
                    </ol>
                  </div>

                  <Link
                    href={`/lainnya?buka=kamus&topik=${selectedFinding.dictionarySlug}`}
                    className="min-h-11 rounded-[14px] bg-[#FAF6F0] hover:bg-[#F3E9DB] border border-[#E8DAC5] px-3.5 py-2.5 flex items-center justify-between gap-2 text-[13px] font-semibold text-[#6E4D23] transition-colors duration-200 focus-ring-brand"
                  >
                    <span className="inline-flex items-center gap-2">
                      <BookOpen className="size-4 shrink-0" />
                      <span>Buka kamus: {selectedFinding.dictionaryLabel}</span>
                    </span>
                    <ChevronRight className="size-4 shrink-0" />
                  </Link>
                </div>
              </div>

              {/* Footer Disclaimer + Primary Actions */}
              <div className="pt-2 border-t border-[#EEF1EC] flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <p className="text-[12px] leading-5 text-[var(--text-secondary)] max-w-[340px]">
                  Temuan awal untuk bantu cek kandang, bukan diagnosis medis.
                  Keputusan pengobatan tetap bersama dokter hewan.
                </p>

                <div className="flex flex-wrap items-center gap-2.5">
                  {selectedFinding.bucket !== "selesai" && (
                    <Button
                      type="button"
                      variant="Outline"
                      leftIcon={<Check className="size-4" />}
                      onClick={() => handleMarkChecked(selectedFinding)}
                    >
                      Tandai Sudah Dicek
                    </Button>
                  )}
                  <Button
                    type="button"
                    variant="Primary"
                    leftIcon={<MessageCircle className="size-4" />}
                    onClick={() => setVetModalOpen(true)}
                  >
                    Kirim ke Dokter Hewan
                  </Button>
                </div>
              </div>
            </div>
          )}
        </div>
      )}

      {selectedFinding && (
        <SendToVetModal
          open={vetModalOpen}
          finding={selectedFinding}
          barnName={activeBarn.name}
          cycleDay={cycleDay}
          birdCount={activeBarn.birdCount}
          onClose={() => setVetModalOpen(false)}
        />
      )}
    </div>
  );
}

export default function TemuanPage() {
  return (
    <Suspense
      fallback={
        <div className="rounded-[var(--radius-2xl)] bg-white border border-[var(--border-subtle)] p-8 text-center text-[14px] text-[var(--text-secondary)]">
          Memuat temuan kandang...
        </div>
      }
    >
      <TemuanView />
    </Suspense>
  );
}

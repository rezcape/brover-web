import React from "react";

export type IllustrationVariant =
  | "kandang"
  | "ayam-sehat"
  | "ayam-lesu"
  | "notifikasi-hp"
  | "buku-kosong"
  | "rover";

/**
 * BROVER GSM Silkscreen Line-Art Illustrations (Figma Node 10:138):
 * Handcrafted organic silhouettes with uniform 5px rounded strokes (#18221D),
 * single screen-print offset fill (#DCEADF shifted +9px, +8px),
 * and warm 3-dash sekam litter floor (#B8894F). Zero gradients, zero drop shadows.
 */
export function Illustration({
  variant,
  className = "",
}: {
  variant: IllustrationVariant;
  className?: string;
}) {
  const showSekamFloor =
    variant === "ayam-sehat" ||
    variant === "ayam-lesu" ||
    variant === "kandang" ||
    variant === "rover";

  return (
    <svg
      viewBox="0 0 320 240"
      fill="none"
      role="img"
      aria-label={`Ilustrasi ${variant}`}
      className={`w-full max-w-[320px] h-auto select-none ${className}`}
    >
      {/* 3-segment Sekam Litter Floor (matching Figma 10:138) */}
      {showSekamFloor && (
        <g stroke="#B8894F" strokeWidth="5" strokeLinecap="round">
          <line x1="48" y1="204" x2="112" y2="204" />
          <line x1="128" y1="204" x2="192" y2="204" />
          <line x1="208" y1="204" x2="272" y2="204" />
        </g>
      )}

      {variant === "ayam-sehat" && (
        <>
          {/* Silkscreen offset fill (+9, +8) */}
          <g transform="translate(9, 8)">
            <path
              d="M90 112C82 104 78 90 82 80C90 92 100 96 114 96C134 96 154 88 168 64C176 50 194 48 204 58C214 68 214 86 204 102C212 124 206 158 180 172C154 184 114 182 96 164C82 150 82 126 90 112Z"
              fill="#DCEADF"
            />
          </g>
          {/* Main 5px rounded dark stroke */}
          <g
            stroke="#18221D"
            strokeWidth="5"
            strokeLinecap="round"
            strokeLinejoin="round"
          >
            {/* Comb (Jengger) */}
            <path d="M180 52C180 42 190 40 194 48C198 40 208 42 206 52C214 50 216 58 208 62" />
            {/* Body + Tail */}
            <path d="M96 106C84 96 78 82 82 72C92 86 104 92 120 92C142 92 160 82 172 60C180 48 198 48 206 60C214 72 212 90 202 104C210 128 202 160 176 172C150 184 112 180 96 162C84 148 84 122 96 106Z" />
            {/* Beak & Wattle */}
            <path d="M212 74L226 80L211 86" />
            <path d="M206 88C210 94 206 100 200 98" />
            {/* Wing smile */}
            <path d="M124 132C136 146 160 146 172 130" />
            {/* Legs & Feet */}
            <line x1="146" y1="179" x2="146" y2="196" />
            <line x1="136" y1="196" x2="156" y2="196" />
            <line x1="172" y1="175" x2="172" y2="196" />
            <line x1="162" y1="196" x2="182" y2="196" />
          </g>
          <circle cx="196" cy="70" r="3.5" fill="#18221D" />
        </>
      )}

      {variant === "ayam-lesu" && (
        <>
          {/* Silkscreen offset fill (+9, +8) */}
          <g transform="translate(9, 8)">
            <path
              d="M96 154C96 122 124 104 160 104C172 90 190 88 200 100C210 112 208 130 202 142C208 164 192 184 156 184C116 184 96 172 96 154Z"
              fill="#DCEADF"
            />
          </g>
          <g
            stroke="#18221D"
            strokeWidth="5"
            strokeLinecap="round"
            strokeLinejoin="round"
          >
            {/* Drooping comb */}
            <path d="M178 92C180 84 188 84 190 90C196 86 202 90 198 96" />
            {/* Crouched lethargic body */}
            <path d="M96 154C96 122 124 104 160 104C172 90 190 88 200 100C210 112 208 130 202 142C208 164 192 184 156 184C116 184 96 172 96 154Z" />
            {/* Closed sleepy eye */}
            <path d="M186 108C189 111 194 111 197 108" />
            {/* Open gasping beak */}
            <path d="M208 114L222 118L207 124" />
            {/* Wing */}
            <path d="M122 148C136 160 158 160 172 148" />
            {/* Acoustic rales / snoring sound waves */}
            <path d="M232 108C237 114 237 124 232 130" />
            <path d="M243 102C250 112 250 126 243 136" />
          </g>
        </>
      )}

      {variant === "kandang" && (
        <>
          {/* Silkscreen offset fill (+9, +8) */}
          <g transform="translate(9, 8)">
            <path d="M74 102L160 58L246 102H74Z" fill="#DCEADF" />
            <rect x="74" y="108" width="172" height="24" rx="6" fill="#DCEADF" />
          </g>
          <g
            stroke="#18221D"
            strokeWidth="5"
            strokeLinecap="round"
            strokeLinejoin="round"
          >
            {/* Roof eaves & center post */}
            <path d="M56 108L160 54L264 108" />
            <line x1="160" y1="68" x2="160" y2="102" />
            {/* Side columns */}
            <line x1="74" y1="100" x2="74" y2="188" />
            <line x1="246" y1="100" x2="246" y2="188" />
            {/* Curtain valance bar + 5 scallops */}
            <line x1="74" y1="112" x2="246" y2="112" />
            <path d="M74 128C84 140 98 140 108 128C118 140 132 140 142 128C152 140 168 140 178 128C188 140 202 140 212 128C222 140 236 140 246 128" />
            {/* Two resting broiler silhouettes inside barn */}
            <path d="M106 174C106 164 116 160 126 160C130 152 140 152 142 162C144 172 136 180 122 180C110 180 106 178 106 174Z" />
            <path d="M178 174C178 164 188 160 198 160C202 152 212 152 214 162C216 172 208 180 194 180C182 180 178 178 178 174Z" />
          </g>
        </>
      )}

      {variant === "notifikasi-hp" && (
        <>
          <g transform="translate(9, 8)">
            <rect x="148" y="76" width="124" height="58" rx="12" fill="#DCEADF" />
          </g>
          <g
            stroke="#18221D"
            strokeWidth="5"
            strokeLinecap="round"
            strokeLinejoin="round"
          >
            <rect x="96" y="34" width="96" height="172" rx="18" />
            <line x1="132" y1="48" x2="156" y2="48" />
            <rect
              x="148"
              y="76"
              width="124"
              height="58"
              rx="12"
              fill="#F4F6F3"
            />
            <circle cx="172" cy="105" r="10" />
            <line x1="194" y1="98" x2="252" y2="98" />
            <line x1="194" y1="112" x2="234" y2="112" />
            <line x1="114" y1="154" x2="168" y2="154" />
            <line x1="114" y1="168" x2="150" y2="168" />
          </g>
          <circle cx="144" cy="190" r="3" fill="#18221D" />
        </>
      )}

      {variant === "buku-kosong" && (
        <>
          <g transform="translate(9, 8)">
            <path
              d="M76 68L160 80L244 68V176L160 188L76 176V68Z"
              fill="#DCEADF"
            />
          </g>
          <g
            stroke="#18221D"
            strokeWidth="5"
            strokeLinecap="round"
            strokeLinejoin="round"
          >
            <path d="M76 68L160 80L244 68V176L160 188L76 176V68Z" />
            <line x1="160" y1="80" x2="160" y2="188" />
            <line x1="98" y1="104" x2="140" y2="110" />
            <line x1="98" y1="124" x2="140" y2="130" />
            <line x1="98" y1="144" x2="128" y2="148" />
            <path d="M184 128L198 142L224 114" />
          </g>
        </>
      )}

      {variant === "rover" && (
        <>
          <g transform="translate(9, 8)">
            <rect x="92" y="112" width="136" height="52" rx="14" fill="#DCEADF" />
            <rect x="204" y="64" width="32" height="22" rx="7" fill="#DCEADF" />
          </g>
          <g
            stroke="#18221D"
            strokeWidth="5"
            strokeLinecap="round"
            strokeLinejoin="round"
          >
            <rect x="92" y="112" width="136" height="52" rx="14" />
            <path d="M192 112V82C192 78 196 74 202 74H208" />
            <rect x="208" y="64" width="30" height="20" rx="6" />
            {/* Audio jengger bars */}
            <line x1="120" y1="146" x2="120" y2="132" stroke="#1D4A36" />
            <line x1="132" y1="146" x2="132" y2="124" stroke="#1D4A36" />
            <line x1="144" y1="146" x2="144" y2="129" stroke="#1D4A36" />
            {/* Wheels */}
            <circle cx="122" cy="174" r="18" fill="#F4F6F3" />
            <circle cx="198" cy="174" r="18" fill="#F4F6F3" />
            {/* Acoustic waves */}
            <path d="M248 66C253 71 253 79 248 84" />
          </g>
        </>
      )}
    </svg>
  );
}

/**
 * Subtle organic topographic contour background line-art (inspired by farm Bento references),
 * strictly using GSM Hijau/Sekam strokes at low opacity.
 */
export function OrganicContourArt({
  tone = "light",
  className = "",
}: {
  tone?: "light" | "dark";
  className?: string;
}) {
  const stroke = tone === "dark" ? "#4E8A68" : "#B9D5C0";
  return (
    <svg
      viewBox="0 0 360 220"
      fill="none"
      aria-hidden="true"
      className={`pointer-events-none select-none ${className}`}
    >
      <path
        d="M-30 190C40 120 110 140 180 90C250 40 310 60 390 10"
        stroke={stroke}
        strokeWidth="1.5"
        opacity="0.45"
      />
      <path
        d="M-20 215C55 150 130 168 205 118C275 72 330 88 400 42"
        stroke={stroke}
        strokeWidth="1.5"
        opacity="0.3"
      />
      <circle
        cx="310"
        cy="185"
        r="78"
        stroke={stroke}
        strokeWidth="1.25"
        opacity="0.28"
      />
      <circle
        cx="310"
        cy="185"
        r="52"
        stroke={stroke}
        strokeWidth="1.25"
        opacity="0.22"
      />
    </svg>
  );
}

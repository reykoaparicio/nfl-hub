import type { CSSProperties } from 'react'
import { useLeague } from '../../lib/league'
import { getCityTheme, type StickerKind } from './cityThemes'

function StickerArt({ kind }: { kind: StickerKind }) {
  switch (kind) {
    case 'golden-gate':
      return (
        <svg viewBox="0 0 88 58" className="stk-svg" aria-hidden="true">
          <rect x="4" y="4" width="80" height="50" rx="12" fill="#18222e" stroke="#f4f6f9" strokeWidth="2.5" />
          {/* bay water */}
          <path d="M8 44 Q20 40 32 44 T56 44 T80 44 L80 51 Q80 53 78 53 L10 53 Q8 53 8 51 Z" fill="#2c6fa8" />
          {/* cables */}
          <path d="M10 38 Q20 35 26 14 Q44 38 62 14 Q68 35 78 38" fill="none" stroke="#e85a3a" strokeWidth="2.2" />
          {/* suspenders */}
          <path d="M32 25 V38 M38 30 V38 M44 33 V38 M50 30 V38 M56 25 V38" stroke="#e85a3a" strokeWidth="1.2" opacity=".85" />
          {/* towers */}
          <path d="M24 12 H28 V42 H24 Z M60 12 H64 V42 H60 Z" fill="#e04f33" />
          <path d="M22 18 H30 M22 25 H30 M58 18 H66 M58 25 H66" stroke="#ff7c5c" strokeWidth="1.6" />
          {/* road deck */}
          <rect x="9" y="37" width="70" height="3.2" rx="1.5" fill="#d94226" />
        </svg>
      )
    case 'cable-car':
      return (
        <svg viewBox="0 0 76 58" className="stk-svg" aria-hidden="true">
          <rect x="4" y="4" width="68" height="50" rx="12" fill="#241918" stroke="#f4f6f9" strokeWidth="2.5" />
          {/* roof */}
          <rect x="14" y="13" width="48" height="5" rx="2.5" fill="#f0c36d" />
          {/* body */}
          <rect x="12" y="18" width="52" height="23" rx="3" fill="#b8292f" />
          {/* gold trim */}
          <rect x="12" y="30" width="52" height="4" fill="#e6b85c" />
          {/* windows */}
          <rect x="16" y="21" width="9" height="8" rx="1.5" fill="#ffe9b0" />
          <rect x="28" y="21" width="9" height="8" rx="1.5" fill="#ffe9b0" />
          <rect x="40" y="21" width="9" height="8" rx="1.5" fill="#ffe9b0" />
          <rect x="52" y="21" width="8" height="8" rx="1.5" fill="#ffe9b0" />
          {/* wheels & rail */}
          <circle cx="24" cy="43" r="3.2" fill="#cfd6e0" />
          <circle cx="52" cy="43" r="3.2" fill="#cfd6e0" />
          <line x1="10" y1="47" x2="66" y2="47" stroke="#8b95a5" strokeWidth="2" strokeLinecap="round" />
        </svg>
      )
    case 'transamerica':
      return (
        <svg viewBox="0 0 60 72" className="stk-svg" aria-hidden="true">
          <rect x="4" y="4" width="52" height="64" rx="12" fill="#18202c" stroke="#f4f6f9" strokeWidth="2.5" />
          {/* spire */}
          <line x1="30" y1="10" x2="30" y2="18" stroke="#e9eef5" strokeWidth="2" strokeLinecap="round" />
          {/* main pyramid */}
          <polygon points="30,15 16,60 44,60" fill="#d8e0eb" />
          <polygon points="30,15 30,60 44,60" fill="#aeb9c9" />
          {/* side wings */}
          <rect x="13" y="34" width="5" height="26" rx="1" fill="#c2ccd9" />
          <rect x="42" y="34" width="5" height="26" rx="1" fill="#9aa6b8" />
          {/* window bands */}
          <path d="M24 34 H36 M22 41 H38 M20 48 H40 M18 55 H42" stroke="#1f2a38" strokeWidth="1.4" opacity=".6" />
        </svg>
      )
    case 'sourdough':
      return (
        <svg viewBox="0 0 72 56" className="stk-svg" aria-hidden="true">
          <rect x="4" y="4" width="64" height="48" rx="12" fill="#261d14" stroke="#f4f6f9" strokeWidth="2.5" />
          {/* boule */}
          <path d="M14 39 C14 21 24 15 36 15 C48 15 58 21 58 39 C58 43 52 44 36 44 C20 44 14 43 14 39 Z" fill="#d48c46" />
          <path d="M18 37 C18 24 26 19 36 19 C46 19 54 24 54 37" fill="#e6a860" />
          {/* artisanal score marks */}
          <path d="M25 27 Q31 23 36 28 M36 25 Q42 22 47 28 M29 33 Q36 30 43 34" fill="none" stroke="#fff2d6" strokeWidth="2.2" strokeLinecap="round" />
        </svg>
      )
    case 'gold-rush':
      return (
        <svg viewBox="0 0 64 64" className="stk-svg" aria-hidden="true">
          <circle cx="32" cy="32" r="27" fill="#281d12" stroke="#f4f6f9" strokeWidth="2.5" />
          {/* pickaxe handle */}
          <line x1="20" y1="45" x2="43" y2="21" stroke="#b97a45" strokeWidth="4.2" strokeLinecap="round" />
          {/* pickaxe head */}
          <path d="M28 16 Q42 18 48 33" fill="none" stroke="#d5dde8" strokeWidth="4.5" strokeLinecap="round" />
          {/* gold nugget */}
          <polygon points="18,32 23,26 30,29 27,36 20,37" fill="#f5c542" />
          <polygon points="36,44 42,39 48,43 45,49 38,49" fill="#f5c542" />
        </svg>
      )
    case 'fog-bay':
      return (
        <svg viewBox="0 0 76 54" className="stk-svg" aria-hidden="true">
          <rect x="4" y="4" width="68" height="46" rx="12" fill="#182430" stroke="#f4f6f9" strokeWidth="2.5" />
          <path d="M18 31 A8 8 0 0 1 25 18 A11 11 0 0 1 46 17 A8 8 0 0 1 56 31 Z" fill="#cfd8e3" />
          <path d="M14 38 Q26 34 38 38 T62 38" fill="none" stroke="#6db3e8" strokeWidth="2.5" strokeLinecap="round" />
          <path d="M18 44 Q30 40 42 44 T60 44" fill="none" stroke="#4a91cc" strokeWidth="2" strokeLinecap="round" />
        </svg>
      )
    case 'bbq-flame':
      return (
        <svg viewBox="0 0 64 64" className="stk-svg" aria-hidden="true">
          <circle cx="32" cy="32" r="27" fill="#2b1412" stroke="#f4f6f9" strokeWidth="2.5" />
          <path d="M33 13 C42 22 46 31 43 41 C40 48 25 49 21 41 C18 34 22 27 26 24 C25 29 28 31 30 30 C29 23 31 17 33 13 Z" fill="#f25c2a" />
          <path d="M33 27 C38 32 39 39 36 43 C33 46 27 45 26 41 C25 37 28 33 33 27 Z" fill="#ffd15c" />
        </svg>
      )
    case 'crown':
      return (
        <svg viewBox="0 0 72 56" className="stk-svg" aria-hidden="true">
          <rect x="4" y="4" width="64" height="48" rx="12" fill="#231c12" stroke="#f4f6f9" strokeWidth="2.5" />
          <path d="M14 40 L18 18 L29 29 L36 15 L43 29 L54 18 L58 40 Z" fill="#f5c542" />
          <rect x="14" y="38" width="44" height="5" rx="2" fill="#d99f1e" />
          <circle cx="36" cy="31" r="2.5" fill="#e04f33" />
        </svg>
      )
    case 'fountain':
      return (
        <svg viewBox="0 0 68 60" className="stk-svg" aria-hidden="true">
          <rect x="4" y="4" width="60" height="52" rx="12" fill="#132230" stroke="#f4f6f9" strokeWidth="2.5" />
          <path d="M34 32 C34 19 22 14 16 24 M34 32 C34 19 46 14 52 24 M34 32 V13" fill="none" stroke="#6cc8ff" strokeWidth="2.8" strokeLinecap="round" />
          <path d="M15 36 H53 C51 44 44 47 34 47 C24 47 17 44 15 36 Z" fill="#cfd8e3" />
        </svg>
      )
    case 'jazz-sax':
      return (
        <svg viewBox="0 0 64 64" className="stk-svg" aria-hidden="true">
          <circle cx="32" cy="32" r="27" fill="#1e1828" stroke="#f4f6f9" strokeWidth="2.5" />
          <path d="M22 16 H28 L33 40 C34 45 41 45 42 40 L44 33" fill="none" stroke="#f5c542" strokeWidth="4.2" strokeLinecap="round" strokeLinejoin="round" />
          <ellipse cx="45" cy="32" rx="5.5" ry="3.5" transform="rotate(-18 45 32)" fill="#ffd86b" />
          <circle cx="20" cy="28" r="2" fill="#9a7dff" />
          <circle cx="44" cy="19" r="2.2" fill="#9a7dff" />
        </svg>
      )
    case 'niagara':
      return (
        <svg viewBox="0 0 72 56" className="stk-svg" aria-hidden="true">
          <rect x="4" y="4" width="64" height="48" rx="12" fill="#122334" stroke="#f4f6f9" strokeWidth="2.5" />
          <path d="M12 18 H58 L54 41 H16 Z" fill="#3a9bdc" />
          <path d="M22 18 V38 M32 18 V40 M42 18 V39 M50 18 V37" stroke="#bfe8ff" strokeWidth="2.2" strokeLinecap="round" />
          <path d="M12 41 Q20 35 28 41 T44 41 T60 41 V46 H12 Z" fill="#e6f5ff" />
        </svg>
      )
    case 'snowflake':
      return (
        <svg viewBox="0 0 64 64" className="stk-svg" aria-hidden="true">
          <circle cx="32" cy="32" r="27" fill="#132234" stroke="#f4f6f9" strokeWidth="2.5" />
          <g stroke="#8bd4ff" strokeWidth="2.8" strokeLinecap="round">
            <line x1="32" y1="13" x2="32" y2="51" />
            <line x1="15" y1="22" x2="49" y2="42" />
            <line x1="49" y1="22" x2="15" y2="42" />
            <path d="M28 17 L32 21 L36 17 M28 47 L32 43 L36 47" fill="none" />
          </g>
        </svg>
      )
    case 'hot-wing':
      return (
        <svg viewBox="0 0 68 56" className="stk-svg" aria-hidden="true">
          <rect x="4" y="4" width="60" height="48" rx="12" fill="#2b1712" stroke="#f4f6f9" strokeWidth="2.5" />
          <path d="M18 34 C18 20 32 15 44 21 C52 25 54 35 45 40 C37 44 24 42 18 34 Z" fill="#d94e26" />
          <circle cx="16" cy="35" r="3.5" fill="#f3efe6" />
          <circle cx="19" cy="39" r="3.2" fill="#f3efe6" />
          <path d="M32 24 Q39 24 44 29" fill="none" stroke="#ff9c54" strokeWidth="2.4" strokeLinecap="round" />
        </svg>
      )
    case 'liberty-bell':
      return (
        <svg viewBox="0 0 64 64" className="stk-svg" aria-hidden="true">
          <circle cx="32" cy="32" r="27" fill="#172420" stroke="#f4f6f9" strokeWidth="2.5" />
          <rect x="20" y="14" width="24" height="5" rx="2" fill="#8b5a2b" />
          <path d="M22 22 C22 18 42 18 42 22 L47 44 H17 Z" fill="#d4a259" />
          <path d="M34 30 L31 36 L34 40 L32 44" fill="none" stroke="#241c14" strokeWidth="2" strokeLinecap="round" />
          <circle cx="32" cy="46" r="3" fill="#b3823b" />
        </svg>
      )
    case 'pretzel':
      return (
        <svg viewBox="0 0 68 58" className="stk-svg" aria-hidden="true">
          <rect x="4" y="4" width="60" height="50" rx="12" fill="#261c12" stroke="#f4f6f9" strokeWidth="2.5" />
          <path d="M22 41 C12 36 13 18 26 17 C33 17 34 25 34 29 C34 25 35 17 42 17 C55 18 56 36 46 41 C39 44 34 37 34 31 C34 37 29 44 22 41 Z" fill="none" stroke="#d4883e" strokeWidth="5.2" strokeLinecap="round" strokeLinejoin="round" />
          <circle cx="24" cy="21" r="1.4" fill="#fff" />
          <circle cx="44" cy="21" r="1.4" fill="#fff" />
          <circle cx="34" cy="34" r="1.4" fill="#fff" />
        </svg>
      )
    case 'space-needle':
      return (
        <svg viewBox="0 0 58 74" className="stk-svg" aria-hidden="true">
          <rect x="4" y="4" width="50" height="66" rx="12" fill="#14232d" stroke="#f4f6f9" strokeWidth="2.5" />
          <line x1="29" y1="9" x2="29" y2="18" stroke="#e9eef5" strokeWidth="2" strokeLinecap="round" />
          <ellipse cx="29" cy="23" rx="16" ry="4.5" fill="#dfe6f0" />
          <rect x="20" y="21" width="18" height="3.5" rx="1.5" fill="#69be28" />
          <path d="M24 27 L27 63 M34 27 L31 63 M29 27 V63" stroke="#cfd8e3" strokeWidth="2.2" />
          <path d="M22 63 H36" stroke="#8b97a8" strokeWidth="2.5" strokeLinecap="round" />
        </svg>
      )
    case 'coffee':
      return (
        <svg viewBox="0 0 64 64" className="stk-svg" aria-hidden="true">
          <circle cx="32" cy="32" r="27" fill="#211a16" stroke="#f4f6f9" strokeWidth="2.5" />
          <path d="M24 17 Q26 13 24 10 M32 16 Q34 12 32 9 M40 17 Q42 13 40 10" fill="none" stroke="#d4c7ba" strokeWidth="2" strokeLinecap="round" />
          <path d="M19 24 H43 L40 47 H22 Z" fill="#e8dfd5" />
          <rect x="17" y="21" width="28" height="4" rx="2" fill="#c7b9aa" />
          <rect x="20.5" y="31" width="21" height="8" rx="1.5" fill="#2ee59d" opacity=".85" />
        </svg>
      )
    case 'pine':
      return (
        <svg viewBox="0 0 60 66" className="stk-svg" aria-hidden="true">
          <rect x="4" y="4" width="52" height="58" rx="12" fill="#13241c" stroke="#f4f6f9" strokeWidth="2.5" />
          <polygon points="30,11 18,30 42,30" fill="#2e9e68" />
          <polygon points="30,22 15,43 45,43" fill="#248556" />
          <polygon points="30,33 13,52 47,52" fill="#1b6b45" />
          <rect x="27" y="51" width="6" height="7" fill="#8c5a36" />
        </svg>
      )
    case 'cheese':
      return (
        <svg viewBox="0 0 72 56" className="stk-svg" aria-hidden="true">
          <rect x="4" y="4" width="64" height="48" rx="12" fill="#182419" stroke="#f4f6f9" strokeWidth="2.5" />
          <polygon points="14,34 48,14 58,28 14,34" fill="#ffd84d" />
          <polygon points="14,34 58,28 58,42 14,44" fill="#f2b824" />
          <circle cx="28" cy="36" r="3" fill="#cc8f12" />
          <circle cx="44" cy="34" r="3.6" fill="#cc8f12" />
          <circle cx="38" cy="24" r="2.2" fill="#e0a61b" />
        </svg>
      )
    case 'lone-star':
      return (
        <svg viewBox="0 0 64 64" className="stk-svg" aria-hidden="true">
          <circle cx="32" cy="32" r="27" fill="#141e2e" stroke="#f4f6f9" strokeWidth="2.5" />
          <polygon points="32,12 37.5,25.5 52,26.5 41,36 44.5,50 32,42.5 19.5,50 23,36 12,26.5 26.5,25.5" fill="#e6edf7" />
        </svg>
      )
    case 'cowboy-boot':
      return (
        <svg viewBox="0 0 64 64" className="stk-svg" aria-hidden="true">
          <circle cx="32" cy="32" r="27" fill="#241a14" stroke="#f4f6f9" strokeWidth="2.5" />
          <path d="M22 15 H36 V36 L48 41 C51 42 51 47 47 47 H20 V15 Z" fill="#c77b3e" />
          <path d="M22 24 Q29 28 36 24" fill="none" stroke="#f5d28b" strokeWidth="2" />
          <rect x="20" y="44" width="28" height="3.5" rx="1.5" fill="#5e361c" />
        </svg>
      )
    case 'fleur-de-lis':
      return (
        <svg viewBox="0 0 64 64" className="stk-svg" aria-hidden="true">
          <circle cx="32" cy="32" r="27" fill="#1c1914" stroke="#f4f6f9" strokeWidth="2.5" />
          <path d="M32 12 C37 20 37 31 32 38 C27 31 27 20 32 12 Z" fill="#d8b979" />
          <path d="M32 37 C23 36 15 28 18 22 C21 18 27 23 28 32" fill="#d8b979" />
          <path d="M32 37 C41 36 49 28 46 22 C43 18 37 23 36 32" fill="#d8b979" />
          <rect x="21" y="36" width="22" height="4" rx="2" fill="#f0d599" />
          <path d="M27 40 L32 51 L37 40 Z" fill="#d8b979" />
        </svg>
      )
    case 'vegas-sign':
      return (
        <svg viewBox="0 0 76 58" className="stk-svg" aria-hidden="true">
          <rect x="4" y="4" width="68" height="50" rx="12" fill="#191b22" stroke="#f4f6f9" strokeWidth="2.5" />
          <polygon points="38,11 64,29 38,47 12,29" fill="#d93b3b" stroke="#f5c542" strokeWidth="2.5" />
          <text x="38" y="33" textAnchor="middle" fill="#fff" fontSize="11" fontWeight="900" fontFamily="system-ui, sans-serif">VEGAS</text>
        </svg>
      )
    case 'dice':
      return (
        <svg viewBox="0 0 64 64" className="stk-svg" aria-hidden="true">
          <circle cx="32" cy="32" r="27" fill="#1c1e24" stroke="#f4f6f9" strokeWidth="2.5" />
          <rect x="17" y="17" width="30" height="30" rx="6" fill="#eef1f6" />
          <circle cx="24" cy="24" r="2.6" fill="#181b20" />
          <circle cx="40" cy="24" r="2.6" fill="#181b20" />
          <circle cx="32" cy="32" r="2.6" fill="#e04f33" />
          <circle cx="24" cy="40" r="2.6" fill="#181b20" />
          <circle cx="40" cy="40" r="2.6" fill="#181b20" />
        </svg>
      )
    case 'palm-tree':
      return (
        <svg viewBox="0 0 64 66" className="stk-svg" aria-hidden="true">
          <rect x="4" y="4" width="56" height="58" rx="12" fill="#14262b" stroke="#f4f6f9" strokeWidth="2.5" />
          <path d="M30 56 Q33 40 35 24" fill="none" stroke="#c98e54" strokeWidth="4.5" strokeLinecap="round" />
          <path d="M35 24 Q20 15 14 26 M35 24 Q22 26 18 37 M35 24 Q48 14 53 25 M35 24 Q47 25 50 36 M35 24 Q34 12 43 12" fill="none" stroke="#2ee59d" strokeWidth="3.2" strokeLinecap="round" />
        </svg>
      )
    case 'sunburst':
      return (
        <svg viewBox="0 0 64 64" className="stk-svg" aria-hidden="true">
          <circle cx="32" cy="32" r="27" fill="#2b1b12" stroke="#f4f6f9" strokeWidth="2.5" />
          <circle cx="32" cy="32" r="11" fill="#ffbe3b" />
          <g stroke="#ff8a3d" strokeWidth="2.8" strokeLinecap="round">
            <line x1="32" y1="12" x2="32" y2="17" />
            <line x1="32" y1="47" x2="32" y2="52" />
            <line x1="12" y1="32" x2="17" y2="32" />
            <line x1="47" y1="32" x2="52" y2="32" />
            <line x1="18" y1="18" x2="21.5" y2="21.5" />
            <line x1="42.5" y1="42.5" x2="46" y2="46" />
            <line x1="46" y1="18" x2="42.5" y2="21.5" />
            <line x1="21.5" y1="42.5" x2="18" y2="46" />
          </g>
        </svg>
      )
    case 'wave':
      return (
        <svg viewBox="0 0 72 54" className="stk-svg" aria-hidden="true">
          <rect x="4" y="4" width="64" height="46" rx="12" fill="#102536" stroke="#f4f6f9" strokeWidth="2.5" />
          <path d="M12 34 C18 20 30 16 38 24 C34 25 32 29 36 31 C42 33 50 28 60 34 V42 H12 Z" fill="#38a6e8" />
          <path d="M16 38 Q26 33 36 38 T58 38" fill="none" stroke="#c8ecff" strokeWidth="2.2" strokeLinecap="round" />
        </svg>
      )
    case 'liberty-torch':
      return (
        <svg viewBox="0 0 58 72" className="stk-svg" aria-hidden="true">
          <rect x="4" y="4" width="50" height="64" rx="12" fill="#132624" stroke="#f4f6f9" strokeWidth="2.5" />
          <path d="M29 12 C34 18 35 23 31 27 C27 28 24 24 25 19 C26 16 28 14 29 12 Z" fill="#ffb83b" />
          <rect x="20" y="27" width="18" height="5" rx="2" fill="#4ec4a8" />
          <polygon points="23,32 35,32 32,60 26,60" fill="#38a68d" />
        </svg>
      )
    case 'pizza':
      return (
        <svg viewBox="0 0 64 64" className="stk-svg" aria-hidden="true">
          <circle cx="32" cy="32" r="27" fill="#291a12" stroke="#f4f6f9" strokeWidth="2.5" />
          <path d="M16 21 Q32 13 48 21 L32 51 Z" fill="#f5c542" />
          <path d="M15 21 Q32 13 49 21" fill="none" stroke="#d4883e" strokeWidth="5" strokeLinecap="round" />
          <circle cx="29" cy="27" r="3.2" fill="#d93b3b" />
          <circle cx="37" cy="32" r="3" fill="#d93b3b" />
          <circle cx="31" cy="39" r="2.7" fill="#d93b3b" />
        </svg>
      )
    case 'lighthouse':
      return (
        <svg viewBox="0 0 60 72" className="stk-svg" aria-hidden="true">
          <rect x="4" y="4" width="52" height="64" rx="12" fill="#142030" stroke="#f4f6f9" strokeWidth="2.5" />
          <polygon points="24,18 36,18 40,58 20,58" fill="#eef1f6" />
          <polygon points="23,28 37,28 38,37 22,37" fill="#d93b3b" />
          <polygon points="21,46 39,46 40,54 20,54" fill="#d93b3b" />
          <rect x="25" y="12" width="10" height="6" rx="1.5" fill="#ffd859" />
          <polygon points="23,12 30,7 37,12" fill="#d93b3b" />
        </svg>
      )
    case 'lobster':
      return (
        <svg viewBox="0 0 68 60" className="stk-svg" aria-hidden="true">
          <rect x="4" y="4" width="60" height="52" rx="12" fill="#16222e" stroke="#f4f6f9" strokeWidth="2.5" />
          <ellipse cx="34" cy="33" rx="8" ry="14" fill="#e04338" />
          <path d="M26 24 C17 20 15 12 22 13 C25 14 25 19 28 22" fill="#e04338" />
          <path d="M42 24 C51 20 53 12 46 13 C43 14 43 19 40 22" fill="#e04338" />
          <polygon points="28,46 34,52 40,46" fill="#c73228" />
        </svg>
      )
    case 'the-bean':
      return (
        <svg viewBox="0 0 76 54" className="stk-svg" aria-hidden="true">
          <rect x="4" y="4" width="68" height="46" rx="12" fill="#16202e" stroke="#f4f6f9" strokeWidth="2.5" />
          <path d="M14 39 C13 22 25 15 38 15 C51 15 63 22 62 39 C61 44 52 42 46 37 C41 33 35 33 30 37 C24 42 15 44 14 39 Z" fill="#cfd8e6" />
          <path d="M21 26 C27 20 42 19 52 24" fill="none" stroke="#ffffff" strokeWidth="2.6" strokeLinecap="round" opacity=".8" />
        </svg>
      )
    case 'wind':
      return (
        <svg viewBox="0 0 72 54" className="stk-svg" aria-hidden="true">
          <rect x="4" y="4" width="64" height="46" rx="12" fill="#16222c" stroke="#f4f6f9" strokeWidth="2.5" />
          <path d="M14 22 H44 C49 22 49 14 44 14 C40 14 39 17 40 19" fill="none" stroke="#8ad4ff" strokeWidth="3" strokeLinecap="round" />
          <path d="M12 30 H54 C59 30 59 38 54 38 C50 38 49 35 50 33" fill="none" stroke="#c8ecff" strokeWidth="3" strokeLinecap="round" />
          <path d="M18 38 H38" fill="none" stroke="#68b6e6" strokeWidth="2.6" strokeLinecap="round" />
        </svg>
      )
    case 'steering-wheel':
      return (
        <svg viewBox="0 0 64 64" className="stk-svg" aria-hidden="true">
          <circle cx="32" cy="32" r="27" fill="#15202e" stroke="#f4f6f9" strokeWidth="2.5" />
          <circle cx="32" cy="32" r="16" fill="none" stroke="#cfd8e6" strokeWidth="4.2" />
          <circle cx="32" cy="32" r="4.5" fill="#4fa8ff" />
          <path d="M17 31 H28 M36 31 H47 M32 36 V47" stroke="#cfd8e6" strokeWidth="3.2" strokeLinecap="round" />
        </svg>
      )
    case 'vinyl':
      return (
        <svg viewBox="0 0 64 64" className="stk-svg" aria-hidden="true">
          <circle cx="32" cy="32" r="27" fill="#181a20" stroke="#f4f6f9" strokeWidth="2.5" />
          <circle cx="32" cy="32" r="19" fill="#0d0f13" stroke="#363c47" strokeWidth="1.5" />
          <circle cx="32" cy="32" r="14" fill="none" stroke="#2c313b" strokeWidth="1" />
          <circle cx="32" cy="32" r="7.5" fill="#e04f33" />
          <circle cx="32" cy="32" r="2" fill="#eef0f3" />
        </svg>
      )
    case 'steel-bridge':
      return (
        <svg viewBox="0 0 84 54" className="stk-svg" aria-hidden="true">
          <rect x="4" y="4" width="76" height="46" rx="12" fill="#1a1e26" stroke="#f4f6f9" strokeWidth="2.5" />
          <path d="M10 38 Q26 16 42 38 Q58 16 74 38" fill="none" stroke="#f5c542" strokeWidth="3" />
          <path d="M22 29 V38 M30 27 V38 M54 27 V38 M62 29 V38" stroke="#f5c542" strokeWidth="1.8" />
          <rect x="9" y="37" width="66" height="3.5" rx="1.5" fill="#cfd8e6" />
        </svg>
      )
    case 'blue-crab':
      return (
        <svg viewBox="0 0 74 56" className="stk-svg" aria-hidden="true">
          <rect x="4" y="4" width="66" height="48" rx="12" fill="#181b28" stroke="#f4f6f9" strokeWidth="2.5" />
          <ellipse cx="37" cy="33" rx="14" ry="9" fill="#d94e34" />
          <path d="M24 28 C16 24 15 15 22 17 C24 18 24 22 27 25" fill="#4699e8" />
          <path d="M50 28 C58 24 59 15 52 17 C50 18 50 22 47 25" fill="#4699e8" />
          <path d="M24 36 L15 41 M27 39 L19 45 M50 36 L59 41 M47 39 L55 45" stroke="#4699e8" strokeWidth="2.5" strokeLinecap="round" />
        </svg>
      )
    case 'mountain':
      return (
        <svg viewBox="0 0 76 56" className="stk-svg" aria-hidden="true">
          <rect x="4" y="4" width="68" height="48" rx="12" fill="#172030" stroke="#f4f6f9" strokeWidth="2.5" />
          <polygon points="10,46 31,14 52,46" fill="#5e7699" />
          <polygon points="34,46 51,21 66,46" fill="#445a7a" />
          <polygon points="31,14 24,25 31,22 38,25" fill="#eef3fa" />
          <polygon points="51,21 46,29 51,27 56,29" fill="#eef3fa" />
        </svg>
      )
    case 'viking-horn':
      return (
        <svg viewBox="0 0 72 56" className="stk-svg" aria-hidden="true">
          <rect x="4" y="4" width="64" height="48" rx="12" fill="#211630" stroke="#f4f6f9" strokeWidth="2.5" />
          <path d="M16 40 C26 39 42 33 54 16 C56 24 53 36 42 42 C32 46 21 44 16 40 Z" fill="#f0e4c8" />
          <path d="M44 26 L51 31" stroke="#f5c542" strokeWidth="4" strokeLinecap="round" />
        </svg>
      )
    case 'peach':
      return (
        <svg viewBox="0 0 64 64" className="stk-svg" aria-hidden="true">
          <circle cx="32" cy="32" r="27" fill="#261918" stroke="#f4f6f9" strokeWidth="2.5" />
          <path d="M32 21 C22 18 16 28 20 39 C23 47 32 50 32 50 C32 50 41 47 44 39 C48 28 42 18 32 21 Z" fill="#ff8f5e" />
          <path d="M32 20 Q39 11 45 15 Q40 21 32 20 Z" fill="#4cc978" />
        </svg>
      )
    case 'anchor':
      return (
        <svg viewBox="0 0 64 64" className="stk-svg" aria-hidden="true">
          <circle cx="32" cy="32" r="27" fill="#181f2a" stroke="#f4f6f9" strokeWidth="2.5" />
          <circle cx="32" cy="18" r="4" fill="none" stroke="#e3e8f0" strokeWidth="3" />
          <path d="M32 22 V47 M23 27 H41 M18 37 C18 46 25 48 32 48 C39 48 46 46 46 37" fill="none" stroke="#e3e8f0" strokeWidth="3.2" strokeLinecap="round" />
        </svg>
      )
    case 'clapper':
      return (
        <svg viewBox="0 0 70 58" className="stk-svg" aria-hidden="true">
          <rect x="4" y="4" width="62" height="50" rx="12" fill="#191d28" stroke="#f4f6f9" strokeWidth="2.5" />
          <rect x="14" y="25" width="42" height="22" rx="3" fill="#2a3140" stroke="#cfd8e6" strokeWidth="1.8" />
          <polygon points="14,24 55,15 56,22 15,30" fill="#eef1f6" />
          <path d="M22 22 L26 27 M34 19 L38 24 M46 17 L50 22" stroke="#191d28" strokeWidth="3" />
        </svg>
      )
    case 'bolt':
      return (
        <svg viewBox="0 0 64 64" className="stk-svg" aria-hidden="true">
          <circle cx="32" cy="32" r="27" fill="#142336" stroke="#f4f6f9" strokeWidth="2.5" />
          <polygon points="36,12 19,35 31,35 27,52 45,28 33,28" fill="#ffd23f" />
        </svg>
      )
    case 'cactus':
      return (
        <svg viewBox="0 0 62 66" className="stk-svg" aria-hidden="true">
          <rect x="4" y="4" width="54" height="58" rx="12" fill="#261b16" stroke="#f4f6f9" strokeWidth="2.5" />
          <path d="M31 55 V16 M31 36 H21 V26 M31 31 H41 V22" fill="none" stroke="#45b874" strokeWidth="6.5" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      )
    case 'rocket':
      return (
        <svg viewBox="0 0 64 64" className="stk-svg" aria-hidden="true">
          <circle cx="32" cy="32" r="27" fill="#131c2e" stroke="#f4f6f9" strokeWidth="2.5" />
          <path d="M32 13 C39 20 40 31 38 41 H26 C24 31 25 20 32 13 Z" fill="#eef1f6" />
          <circle cx="32" cy="27" r="3.5" fill="#4fa8ff" />
          <polygon points="25,36 18,44 26,42" fill="#e04338" />
          <polygon points="39,36 46,44 38,42" fill="#e04338" />
          <polygon points="29,42 32,51 35,42" fill="#ffb83b" />
        </svg>
      )
    case 'guitar':
      return (
        <svg viewBox="0 0 64 64" className="stk-svg" aria-hidden="true">
          <circle cx="32" cy="32" r="27" fill="#1c1926" stroke="#f4f6f9" strokeWidth="2.5" />
          <line x1="34" y1="30" x2="47" y2="17" stroke="#d4a059" strokeWidth="4" strokeLinecap="round" />
          <circle cx="25" cy="40" r="9.5" fill="#d97b38" />
          <circle cx="32" cy="33" r="6.5" fill="#d97b38" />
          <circle cx="29" cy="36" r="2.8" fill="#241912" />
        </svg>
      )
    case 'checkered-flag':
      return (
        <svg viewBox="0 0 70 58" className="stk-svg" aria-hidden="true">
          <rect x="4" y="4" width="62" height="50" rx="12" fill="#161f2e" stroke="#f4f6f9" strokeWidth="2.5" />
          <line x1="16" y1="14" x2="16" y2="48" stroke="#cfd8e6" strokeWidth="3" strokeLinecap="round" />
          <rect x="18" y="15" width="36" height="22" rx="2" fill="#eef1f6" />
          <path d="M18 15 H27 V22 H18 Z M36 15 H45 V22 H36 Z M27 22 H36 V30 H27 Z M45 22 H54 V30 H45 Z M18 30 H27 V37 H18 Z M36 30 H45 V37 H36 Z" fill="#181b20" />
        </svg>
      )
    case 'capitol':
      return (
        <svg viewBox="0 0 70 62" className="stk-svg" aria-hidden="true">
          <rect x="4" y="4" width="62" height="54" rx="12" fill="#21181c" stroke="#f4f6f9" strokeWidth="2.5" />
          <line x1="35" y1="11" x2="35" y2="16" stroke="#f5c542" strokeWidth="2" />
          <path d="M23 34 C23 20 47 20 47 34 Z" fill="#e6ebf2" />
          <rect x="14" y="34" width="42" height="16" rx="2" fill="#cfd8e6" />
          <path d="M20 38 V48 M27 38 V48 M35 38 V48 M43 38 V48 M50 38 V48" stroke="#2a3140" strokeWidth="2" />
        </svg>
      )
    case 'cherry-blossom':
      return (
        <svg viewBox="0 0 64 64" className="stk-svg" aria-hidden="true">
          <circle cx="32" cy="32" r="27" fill="#261924" stroke="#f4f6f9" strokeWidth="2.5" />
          <circle cx="32" cy="21" r="7.5" fill="#ffa8c5" />
          <circle cx="42" cy="29" r="7.5" fill="#ffa8c5" />
          <circle cx="38" cy="41" r="7.5" fill="#ffa8c5" />
          <circle cx="26" cy="41" r="7.5" fill="#ffa8c5" />
          <circle cx="22" cy="29" r="7.5" fill="#ffa8c5" />
          <circle cx="32" cy="32" r="5" fill="#ffe17d" />
        </svg>
      )
    case 'stadium':
      return (
        <svg viewBox="0 0 82 58" className="stk-svg" aria-hidden="true">
          <rect x="4" y="4" width="74" height="50" rx="12" fill="#141e2b" stroke="#f4f6f9" strokeWidth="2.5" />
          {/* light towers */}
          <line x1="20" y1="14" x2="20" y2="28" stroke="#cfd8e3" strokeWidth="2" />
          <line x1="62" y1="14" x2="62" y2="28" stroke="#cfd8e3" strokeWidth="2" />
          <rect x="15" y="11" width="10" height="4.5" rx="1.5" fill="#ffe58f" />
          <rect x="57" y="11" width="10" height="4.5" rx="1.5" fill="#ffe58f" />
          {/* bowl */}
          <path d="M12 28 C12 22 70 22 70 28 L66 44 C66 47 16 47 16 44 Z" fill="#2c3a4d" stroke="#d9e2ec" strokeWidth="1.5" />
          {/* green turf inside */}
          <ellipse cx="41" cy="29" rx="22" ry="5.5" fill="#26a96c" />
          <path d="M29 29 H53 M35 26.5 V31.5 M41 26 V32 M47 26.5 V31.5" stroke="#eef5f0" strokeWidth="1.1" opacity=".85" />
          {/* arched portals */}
          <path d="M22 44 V37 A3 3 0 0 1 28 37 V44 M38 44 V37 A3 3 0 0 1 44 37 V44 M54 44 V37 A3 3 0 0 1 60 37 V44" fill="#141e2b" />
        </svg>
      )
    case 'bell-tower':
      return (
        <svg viewBox="0 0 60 74" className="stk-svg" aria-hidden="true">
          <rect x="4" y="4" width="52" height="66" rx="12" fill="#1d1a24" stroke="#f4f6f9" strokeWidth="2.5" />
          {/* spire & dome */}
          <line x1="30" y1="9" x2="30" y2="16" stroke="#f5c542" strokeWidth="2" strokeLinecap="round" />
          <path d="M21 25 C21 17 39 17 39 25 Z" fill="#f5c542" />
          {/* belfry */}
          <rect x="20" y="25" width="20" height="12" fill="#d8cfc2" />
          <path d="M26 37 V29 A4 4 0 0 1 34 29 V37 Z" fill="#2b2633" />
          {/* clock face */}
          <rect x="18" y="37" width="24" height="25" rx="1" fill="#c9bfb0" />
          <circle cx="30" cy="46" r="5" fill="#fff7e2" stroke="#5b4d3e" strokeWidth="1.3" />
          <path d="M30 46 V43 M30 46 L32.5 47.5" stroke="#2c2520" strokeWidth="1.3" strokeLinecap="round" />
          {/* base arch */}
          <path d="M25 62 V55 A5 5 0 0 1 35 55 V62 Z" fill="#52463a" />
        </svg>
      )
    case 'corn':
      return (
        <svg viewBox="0 0 64 64" className="stk-svg" aria-hidden="true">
          <circle cx="32" cy="32" r="27" fill="#1b2618" stroke="#f4f6f9" strokeWidth="2.5" />
          {/* cob */}
          <ellipse cx="32" cy="29" rx="9" ry="15" fill="#f5c542" />
          <path d="M26 20 H38 M24 25 H40 M24 30 H40 M25 35 H39 M29 15 V42 M35 15 V42" stroke="#d4961a" strokeWidth="1.2" opacity=".7" />
          {/* husks */}
          <path d="M32 49 C20 46 15 36 18 25 C22 33 25 39 32 43 Z" fill="#3da35d" />
          <path d="M32 49 C44 46 49 36 46 25 C42 33 39 39 32 43 Z" fill="#2e854b" />
        </svg>
      )
    case 'trophy':
      return (
        <svg viewBox="0 0 64 64" className="stk-svg" aria-hidden="true">
          <circle cx="32" cy="32" r="27" fill="#241c12" stroke="#f4f6f9" strokeWidth="2.5" />
          {/* handles */}
          <path d="M21 20 H15 C15 28 18 32 23 33 M43 20 H49 C49 28 46 32 41 33" fill="none" stroke="#f5c542" strokeWidth="3" strokeLinecap="round" />
          {/* cup */}
          <path d="M20 16 H44 V26 C44 34 39 39 32 39 C25 39 20 34 20 26 Z" fill="#f5c542" />
          <path d="M24 19 H29 V28 C29 31 27 33 24 34 Z" fill="#fff0b5" opacity=".45" />
          {/* stem & base */}
          <rect x="29.5" y="38" width="5" height="7" fill="#d99f1e" />
          <rect x="22" y="45" width="20" height="5" rx="2" fill="#c78a14" />
        </svg>
      )
    case 'megaphone':
      return (
        <svg viewBox="0 0 72 58" className="stk-svg" aria-hidden="true">
          <rect x="4" y="4" width="64" height="50" rx="12" fill="#241820" stroke="#f4f6f9" strokeWidth="2.5" />
          {/* handle */}
          <path d="M22 33 L20 44 H26 L28 34 Z" fill="#cfd8e3" />
          {/* cone */}
          <polygon points="16,25 50,14 50,40 16,32" fill="#e85a3a" />
          <ellipse cx="50" cy="27" rx="4.5" ry="13" fill="#ff9f5a" stroke="#fff3e0" strokeWidth="1.5" />
          {/* sound lines */}
          <path d="M57 21 L62 18 M58 27 H63 M57 33 L62 36" stroke="#f5c542" strokeWidth="2.2" strokeLinecap="round" />
        </svg>
      )
    case 'maple-leaf':
      return (
        <svg viewBox="0 0 64 64" className="stk-svg" aria-hidden="true">
          <circle cx="32" cy="32" r="27" fill="#291812" stroke="#f4f6f9" strokeWidth="2.5" />
          <path d="M32 13 L36 23 L45 19 L42 29 L50 32 L41 38 L43 43 L34 41 V51 H30 V41 L21 43 L23 38 L14 32 L22 29 L19 19 L28 23 Z" fill="#e8642c" />
          <path d="M32 20 V44 M32 33 L23 29 M32 33 L41 29" stroke="#ffd27d" strokeWidth="1.5" strokeLinecap="round" opacity=".8" />
        </svg>
      )
  }
}

interface Slot {
  kind: 'sticker' | 'stamp'
  stickerIdx?: number
  side: 'left' | 'right'
  x: string
  top: string
  size?: number
  rot: number
  tier?: 'outer' | 'inner'
}

const PAGE_SLOTS: Slot[] = [
  // Left side
  { kind: 'sticker', stickerIdx: 0, side: 'left', x: '2%', top: '4%', size: 96, rot: -9, tier: 'outer' },
  { kind: 'sticker', stickerIdx: 3, side: 'left', x: '9%', top: '19%', size: 68, rot: 11, tier: 'inner' },
  { kind: 'stamp', side: 'left', x: '1.8%', top: '34%', rot: -6, tier: 'outer' },
  { kind: 'sticker', stickerIdx: 2, side: 'left', x: '7.5%', top: '49%', size: 60, rot: -10, tier: 'inner' },
  { kind: 'sticker', stickerIdx: 1, side: 'left', x: '1.6%', top: '64%', size: 84, rot: 8, tier: 'outer' },
  { kind: 'sticker', stickerIdx: 4, side: 'left', x: '8.5%', top: '79%', size: 64, rot: -12, tier: 'inner' },
  { kind: 'sticker', stickerIdx: 0, side: 'left', x: '2.2%', top: '89%', size: 78, rot: 6, tier: 'outer' },

  // Right side
  { kind: 'sticker', stickerIdx: 1, side: 'right', x: '2.2%', top: '5%', size: 88, rot: 9, tier: 'outer' },
  { kind: 'sticker', stickerIdx: 4, side: 'right', x: '9%', top: '20%', size: 66, rot: -11, tier: 'inner' },
  { kind: 'sticker', stickerIdx: 0, side: 'right', x: '1.8%', top: '35%', size: 94, rot: 7, tier: 'outer' },
  { kind: 'sticker', stickerIdx: 3, side: 'right', x: '8%', top: '51%', size: 72, rot: -8, tier: 'inner' },
  { kind: 'stamp', side: 'right', x: '1.8%', top: '66%', rot: 5, tier: 'outer' },
  { kind: 'sticker', stickerIdx: 2, side: 'right', x: '8.8%', top: '80%', size: 58, rot: 10, tier: 'inner' },
  { kind: 'sticker', stickerIdx: 4, side: 'right', x: '2.2%', top: '89%', size: 64, rot: -7, tier: 'outer' },
]

export default function CityBackdrop({
  teamAbbr,
  teamName,
  color,
  altColor,
}: {
  teamAbbr?: string
  teamName?: string
  color: string
  altColor?: string
}) {
  const { league } = useLeague()
  const theme = getCityTheme(teamAbbr, teamName, league)
  if (!theme) return null
  const glowAlt = altColor ?? color

  return (
    <div
      className="city-page-bg"
      aria-hidden="true"
      style={{
        background: `radial-gradient(circle at 8% 18%, ${color}1c, transparent 36%), radial-gradient(circle at 92% 78%, ${glowAlt}1a, transparent 38%)`,
      }}
    >
      {PAGE_SLOTS.map((slot, i) => {
        const pos = slot.side === 'left' ? { left: slot.x, top: slot.top } : { right: slot.x, top: slot.top }
        const style: CSSProperties & { '--rot'?: string } = {
          ...pos,
          ...(slot.size ? { width: `${slot.size}px` } : {}),
          '--rot': `${slot.rot}deg`,
        }

        if (slot.kind === 'stamp') {
          return (
            <span
              key={`stamp-${i}`}
              className={`city-stamp page-sticker tier-${slot.tier}`}
              style={{ ...style, boxShadow: `0 8px 18px #000a, inset 0 0 0 2px ${color}88` }}
              title={theme.city}
            >
              <small style={{ color }}>{theme.stampTop}</small>
              <b>{theme.stampMain}</b>
            </span>
          )
        }

        const spec = theme.stickers[slot.stickerIdx ?? 0]
        return (
          <span
            key={`${spec.kind}-${i}`}
            className={`city-sticker page-sticker tier-${slot.tier}`}
            style={style}
            title={spec.label}
          >
            <StickerArt kind={spec.kind} />
          </span>
        )
      })}
    </div>
  )
}

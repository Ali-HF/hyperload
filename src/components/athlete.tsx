import { cn } from "@/lib/utils";

/**
 * 3D-style cartoon athlete — the landing hero character. A chunky, cute
 * figure doing a bicep curl, drawn with gradient shading, hard black
 * outlines and round-capped limbs so it reads like a soft 3D render in the
 * app's butter-and-black palette. Purely decorative.
 */
export function Athlete3D({ className }: { className?: string }) {
  return (
    <div className={cn("relative select-none", className)} aria-hidden>
      {/* ground shadow stays put while the athlete floats */}
      <div className="absolute bottom-1 left-1/2 h-4 w-3/5 -translate-x-1/2 rounded-[100%] bg-stone-900/25 blur-[3px]" />

      <div className="animate-float-y relative">
        <svg viewBox="0 0 240 256" className="block h-auto w-full">
          <defs>
            {/* skin — butter with a top-left light */}
            <radialGradient id="hl-skin" cx="0.35" cy="0.3" r="0.95">
              <stop offset="0%" stopColor="#fbf3d0" />
              <stop offset="55%" stopColor="#e8ce63" />
              <stop offset="100%" stopColor="#c89b26" />
            </radialGradient>
            {/* dumbbell plates */}
            <radialGradient id="hl-plate" cx="0.32" cy="0.3" r="0.95">
              <stop offset="0%" stopColor="#fbf3d0" />
              <stop offset="55%" stopColor="#e8ce63" />
              <stop offset="100%" stopColor="#c89b26" />
            </radialGradient>
            {/* outfit — warm black with a soft sheen */}
            <linearGradient id="hl-outfit" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#37301e" />
              <stop offset="100%" stopColor="#17140b" />
            </linearGradient>
            {/* hair */}
            <linearGradient id="hl-hair" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#4e452e" />
              <stop offset="100%" stopColor="#120f06" />
            </linearGradient>
            {/* butter accents (headband, logo, sole) */}
            <linearGradient id="hl-butter" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#fbf3d0" />
              <stop offset="100%" stopColor="#dfbc3d" />
            </linearGradient>
            {/* steel bar */}
            <linearGradient id="hl-steel" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#f5f0e0" />
              <stop offset="100%" stopColor="#b9b2a0" />
            </linearGradient>
          </defs>

          <g strokeLinecap="round">
            {/* ears */}
            <circle cx="74" cy="72" r="11" fill="url(#hl-skin)" stroke="#211c10" strokeWidth="4" />
            <circle cx="166" cy="72" r="11" fill="url(#hl-skin)" stroke="#211c10" strokeWidth="4" />

            {/* legs — chunky double-stroke limbs */}
            <path d="M 104 196 C 102 214 98 228 95 240" fill="none" stroke="#211c10" strokeWidth="30" />
            <path d="M 104 196 C 102 214 98 228 95 240" fill="none" stroke="url(#hl-skin)" strokeWidth="24" />
            <path d="M 136 196 C 138 214 142 228 145 240" fill="none" stroke="#211c10" strokeWidth="30" />
            <path d="M 136 196 C 138 214 142 228 145 240" fill="none" stroke="url(#hl-skin)" strokeWidth="24" />

            {/* sneakers */}
            <g stroke="#211c10" strokeWidth="4">
              <rect x="78" y="230" width="42" height="20" rx="10" fill="url(#hl-outfit)" />
              <rect x="120" y="230" width="42" height="20" rx="10" fill="url(#hl-outfit)" />
            </g>
            <g stroke="#211c10" strokeWidth="3">
              <rect x="80" y="246" width="38" height="5" rx="2.5" fill="url(#hl-butter)" />
              <rect x="122" y="246" width="38" height="5" rx="2.5" fill="url(#hl-butter)" />
            </g>

            {/* shorts */}
            <path
              d="M 90 158 L 150 158 L 146 190 Q 120 198 94 190 Z"
              fill="url(#hl-outfit)"
              stroke="#211c10"
              strokeWidth="4.5"
            />
            <rect x="92" y="155" width="56" height="8" rx="4" fill="url(#hl-butter)" stroke="#211c10" strokeWidth="3.5" />

            {/* torso — black tank with the Hyperload tile */}
            <path
              d="M 88 116 Q 84 102 100 98 L 140 98 Q 156 102 152 116 L 147 158 Q 120 170 93 158 Z"
              fill="url(#hl-outfit)"
              stroke="#211c10"
              strokeWidth="4.5"
            />
            <rect x="107" y="114" width="26" height="26" rx="7" fill="url(#hl-butter)" stroke="#211c10" strokeWidth="4" />
            <g fill="#211c10">
              <rect x="112" y="120" width="5" height="14" />
              <rect x="123" y="120" width="5" height="14" />
              <rect x="113" y="126" width="14" height="3.5" />
            </g>

            {/* hanging arm */}
            <path d="M 92 112 C 84 138 78 164 76 196" fill="none" stroke="#211c10" strokeWidth="26" />
            <path d="M 92 112 C 84 138 78 164 76 196" fill="none" stroke="url(#hl-skin)" strokeWidth="20" />
            <circle cx="76" cy="202" r="12.5" fill="url(#hl-skin)" stroke="#211c10" strokeWidth="4" />

            {/* neck + head */}
            <rect x="112" y="94" width="16" height="16" fill="url(#hl-skin)" stroke="#211c10" strokeWidth="4" />
            <circle cx="120" cy="56" r="46" fill="url(#hl-skin)" stroke="#211c10" strokeWidth="5" />
            {/* soft top-left sheen */}
            <ellipse cx="99" cy="38" rx="12" ry="17" fill="#ffffff" opacity="0.14" />

            {/* hair cap */}
            <path
              d="M 75 54 C 76 20 96 8 120 10 C 144 8 164 20 165 54 C 154 36 140 30 126 32 L 114 32 C 98 34 84 42 75 54 Z"
              fill="url(#hl-hair)"
              stroke="#211c10"
              strokeWidth="4.5"
            />
            {/* headband */}
            <rect x="97" y="47" width="46" height="13" rx="6.5" fill="url(#hl-butter)" stroke="#211c10" strokeWidth="4" />

            {/* face */}
            <circle cx="104" cy="70" r="8" fill="#ffffff" stroke="#211c10" strokeWidth="3" />
            <circle cx="136" cy="70" r="8" fill="#ffffff" stroke="#211c10" strokeWidth="3" />
            <circle cx="105" cy="71" r="4" fill="#211c10" />
            <circle cx="137" cy="71" r="4" fill="#211c10" />
            <circle cx="106" cy="69" r="1.4" fill="#ffffff" />
            <circle cx="138" cy="69" r="1.4" fill="#ffffff" />
            <ellipse cx="96" cy="82" rx="6" ry="4" fill="#e8a93a" opacity="0.5" />
            <ellipse cx="144" cy="82" rx="6" ry="4" fill="#e8a93a" opacity="0.5" />
            <path d="M 110 84 Q 120 92 130 84" fill="none" stroke="#211c10" strokeWidth="3.5" />

            {/* curling arm — upper + forearm */}
            <path d="M 148 112 C 158 126 170 136 182 142" fill="none" stroke="#211c10" strokeWidth="26" />
            <path d="M 148 112 C 158 126 170 136 182 142" fill="none" stroke="url(#hl-skin)" strokeWidth="20" />
            <path d="M 182 142 C 173 140 162 132 154 118" fill="none" stroke="#211c10" strokeWidth="26" />
            <path d="M 182 142 C 173 140 162 132 154 118" fill="none" stroke="url(#hl-skin)" strokeWidth="20" />

            {/* dumbbell held at chest height */}
            <rect x="140" y="112.5" width="32" height="7" rx="3.5" fill="url(#hl-steel)" stroke="#211c10" strokeWidth="3" />
            <circle cx="144" cy="116" r="11" fill="url(#hl-plate)" stroke="#211c10" strokeWidth="3.5" />
            <circle cx="144" cy="116" r="3.5" fill="#17140b" stroke="#211c10" strokeWidth="2" />
            <circle cx="168" cy="116" r="11" fill="url(#hl-plate)" stroke="#211c10" strokeWidth="3.5" />
            <circle cx="168" cy="116" r="3.5" fill="#17140b" stroke="#211c10" strokeWidth="2" />

            {/* gripping hand over the bar */}
            <circle cx="156" cy="116" r="12.5" fill="url(#hl-skin)" stroke="#211c10" strokeWidth="4" />
          </g>
        </svg>
      </div>
    </div>
  );
}

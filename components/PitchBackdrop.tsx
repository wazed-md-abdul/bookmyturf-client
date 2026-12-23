export function PitchBackdrop({ lit = false }: { lit?: boolean }) {
  return (
    <div
      aria-hidden="true"
      className="pointer-events-none absolute inset-0 overflow-hidden rounded-[23px]"
    >
      <svg
        viewBox="0 0 1200 600"
        preserveAspectRatio="xMidYMid slice"
        className={`h-full w-full transition-all duration-700 ${
          lit ? "opacity-100 brightness-110" : "opacity-85"
        }`}
      >
        <defs>
          {/* Mowed grass stripe pattern */}
          <pattern
            id="turf-stripes"
            width="120"
            height="600"
            patternUnits="userSpaceOnUse"
          >
            <rect width="60" height="600" fill="#0d3521" />
            <rect x="60" width="60" height="600" fill="#0a2b1b" />
          </pattern>

          {/* Subtle center floodlight halo */}
          <radialGradient id="center-glow" cx="50%" cy="50%" r="45%">
            <stop
              offset="0%"
              stopColor={lit ? "#fff4cf" : "#c8ff4d"}
              stopOpacity={lit ? "0.28" : "0.14"}
            />
            <stop offset="55%" stopColor="#0f3d25" stopOpacity="0.06" />
            <stop offset="100%" stopColor="#050b09" stopOpacity="0.72" />
          </radialGradient>

          {/* Ball clip for flat icon panels */}
          <clipPath id="ball-clip">
            <circle cx="600" cy="300" r="44" />
          </clipPath>
        </defs>

        {/* Grass base */}
        <rect width="1200" height="600" fill="url(#turf-stripes)" />

        {/* Pitch markings */}
        <g
          fill="none"
          stroke="#eef5ef"
          strokeOpacity="0.32"
          strokeWidth="3"
        >
          {/* Outer touchlines */}
          <rect x="44" y="34" width="1112" height="532" rx="4" />

          {/* Halfway line */}
          <line x1="600" y1="34" x2="600" y2="566" />

          {/* Center circle */}
          <circle
            cx="600"
            cy="300"
            r="96"
            stroke={lit ? "#fff4cf" : "#c8ff4d"}
            strokeOpacity={lit ? "0.62" : "0.42"}
            strokeWidth="3.5"
          />

          {/* Left penalty box & 6-yard box */}
          <rect x="44" y="132" width="176" height="336" />
          <rect x="44" y="212" width="66" height="176" />
          <path d="M 220 236 A 78 78 0 0 1 220 364" />
          <circle cx="164" cy="300" r="4" fill="#eef5ef" fillOpacity="0.45" />
          {/* Left goal */}
          <rect x="26" y="256" width="18" height="88" strokeOpacity="0.4" />

          {/* Right penalty box & 6-yard box */}
          <rect x="980" y="132" width="176" height="336" />
          <rect x="1090" y="212" width="66" height="176" />
          <path d="M 980 236 A 78 78 0 0 0 980 364" />
          <circle cx="1036" cy="300" r="4" fill="#eef5ef" fillOpacity="0.45" />
          {/* Right goal */}
          <rect x="1156" y="256" width="18" height="88" strokeOpacity="0.4" />

          {/* Corner arcs */}
          <path d="M 44 54 A 20 20 0 0 0 64 34" />
          <path d="M 1136 34 A 20 20 0 0 0 1156 54" />
          <path d="M 44 546 A 20 20 0 0 1 64 566" />
          <path d="M 1136 566 A 20 20 0 0 1 1156 546" />
        </g>

        {/* Floodlight radial vignette */}
        <rect width="1200" height="600" fill="url(#center-glow)" />

        {/* Crisp bright pure-white flat football icon */}
        <g>
          <circle
            cx="600"
            cy="300"
            r="44"
            fill="#07150e"
            fillOpacity="0.25"
            stroke="#ffffff"
            strokeOpacity="1"
            strokeWidth="3.5"
          />

          <g
            clipPath="url(#ball-clip)"
            fill="none"
            stroke="#ffffff"
            strokeOpacity="0.95"
            strokeWidth="3"
            strokeLinecap="round"
            strokeLinejoin="round"
          >
            {/* Center pentagon */}
            <polygon
              points="600,282 617,294 611,314 589,314 583,294"
              fill="#ffffff"
              fillOpacity="0.95"
            />
            {/* Connecting panel lines */}
            <line x1="600" y1="282" x2="600" y2="256" />
            <line x1="617" y1="294" x2="643" y2="285" />
            <line x1="611" y1="314" x2="629" y2="337" />
            <line x1="589" y1="314" x2="571" y2="337" />
            <line x1="583" y1="294" x2="557" y2="285" />
          </g>
        </g>
      </svg>

      {/* Soft edge darkening so text and cards always stay super legible */}
      <div className="absolute inset-0 bg-gradient-to-b from-[#050b09]/65 via-[#050b09]/35 to-[#050b09]/75" />
    </div>
  );
}

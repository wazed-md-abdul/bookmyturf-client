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
          lit ? "opacity-90 brightness-110" : "opacity-65"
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

          {/* 3D football shading */}
          <radialGradient id="ball-shade" cx="38%" cy="34%" r="65%">
            <stop offset="0%" stopColor="#ffffff" />
            <stop offset="55%" stopColor="#e6eee8" />
            <stop offset="85%" stopColor="#a7b4ac" />
            <stop offset="100%" stopColor="#5b6760" />
          </radialGradient>

          {/* Ball clip so side panels wrap cleanly */}
          <clipPath id="ball-clip">
            <circle cx="600" cy="300" r="46" />
          </clipPath>

          {/* Soft glow filter for the ball */}
          <filter id="ball-glow" x="-60%" y="-60%" width="220%" height="220%">
            <feGaussianBlur stdDeviation="10" result="blur" />
            <feMerge>
              <feMergeNode in="blur" />
              <feMergeNode in="SourceGraphic" />
            </feMerge>
          </filter>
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

        {/* Ground shadow under the football */}
        <ellipse
          cx="600"
          cy="346"
          rx="44"
          ry="13"
          fill="#030805"
          opacity="0.65"
        />

        {/* Classic football centered on the spot */}
        <g filter="url(#ball-glow)">
          <circle
            cx="600"
            cy="300"
            r="46"
            fill="url(#ball-shade)"
            stroke="#eef5ef"
            strokeOpacity="0.55"
            strokeWidth="1.5"
          />

          <g clipPath="url(#ball-clip)" fill="#111815" stroke="#1b2621" strokeWidth="1.8">
            {/* Seam lines from center pentagon */}
            <g fill="none" stroke="#1e2a25" strokeOpacity="0.78" strokeWidth="2.1">
              <line x1="600" y1="283" x2="600" y2="254" />
              <line x1="616" y1="295" x2="646" y2="281" />
              <line x1="610" y1="314" x2="634" y2="338" />
              <line x1="590" y1="314" x2="566" y2="338" />
              <line x1="584" y1="295" x2="554" y2="281" />
            </g>

            {/* Center pentagon */}
            <polygon points="600,283 616,295 610,314 590,314 584,295" />

            {/* Outer wrapping pentagons */}
            <polygon points="600,256 614,248 626,258 618,269 600,264" />
            <polygon points="600,256 586,248 574,258 582,269 600,264" />
            <polygon points="644,280 656,288 652,306 638,300 636,286" />
            <polygon points="556,280 544,288 548,306 562,300 564,286" />
            <polygon points="632,334 622,350 606,348 610,332 624,326" />
            <polygon points="568,334 578,350 594,348 590,332 576,326" />
          </g>

          {/* Top specular highlight */}
          <ellipse
            cx="584"
            cy="279"
            rx="16"
            ry="9"
            fill="#ffffff"
            opacity="0.32"
            transform="rotate(-24 584 279)"
          />
        </g>
      </svg>

      {/* Soft edge darkening so text and cards always stay super legible */}
      <div className="absolute inset-0 bg-gradient-to-b from-[#050b09]/65 via-[#050b09]/35 to-[#050b09]/75" />
    </div>
  );
}

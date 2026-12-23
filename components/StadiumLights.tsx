"use client";

export function StadiumLights({ lit = false }: { lit?: boolean }) {
  return (
    <div
      className={`bmt-stage-lights ${lit ? "is-lit" : ""}`}
      aria-hidden="true"
    >
      <style>{`
        .bmt-stage-lights {
          position: absolute;
          inset: 0;
          pointer-events: none;
          z-index: 3;
        }

        /* Real night-stadium lighting: soft photographic volumetric haze,
           zero chunky cartoon bulb boxes. */
        .bmt-stage-lights svg {
          width: 100%;
          height: 100%;
          overflow: visible;
        }

        .bmt-light-layer {
          transition: opacity 0.7s ease;
          opacity: 0.78;
        }

        .bmt-stage-lights.is-lit .bmt-light-layer {
          opacity: 1;
        }

        /* Subtle grass surface illumination pool over the tilted pitch */
        .bmt-turf-wash {
          position: absolute;
          left: 50%;
          top: 52%;
          width: 78%;
          height: 52%;
          transform: translate(-50%, -50%);
          background: radial-gradient(
            ellipse at 50% 48%,
            rgba(255, 248, 222, 0.2) 0%,
            rgba(200, 255, 77, 0.1) 38%,
            transparent 72%
          );
          filter: blur(22px);
          mix-blend-mode: screen;
          transition: opacity 0.7s ease;
          opacity: 0.65;
        }

        .bmt-stage-lights.is-lit .bmt-turf-wash {
          opacity: 1;
        }
      `}</style>

      <div className="bmt-turf-wash" />

      <svg viewBox="0 0 800 600" preserveAspectRatio="xMidYMid meet">
        <defs>
          {/* Soft atmospheric light beam gradients fading naturally in all directions */}
          <linearGradient id="sl-beam-left" x1="18%" y1="12%" x2="54%" y2="72%">
            <stop offset="0%" stopColor="#fff9e3" stopOpacity="0.46" />
            <stop offset="28%" stopColor="#fff3cb" stopOpacity="0.2" />
            <stop offset="68%" stopColor="#c8ff4d" stopOpacity="0.05" />
            <stop offset="100%" stopColor="#050b09" stopOpacity="0" />
          </linearGradient>

          <linearGradient id="sl-beam-right" x1="82%" y1="10%" x2="46%" y2="74%">
            <stop offset="0%" stopColor="#fff9e3" stopOpacity="0.46" />
            <stop offset="28%" stopColor="#fff3cb" stopOpacity="0.2" />
            <stop offset="68%" stopColor="#c8ff4d" stopOpacity="0.05" />
            <stop offset="100%" stopColor="#050b09" stopOpacity="0" />
          </linearGradient>

          <linearGradient id="sl-beam-far" x1="50%" y1="6%" x2="50%" y2="68%">
            <stop offset="0%" stopColor="#fffbe8" stopOpacity="0.22" />
            <stop offset="50%" stopColor="#fff4cf" stopOpacity="0.07" />
            <stop offset="100%" stopColor="#050b09" stopOpacity="0" />
          </linearGradient>

          {/* Realistic optical bloom (hot white core -> warm halo -> soft fog) */}
          <radialGradient id="sl-bloom" cx="50%" cy="50%" r="50%">
            <stop offset="0%" stopColor="#ffffff" stopOpacity="1" />
            <stop offset="10%" stopColor="#fffbe6" stopOpacity="0.88" />
            <stop offset="26%" stopColor="#fff4cf" stopOpacity="0.34" />
            <stop offset="55%" stopColor="#fff4cf" stopOpacity="0.09" />
            <stop offset="100%" stopColor="#fff4cf" stopOpacity="0" />
          </radialGradient>

          {/* Slim tapered mast silhouette fading cleanly toward the dark ground */}
          <linearGradient id="sl-mast" x1="0%" y1="0%" x2="0%" y2="100%">
            <stop offset="0%" stopColor="#6f8076" stopOpacity="0.65" />
            <stop offset="35%" stopColor="#2b3a32" stopOpacity="0.55" />
            <stop offset="100%" stopColor="#0a120e" stopOpacity="0.08" />
          </linearGradient>

          <filter id="sl-soft" x="-40%" y="-40%" width="180%" height="180%">
            <feGaussianBlur stdDeviation="16" />
          </filter>

          <filter id="sl-haze" x="-40%" y="-40%" width="180%" height="180%">
            <feGaussianBlur stdDeviation="24" />
          </filter>

          <filter id="sl-flare" x="-100%" y="-100%" width="300%" height="300%">
            <feGaussianBlur stdDeviation="2.5" result="coreBlur" />
            <feMerge>
              <feMergeNode in="coreBlur" />
              <feMergeNode in="SourceGraphic" />
            </feMerge>
          </filter>
        </defs>

        <g className="bmt-light-layer" style={{ mixBlendMode: "screen" }}>
          {/* Wide soft atmospheric volumetric shafts converging over the pitch */}
          <polygon
            points="142,84 166,76 590,460 220,445"
            fill="url(#sl-beam-left)"
            filter="url(#sl-haze)"
          />
          <polygon
            points="634,68 658,76 585,445 215,460"
            fill="url(#sl-beam-right)"
            filter="url(#sl-haze)"
          />
          <polygon
            points="392,42 408,42 580,380 220,380"
            fill="url(#sl-beam-far)"
            filter="url(#sl-soft)"
          />

          {/* Subtle slim tapered floodlight masts rising into the night sky */}
          <line
            x1="152"
            y1="82"
            x2="132"
            y2="345"
            stroke="url(#sl-mast)"
            strokeWidth="2.4"
            strokeLinecap="round"
          />
          <line
            x1="648"
            y1="74"
            x2="668"
            y2="345"
            stroke="url(#sl-mast)"
            strokeWidth="2.4"
            strokeLinecap="round"
          />

          {/* Left stadium masthead — dark thin fixture silhouette behind natural bloom */}
          <g transform="translate(152 82) rotate(28)">
            <rect x="-14" y="-4" width="28" height="8" rx="2" fill="#0d1411" opacity="0.85" />
            <line x1="-10" y1="0" x2="10" y2="0" stroke="#ffffff" strokeWidth="2.5" strokeLinecap="round" filter="url(#sl-flare)" />
          </g>
          {/* Wide photographic bloom & subtle horizontal lens streak (left) */}
          <circle cx="152" cy="82" r="95" fill="url(#sl-bloom)" />
          <ellipse cx="152" cy="82" rx="68" ry="2.2" fill="#fffdf2" opacity="0.32" filter="url(#sl-flare)" />
          <circle cx="152" cy="82" r="6" fill="#ffffff" filter="url(#sl-flare)" />

          {/* Right stadium masthead */}
          <g transform="translate(648 74) rotate(-28)">
            <rect x="-14" y="-4" width="28" height="8" rx="2" fill="#0d1411" opacity="0.85" />
            <line x1="-10" y1="0" x2="10" y2="0" stroke="#ffffff" strokeWidth="2.5" strokeLinecap="round" filter="url(#sl-flare)" />
          </g>
          {/* Wide photographic bloom & subtle horizontal lens streak (right) */}
          <circle cx="648" cy="74" r="95" fill="url(#sl-bloom)" />
          <ellipse cx="648" cy="74" rx="68" ry="2.2" fill="#fffdf2" opacity="0.32" filter="url(#sl-flare)" />
          <circle cx="648" cy="74" r="6" fill="#ffffff" filter="url(#sl-flare)" />

          {/* Distant soft back-gallery glow anchor */}
          <circle cx="400" cy="40" r="56" fill="url(#sl-bloom)" opacity="0.45" />
          <circle cx="400" cy="40" r="2.5" fill="#fffdf2" opacity="0.7" />
        </g>
      </svg>
    </div>
  );
}

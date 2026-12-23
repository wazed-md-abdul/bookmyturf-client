"use client";

/**
 * Real-feel turf floodlights split into two GPU-fast layers:
 * 1) StadiumLights (z-0, behind pitch): steel masts + angled LED housings + halo bloom
 * 2) StadiumLightBeams (z-4, above pitch): soft feather-edged CSS cones pouring over the grass
 * Zero SVG Gaussian blurs and zero hard paper-triangle edges.
 */
export function StadiumLights({ lit = false }: { lit?: boolean }) {
  return (
    <div
      className={`bmt-masts ${lit ? "is-lit" : ""}`}
      aria-hidden="true"
    >
      <style>{`
        .bmt-masts {
          position: absolute;
          inset: 0;
          pointer-events: none;
          z-index: 0;
          contain: layout paint;
        }

        .bmt-mast-unit {
          position: absolute;
          display: flex;
          flex-direction: column;
          align-items: center;
        }

        .bmt-mast-unit.left {
          left: 8%;
          top: 9%;
        }

        .bmt-mast-unit.right {
          right: 8%;
          top: 9%;
        }

        /* Soft wide atmospheric glow right around the LED lamp head */
        .bmt-lamp-bloom {
          position: absolute;
          top: -62px;
          left: 50%;
          width: 190px;
          height: 150px;
          transform: translateX(-50%);
          border-radius: 9999px;
          background: radial-gradient(
            ellipse at center,
            rgba(255, 255, 245, 0.72) 0%,
            rgba(255, 244, 207, 0.34) 28%,
            rgba(255, 244, 207, 0.1) 56%,
            transparent 76%
          );
          transition: opacity 0.45s ease;
          opacity: 0.85;
        }

        .bmt-masts.is-lit .bmt-lamp-bloom {
          opacity: 1;
        }

        /* Sleek angled rectangular turf floodlight head */
        .bmt-lamp-head {
          position: relative;
          width: 58px;
          height: 20px;
          border-radius: 4px;
          padding: 3px;
          background: linear-gradient(180deg, #27362f 0%, #0d1511 100%);
          border: 1px solid rgba(130, 155, 142, 0.55);
          box-shadow: 0 0 18px rgba(255, 250, 224, 0.65);
          z-index: 2;
        }

        .bmt-mast-unit.left .bmt-lamp-head {
          transform: rotate(30deg);
        }

        .bmt-mast-unit.right .bmt-lamp-head {
          transform: rotate(-30deg);
        }

        .bmt-lamp-face {
          width: 100%;
          height: 100%;
          border-radius: 2px;
          background: linear-gradient(90deg, #fffdf2 0%, #ffffff 50%, #fffdf2 100%);
          box-shadow: 0 0 12px #ffffff, 0 0 26px rgba(255, 244, 207, 0.85);
          position: relative;
        }

        /* Subtle vertical housing ribs so it looks like a real stadium LED bank */
        .bmt-lamp-face::before,
        .bmt-lamp-face::after {
          content: "";
          position: absolute;
          top: 0;
          bottom: 0;
          width: 1.5px;
          background: rgba(255, 238, 185, 0.75);
        }
        .bmt-lamp-face::before { left: 33%; }
        .bmt-lamp-face::after { right: 33%; }

        /* Slim tapered steel mast fading softly before the pitch border */
        .bmt-mast-pole {
          width: 5px;
          height: 175px;
          margin-top: -2px;
          background: linear-gradient(
            to bottom,
            rgba(128, 148, 138, 0.9) 0%,
            rgba(52, 68, 60, 0.6) 55%,
            rgba(10, 18, 14, 0) 100%
          );
          clip-path: polygon(30% 0, 70% 0, 100% 100%, 0 100%);
        }

        .bmt-mast-unit.left .bmt-mast-pole {
          transform: rotate(3deg);
          transform-origin: top center;
        }

        .bmt-mast-unit.right .bmt-mast-pole {
          transform: rotate(-3deg);
          transform-origin: top center;
        }

        @media (max-width: 820px) {
          .bmt-mast-unit.left { left: 3%; top: 4%; }
          .bmt-mast-unit.right { right: 3%; top: 4%; }
          .bmt-lamp-head { width: 46px; height: 16px; }
          .bmt-mast-pole { height: 120px; }
        }
      `}</style>

      <div className="bmt-mast-unit left">
        <div className="bmt-lamp-bloom" />
        <div className="bmt-lamp-head">
          <div className="bmt-lamp-face" />
        </div>
        <div className="bmt-mast-pole" />
      </div>

      <div className="bmt-mast-unit right">
        <div className="bmt-lamp-bloom" />
        <div className="bmt-lamp-head">
          <div className="bmt-lamp-face" />
        </div>
        <div className="bmt-mast-pole" />
      </div>
    </div>
  );
}

/**
 * Feather-edged atmospheric light cones floating cleanly OVER the pitch.
 * Uses pure CSS radial gradients — zero hard polygon edges, zero blur() lag.
 */
export function StadiumLightBeams({ lit = false }: { lit?: boolean }) {
  return (
    <div
      className={`bmt-light-beams ${lit ? "is-lit" : ""}`}
      aria-hidden="true"
    >
      <style>{`
        .bmt-light-beams {
          position: absolute;
          inset: 0;
          pointer-events: none;
          z-index: 4;
          contain: layout paint;
          opacity: 0.78;
          transition: opacity 0.45s ease;
        }

        .bmt-light-beams.is-lit {
          opacity: 1;
        }

        /* Soft oval volumetric wash emanating from each lamp head across the grass */
        .bmt-soft-shaft {
          position: absolute;
          width: 48%;
          height: 76%;
          top: 9%;
          border-radius: 50%;
          mix-blend-mode: screen;
        }

        .bmt-soft-shaft.left {
          left: 2%;
          transform-origin: 18% 8%;
          transform: rotate(-30deg);
          background: radial-gradient(
            ellipse 52% 90% at 32% 6%,
            rgba(255, 252, 236, 0.34) 0%,
            rgba(255, 244, 207, 0.16) 28%,
            rgba(200, 255, 77, 0.05) 56%,
            transparent 78%
          );
        }

        .bmt-soft-shaft.right {
          right: 2%;
          transform-origin: 82% 8%;
          transform: rotate(30deg);
          background: radial-gradient(
            ellipse 52% 90% at 68% 6%,
            rgba(255, 252, 236, 0.34) 0%,
            rgba(255, 244, 207, 0.16) 28%,
            rgba(200, 255, 77, 0.05) 56%,
            transparent 78%
          );
        }

        /* Warm center illumination pool across the pitch */
        .bmt-center-pool {
          position: absolute;
          left: 50%;
          top: 52%;
          width: 68%;
          height: 44%;
          transform: translate(-50%, -50%);
          border-radius: 50%;
          background: radial-gradient(
            ellipse at center,
            rgba(255, 250, 226, 0.18) 0%,
            rgba(200, 255, 77, 0.07) 44%,
            transparent 74%
          );
          mix-blend-mode: screen;
        }
      `}</style>

      <div className="bmt-soft-shaft left" />
      <div className="bmt-soft-shaft right" />
      <div className="bmt-center-pool" />
    </div>
  );
}

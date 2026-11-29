import React from 'react';

interface LittleFrogVectorProps {
  facingLeft: boolean;
  tiltDeg: number;
  isSwimming: boolean;
  isSleeping: boolean;
}

/**
 * Pequeno sapo residente do cenário (inspirado na imagem anexada):
 * dorso preto com faixa laranja vibrante, olho branco expressivo
 * e ventre/patas azul-turquesa com pintas pretas.
 */
export const LittleFrogVector: React.FC<LittleFrogVectorProps> = ({
  facingLeft,
  tiltDeg,
  isSwimming,
  isSleeping,
}) => {
  // Base artwork faces RIGHT (matching the attached frog photo). Flip when moving LEFT.
  const scaleX = facingLeft ? -1 : 1;

  return (
    <div
      aria-hidden="true"
      style={{
        transform: `scaleX(${scaleX}) rotate(${tiltDeg}deg)`,
      }}
      className="w-9 h-7 pointer-events-none select-none transition-transform duration-200 ease-out"
    >
      <svg
        viewBox="0 0 120 100"
        className="w-full h-full drop-shadow-[0_3px_5px_rgba(3,12,10,0.45)] overflow-visible"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
      >
        {/* Back Hind Leg (subtle stretch when swimming) */}
        <g
          style={{
            transform: isSwimming ? 'rotate(-14deg) translate(-3px, 2px)' : 'none',
            transformOrigin: '26px 66px',
            transition: 'transform 220ms ease-out',
          }}
        >
          <path
            d="M 28 58 C 12 60, 8 72, 22 76 L 36 68 Z"
            fill="#5DBFB5"
            stroke="#141615"
            strokeWidth="4"
            strokeLinejoin="round"
          />
          <circle cx="18" cy="67" r="2.2" fill="#141615" />
          <circle cx="24" cy="70" r="1.9" fill="#141615" />
        </g>

        {/* Torso Belly & Flank (Turquoise-Mint with Black Spots) */}
        <path
          d="M 24 58 C 28 42, 46 34, 68 38 C 78 44, 76 62, 62 72 C 48 80, 30 76, 24 58 Z"
          fill="#67C7BD"
          stroke="#141615"
          strokeWidth="4.2"
          strokeLinejoin="round"
        />
        <g fill="#141615">
          <circle cx="42" cy="57" r="3" />
          <circle cx="51" cy="52" r="2.6" />
          <circle cx="54" cy="63" r="3.4" />
          <circle cx="62" cy="55" r="2.8" />
          <circle cx="45" cy="67" r="2.4" />
          <path d="M 48 48 C 52 46, 56 50, 52 54" stroke="#141615" strokeWidth="2.6" strokeLinecap="round" />
        </g>

        {/* Foreground Hind Leg (Folded / Kicking) */}
        <g
          style={{
            transform: isSwimming ? 'rotate(18deg) translate(-5px, 4px)' : 'none',
            transformOrigin: '34px 66px',
            transition: 'transform 220ms ease-out',
          }}
        >
          <path
            d="M 38 56 C 20 58, 12 72, 18 84 L 26 91 L 34 83 L 44 86 L 34 74 C 42 70, 48 62, 38 56 Z"
            fill="#6ACBC1"
            stroke="#141615"
            strokeWidth="4.2"
            strokeLinejoin="round"
          />
          <g fill="#141615">
            <circle cx="23" cy="68" r="2.3" />
            <circle cx="30" cy="64" r="2.6" />
            <circle cx="26" cy="75" r="2.1" />
            <circle cx="33" cy="70" r="2" />
            <circle cx="23" cy="82" r="2.2" />
          </g>
        </g>

        {/* Back Forearm */}
        <g>
          <path
            d="M 69 44 L 84 55 L 92 53 M 84 55 L 91 60 M 84 55 L 82 63"
            stroke="#141615"
            strokeWidth="5.2"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <path
            d="M 69 44 L 84 55 L 92 53 M 84 55 L 91 60 M 84 55 L 82 63"
            stroke="#6ACBC1"
            strokeWidth="2.4"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <circle cx="76" cy="49" r="1.7" fill="#141615" />
          <circle cx="81" cy="53" r="1.7" fill="#141615" />
        </g>

        {/* Deep Black Dorsal Hood & Head */}
        <path
          d="M 16 58 C 22 40, 46 24, 68 18 C 72 10, 79 9, 83 16 C 90 18, 96 22, 95 29 C 90 36, 78 40, 68 44 C 50 50, 34 58, 16 58 Z"
          fill="#171918"
          stroke="#101110"
          strokeWidth="3.5"
          strokeLinejoin="round"
        />

        {/* Iconic Bright Vermilion-Orange Dorsal & Eyebrow Stripe */}
        <path
          d="M 19 52 C 34 42, 54 30, 76 23 C 83 21, 90 21, 93 23"
          stroke="#F94D1C"
          strokeWidth="6.2"
          strokeLinecap="round"
        />
        {/* Head Crest Orange Accent & Cheek Patch */}
        <path
          d="M 71 17 L 76 11 L 80 17"
          stroke="#F94D1C"
          strokeWidth="2.6"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <ellipse cx="73" cy="36" rx="4.2" ry="2.2" fill="#F94D1C" />

        {/* Foreground Long Front Arm & Webbed Fingers */}
        <g>
          <path
            d="M 61 50 L 72 80 L 84 85 M 72 80 L 77 89 M 72 80 L 66 87"
            stroke="#141615"
            strokeWidth="6.5"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <path
            d="M 61 50 L 72 80 L 84 85 M 72 80 L 77 89 M 72 80 L 66 87"
            stroke="#73D4CA"
            strokeWidth="3.2"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <g fill="#141615">
            <circle cx="64" cy="58" r="1.9" />
            <circle cx="67" cy="66" r="1.9" />
            <circle cx="70" cy="74" r="2" />
            <circle cx="77" cy="82" r="1.6" />
          </g>
        </g>

        {/* Expressive White Eye (closes gently when sleeping) */}
        {isSleeping ? (
          <path
            d="M 73 28 Q 78 31, 82 28"
            stroke="#E2EEF2"
            strokeWidth="2.4"
            strokeLinecap="round"
          />
        ) : (
          <g>
            <circle cx="77" cy="28" r="4.6" fill="#FFFFFF" />
            <circle cx="78.2" cy="27.8" r="1.3" fill="#141615" opacity="0.25" />
          </g>
        )}
      </svg>
    </div>
  );
};

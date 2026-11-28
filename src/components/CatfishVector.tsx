import React from 'react';
import type { PetStage } from '../types/pet';

interface CatfishVectorProps {
  stage: PetStage;
  isSleeping: boolean;
  isSick: boolean;
  isHungry: boolean;
  isDead: boolean;
  isEating: boolean;
  isExcited: boolean;
  facingLeft: boolean;
  tiltDeg: number;
  onTapFish?: (e: React.PointerEvent) => void;
}

export const CatfishVector: React.FC<CatfishVectorProps> = ({
  stage,
  isSleeping,
  isSick,
  isHungry,
  isDead,
  isEating,
  isExcited,
  facingLeft,
  tiltDeg,
  onTapFish,
}) => {
  const wagSpeed = isDead
    ? '999s'
    : isSleeping
    ? '2.6s'
    : isSick
    ? '1.9s'
    : isExcited
    ? '0.42s'
    : stage === 'filhote'
    ? '0.6s'
    : stage === 'jovem'
    ? '0.82s'
    : '1.05s';

  const sizeClass =
    stage === 'filhote'
      ? 'w-32 h-26'
      : stage === 'jovem'
      ? 'w-44 h-36'
      : 'w-52 h-42';

  // Faithful palette inspired by the attached woodcut-illustrated catfish:
  // olive-moss back -> warm golden-amber belly with bold espresso ink outlines.
  const palette = isSick
    ? {
        ink: '#1A2618',
        top: '#4F7045',
        mid: '#6E945B',
        belly: '#D7E5B8',
        fin: '#88A664',
        finDark: '#557342',
        spot: '#E4F0C8',
        barbel: '#8FA369',
      }
    : stage === 'filhote'
    ? {
        ink: '#1E180F',
        top: '#5E7433',
        mid: '#879E4C',
        belly: '#F2DC8C',
        fin: '#D8B256',
        finDark: '#94742C',
        spot: '#EEF0B4',
        barbel: '#C9A85B',
      }
    : stage === 'jovem'
    ? {
        ink: '#1D170E',
        top: '#4D6427',
        mid: '#768F3C',
        belly: '#ECCE74',
        fin: '#CFA346',
        finDark: '#876524',
        spot: '#EAE7A4',
        barbel: '#BA964B',
      }
    : {
        ink: '#1B150D',
        top: '#425621',
        mid: '#6A8334',
        belly: '#EBC968',
        fin: '#D1A040',
        finDark: '#805E1F',
        spot: '#EFE9A8',
        barbel: '#B59044',
      };

  // Base artwork faces LEFT (matching the attached catfish). Flip when swimming RIGHT.
  const scaleX = facingLeft ? 1 : -1;
  const scaleY = isDead ? -1 : 1;
  const gradId = `bagreBody-${stage}-${isSick ? 'sick' : 'ok'}`;
  const finGradId = `bagreFin-${stage}-${isSick ? 'sick' : 'ok'}`;

  return (
    <div
      role="button"
      tabIndex={0}
      aria-label="Fazer carinho no bagre"
      onPointerDown={onTapFish}
      onKeyDown={(e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          onTapFish?.(e as unknown as React.PointerEvent);
        }
      }}
      style={{
        transform: `scaleX(${scaleX}) scaleY(${scaleY}) rotate(${isDead ? 0 : tiltDeg}deg)`,
        ['--wag-speed' as string]: wagSpeed,
        touchAction: 'manipulation',
      }}
      className={`${sizeClass} cursor-pointer select-none transition-transform duration-150 ease-out active:scale-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/80 rounded-full`}
    >
      <svg
        viewBox="0 0 260 210"
        className="w-full h-full drop-shadow-[0_8px_14px_rgba(4,16,22,0.42)] overflow-visible"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
      >
        <defs>
          <linearGradient id={gradId} x1="120" y1="45" x2="120" y2="128" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor={palette.top} />
            <stop offset="52%" stopColor={palette.mid} />
            <stop offset="86%" stopColor={palette.belly} />
            <stop offset="100%" stopColor="#F8ECC0" />
          </linearGradient>
          <linearGradient id={finGradId} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor={palette.finDark} />
            <stop offset="100%" stopColor={palette.fin} />
          </linearGradient>
        </defs>

        {/* Adult Healthy Golden Crown */}
        {stage === 'adulto' && !isSick && !isDead && (
          <g transform="translate(56, 36) rotate(-10)">
            <path
              d="M 2 20 L 0 5 L 10 13 L 18 1 L 26 13 L 36 5 L 34 20 Z"
              fill="#F6BD33"
              stroke={palette.ink}
              strokeWidth="2.4"
              strokeLinejoin="round"
            />
            <circle cx="18" cy="13" r="2.2" fill="#FFF7D6" />
          </g>
        )}

        {/* Sweeping Intertwined Barbels (rendered behind/under head & belly) */}
        <g className={isDead ? '' : 'animate-barbel'}>
          {/* Far-left curving chin barbel */}
          <path
            d={
              stage === 'filhote'
                ? 'M 25 100 C 12 115, 16 136, 34 142'
                : stage === 'jovem'
                ? 'M 24 101 C 6 122, 12 152, 42 162'
                : 'M 23 102 C 2 128, 8 166, 46 172'
            }
            stroke={palette.ink}
            strokeWidth={stage === 'adulto' ? '5.2' : '4.2'}
            strokeLinecap="round"
          />
          <path
            d={
              stage === 'filhote'
                ? 'M 25 100 C 12 115, 16 136, 34 142'
                : stage === 'jovem'
                ? 'M 24 101 C 6 122, 12 152, 42 162'
                : 'M 23 102 C 2 128, 8 166, 46 172'
            }
            stroke={palette.barbel}
            strokeWidth={stage === 'adulto' ? '2.2' : '1.8'}
            strokeLinecap="round"
          />

          {/* Mid-chin looping barbel */}
          <path
            d={
              stage === 'filhote'
                ? 'M 36 108 C 34 128, 52 142, 74 142'
                : stage === 'jovem'
                ? 'M 35 109 C 32 138, 60 156, 108 156'
                : 'M 34 109 C 28 148, 68 170, 146 164 C 178 161, 198 154, 212 158'
            }
            stroke={palette.ink}
            strokeWidth={stage === 'adulto' ? '5' : '4'}
            strokeLinecap="round"
          />
          <path
            d={
              stage === 'filhote'
                ? 'M 36 108 C 34 128, 52 142, 74 142'
                : stage === 'jovem'
                ? 'M 35 109 C 32 138, 60 156, 108 156'
                : 'M 34 109 C 28 148, 68 170, 146 164 C 178 161, 198 154, 212 158'
            }
            stroke={palette.barbel}
            strokeWidth="2"
            strokeLinecap="round"
          />

          {/* Secondary lower chin whisker */}
          <path
            d={
              stage === 'filhote'
                ? 'M 48 112 C 48 128, 60 138, 80 136'
                : stage === 'jovem'
                ? 'M 48 112 C 46 135, 76 150, 128 146'
                : 'M 48 112 C 44 140, 82 156, 152 152 C 178 150, 194 142, 204 146'
            }
            stroke={palette.ink}
            strokeWidth="4.4"
            strokeLinecap="round"
          />
          <path
            d={
              stage === 'filhote'
                ? 'M 48 112 C 48 128, 60 138, 80 136'
                : stage === 'jovem'
                ? 'M 48 112 C 46 135, 76 150, 128 146'
                : 'M 48 112 C 44 140, 82 156, 152 152 C 178 150, 194 142, 204 146'
            }
            stroke={palette.barbel}
            strokeWidth="1.8"
            strokeLinecap="round"
          />
        </g>

        {/* Caudal (Tail) Fin — animated wag */}
        <g className={isDead ? '' : 'animate-tail'}>
          <path
            d="M 206 76 C 222 58, 236 40, 244 40 C 248 40, 246 58, 239 76 C 246 88, 245 104, 235 104 C 226 104, 214 96, 206 90 Z"
            fill={`url(#${finGradId})`}
            stroke={palette.ink}
            strokeWidth="3.2"
            strokeLinejoin="round"
          />
          {/* Fin ray lines */}
          <g stroke={palette.ink} strokeWidth="1.4" strokeLinecap="round" opacity="0.72">
            <path d="M 212 78 L 240 48" />
            <path d="M 213 80 L 241 62" />
            <path d="M 213 83 L 238 76" />
            <path d="M 212 85 L 239 90" />
            <path d="M 210 88 L 233 99" />
          </g>
        </g>

        {/* Secondary Dorsal / Adipose Fin */}
        <path
          d="M 168 72 C 178 55, 190 45, 196 47 C 199 48, 198 64, 190 74 Z"
          fill={`url(#${finGradId})`}
          stroke={palette.ink}
          strokeWidth="3"
          strokeLinejoin="round"
        />
        <g stroke={palette.ink} strokeWidth="1.3" strokeLinecap="round" opacity="0.68">
          <path d="M 176 71 L 191 51" />
          <path d="M 182 72 L 194 57" />
        </g>

        {/* Main Tall Dorsal Fin */}
        <path
          d={
            stage === 'filhote'
              ? 'M 118 68 C 126 48, 144 36, 152 38 C 158 40, 162 60, 154 73 Z'
              : 'M 114 68 C 125 44, 148 27, 158 29 C 165 31, 170 57, 158 74 Z'
          }
          fill={`url(#${finGradId})`}
          stroke={palette.ink}
          strokeWidth="3.2"
          strokeLinejoin="round"
        />
        <g stroke={palette.ink} strokeWidth="1.4" strokeLinecap="round" opacity="0.7">
          <path d="M 124 67 L 148 36" />
          <path d="M 132 69 L 155 36" />
          <path d="M 140 70 L 160 45" />
          <path d="M 148 72 L 161 57" />
        </g>

        {/* Anal / Pelvic Fin */}
        <path
          d="M 164 114 C 168 134, 186 142, 200 132 C 208 126, 210 108, 198 100 Z"
          fill={`url(#${finGradId})`}
          stroke={palette.ink}
          strokeWidth="3"
          strokeLinejoin="round"
        />
        <g stroke={palette.ink} strokeWidth="1.3" strokeLinecap="round" opacity="0.68">
          <path d="M 174 111 L 178 133" />
          <path d="M 181 109 L 188 134" />
          <path d="M 188 107 L 198 130" />
          <path d="M 194 104 L 204 121" />
        </g>

        {/* Main Catfish Body (Facing LEFT like attached drawing) */}
        <path
          d="M 22 96 C 20 88, 36 78, 58 70 C 86 58, 134 62, 168 72 C 188 78, 202 78, 212 72 L 210 92 C 194 98, 174 114, 146 118 C 110 123, 66 122, 34 110 C 24 106, 22 101, 22 96 Z"
          fill={`url(#${gradId})`}
          stroke={palette.ink}
          strokeWidth="3.4"
          strokeLinejoin="round"
        />

        {/* Woodcut Belly & Flank Shading Strokes */}
        <g stroke={palette.ink} strokeWidth="1.3" strokeLinecap="round" opacity="0.55">
          <path d="M 148 115 L 152 106" />
          <path d="M 155 114 L 159 105" />
          <path d="M 162 112 L 166 103" />
          <path d="M 169 109 L 173 101" />
          <path d="M 176 105 L 180 98" />
        </g>

        {/* Lateral Highlight & Characteristic Cream Mottled Spots */}
        <path
          d="M 108 82 Q 152 80, 198 84"
          stroke="#F7F5B8"
          strokeOpacity="0.5"
          strokeWidth="3.2"
          strokeLinecap="round"
        />

        <g fill={palette.spot} opacity="0.82">
          <circle cx="98" cy="74" r="2.1" />
          <circle cx="110" cy="70" r="1.8" />
          <circle cx="122" cy="75" r="2.2" />
          <circle cx="134" cy="71" r="1.7" />
          <circle cx="146" cy="77" r="2.1" />
          <circle cx="158" cy="74" r="1.6" />
          <circle cx="130" cy="87" r="2.2" />
          <circle cx="144" cy="91" r="2.5" />
          <circle cx="158" cy="88" r="2" />
          <circle cx="172" cy="91" r="2.2" />
          <circle cx="185" cy="86" r="1.8" />
          <circle cx="80" cy="94" r="1.5" fill={palette.ink} opacity="0.45" />
          <circle cx="88" cy="99" r="1.5" fill={palette.ink} opacity="0.45" />
          <circle cx="76" cy="102" r="1.4" fill={palette.ink} opacity="0.45" />
        </g>

        {/* Gill Plate & Cheek Contour */}
        <path
          d="M 96 74 C 106 84, 108 102, 92 114 C 82 120, 68 119, 54 114"
          stroke={palette.ink}
          strokeWidth="2.8"
          strokeLinecap="round"
        />
        <path
          d="M 88 112 C 94 106, 98 98, 96 86"
          stroke={palette.ink}
          strokeWidth="1.5"
          strokeLinecap="round"
          opacity="0.55"
        />

        {/* Pectoral Fin (foreground, fan-shaped with rays) */}
        <path
          d="M 104 106 C 118 102, 134 98, 142 102 C 150 112, 148 134, 134 139 C 118 144, 102 134, 100 120 Z"
          fill={`url(#${finGradId})`}
          stroke={palette.ink}
          strokeWidth="3.1"
          strokeLinejoin="round"
        />
        <g stroke={palette.ink} strokeWidth="1.4" strokeLinecap="round" opacity="0.72">
          <path d="M 106 112 L 138 109" />
          <path d="M 106 116 L 141 118" />
          <path d="M 105 120 L 138 127" />
          <path d="M 104 124 L 131 135" />
        </g>

        {/* Characteristic Wide Upper Lip & Mouth */}
        {isEating || isHungry ? (
          <g>
            <ellipse
              cx="38"
              cy="101"
              rx="10"
              ry={isEating ? 7 : 5}
              fill="#2B1C14"
              stroke={palette.ink}
              strokeWidth="2.4"
            />
            <path
              d="M 23 95 Q 40 91, 60 99"
              stroke={palette.ink}
              strokeWidth="2.8"
              strokeLinecap="round"
            />
          </g>
        ) : (
          <g>
            <path
              d="M 22 96 C 34 93, 52 96, 62 101 C 64 102, 62 106, 56 105 C 44 103, 30 100, 22 98"
              fill={palette.mid}
              stroke={palette.ink}
              strokeWidth="2.6"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
            {isSick && (
              <path
                d="M 32 104 Q 40 100, 48 104 T 58 103"
                stroke={palette.ink}
                strokeWidth="2"
                strokeLinecap="round"
              />
            )}
          </g>
        )}

        {/* Longest Sweeping Maxillary Upper-Corner Barbel (Foreground, Iconic!) */}
        <g className={isDead ? '' : 'animate-barbel'}>
          <path
            d={
              stage === 'filhote'
                ? 'M 54 102 C 74 114, 90 132, 114 146'
                : stage === 'jovem'
                ? 'M 54 103 C 82 124, 108 150, 152 164'
                : 'M 54 103 C 86 128, 120 166, 174 182'
            }
            stroke={palette.ink}
            strokeWidth={stage === 'adulto' ? '5.4' : '4.4'}
            strokeLinecap="round"
          />
          <path
            d={
              stage === 'filhote'
                ? 'M 54 102 C 74 114, 90 132, 114 146'
                : stage === 'jovem'
                ? 'M 54 103 C 82 124, 108 150, 152 164'
                : 'M 54 103 C 86 128, 120 166, 174 182'
            }
            stroke={palette.barbel}
            strokeWidth={stage === 'adulto' ? '2.4' : '2'}
            strokeLinecap="round"
          />
        </g>

        {/* Nostril Pit */}
        <circle cx="43" cy="83" r="2" fill={palette.ink} />

        {/* Expressive Eye */}
        {isDead ? (
          <g stroke={palette.ink} strokeWidth="3" strokeLinecap="round">
            <path d="M 60 77 L 71 88" />
            <path d="M 71 77 L 60 88" />
          </g>
        ) : isSleeping ? (
          <path
            d="M 58 83 Q 66 89, 74 83"
            stroke={palette.ink}
            strokeWidth="3"
            strokeLinecap="round"
          />
        ) : isSick ? (
          <g>
            <circle cx="66" cy="82" r="7.2" fill="#EEF5DC" stroke={palette.ink} strokeWidth="2.4" />
            <path
              d="M 66 82 m -3 0 a 3 3 0 1 0 6 0 a 2 2 0 1 0 -4 0"
              stroke={palette.ink}
              strokeWidth="1.9"
              strokeLinecap="round"
            />
          </g>
        ) : (
          <g>
            <circle
              cx="66"
              cy="82"
              r={stage === 'filhote' ? 8.2 : 7}
              fill="#E8D89A"
              stroke={palette.ink}
              strokeWidth="2.2"
            />
            <circle
              cx="65.5"
              cy="82"
              r={stage === 'filhote' ? 5.6 : 4.8}
              fill="#15130E"
            />
            <circle cx="63.6" cy="79.8" r="1.8" fill="#FFFDF2" />
          </g>
        )}

        {/* Warm Cheek Blush when petted / happy */}
        {isExcited && !isSleeping && !isDead && !isSick && (
          <ellipse cx="74" cy="96" rx="6.5" ry="3.4" fill="#E06D3B" opacity="0.55" />
        )}
      </svg>
    </div>
  );
};

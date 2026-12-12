import React, { useState } from 'react';

// The primary mascot art. Save the fox image here and it renders everywhere.
// If the file is missing, the component falls back to the inline SVG below so
// nothing ever breaks.
const MASCOT_IMG = '/felix.png';

interface MascotProps {
  expression?: 'happy' | 'thinking' | 'correct' | 'incorrect' | 'neutral' | 'celebrating' | 'sad';
  outfit?: string;
  size?: number | string;
  className?: string;
  speechBubble?: string;
}

export default function Mascot({
  expression = 'neutral',
  outfit = 'classic',
  size = 140,
  className = '',
  speechBubble,
}: MascotProps) {
  const [imgError, setImgError] = useState(false);
  const numSize = typeof size === 'number' ? size : 140;
  const px = `${numSize}px`;
  // A little life per expression, applied to the image.
  const animClass =
    expression === 'celebrating' ? 'animate-bounce'
    : expression === 'sad' || expression === 'incorrect' ? 'opacity-90'
    : 'hover:scale-105';

  // Equipped-outfit cosmetics overlaid on the mascot image: an accessory that
  // sits on Felix's head plus a soft themed glow behind him. Keyed to the same
  // outfit ids used by the Profile wardrobe.
  const OUTFIT_LOOKS: Record<string, { emoji: string; glow: string; top: number }> = {
    casual: { emoji: '🎧', glow: '#06B6D4', top: 0.02 },
    professor: { emoji: '🎓', glow: '#6B7280', top: -0.04 },
    super_debater: { emoji: '⚡', glow: '#DC2626', top: -0.02 },
    gold: { emoji: '👑', glow: '#EAB308', top: -0.05 },
  };
  const look = OUTFIT_LOOKS[outfit];
  // Color presets from image color palette
  const ORANGE = '#F97316';
  const PURPLE = '#A855F7';
  const GREEN = '#22C55E';
  const BLUE = '#3B82F6';
  const BLACK = '#1F2937';
  const WHITE = '#FFFFFF';
  const PEACH = '#FED7AA';

  // Customize glasses and hats based on outfit
  const getOutfitDecorations = () => {
    switch (outfit) {
      case 'professor':
        return {
          glassesColor: '#78350F', // Brown glasses
          hasHat: true,
          hatColor: '#4B5563', // Mortarboard
        };
      case 'super_debater':
        return {
          glassesColor: '#DC2626', // Red glasses
          hasCape: true,
          capeColor: '#DC2626',
        };
      case 'gold':
        return {
          glassesColor: '#EAB308', // Gold glasses
          hasCrown: true,
          crownColor: '#EAB308',
        };
      case 'casual':
        return {
          glassesColor: '#06B6D4', // Cyan glasses
          hasHeadphones: true,
          headphonesColor: '#06B6D4',
        };
      case 'classic':
      default:
        return {
          glassesColor: '#1F2937', // Black glasses
        };
    }
  };

  const { glassesColor, hasHat, hatColor, hasCape, capeColor, hasCrown, crownColor, hasHeadphones, headphonesColor } = getOutfitDecorations();

  // Dynamic facial details based on expression
  const renderEyes = () => {
    return (
      <>
        {/* Happy arching eyes matching the uploaded mascot */}
        <path d="M 38 48 Q 45 40 52 48" stroke={BLACK} strokeWidth="3.5" fill="none" strokeLinecap="round" />
        <path d="M 68 48 Q 75 40 82 48" stroke={BLACK} strokeWidth="3.5" fill="none" strokeLinecap="round" />
        
        {/* Cute eyebrows above glasses */}
        <path d="M 36 31 Q 45 25 51 31" stroke={BLACK} strokeWidth="2.5" fill="none" strokeLinecap="round" />
        <path d="M 69 31 Q 75 25 84 31" stroke={BLACK} strokeWidth="2.5" fill="none" strokeLinecap="round" />
      </>
    );
  };

  const renderMouth = () => {
    return (
      <g>
        {/* Large wide open smiling mouth showing top teeth and tongue exactly like the uploaded mascot */}
        <path d="M 46 59 Q 60 76 74 59 Z" fill="#DC2626" stroke={BLACK} strokeWidth="2.5" strokeLinejoin="round" />
        {/* Upper Teeth Bar */}
        <path d="M 46.5 59.5 L 73.5 59.5 C 72 63, 48 63, 46.5 59.5 Z" fill={WHITE} />
        {/* Tongue at bottom */}
        <path d="M 52 68 Q 60 63 68 68 Q 60 75 52 68" fill="#F472B6" />
      </g>
    );
  };

  const renderCheeks = () => {
    return (
      <>
        {/* Rosy cheeks */}
        <circle cx="33" cy="55" r="5" fill="#FDA4AF" opacity="0.8" />
        <circle cx="87" cy="55" r="5" fill="#FDA4AF" opacity="0.8" />
      </>
    );
  };

  return (
    <div className={`flex items-center space-x-3 ${className}`}>
      {/* Speech Bubble on the Left or Right */}
      {speechBubble && (
        <div className="relative bg-white border-2 border-[#E5E7EB] border-b-4 text-[#4B4B4B] text-xs font-extrabold py-3 px-4 rounded-2xl max-w-[240px] animate-fade-in">
          <p className="leading-relaxed">{speechBubble}</p>
          <div className="absolute right-[-9px] top-1/2 transform -translate-y-1/2 w-0 h-0 border-t-8 border-t-transparent border-b-8 border-b-transparent border-l-8 border-l-white"></div>
          <div className="absolute right-[-11px] top-1/2 transform -translate-y-1/2 w-0 h-0 border-t-[9px] border-t-transparent border-b-[9px] border-b-transparent border-l-[9px] border-l-[#E5E7EB] -z-10"></div>
        </div>
      )}

      {/* Primary mascot image (falls back to the inline SVG on load error) */}
      {!imgError && (
        <div className="relative flex-shrink-0" style={{ width: px, height: px }}>
          {/* Themed glow for the equipped outfit */}
          {look && (
            <div
              className="absolute rounded-full blur-2xl pointer-events-none"
              style={{ inset: '12%', backgroundColor: look.glow, opacity: 0.28 }}
            />
          )}
          <img
            src={MASCOT_IMG}
            alt="Felix the Fox"
            style={{ width: px, height: px, objectFit: 'contain' }}
            onError={() => setImgError(true)}
            className={`relative transform transition-transform duration-200 ${animClass}`}
          />
          {/* Wearable accessory sitting on Felix's head */}
          {look && (
            <span
              className="absolute pointer-events-none select-none"
              style={{
                left: '52%',
                top: `${look.top * 100}%`,
                transform: 'translateX(-50%)',
                fontSize: `${numSize * 0.34}px`,
                lineHeight: 1,
                filter: 'drop-shadow(0 2px 2px rgba(0,0,0,0.25))',
              }}
            >
              {look.emoji}
            </span>
          )}
        </div>
      )}

      {/* Inline vector Fox — fallback only */}
      {imgError && (
      <svg
        width={size}
        height={size}
        viewBox="0 0 120 120"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        className="transform transition-transform hover:scale-105 duration-200"
      >
        {/* Background Cape if superhero */}
        {hasCape && (
          <path d="M 30 75 Q 10 95 20 115 L 100 115 Q 110 95 90 75 Z" fill={capeColor} stroke={BLACK} strokeWidth="2" />
        )}

        {/* Tail (Curled up bushy fox tail exactly like the uploaded image) */}
        <path
          d="M 85 75 Q 115 65 110 95 Q 105 112 85 110 Q 75 108 85 75 Z"
          fill={ORANGE}
          stroke={BLACK}
          strokeWidth="2.5"
          strokeLinejoin="round"
        />
        {/* Tail Tip */}
        <path
          d="M 100 78 Q 115 65 110 95 Q 107 98 100 90 Z"
          fill={WHITE}
          stroke={BLACK}
          strokeWidth="2.5"
          strokeLinejoin="round"
        />

        {/* Right Arm - pointing up with index finger raised (as in the uploaded picture) */}
        <g>
          {/* Sleeve and raised arm */}
          <path d="M 28 75 L 15 50 Q 10 45 18 42 L 32 68 Z" fill={ORANGE} stroke={BLACK} strokeWidth="2.5" strokeLinejoin="round" />
          {/* Paw pointing up */}
          <circle cx="15" cy="45" r="6" fill={PEACH} stroke={BLACK} strokeWidth="2.5" />
          <path d="M 15 41 L 15 32 Q 15 30 17 32 L 17 41" stroke={BLACK} strokeWidth="2.5" strokeLinecap="round" />
        </g>

        {/* Left Arm - bent with cute clenched victory fist (as in the uploaded picture) */}
        <g>
          {/* Bent arm sleeve */}
          <path d="M 88 75 Q 102 78 96 64 L 84 68 Z" fill={ORANGE} stroke={BLACK} strokeWidth="2.5" strokeLinejoin="round" />
          {/* Cute closed fist */}
          <circle cx="96" cy="60" r="6.5" fill={PEACH} stroke={BLACK} strokeWidth="2.5" />
          {/* Finger lines on fist */}
          <path d="M 92 60 Q 95 61 97 60" stroke={BLACK} strokeWidth="1.5" strokeLinecap="round" />
          <path d="M 92 63 Q 95 64 97 63" stroke={BLACK} strokeWidth="1.5" strokeLinecap="round" />
        </g>

        {/* Feet and Legs with Blue Shorts */}
        {/* Legs */}
        <rect x="44" y="98" width="8" height="12" fill={ORANGE} stroke={BLACK} strokeWidth="2.5" rx="3" />
        <rect x="68" y="98" width="8" height="12" fill={ORANGE} stroke={BLACK} strokeWidth="2.5" rx="3" />
        {/* Blue Shorts */}
        <path d="M 38 88 L 82 88 L 82 100 L 63 100 L 63 94 L 57 94 L 57 100 L 38 100 Z" fill="#1E40AF" stroke={BLACK} strokeWidth="2.5" strokeLinejoin="round" />

        {/* Shoes (Peach/tan boots) */}
        <path d="M 35 112 Q 35 107 45 107 L 53 107 Q 55 112 50 115 L 37 115 Q 35 115 35 112 Z" fill="#FED7AA" stroke={BLACK} strokeWidth="2.5" />
        <path d="M 67 112 Q 67 107 77 107 L 85 107 Q 87 112 83 115 L 70 115 Q 67 115 67 112 Z" fill="#FED7AA" stroke={BLACK} strokeWidth="2.5" />

        {/* Body Torso */}
        <path d="M 32 75 C 32 65, 88 65, 88 75 C 88 95, 32 95, 32 75 Z" fill={ORANGE} stroke={BLACK} strokeWidth="2.5" />
        {/* Chest white fur */}
        <path d="M 46 72 C 46 68, 74 68, 74 72 C 74 88, 46 88, 46 72 Z" fill={WHITE} stroke={BLACK} strokeWidth="1.5" />

        {/* Cute Bowtie (Bright Blue as in the photo) */}
        <g transform="translate(60, 71)">
          {/* Left wing */}
          <path d="M 0 0 L -12 -6 L -12 6 Z" fill="#3B82F6" stroke={BLACK} strokeWidth="2" />
          {/* Right wing */}
          <path d="M 0 0 L 12 -6 L 12 6 Z" fill="#3B82F6" stroke={BLACK} strokeWidth="2" />
          {/* Knot */}
          <circle cx="0" cy="0" r="3.5" fill="#3B82F6" stroke={BLACK} strokeWidth="2" />
        </g>

        {/* Ears */}
        {/* Left Ear */}
        <path d="M 22 35 L 12 10 L 40 22 Z" fill={ORANGE} stroke={BLACK} strokeWidth="2.5" strokeLinejoin="round" />
        <path d="M 24 30 L 18 16 L 34 22 Z" fill="#FEE2E2" stroke={BLACK} strokeWidth="1.5" strokeLinejoin="round" />

        {/* Right Ear */}
        <path d="M 98 35 L 108 10 L 80 22 Z" fill={ORANGE} stroke={BLACK} strokeWidth="2.5" strokeLinejoin="round" />
        <path d="M 96 30 L 102 16 L 86 22 Z" fill="#FEE2E2" stroke={BLACK} strokeWidth="1.5" strokeLinejoin="round" />

        {/* Head */}
        <path
          d="M 20 45 C 10 50, 15 65, 30 68 C 45 70, 75 70, 90 68 C 105 65, 110 50, 100 45 C 95 28, 25 28, 20 45 Z"
          fill={ORANGE}
          stroke={BLACK}
          strokeWidth="2.5"
          strokeLinejoin="round"
        />

        {/* Three-spiked cute hair tuft at top center exactly like in the picture */}
        <path
          d="M 50 30 Q 46 18 52 20 Q 56 16 60 22 Q 64 16 68 20 Q 74 18 70 30 Z"
          fill={ORANGE}
          stroke={BLACK}
          strokeWidth="2.5"
          strokeLinejoin="round"
        />

        {/* White Fur Cheeks (Muzzle sides) */}
        <path d="M 20 54 Q 35 62 48 58 Q 30 48 20 54 Z" fill={WHITE} stroke={BLACK} strokeWidth="1.5" />
        <path d="M 100 54 Q 85 62 72 58 Q 90 48 100 54 Z" fill={WHITE} stroke={BLACK} strokeWidth="1.5" />

        {/* Snout and Nose */}
        <path d="M 52 54 L 68 54 L 60 62 Z" fill={PEACH} />
        <ellipse cx="60" cy="54" rx="4" ry="2.5" fill={BLACK} />

        {/* Facial Expression Rendering */}
        {renderEyes()}
        {renderCheeks()}
        {renderMouth()}

        {/* Spectacles (Thick round black glasses exactly like the uploaded image) */}
        <g>
          {/* Left Frame */}
          <circle cx="45" cy="48" r="11" stroke={glassesColor} strokeWidth="3" fill="none" />
          {/* Right Frame */}
          <circle cx="75" cy="48" r="11" stroke={glassesColor} strokeWidth="3" fill="none" />
          {/* Bridge */}
          <path d="M 56 48 L 64 48" stroke={glassesColor} strokeWidth="3.5" strokeLinecap="round" />
          {/* Sides */}
          <path d="M 34 48 L 26 44" stroke={glassesColor} strokeWidth="2" strokeLinecap="round" />
          {/* Right side */}
          <path d="M 86 48 L 94 44" stroke={glassesColor} strokeWidth="2" strokeLinecap="round" />
        </g>

        {/* Crown accessory */}
        {hasCrown && (
          <g transform="translate(42, 11)">
            <path d="M 2 12 L 8 4 L 18 10 L 28 4 L 34 12 Z" fill={crownColor} stroke={BLACK} strokeWidth="2" strokeLinejoin="round" />
            <circle cx="8" cy="3" r="2.5" fill="#EF4444" />
            <circle cx="18" cy="9" r="2" fill="#3B82F6" />
            <circle cx="28" cy="3" r="2.5" fill="#EF4444" />
          </g>
        )}

        {/* Professor Hat (Mortarboard) */}
        {hasHat && (
          <g transform="translate(32, 10)">
            {/* Skull Cap */}
            <path d="M 15 15 C 15 5, 41 5, 41 15 Z" fill="#1F2937" stroke={BLACK} strokeWidth="2" />
            {/* Diamond Board */}
            <path d="M 28 2 L 56 9 L 28 16 L 0 9 Z" fill={hatColor} stroke={BLACK} strokeWidth="2.5" strokeLinejoin="round" />
            {/* Tassel */}
            <path d="M 28 9 L 45 13 L 45 22" stroke="#FBBF24" strokeWidth="1.5" fill="none" />
            <rect x="43" y="22" width="4" height="5" fill="#FBBF24" />
          </g>
        )}

        {/* Headphones accessory */}
        {hasHeadphones && (
          <g>
            {/* Headband arching across */}
            <path d="M 32 30 A 32 32 0 0 1 88 30" stroke={headphonesColor} strokeWidth="4" fill="none" strokeLinecap="round" />
            {/* Left ear cup */}
            <rect x="20" y="32" width="8" height="18" rx="4" fill={headphonesColor} stroke={BLACK} strokeWidth="2" />
            {/* Right ear cup */}
            <rect x="92" y="32" width="8" height="18" rx="4" fill={headphonesColor} stroke={BLACK} strokeWidth="2" />
          </g>
        )}
      </svg>
      )}
    </div>
  );
}

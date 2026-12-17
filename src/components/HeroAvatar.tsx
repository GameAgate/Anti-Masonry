import React from 'react';
import { HERO_MAP } from '../data/heroes';
import { ENEMY_MAP } from '../data/enemies';

interface HeroAvatarProps {
  heroId: string;
  size?: number;
  className?: string;
  goldenFrame?: boolean;
}

export const HeroAvatar: React.FC<HeroAvatarProps> = ({
  heroId,
  size = 72,
  className = '',
  goldenFrame = false,
}) => {
  const hero = HERO_MAP[heroId];
  if (!hero) return null;
  const { primaryColor, secondaryColor, accentColor, skinColor, hairColor, headgear, weaponType } = hero.visual;
  const borderStroke = goldenFrame ? '#facc15' : '#0f172a';

  if (weaponType === 'rocket') {
    return (
      <svg
        width={size}
        height={size}
        viewBox="0 0 96 96"
        className={className}
        aria-label={`${hero.name} 頭像`}
      >
        <defs>
          <linearGradient id={`bg_${heroId}`} x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor="#7f1d1d" />
            <stop offset="100%" stopColor="#1e3a8a" />
          </linearGradient>
        </defs>
        <rect x="2" y="2" width="92" height="92" rx="18" fill={`url(#bg_${heroId})`} stroke="#facc15" strokeWidth="3" />
        {/* Flame exhaust */}
        <path d="M24 72 L15 86 L34 78 L36 88 L46 74 Z" fill="#f97316" stroke="#fde047" strokeWidth="1.8" />
        {/* Fins */}
        <path d="M36 52 L20 66 L32 72 Z" fill="#dc2626" stroke="#0f172a" strokeWidth="2.2" />
        <path d="M56 72 L72 60 L66 76 Z" fill="#dc2626" stroke="#0f172a" strokeWidth="2.2" />
        {/* Rocket Body */}
        <path
          d="M68 18 C70 34 62 52 44 68 L28 52 C44 34 62 24 68 18 Z"
          fill="#f8fafc"
          stroke="#0f172a"
          strokeWidth="2.6"
        />
        {/* Red Nosecone */}
        <path d="M68 18 C65 26 62 32 56 38 L58 22 C63 20 66 18 68 18 Z" fill="#ef4444" stroke="#0f172a" strokeWidth="2" />
        {/* Porthole & NTU Gold Trim */}
        <circle cx="48" cy="48" r="7.5" fill="#2563eb" stroke="#facc15" strokeWidth="2.5" />
        <circle cx="48" cy="48" r="3" fill="#bae6fd" />
        <text x="58" y="82" fontSize="11" fontWeight="900" fill="#fde047">
          NTU
        </text>
      </svg>
    );
  }

  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 96 96"
      className={className}
      aria-label={`${hero.name} 頭像`}
    >
      <defs>
        <linearGradient id={`bg_${heroId}`} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor={primaryColor} stopOpacity="0.28" />
          <stop offset="100%" stopColor={secondaryColor} stopOpacity="0.55" />
        </linearGradient>
      </defs>
      <rect x="2" y="2" width="92" height="92" rx="18" fill={`url(#bg_${heroId})`} stroke={borderStroke} strokeWidth={goldenFrame ? 4 : 3} />

      {/* Back cloak */}
      <path d="M22 88 L30 56 L66 56 L74 88 Z" fill={secondaryColor} stroke="#0f172a" strokeWidth="2.5" />

      {/* Shoulders / Armor */}
      <rect x="26" y="58" width="44" height="28" rx="10" fill={primaryColor} stroke="#0f172a" strokeWidth="2.5" />
      <rect x="36" y="62" width="24" height="6" rx="3" fill={accentColor} />

      {/* Hair back */}
      <circle cx="48" cy="39" r="21" fill={hairColor} stroke="#0f172a" strokeWidth="2.5" />

      {/* Face */}
      <circle cx="48" cy="42" r="17" fill={skinColor} stroke="#0f172a" strokeWidth="2.5" />

      {/* Hair bangs */}
      <path
        d="M30 38 Q38 22 48 25 Q58 22 66 38 Q58 31 48 33 Q38 31 30 38 Z"
        fill={hairColor}
        stroke="#0f172a"
        strokeWidth="2"
      />

      {/* Eyes */}
      <ellipse cx="42" cy="43" rx="2.6" ry="3.5" fill="#0f172a" />
      <ellipse cx="54" cy="43" rx="2.6" ry="3.5" fill="#0f172a" />
      <circle cx="42.8" cy="41.8" r="1" fill="#ffffff" />
      <circle cx="54.8" cy="41.8" r="1" fill="#ffffff" />
      {/* Smile */}
      <path d="M44 50 Q48 53 52 50" fill="none" stroke="#0f172a" strokeWidth="2" strokeLinecap="round" />

      {/* Headgear */}
      {headgear === 'crown' && (
        <path
          d="M33 24 L37 11 L48 19 L59 11 L63 24 Z"
          fill="#facc15"
          stroke="#0f172a"
          strokeWidth="2.2"
        />
      )}
      {headgear === 'visor' && (
        <rect x="35" y="21" width="26" height="7" rx="3" fill={accentColor} stroke="#0f172a" strokeWidth="2" />
      )}
      {headgear === 'hood' && (
        <path
          d="M27 42 Q28 16 48 16 Q68 16 69 42 Q60 28 48 28 Q36 28 27 42 Z"
          fill={secondaryColor}
          stroke="#0f172a"
          strokeWidth="2.2"
        />
      )}
      {headgear === 'helm' && (
        <path
          d="M29 36 Q30 16 48 16 Q66 16 67 36 Z"
          fill="#94a3b8"
          stroke="#0f172a"
          strokeWidth="2.2"
        />
      )}
      {headgear === 'mask' && (
        <rect x="34" y="46" width="28" height="11" rx="4" fill="#1e1b4b" stroke="#0f172a" strokeWidth="2" />
      )}
      {headgear === 'circlet' && (
        <circle cx="48" cy="23" r="4.5" fill={accentColor} stroke="#0f172a" strokeWidth="2" />
      )}
      {headgear === 'beret' && (
        <ellipse cx="46" cy="21" rx="17" ry="7" transform="rotate(-10 46 21)" fill={primaryColor} stroke="#0f172a" strokeWidth="2.2" />
      )}
      {headgear === 'horns' && (
        <>
          <path d="M33 26 L23 11 L38 20 Z" fill={accentColor} stroke="#0f172a" strokeWidth="2" />
          <path d="M63 26 L73 11 L58 20 Z" fill={accentColor} stroke="#0f172a" strokeWidth="2" />
        </>
      )}
      {headgear === 'headband' && (
        <>
          <rect x="30" y="22" width="36" height="6" rx="2.5" fill={accentColor} stroke="#0f172a" strokeWidth="2" />
          <path d="M66 25 L79 18 L75 29 Z" fill={accentColor} stroke="#0f172a" strokeWidth="1.8" />
        </>
      )}
      {headgear === 'goggles' && (
        <>
          <rect x="31" y="20" width="34" height="9" rx="4" fill="#334155" stroke="#0f172a" strokeWidth="2" />
          <circle cx="40" cy="24.5" r="4" fill="#fde047" stroke="#0f172a" strokeWidth="1.6" />
          <circle cx="56" cy="24.5" r="4" fill="#fde047" stroke="#0f172a" strokeWidth="1.6" />
        </>
      )}
      {headgear === 'launcher_hat' && (
        <>
          <path d="M29 29 Q32 14 48 14 Q64 14 67 29 Z" fill={secondaryColor} stroke="#0f172a" strokeWidth="2.2" />
          <polygon points="48,14 52,22 44,22" fill="#facc15" stroke="#0f172a" strokeWidth="1.5" />
        </>
      )}
      {headgear === 'crest' && (
        <>
          <path d="M32 25 L48 11 L64 25 Z" fill={accentColor} stroke="#0f172a" strokeWidth="2.2" />
          <circle cx="48" cy="21" r="4" fill="#2dd4bf" stroke="#0f172a" strokeWidth="1.6" />
        </>
      )}
      {headgear === 'glasses_pink_blue' && (
        <>
          <circle cx="42" cy="43" r="6.2" fill="#f472b6" fillOpacity="0.6" stroke="#0f172a" strokeWidth="1.8" />
          <circle cx="54" cy="43" r="6.2" fill="#38bdf8" fillOpacity="0.6" stroke="#0f172a" strokeWidth="1.8" />
          <line x1="47.5" y1="43" x2="48.5" y2="43" stroke="#0f172a" strokeWidth="2" />
        </>
      )}
      {headgear === 'deity_crown' && (
        <>
          <rect x="33" y="13" width="30" height="14" rx="5" fill="#d97706" stroke="#0f172a" strokeWidth="2.2" />
          <ellipse cx="26" cy="22" rx="7" ry="4" fill="#fbbf24" stroke="#0f172a" strokeWidth="1.8" />
          <ellipse cx="70" cy="22" rx="7" ry="4" fill="#fbbf24" stroke="#0f172a" strokeWidth="1.8" />
          <circle cx="48" cy="20" r="4" fill="#fde047" stroke="#0f172a" strokeWidth="1.5" />
        </>
      )}
      {headgear === 'wizard_hat' && (
        <>
          <ellipse cx="48" cy="24" rx="24" ry="5.5" fill="#4c1d95" stroke="#0f172a" strokeWidth="2.2" />
          <path d="M32 23 L48 3 L64 23 Z" fill="#6d28d9" stroke="#0f172a" strokeWidth="2.2" />
          <polygon points="48,10 51,16 45,16" fill="#38bdf8" />
        </>
      )}
      {headgear === 'suiyue_band' && (
        <>
          <rect x="29" y="20" width="38" height="8" rx="3" fill="#0284c7" stroke="#0f172a" strokeWidth="2" />
          <circle cx="48" cy="24" r="4" fill="#bae6fd" stroke="#0f172a" strokeWidth="1.5" />
          <path d="M67 24 L81 17 L76 28 Z" fill="#38bdf8" stroke="#0f172a" strokeWidth="1.6" />
        </>
      )}
      {headgear === 'fox_ears' && (
        <>
          <path d="M31 27 L27 7 L43 20 Z" fill="#fb923c" stroke="#0f172a" strokeWidth="2.2" />
          <path d="M65 27 L69 7 L53 20 Z" fill="#fb923c" stroke="#0f172a" strokeWidth="2.2" />
          <path d="M32 24 L30 13 L39 20 Z" fill="#fff7ed" />
          <path d="M64 24 L66 13 L57 20 Z" fill="#fff7ed" />
        </>
      )}
      {headgear === 'chef_hat' && (
        <>
          <rect x="33" y="18" width="30" height="8" rx="2" fill="#f8fafc" stroke="#0f172a" strokeWidth="2" />
          <path d="M30 19 Q26 6 40 8 Q48 2 56 8 Q70 6 66 19 Z" fill="#ffffff" stroke="#0f172a" strokeWidth="2.2" />
        </>
      )}
      {headgear === 'gas_mask' && (
        <>
          <rect x="34" y="42" width="28" height="14" rx="5" fill="#1e293b" stroke="#0f172a" strokeWidth="2" />
          <circle cx="42" cy="43" r="4.5" fill="#a3e635" stroke="#0f172a" strokeWidth="1.6" />
          <circle cx="54" cy="43" r="4.5" fill="#a3e635" stroke="#0f172a" strokeWidth="1.6" />
          <circle cx="48" cy="52" r="5" fill="#334155" stroke="#a3e635" strokeWidth="1.8" />
        </>
      )}

      {/* Weapon mini emblem */}
      {weaponType === 'sword' && (
        <path d="M74 68 L84 38 L88 42 L78 72 Z" fill="#e2e8f0" stroke="#0f172a" strokeWidth="2" />
      )}
      {weaponType === 'staff' && (
        <>
          <line x1="78" y1="84" x2="82" y2="34" stroke="#78350f" strokeWidth="4" strokeLinecap="round" />
          <circle cx="82" cy="30" r="6" fill={accentColor} stroke="#0f172a" strokeWidth="2" />
        </>
      )}
      {weaponType === 'bow' && (
        <path d="M76 34 Q88 54 76 74" fill="none" stroke="#92400e" strokeWidth="4" strokeLinecap="round" />
      )}
      {weaponType === 'shield' && (
        <rect x="68" y="54" width="18" height="24" rx="5" fill="#60a5fa" stroke="#0f172a" strokeWidth="2.2" />
      )}
      {weaponType === 'daggers' && (
        <path d="M72 68 L86 52 L80 72 Z" fill="#a5b4fc" stroke="#0f172a" strokeWidth="2" />
      )}
      {weaponType === 'tome' && (
        <rect x="68" y="58" width="16" height="20" rx="3" fill="#38bdf8" stroke="#0f172a" strokeWidth="2" />
      )}
      {weaponType === 'orb' && (
        <circle cx="77" cy="60" r="8" fill="#f9a8d4" stroke="#0f172a" strokeWidth="2" />
      )}
      {weaponType === 'halberd' && (
        <path d="M78 30 L90 42 L78 52 Z" fill="#c4b5fd" stroke="#0f172a" strokeWidth="2" />
      )}
      {weaponType === 'twin_blades' && (
        <>
          <path d="M70 72 L86 36 L88 40 L74 74 Z" fill="#67e8f9" stroke="#0f172a" strokeWidth="1.8" />
          <path d="M77 76 L91 48 L93 52 L80 78 Z" fill="#cffafe" stroke="#0f172a" strokeWidth="1.8" />
        </>
      )}
      {weaponType === 'bomb_pack' && (
        <>
          <circle cx="78" cy="62" r="9" fill="#1e293b" stroke="#0f172a" strokeWidth="2.2" />
          <path d="M78 53 Q82 45 86 47" fill="none" stroke="#f97316" strokeWidth="2.5" strokeLinecap="round" />
          <circle cx="86" cy="47" r="3" fill="#fde047" />
        </>
      )}
      {weaponType === 'rifle' && (
        <>
          <rect x="60" y="54" width="28" height="7" rx="2" fill="#334155" stroke="#0f172a" strokeWidth="2" />
          <rect x="68" y="49" width="10" height="4" rx="1.5" fill="#d9f99d" stroke="#0f172a" strokeWidth="1.5" />
        </>
      )}
      {weaponType === 'cane' && (
        <>
          <path d="M78 84 L78 38 Q78 28 86 30" fill="none" stroke="#b45309" strokeWidth="5" strokeLinecap="round" />
          <circle cx="78" cy="36" r="4" fill="#fde047" stroke="#0f172a" strokeWidth="1.5" />
        </>
      )}
      {weaponType === 'wave_gauntlet' && (
        <>
          <rect x="64" y="54" width="20" height="20" rx="6" fill="#14b8a6" stroke="#0f172a" strokeWidth="2.2" />
          <path d="M84 48 Q93 64 84 80" fill="none" stroke="#fde047" strokeWidth="3" strokeLinecap="round" />
          <path d="M89 53 Q95 64 89 75" fill="none" stroke="#5eead4" strokeWidth="2.2" strokeLinecap="round" />
        </>
      )}
      {weaponType === 'sword_shield' && (
        <>
          <path d="M77 62 L88 26 L92 30 L81 66 Z" fill="#f8fafc" stroke="#0f172a" strokeWidth="2" />
          <rect x="64" y="54" width="18" height="24" rx="6" fill="#38bdf8" stroke="#f472b6" strokeWidth="2.4" />
          <circle cx="73" cy="66" r="4" fill="#fef08a" />
        </>
      )}
      {weaponType === 'earth_staff' && (
        <>
          <line x1="78" y1="84" x2="82" y2="30" stroke="#92400e" strokeWidth="4.5" strokeLinecap="round" />
          <circle cx="82" cy="26" r="7" fill="#fbbf24" stroke="#0f172a" strokeWidth="2" />
          <path d="M74 26 L90 26" stroke="#92400e" strokeWidth="2.2" />
        </>
      )}
      {weaponType === 'magic_orb' && (
        <>
          <circle cx="77" cy="56" r="10" fill="#38bdf8" stroke="#0f172a" strokeWidth="2.2" />
          <circle cx="77" cy="56" r="5" fill="#e0f2fe" />
          <circle cx="77" cy="56" r="14" fill="none" stroke="#c084fc" strokeWidth="1.8" strokeDasharray="3 3" />
        </>
      )}
      {weaponType === 'gloves' && (
        <>
          <rect x="64" y="54" width="20" height="18" rx="7" fill="#38bdf8" stroke="#0f172a" strokeWidth="2.2" />
          <path d="M70 59 L78 59 M70 65 L78 65" stroke="#bae6fd" strokeWidth="2.2" strokeLinecap="round" />
        </>
      )}
      {weaponType === 'fox_orb' && (
        <>
          <circle cx="76" cy="56" r="9.5" fill="#fde047" stroke="#0f172a" strokeWidth="2.2" />
          <circle cx="76" cy="56" r="14" fill="none" stroke="#fb923c" strokeWidth="2" strokeDasharray="4 3" />
        </>
      )}
      {weaponType === 'roast_chicken' && (
        <>
          <ellipse cx="75" cy="60" rx="11" ry="8" fill="#d97706" stroke="#0f172a" strokeWidth="2.2" />
          <rect x="82" y="52" width="7" height="4" rx="2" fill="#fef3c7" stroke="#0f172a" strokeWidth="1.6" />
          <path d="M70 48 Q73 42 71 38 M78 47 Q81 41 79 37" fill="none" stroke="#fb923c" strokeWidth="2" strokeLinecap="round" />
        </>
      )}
      {weaponType === 'smoke_gun' && (
        <>
          <rect x="62" y="54" width="24" height="9" rx="3" fill="#0f766e" stroke="#0f172a" strokeWidth="2" />
          <circle cx="88" cy="56" r="5" fill="#a3e635" fillOpacity="0.7" />
        </>
      )}
      {weaponType === 'star_hammer' && (
        <>
          <line x1="74" y1="82" x2="78" y2="42" stroke="#92400e" strokeWidth="4" strokeLinecap="round" />
          <rect x="66" y="34" width="24" height="14" rx="4" fill="#fb7185" stroke="#0f172a" strokeWidth="2.2" />
          <polygon points="78,36 80,41 85,41 81,44 82,48 78,45 74,48 75,44 71,41 76,41" fill="#fde047" />
        </>
      )}
    </svg>
  );
};

export const EnemyAvatar: React.FC<{ enemyId: string; size?: number }> = ({ enemyId, size = 64 }) => {
  const enemy = ENEMY_MAP[enemyId];
  if (!enemy) return null;

  if (enemy.archetype === 'boss_flying_beast') {
    return (
      <svg width={size} height={size} viewBox="0 0 80 80" aria-label={`${enemy.name} 圖示`}>
        <rect x="2" y="2" width="76" height="76" rx="16" fill="#2e1065" stroke="#facc15" strokeWidth="3" />
        <path d="M12 42 L26 20 L38 36 L42 36 L54 20 L68 42 L54 48 L40 60 L26 48 Z" fill="#7c3aed" stroke="#0f172a" strokeWidth="2.4" />
        <circle cx="33" cy="39" r="3.5" fill="#facc15" />
        <circle cx="47" cy="39" r="3.5" fill="#facc15" />
      </svg>
    );
  }

  if (enemy.archetype === 'boss_freemason_eye') {
    return (
      <svg width={size} height={size} viewBox="0 0 80 80" aria-label={`${enemy.name} 圖示`}>
        <rect x="2" y="2" width="76" height="76" rx="16" fill="#450a0a" stroke="#fde047" strokeWidth="3" />
        <polygon points="40,10 68,62 12,62" fill="#b91c1c" stroke="#fde047" strokeWidth="2.8" />
        <ellipse cx="40" cy="43" rx="15" ry="10" fill="#fef9c3" stroke="#0f172a" strokeWidth="2" />
        <circle cx="40" cy="43" r="6" fill="#ef4444" stroke="#0f172a" strokeWidth="1.8" />
        <circle cx="40" cy="43" r="2.6" fill="#0f172a" />
      </svg>
    );
  }

  if (enemy.archetype === 'boss_dark_wujim') {
    return (
      <svg width={size} height={size} viewBox="0 0 80 80" aria-label={`${enemy.name} 圖示`}>
        <rect x="2" y="2" width="76" height="76" rx="16" fill="#0f172a" stroke="#f43f5e" strokeWidth="3" />
        <path d="M22 26 L14 10 L32 20 Z" fill="#f43f5e" stroke="#0f172a" strokeWidth="2" />
        <path d="M58 26 L66 10 L48 20 Z" fill="#f43f5e" stroke="#0f172a" strokeWidth="2" />
        <rect x="22" y="22" width="36" height="42" rx="10" fill="#1e1b4b" stroke="#f43f5e" strokeWidth="2.5" />
        <circle cx="33" cy="38" r="3.5" fill="#f43f5e" />
        <circle cx="47" cy="38" r="3.5" fill="#f43f5e" />
        <path d="M30 52 Q40 46 50 52" fill="none" stroke="#f43f5e" strokeWidth="2.5" strokeLinecap="round" />
      </svg>
    );
  }

  if (enemy.archetype === 'slime') {
    return (
      <svg width={size} height={size} viewBox="0 0 80 80" aria-label={`${enemy.name} 圖示`}>
        <rect x="2" y="2" width="76" height="76" rx="16" fill="#042f2e" stroke="#2dd4bf" strokeWidth="2.8" />
        <path d="M16 56 Q16 24 40 22 Q64 24 64 56 Q40 64 16 56 Z" fill="#0d9488" stroke="#0f172a" strokeWidth="2.5" />
        <polygon points="40,26 47,38 33,38" fill="#fde047" stroke="#0f172a" strokeWidth="1.5" />
        <circle cx="31" cy="46" r="3" fill="#0f172a" />
        <circle cx="49" cy="46" r="3" fill="#0f172a" />
      </svg>
    );
  }

  if (enemy.archetype === 'shield_guo') {
    return (
      <svg width={size} height={size} viewBox="0 0 80 80" aria-label={`${enemy.name} 圖示`}>
        <rect x="2" y="2" width="76" height="76" rx="16" fill="#1e293b" stroke="#f59e0b" strokeWidth="2.8" />
        <rect x="26" y="20" width="34" height="42" rx="8" fill="#475569" stroke="#0f172a" strokeWidth="2.5" />
        <rect x="14" y="26" width="22" height="36" rx="6" fill="#334155" stroke="#f59e0b" strokeWidth="2.5" />
        <polygon points="25,36 31,48 19,48" fill="#f59e0b" />
        <circle cx="47" cy="34" r="3" fill="#fde047" />
      </svg>
    );
  }

  if (enemy.archetype === 'ufo') {
    return (
      <svg width={size} height={size} viewBox="0 0 80 80" aria-label={`${enemy.name} 圖示`}>
        <rect x="2" y="2" width="76" height="76" rx="16" fill="#082f49" stroke="#7dd3fc" strokeWidth="2.8" />
        <circle cx="40" cy="30" r="12" fill="#86efac" stroke="#0f172a" strokeWidth="2" />
        <path d="M52 24 Q60 32 52 40" fill="none" stroke="#fde047" strokeWidth="2.5" />
        <ellipse cx="40" cy="47" rx="26" ry="10" fill="#0284c7" stroke="#0f172a" strokeWidth="2.5" />
        <circle cx="28" cy="47" r="2.5" fill="#fef08a" />
        <circle cx="40" cy="47" r="2.5" fill="#fef08a" />
        <circle cx="52" cy="47" r="2.5" fill="#fef08a" />
      </svg>
    );
  }

  if (enemy.archetype === 'donation_box') {
    return (
      <svg width={size} height={size} viewBox="0 0 80 80" aria-label={`${enemy.name} 圖示`}>
        <rect x="2" y="2" width="76" height="76" rx="16" fill="#451a03" stroke="#f8fafc" strokeWidth="2.8" />
        <rect x="18" y="24" width="44" height="40" rx="6" fill="#b45309" stroke="#0f172a" strokeWidth="2.5" />
        <rect x="28" y="29" width="24" height="5" rx="2" fill="#0f172a" />
        <circle cx="20" cy="44" r="6" fill="#f8fafc" stroke="#0f172a" strokeWidth="2" />
        <polygon points="42,38 50,52 34,52" fill="#fde047" stroke="#0f172a" strokeWidth="1.5" />
      </svg>
    );
  }

  if (enemy.archetype === 'velo') {
    return (
      <svg width={size} height={size} viewBox="0 0 80 80" aria-label={`${enemy.name} 圖示`}>
        <rect x="2" y="2" width="76" height="76" rx="16" fill="#134e4a" stroke="#5eead4" strokeWidth="2.8" />
        <path d="M22 52 L36 22 L58 34 L46 58 Z" fill="#0f766e" stroke="#0f172a" strokeWidth="2.4" />
        <path d="M16 36 L34 42" stroke="#5eead4" strokeWidth="3.5" strokeLinecap="round" />
        <path d="M14 48 L32 50" stroke="#5eead4" strokeWidth="3.5" strokeLinecap="round" />
        <circle cx="42" cy="36" r="3.5" fill="#fde047" />
      </svg>
    );
  }

  if (enemy.archetype === 'alien') {
    return (
      <svg width={size} height={size} viewBox="0 0 80 80" aria-label={`${enemy.name} 圖示`}>
        <rect x="2" y="2" width="76" height="76" rx="16" fill="#14532d" stroke="#bef264" strokeWidth="2.8" />
        <ellipse cx="40" cy="38" rx="18" ry="22" fill="#16a34a" stroke="#0f172a" strokeWidth="2.5" />
        <ellipse cx="32" cy="36" rx="5" ry="7" fill="#0f172a" />
        <ellipse cx="48" cy="36" rx="5" ry="7" fill="#0f172a" />
        <path d="M14 26 Q8 38 14 50" fill="none" stroke="#bef264" strokeWidth="2.5" strokeLinecap="round" />
        <path d="M66 26 Q72 38 66 50" fill="none" stroke="#bef264" strokeWidth="2.5" strokeLinecap="round" />
      </svg>
    );
  }

  if (enemy.archetype === 'boss_mutated_thomas') {
    return (
      <svg width={size} height={size} viewBox="0 0 80 80" aria-label={`${enemy.name} 圖示`}>
        <rect x="2" y="2" width="76" height="76" rx="16" fill="#0f172a" stroke="#dc2626" strokeWidth="3" />
        <rect x="26" y="8" width="12" height="16" rx="2" fill="#334155" stroke="#0f172a" strokeWidth="2" />
        <circle cx="38" cy="10" r="5" fill="#991b1b" opacity="0.85" />
        <rect x="14" y="22" width="52" height="44" rx="10" fill="#1d4ed8" stroke="#0f172a" strokeWidth="2.6" />
        <circle cx="40" cy="43" r="18" fill="#cbd5e1" stroke="#0f172a" strokeWidth="2.5" />
        <circle cx="33" cy="39" r="3.8" fill="#dc2626" />
        <circle cx="47" cy="39" r="3.8" fill="#dc2626" />
        <path d="M30 50 L35 55 L40 50 L45 55 L50 50" fill="none" stroke="#0f172a" strokeWidth="2.4" strokeLinecap="round" />
        <path d="M16 64 L26 70 L36 64 L44 64 L54 70 L64 64" fill="#dc2626" stroke="#0f172a" strokeWidth="1.8" />
      </svg>
    );
  }

  if (enemy.archetype === 'tiger_lizard') {
    return (
      <svg width={size} height={size} viewBox="0 0 80 80" aria-label={`${enemy.name} 圖示`}>
        <rect x="2" y="2" width="76" height="76" rx="16" fill="#14532d" stroke="#f97316" strokeWidth="2.8" />
        <path d="M22 64 Q40 44 60 64 Z" fill="#16a34a" stroke="#0f172a" strokeWidth="2.4" />
        <circle cx="40" cy="34" r="18" fill="#fb923c" stroke="#0f172a" strokeWidth="2.5" />
        <path d="M26 26 L34 30 M54 26 L46 30 M24 36 L32 37 M56 36 L48 37" stroke="#0f172a" strokeWidth="2.5" strokeLinecap="round" />
        <circle cx="33" cy="34" r="3" fill="#a3e635" />
        <circle cx="47" cy="34" r="3" fill="#a3e635" />
        <circle cx="18" cy="44" r="6" fill="#a3e635" opacity="0.9" stroke="#0f172a" strokeWidth="1.5" />
      </svg>
    );
  }

  if (enemy.archetype === 'big_ufo') {
    return (
      <svg width={size} height={size} viewBox="0 0 80 80" aria-label={`${enemy.name} 圖示`}>
        <rect x="2" y="2" width="76" height="76" rx="16" fill="#31102f" stroke="#fb7185" strokeWidth="2.8" />
        <circle cx="40" cy="27" r="11" fill="#4ade80" stroke="#0f172a" strokeWidth="2" />
        <path d="M52 18 Q64 28 52 38" fill="none" stroke="#fb7185" strokeWidth="3.2" strokeLinecap="round" />
        <ellipse cx="40" cy="49" rx="30" ry="12" fill="#9f1239" stroke="#0f172a" strokeWidth="2.5" />
        <circle cx="23" cy="49" r="3" fill="#fde047" />
        <circle cx="40" cy="49" r="3" fill="#fde047" />
        <circle cx="57" cy="49" r="3" fill="#fde047" />
      </svg>
    );
  }

  if (enemy.archetype === 'shopping_bag') {
    return (
      <svg width={size} height={size} viewBox="0 0 80 80" aria-label={`${enemy.name} 圖示`}>
        <rect x="2" y="2" width="76" height="76" rx="16" fill="#2e1065" stroke="#c084fc" strokeWidth="2.8" />
        <path d="M29 26 Q40 12 51 26" fill="none" stroke="#f59e0b" strokeWidth="3.5" />
        <rect x="18" y="26" width="44" height="42" rx="5" fill="#92400e" stroke="#0f172a" strokeWidth="2.5" />
        <polygon points="40,36 51,54 29,54" fill="#c084fc" stroke="#0f172a" strokeWidth="1.8" />
        <circle cx="40" cy="48" r="2.5" fill="#0f172a" />
      </svg>
    );
  }

  if (enemy.archetype === 'slenderman') {
    return (
      <svg width={size} height={size} viewBox="0 0 80 80" aria-label={`${enemy.name} 圖示`}>
        <rect x="2" y="2" width="76" height="76" rx="16" fill="#18181b" stroke="#f8fafc" strokeWidth="2.8" />
        <path d="M20 72 L28 42 L52 42 L60 72 Z" fill="#09090b" stroke="#e2e8f0" strokeWidth="2" />
        <polygon points="35,42 45,42 40,58" fill="#ffffff" />
        <rect x="38.5" y="45" width="3" height="14" fill="#dc2626" />
        <ellipse cx="40" cy="26" rx="12" ry="15" fill="#f8fafc" stroke="#0f172a" strokeWidth="2.4" />
      </svg>
    );
  }

  if (enemy.archetype === 'alton') {
    return (
      <svg width={size} height={size} viewBox="0 0 80 80" aria-label={`${enemy.name} 圖示`}>
        <rect x="2" y="2" width="76" height="76" rx="16" fill="#1e1b4b" stroke="#f59e0b" strokeWidth="2.8" />
        <rect x="24" y="40" width="32" height="28" rx="7" fill="#312e81" stroke="#0f172a" strokeWidth="2.4" />
        <circle cx="40" cy="27" r="13" fill="#fde8d7" stroke="#0f172a" strokeWidth="2.4" />
        <rect x="28" y="22" width="24" height="5" rx="2" fill="#0f172a" />
        {/* Cannon barrel */}
        <rect x="10" y="42" width="28" height="12" rx="4" fill="#475569" stroke="#f59e0b" strokeWidth="2.2" />
        <circle cx="11" cy="48" r="5" fill="#fb923c" />
      </svg>
    );
  }

  if (enemy.archetype === 'sky_jellyfish') {
    return (
      <svg width={size} height={size} viewBox="0 0 80 80" aria-label={`${enemy.name} 圖示`}>
        <rect x="2" y="2" width="76" height="76" rx="16" fill="#082f49" stroke="#e879f9" strokeWidth="2.8" />
        <path d="M16 42 Q16 14 40 14 Q64 14 64 42 Z" fill="#0284c7" stroke="#e879f9" strokeWidth="2.4" />
        <circle cx="33" cy="30" r="3" fill="#fef08a" />
        <circle cx="47" cy="30" r="3" fill="#fef08a" />
        <path d="M24 42 Q20 56 26 66 M35 42 Q33 58 37 68 M46 42 Q48 58 44 68 M56 42 Q60 56 54 66" fill="none" stroke="#e879f9" strokeWidth="3" strokeLinecap="round" />
      </svg>
    );
  }

  if (enemy.archetype === 'boss_british_guy') {
    return (
      <svg width={size} height={size} viewBox="0 0 80 80" aria-label={`${enemy.name} 圖示`}>
        <rect x="2" y="2" width="76" height="76" rx="16" fill="#1e1b4b" stroke="#facc15" strokeWidth="3" />
        {/* Tall top hat */}
        <rect x="27" y="8" width="26" height="18" rx="3" fill="#0f172a" stroke="#facc15" strokeWidth="2" />
        <rect x="19" y="24" width="42" height="5" rx="2" fill="#0f172a" stroke="#facc15" strokeWidth="1.8" />
        <rect x="27" y="20" width="26" height="4" fill="#dc2626" />
        {/* Suit & face */}
        <rect x="20" y="50" width="40" height="22" rx="6" fill="#1e3a8a" stroke="#0f172a" strokeWidth="2.4" />
        <circle cx="40" cy="40" r="14" fill="#fde8d7" stroke="#0f172a" strokeWidth="2.4" />
        {/* Monocle */}
        <circle cx="34" cy="39" r="5" fill="#bae6fd" fillOpacity="0.45" stroke="#facc15" strokeWidth="2" />
        <circle cx="46" cy="39" r="2.6" fill="#dc2626" />
        <path d="M32 47 Q40 44 48 47" fill="none" stroke="#451a03" strokeWidth="2.4" strokeLinecap="round" />
      </svg>
    );
  }

  if (enemy.archetype === 'freemason_butterfly') {
    return (
      <svg width={size} height={size} viewBox="0 0 80 80" aria-label={`${enemy.name} 圖示`}>
        <rect x="2" y="2" width="76" height="76" rx="16" fill="#4c0519" stroke="#fde047" strokeWidth="2.8" />
        <path d="M40 38 C18 10 6 24 14 42 C18 50 30 48 40 42 C50 48 62 50 66 42 C74 24 62 10 40 38 Z" fill="#f43f5e" stroke="#0f172a" strokeWidth="2.2" />
        <path d="M38 44 C20 50 18 68 34 62 C38 60 39 50 40 44 C41 50 42 60 46 62 C62 68 60 50 42 44 Z" fill="#fb7185" stroke="#0f172a" strokeWidth="2" />
        <ellipse cx="40" cy="43" rx="5" ry="16" fill="#0f172a" stroke="#fde047" strokeWidth="1.5" />
        <circle cx="24" cy="31" r="4" fill="#fde047" />
        <circle cx="56" cy="31" r="4" fill="#fde047" />
      </svg>
    );
  }

  if (enemy.archetype === 'communist_trio') {
    return (
      <svg width={size} height={size} viewBox="0 0 80 80" aria-label={`${enemy.name} 圖示`}>
        <rect x="2" y="2" width="76" height="76" rx="16" fill="#450a0a" stroke="#facc15" strokeWidth="2.8" />
        {[22, 40, 58].map((cx, i) => (
          <g key={cx} transform={`translate(0, ${i === 1 ? -4 : 3})`}>
            <rect x={cx - 8} y="42" width="16" height="22" rx="4" fill="#b91c1c" stroke="#0f172a" strokeWidth="2" />
            <circle cx={cx} cy="32" r="9" fill="#fde68a" stroke="#0f172a" strokeWidth="2" />
            <path d={`M${cx - 9} 29 Q${cx} 18 ${cx + 9} 29 Z`} fill="#dc2626" stroke="#0f172a" strokeWidth="1.8" />
            <circle cx={cx} cy="25" r="2.2" fill="#facc15" />
          </g>
        ))}
      </svg>
    );
  }

  if (enemy.archetype === 'blue_slime') {
    return (
      <svg width={size} height={size} viewBox="0 0 80 80" aria-label={`${enemy.name} 圖示`}>
        <rect x="2" y="2" width="76" height="76" rx="16" fill="#082f49" stroke="#38bdf8" strokeWidth="2.8" />
        <path d="M14 58 Q18 22 44 22 Q68 24 66 58 Q40 66 14 58 Z" fill="#2563eb" stroke="#0f172a" strokeWidth="2.5" />
        <path d="M10 36 L22 36 M8 46 L20 46" stroke="#38bdf8" strokeWidth="3" strokeLinecap="round" />
        <polygon points="44,27 51,39 37,39" fill="#38bdf8" stroke="#0f172a" strokeWidth="1.5" />
        <circle cx="33" cy="47" r="3" fill="#0f172a" />
        <circle cx="51" cy="47" r="3" fill="#0f172a" />
      </svg>
    );
  }

  if (enemy.archetype === 'freemason_storm') {
    return (
      <svg width={size} height={size} viewBox="0 0 80 80" aria-label={`${enemy.name} 圖示`}>
        <rect x="2" y="2" width="76" height="76" rx="16" fill="#3b0764" stroke="#6ee7b7" strokeWidth="2.8" />
        <ellipse cx="40" cy="24" rx="26" ry="8" fill="#7c3aed" stroke="#6ee7b7" strokeWidth="2" />
        <ellipse cx="40" cy="37" rx="20" ry="7" fill="#6d28d9" stroke="#6ee7b7" strokeWidth="2" />
        <ellipse cx="40" cy="50" rx="13" ry="6" fill="#5b21b6" stroke="#6ee7b7" strokeWidth="2" />
        <polygon points="40,56 46,68 34,68" fill="#6ee7b7" stroke="#0f172a" strokeWidth="1.5" />
        <circle cx="34" cy="34" r="3" fill="#fde047" />
        <circle cx="46" cy="34" r="3" fill="#fde047" />
      </svg>
    );
  }

  if (enemy.archetype === 'boss_yuannan_dragon') {
    return (
      <svg width={size} height={size} viewBox="0 0 80 80" aria-label={`${enemy.name} 圖示`}>
        <rect x="2" y="2" width="76" height="76" rx="16" fill="#4a044e" stroke="#facc15" strokeWidth="3" />
        <path d="M16 40 L28 16 L38 30 L42 30 L52 16 L64 40 L54 62 L26 62 Z" fill="#be185d" stroke="#0f172a" strokeWidth="2.4" />
        <path d="M26 22 L16 8 L32 18 Z" fill="#facc15" stroke="#0f172a" strokeWidth="1.8" />
        <path d="M54 22 L64 8 L48 18 Z" fill="#facc15" stroke="#0f172a" strokeWidth="1.8" />
        <circle cx="33" cy="38" r="3.8" fill="#fde047" />
        <circle cx="47" cy="38" r="3.8" fill="#fde047" />
        <path d="M31 50 L36 55 L40 50 L44 55 L49 50" fill="none" stroke="#ffffff" strokeWidth="2.2" strokeLinecap="round" />
      </svg>
    );
  }

  if (enemy.archetype === 'freemason_giant') {
    return (
      <svg width={size} height={size} viewBox="0 0 80 80" aria-label={`${enemy.name} 圖示`}>
        <rect x="2" y="2" width="76" height="76" rx="16" fill="#1e1b4b" stroke="#facc15" strokeWidth="2.8" />
        <rect x="16" y="34" width="48" height="36" rx="10" fill="#4338ca" stroke="#0f172a" strokeWidth="2.5" />
        <circle cx="40" cy="23" r="13" fill="#6366f1" stroke="#0f172a" strokeWidth="2.4" />
        <polygon points="40,42 50,58 30,58" fill="#facc15" stroke="#0f172a" strokeWidth="1.6" />
        <circle cx="35" cy="22" r="2.6" fill="#fde047" />
        <circle cx="45" cy="22" r="2.6" fill="#fde047" />
      </svg>
    );
  }

  if (enemy.archetype === 'lizard_intern') {
    return (
      <svg width={size} height={size} viewBox="0 0 80 80" aria-label={`${enemy.name} 圖示`}>
        <rect x="2" y="2" width="76" height="76" rx="16" fill="#052e16" stroke="#4ade80" strokeWidth="2.8" />
        <rect x="22" y="42" width="36" height="28" rx="6" fill="#0f172a" stroke="#334155" strokeWidth="2" />
        <polygon points="35,42 45,42 40,56" fill="#ffffff" />
        <rect x="38.5" y="44" width="3" height="16" fill="#dc2626" />
        <circle cx="40" cy="26" r="14" fill="#16a34a" stroke="#0f172a" strokeWidth="2.4" />
        <circle cx="34" cy="24" r="2.8" fill="#fde047" />
        <circle cx="46" cy="24" r="2.8" fill="#fde047" />
        <ellipse cx="40" cy="70" rx="18" ry="4" fill="#84cc16" opacity="0.85" />
      </svg>
    );
  }

  if (enemy.archetype === 'signal_walker_5g') {
    return (
      <svg width={size} height={size} viewBox="0 0 80 80" aria-label={`${enemy.name} 圖示`}>
        <rect x="2" y="2" width="76" height="76" rx="16" fill="#082f49" stroke="#22d3ee" strokeWidth="2.8" />
        <polygon points="40,12 52,58 28,58" fill="#0284c7" stroke="#0f172a" strokeWidth="2.4" />
        <line x1="28" y1="58" x2="22" y2="72" stroke="#94a3b8" strokeWidth="4" strokeLinecap="round" />
        <line x1="52" y1="58" x2="58" y2="72" stroke="#94a3b8" strokeWidth="4" strokeLinecap="round" />
        <circle cx="40" cy="14" r="5" fill="#22d3ee" />
        <path d="M25 14 A15 15 0 0 1 55 14" fill="none" stroke="#67e8f9" strokeWidth="2.2" />
      </svg>
    );
  }

  if (enemy.archetype === 'freemason_scarecrow') {
    return (
      <svg width={size} height={size} viewBox="0 0 80 80" aria-label={`${enemy.name} 圖示`}>
        <rect x="2" y="2" width="76" height="76" rx="16" fill="#451a03" stroke="#fde047" strokeWidth="2.8" />
        <line x1="40" y1="22" x2="40" y2="72" stroke="#78350f" strokeWidth="5" />
        <line x1="16" y1="42" x2="64" y2="42" stroke="#78350f" strokeWidth="5" />
        <ellipse cx="40" cy="19" rx="22" ry="5" fill="#d97706" stroke="#0f172a" strokeWidth="2" />
        <circle cx="40" cy="30" r="11" fill="#fde68a" stroke="#0f172a" strokeWidth="2.2" />
        <polygon points="40,44 48,58 32,58" fill="#fde047" stroke="#0f172a" strokeWidth="1.6" />
      </svg>
    );
  }

  if (enemy.archetype === 'boss_attacking_british_guy') {
    return (
      <svg width={size} height={size} viewBox="0 0 80 80" aria-label={`${enemy.name} 圖示`}>
        <rect x="2" y="2" width="76" height="76" rx="16" fill="#450a0a" stroke="#fbbf24" strokeWidth="3" />
        <rect x="27" y="8" width="26" height="17" rx="3" fill="#0f172a" stroke="#fbbf24" strokeWidth="2" />
        <rect x="19" y="23" width="42" height="5" rx="2" fill="#0f172a" stroke="#fbbf24" strokeWidth="1.8" />
        <rect x="20" y="48" width="40" height="24" rx="6" fill="#991b1b" stroke="#fbbf24" strokeWidth="2.2" />
        <circle cx="40" cy="38" r="14" fill="#fde8d7" stroke="#0f172a" strokeWidth="2.4" />
        <circle cx="34" cy="37" r="5" fill="#bae6fd" fillOpacity="0.45" stroke="#fbbf24" strokeWidth="2" />
        <circle cx="46" cy="37" r="3" fill="#ef4444" />
        <path d="M31 46 L40 43 L49 46" fill="none" stroke="#451a03" strokeWidth="2.5" />
      </svg>
    );
  }

  if (enemy.archetype === 'freemason_turtle') {
    return (
      <svg width={size} height={size} viewBox="0 0 80 80" aria-label={`${enemy.name} 圖示`}>
        <rect x="2" y="2" width="76" height="76" rx="16" fill="#052e16" stroke="#4ade80" strokeWidth="2.8" />
        <ellipse cx="42" cy="48" rx="24" ry="16" fill="#15803d" stroke="#0f172a" strokeWidth="2.5" />
        <path d="M22 48 Q42 22 62 48 Z" fill="#166534" stroke="#0f172a" strokeWidth="2.4" />
        <polygon points="42,30 49,42 35,42" fill="#fde047" stroke="#0f172a" strokeWidth="1.4" />
        <circle cx="20" cy="44" r="9" fill="#4ade80" stroke="#0f172a" strokeWidth="2.2" />
        <circle cx="17" cy="42" r="2.2" fill="#0f172a" />
      </svg>
    );
  }

  if (enemy.archetype === 'freemason_filth') {
    return (
      <svg width={size} height={size} viewBox="0 0 80 80" aria-label={`${enemy.name} 圖示`}>
        <rect x="2" y="2" width="76" height="76" rx="16" fill="#3f2806" stroke="#84cc16" strokeWidth="2.8" />
        <ellipse cx="40" cy="56" rx="24" ry="10" fill="#713f12" stroke="#0f172a" strokeWidth="2.4" />
        <ellipse cx="40" cy="44" rx="17" ry="9" fill="#854d0e" stroke="#0f172a" strokeWidth="2.2" />
        <path d="M32 36 Q40 18 48 36 Z" fill="#a16207" stroke="#0f172a" strokeWidth="2.2" />
        <circle cx="34" cy="45" r="2.6" fill="#a3e635" />
        <circle cx="46" cy="45" r="2.6" fill="#a3e635" />
        <circle cx="22" cy="24" r="3" fill="#a3e635" opacity="0.85" />
        <circle cx="58" cy="26" r="4" fill="#84cc16" opacity="0.75" />
      </svg>
    );
  }

  if (enemy.archetype === 'cross_thomas') {
    return (
      <svg width={size} height={size} viewBox="0 0 80 80" aria-label={`${enemy.name} 圖示`}>
        <rect x="2" y="2" width="76" height="76" rx="16" fill="#2e1065" stroke="#e9d5ff" strokeWidth="2.8" />
        {/* Giant Purple Cross */}
        <rect x="16" y="14" width="9" height="52" rx="2" fill="#c084fc" stroke="#0f172a" strokeWidth="2" />
        <rect x="7" y="24" width="27" height="9" rx="2" fill="#c084fc" stroke="#0f172a" strokeWidth="2" />
        {/* Purple Thomas Body & Face */}
        <rect x="34" y="42" width="32" height="26" rx="8" fill="#6b21a8" stroke="#0f172a" strokeWidth="2.4" />
        <circle cx="50" cy="30" r="14" fill="#a855f7" stroke="#0f172a" strokeWidth="2.4" />
        <circle cx="44" cy="29" r="2.8" fill="#fef08a" />
        <circle cx="55" cy="29" r="2.8" fill="#fef08a" />
        <path d="M43 37 L47 40 L53 40 L57 37" fill="none" stroke="#0f172a" strokeWidth="2" />
      </svg>
    );
  }

  if (enemy.archetype === 'boss_angel_eye') {
    return (
      <svg width={size} height={size} viewBox="0 0 80 80" aria-label={`${enemy.name} 圖示`}>
        <rect x="2" y="2" width="76" height="76" rx="16" fill="#1e1b4b" stroke="#f472b6" strokeWidth="3" />
        <ellipse cx="40" cy="14" rx="18" ry="5" fill="none" stroke="#fde047" strokeWidth="3" />
        <path d="M10 38 Q18 18 32 34 L22 50 Z" fill="#e2e8f0" stroke="#0f172a" strokeWidth="2" />
        <path d="M70 38 Q62 18 48 34 L58 50 Z" fill="#e2e8f0" stroke="#0f172a" strokeWidth="2" />
        <polygon points="40,18 62,62 18,62" fill="#4f46e5" stroke="#f472b6" strokeWidth="2.4" />
        <ellipse cx="40" cy="45" rx="13" ry="8.5" fill="#fef9c3" stroke="#0f172a" strokeWidth="2" />
        <circle cx="40" cy="45" r="5" fill="#ec4899" stroke="#0f172a" strokeWidth="1.6" />
        <circle cx="40" cy="45" r="2.2" fill="#0f172a" />
      </svg>
    );
  }

  if (enemy.archetype === 'yeti') {
    return (
      <svg width={size} height={size} viewBox="0 0 80 80" aria-label={`${enemy.name} 圖示`}>
        <rect x="2" y="2" width="76" height="76" rx="16" fill="#0c4a6e" stroke="#38bdf8" strokeWidth="3" />
        <ellipse cx="40" cy="54" rx="22" ry="18" fill="#e2e8f0" stroke="#0f172a" strokeWidth="2.4" />
        <path d="M22 24 Q14 12 20 8 Q26 14 30 22 Z" fill="#38bdf8" stroke="#0f172a" strokeWidth="2" />
        <path d="M58 24 Q66 12 60 8 Q54 14 50 22 Z" fill="#38bdf8" stroke="#0f172a" strokeWidth="2" />
        <circle cx="40" cy="30" r="16" fill="#f8fafc" stroke="#0f172a" strokeWidth="2.4" />
        <rect x="28" y="23" width="24" height="14" rx="6" fill="#334155" stroke="#0f172a" strokeWidth="2" />
        <circle cx="35" cy="30" r="2.8" fill="#22d3ee" />
        <circle cx="45" cy="30" r="2.8" fill="#22d3ee" />
      </svg>
    );
  }

  if (enemy.archetype === 'freemason_villager') {
    return (
      <svg width={size} height={size} viewBox="0 0 80 80" aria-label={`${enemy.name} 圖示`}>
        <rect x="2" y="2" width="76" height="76" rx="16" fill="#1e293b" stroke="#38bdf8" strokeWidth="2.8" />
        <rect x="25" y="40" width="30" height="28" rx="6" fill="#475569" stroke="#0f172a" strokeWidth="2.4" />
        <circle cx="40" cy="27" r="13" fill="#fde8d7" stroke="#0f172a" strokeWidth="2.4" />
        <path d="M14 20 Q28 8 34 26" fill="none" stroke="#e2e8f0" strokeWidth="5" strokeLinecap="round" />
        <line x1="20" y1="22" x2="20" y2="68" stroke="#78350f" strokeWidth="4" strokeLinecap="round" />
      </svg>
    );
  }

  if (enemy.archetype === 'freemason_pigman') {
    return (
      <svg width={size} height={size} viewBox="0 0 80 80" aria-label={`${enemy.name} 圖示`}>
        <rect x="2" y="2" width="76" height="76" rx="16" fill="#500724" stroke="#fda4af" strokeWidth="2.8" />
        <ellipse cx="40" cy="46" rx="24" ry="22" fill="#be185d" stroke="#0f172a" strokeWidth="2.5" />
        <ellipse cx="40" cy="44" rx="11" ry="8" fill="#fda4af" stroke="#0f172a" strokeWidth="2" />
        <circle cx="36" cy="44" r="2" fill="#0f172a" />
        <circle cx="44" cy="44" r="2" fill="#0f172a" />
        <path d="M22 26 L16 14 L29 20 Z M58 26 L64 14 L51 20 Z" fill="#f472b6" stroke="#0f172a" strokeWidth="2" />
      </svg>
    );
  }

  if (enemy.archetype === 'nanliang_lew') {
    return (
      <svg width={size} height={size} viewBox="0 0 80 80" aria-label={`${enemy.name} 圖示`}>
        <rect x="2" y="2" width="76" height="76" rx="16" fill="#422006" stroke="#fef08a" strokeWidth="2.8" />
        <rect x="22" y="38" width="36" height="30" rx="8" fill="#ca8a04" stroke="#0f172a" strokeWidth="2.4" />
        <circle cx="40" cy="25" r="13" fill="#fde8d7" stroke="#0f172a" strokeWidth="2.4" />
        <circle cx="18" cy="22" r="6" fill="#facc15" stroke="#0f172a" strokeWidth="1.6" />
        <circle cx="62" cy="26" r="6" fill="#facc15" stroke="#0f172a" strokeWidth="1.6" />
        <circle cx="15" cy="48" r="5" fill="#fde047" stroke="#0f172a" strokeWidth="1.6" />
      </svg>
    );
  }

  if (enemy.archetype === 'monkey') {
    return (
      <svg width={size} height={size} viewBox="0 0 80 80" aria-label={`${enemy.name} 圖示`}>
        <rect x="2" y="2" width="76" height="76" rx="16" fill="#451a03" stroke="#ef4444" strokeWidth="2.8" />
        <circle cx="22" cy="34" r="7" fill="#b45309" stroke="#0f172a" strokeWidth="2" />
        <circle cx="58" cy="34" r="7" fill="#b45309" stroke="#0f172a" strokeWidth="2" />
        <circle cx="40" cy="38" r="18" fill="#92400e" stroke="#0f172a" strokeWidth="2.4" />
        <ellipse cx="40" cy="42" rx="12" ry="10" fill="#fde68a" />
        <circle cx="34" cy="34" r="3" fill="#ef4444" />
        <circle cx="46" cy="34" r="3" fill="#ef4444" />
      </svg>
    );
  }

  if (enemy.archetype === 'boss_blood_moon') {
    return (
      <svg width={size} height={size} viewBox="0 0 80 80" aria-label={`${enemy.name} 圖示`}>
        <rect x="2" y="2" width="76" height="76" rx="16" fill="#450a0a" stroke="#f87171" strokeWidth="3" />
        <circle cx="40" cy="40" r="24" fill="#dc2626" stroke="#0f172a" strokeWidth="2.6" />
        <circle cx="47" cy="34" r="17" fill="#7f1d1d" />
        <ellipse cx="36" cy="42" rx="11" ry="6" fill="#fef08a" stroke="#0f172a" strokeWidth="2" />
        <circle cx="36" cy="42" r="3.5" fill="#dc2626" />
      </svg>
    );
  }

  if (enemy.archetype === 'freemason_snake') {
    return (
      <svg width={size} height={size} viewBox="0 0 80 80" aria-label={`${enemy.name} 圖示`}>
        <rect x="2" y="2" width="76" height="76" rx="16" fill="#052e16" stroke="#a3e635" strokeWidth="2.8" />
        <path d="M58 62 Q40 66 36 50 Q32 36 46 32 Q54 28 32 22" fill="none" stroke="#16a34a" strokeWidth="11" strokeLinecap="round" />
        <circle cx="28" cy="24" r="11" fill="#15803d" stroke="#0f172a" strokeWidth="2.2" />
        <circle cx="25" cy="22" r="2.6" fill="#a3e635" />
        <path d="M17 27 L10 30 M17 27 L11 24" stroke="#ef4444" strokeWidth="2" strokeLinecap="round" />
      </svg>
    );
  }

  if (enemy.archetype === 'freemason_otter') {
    return (
      <svg width={size} height={size} viewBox="0 0 80 80" aria-label={`${enemy.name} 圖示`}>
        <rect x="2" y="2" width="76" height="76" rx="16" fill="#0c4a6e" stroke="#bae6fd" strokeWidth="2.8" />
        <ellipse cx="40" cy="48" rx="23" ry="20" fill="#0369a1" stroke="#0f172a" strokeWidth="2.5" />
        <circle cx="40" cy="28" r="14" fill="#38bdf8" stroke="#0f172a" strokeWidth="2.4" />
        <ellipse cx="40" cy="32" rx="7" ry="5" fill="#e0f2fe" />
        <circle cx="35" cy="26" r="2.5" fill="#0f172a" />
        <circle cx="45" cy="26" r="2.5" fill="#0f172a" />
      </svg>
    );
  }

  if (enemy.archetype === 'volcanic_ash') {
    return (
      <svg width={size} height={size} viewBox="0 0 80 80" aria-label={`${enemy.name} 圖示`}>
        <rect x="2" y="2" width="76" height="76" rx="16" fill="#292524" stroke="#fb923c" strokeWidth="2.8" />
        <circle cx="32" cy="44" r="16" fill="#57534e" stroke="#0f172a" strokeWidth="2.2" />
        <circle cx="48" cy="42" r="16" fill="#44403c" stroke="#0f172a" strokeWidth="2.2" />
        <circle cx="40" cy="32" r="15" fill="#78716c" stroke="#0f172a" strokeWidth="2.2" />
        <circle cx="34" cy="36" r="3" fill="#fb923c" />
        <circle cx="46" cy="36" r="3" fill="#fb923c" />
      </svg>
    );
  }

  if (enemy.archetype === 'freemason_bell') {
    return (
      <svg width={size} height={size} viewBox="0 0 80 80" aria-label={`${enemy.name} 圖示`}>
        <rect x="2" y="2" width="76" height="76" rx="16" fill="#451a03" stroke="#fbbf24" strokeWidth="2.8" />
        <path d="M26 52 Q26 20 40 16 Q54 20 54 52 L62 60 L18 60 Z" fill="#b45309" stroke="#fbbf24" strokeWidth="2.4" />
        <circle cx="40" cy="64" r="5" fill="#fbbf24" stroke="#0f172a" strokeWidth="2" />
        <polygon points="40,28 47,42 33,42" fill="#fde047" />
      </svg>
    );
  }

  if (enemy.archetype === 'boss_dark_leina') {
    return (
      <svg width={size} height={size} viewBox="0 0 80 80" aria-label={`${enemy.name} 圖示`}>
        <rect x="2" y="2" width="76" height="76" rx="16" fill="#3b0764" stroke="#e879f9" strokeWidth="3" />
        <path d="M20 70 L28 42 L52 42 L60 70 Z" fill="#581c87" stroke="#e879f9" strokeWidth="2.2" />
        <circle cx="40" cy="30" r="15" fill="#e9d5ff" stroke="#0f172a" strokeWidth="2.4" />
        <path d="M26 22 L16 8 L34 18 Z M54 22 L64 8 L46 18 Z" fill="#a855f7" stroke="#0f172a" strokeWidth="2" />
        <circle cx="34" cy="30" r="3" fill="#dc2626" />
        <circle cx="46" cy="30" r="3" fill="#dc2626" />
      </svg>
    );
  }

  if (enemy.archetype === 'freemason_eraser') {
    return (
      <svg width={size} height={size} viewBox="0 0 80 80" aria-label={`${enemy.name} 圖示`}>
        <rect x="2" y="2" width="76" height="76" rx="16" fill="#1e293b" stroke="#f43f5e" strokeWidth="2.8" />
        <rect x="18" y="22" width="44" height="24" rx="4" fill="#f8fafc" stroke="#0f172a" strokeWidth="2.4" />
        <rect x="18" y="46" width="44" height="16" rx="4" fill="#f43f5e" stroke="#0f172a" strokeWidth="2.4" />
        <circle cx="33" cy="34" r="2.6" fill="#0f172a" />
        <circle cx="47" cy="34" r="2.6" fill="#0f172a" />
      </svg>
    );
  }

  if (enemy.archetype === 'frank_watermelon') {
    return (
      <svg width={size} height={size} viewBox="0 0 80 80" aria-label={`${enemy.name} 圖示`}>
        <rect x="2" y="2" width="76" height="76" rx="16" fill="#052e16" stroke="#ef4444" strokeWidth="2.8" />
        <circle cx="40" cy="42" r="24" fill="#16a34a" stroke="#0f172a" strokeWidth="2.5" />
        <path d="M26 22 Q32 42 26 62 M40 18 Q44 42 40 66 M54 22 Q50 42 54 62" fill="none" stroke="#052e16" strokeWidth="3.5" />
        <circle cx="33" cy="38" r="3" fill="#fef08a" />
        <circle cx="47" cy="38" r="3" fill="#fef08a" />
        <path d="M32 50 Q40 56 48 50" fill="none" stroke="#ef4444" strokeWidth="3" strokeLinecap="round" />
      </svg>
    );
  }

  if (enemy.archetype === 'boss_forest_deer') {
    return (
      <svg width={size} height={size} viewBox="0 0 80 80" aria-label={`${enemy.name} 圖示`}>
        <rect x="2" y="2" width="76" height="76" rx="16" fill="#064e3b" stroke="#facc15" strokeWidth="3" />
        <path d="M28 24 L18 8 M22 14 L26 8 M52 24 L62 8 M58 14 L54 8" stroke="#facc15" strokeWidth="3.5" strokeLinecap="round" />
        <circle cx="40" cy="38" r="15" fill="#15803d" stroke="#0f172a" strokeWidth="2.4" />
        <circle cx="34" cy="36" r="3" fill="#fde047" />
        <circle cx="46" cy="36" r="3" fill="#fde047" />
        <path d="M24 68 L30 48 L50 48 L56 68 Z" fill="#166534" stroke="#0f172a" strokeWidth="2.2" />
      </svg>
    );
  }

  if (enemy.archetype === 'boss_freemason_god') {
    return (
      <svg width={size} height={size} viewBox="0 0 80 80" aria-label={`${enemy.name} 圖示`}>
        <rect x="2" y="2" width="76" height="76" rx="16" fill="#450a0a" stroke="#fde047" strokeWidth="3" />
        <circle cx="40" cy="40" r="28" fill="none" stroke="#fde047" strokeWidth="2.5" strokeDasharray="5 3" />
        <polygon points="40,12 66,62 14,62" fill="#f59e0b" stroke="#0f172a" strokeWidth="2.5" />
        <ellipse cx="40" cy="43" rx="13" ry="8" fill="#ffffff" stroke="#0f172a" strokeWidth="2" />
        <circle cx="40" cy="43" r="4.5" fill="#dc2626" />
      </svg>
    );
  }

  if (enemy.archetype === 'boss_black_hole') {
    return (
      <svg width={size} height={size} viewBox="0 0 80 80" aria-label={`${enemy.name} 圖示`}>
        <rect x="2" y="2" width="76" height="76" rx="16" fill="#09090b" stroke="#a855f7" strokeWidth="3" />
        <ellipse cx="40" cy="40" rx="30" ry="12" transform="rotate(-22 40 40)" fill="none" stroke="#c084fc" strokeWidth="4" />
        <circle cx="40" cy="40" r="16" fill="#000000" stroke="#e879f9" strokeWidth="2.5" />
        <circle cx="35" cy="38" r="2.2" fill="#f43f5e" />
        <circle cx="45" cy="38" r="2.2" fill="#f43f5e" />
      </svg>
    );
  }

  // chimney_god
  return (
    <svg width={size} height={size} viewBox="0 0 80 80" aria-label={`${enemy.name} 圖示`}>
      <rect x="2" y="2" width="76" height="76" rx="16" fill="#3b0764" stroke="#a3e635" strokeWidth="2.8" />
      <circle cx="34" cy="18" r="7" fill="#a3e635" opacity="0.85" />
      <circle cx="46" cy="14" r="6" fill="#84cc16" opacity="0.75" />
      <rect x="26" y="24" width="28" height="42" rx="4" fill="#581c87" stroke="#0f172a" strokeWidth="2.5" />
      <circle cx="34" cy="40" r="3" fill="#a3e635" />
      <circle cx="46" cy="40" r="3" fill="#a3e635" />
      <polygon points="40,46 47,58 33,58" fill="#a3e635" stroke="#0f172a" strokeWidth="1.5" />
    </svg>
  );
};

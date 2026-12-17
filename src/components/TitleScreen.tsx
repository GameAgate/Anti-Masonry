import React, { useEffect } from 'react';
import { SaveSlotSummary } from '../types/game';
import { Play, Compass, FolderOpen } from 'lucide-react';

interface TitleScreenProps {
  recentSave: SaveSlotSummary | null;
  onStartNew: () => void;
  onContinue: () => void;
  onOpenSaveList: () => void;
}

export const TitleScreen: React.FC<TitleScreenProps> = ({
  recentSave,
  onStartNew,
  onContinue,
  onOpenSaveList,
}) => {
  useEffect(() => {
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        if (recentSave) {
          onContinue();
        } else {
          onStartNew();
        }
      }
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [recentSave, onContinue, onStartNew]);

  return (
    <main className="relative min-h-screen w-full overflow-hidden bg-slate-950 flex flex-col justify-between select-none">
      {/* Illustrated Key-Art Backdrop */}
      <img
        src="./src/assets/images/title_key_art_1797429922369.jpg"
        alt="斯和大陸與格魯卡大陸奇幻王國遠景"
        referrerPolicy="no-referrer"
        className="absolute inset-0 h-full w-full object-cover object-center"
      />
      <div className="absolute inset-0 bg-gradient-to-b from-slate-950/70 via-slate-950/25 to-slate-950/85" />

      {/* Top Left Bespoke SVG Title Lockup */}
      <div className="relative z-10 mx-auto w-full max-w-6xl px-6 pt-10 md:pt-14 flex flex-col items-center text-center">
        <div className="animate-float-slow mb-4">
          <svg
            width="520"
            height="130"
            viewBox="0 0 520 130"
            className="max-w-full h-auto drop-shadow-[0_10px_24px_rgba(15,23,42,0.85)]"
            aria-label="斯和物語：王國遠征"
          >
            <defs>
              <linearGradient id="crestGold" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="#fef08a" />
                <stop offset="55%" stopColor="#f59e0b" />
                <stop offset="100%" stopColor="#b45309" />
              </linearGradient>
            </defs>
            {/* Crest Shield Behind */}
            <path
              d="M260 6 L282 18 L276 44 L260 54 L244 44 L238 18 Z"
              fill="url(#crestGold)"
              stroke="#1e293b"
              strokeWidth="3"
            />
            <path d="M251 24 L260 15 L269 24 L260 36 Z" fill="#dc2626" stroke="#1e293b" strokeWidth="2" />
            {/* Main Title */}
            <text
              x="260"
              y="92"
              textAnchor="middle"
              fill="#ffffff"
              stroke="#0f172a"
              strokeWidth="8"
              paintOrder="stroke fill"
              fontSize="46"
              fontWeight="900"
              fontFamily="Noto Sans TC, Fredoka, sans-serif"
              letterSpacing="4"
            >
              斯和物語
            </text>
            {/* Subtitle Ribbon */}
            <rect x="145" y="102" width="230" height="24" rx="12" fill="#0f172a" fillOpacity="0.88" stroke="#f59e0b" strokeWidth="2" />
            <text
              x="260"
              y="119"
              textAnchor="middle"
              fill="#fde68a"
              fontSize="14"
              fontWeight="700"
              fontFamily="Noto Sans TC, sans-serif"
              letterSpacing="5"
            >
              王國遠征・2D 策略塔防
            </text>
          </svg>
        </div>
      </div>

      {/* Bottom Action Area */}
      <div className="relative z-10 mx-auto w-full max-w-2xl px-6 pb-10 flex flex-col items-center gap-4">
        <div className="flex flex-wrap items-center justify-center gap-4">
          {recentSave ? (
            <>
              <button
                type="button"
                data-start="true"
                onClick={onContinue}
                className="flex items-center gap-3 px-8 py-4 rounded-xl bg-amber-500 hover:bg-amber-400 active:scale-[0.98] text-slate-950 font-black text-lg shadow-[0_6px_0_#92400e,0_12px_24px_rgba(0,0,0,0.5)] transition-all cursor-pointer whitespace-nowrap"
              >
                <Play className="w-6 h-6 fill-current" />
                繼續冒險（{recentSave.commanderName}）
              </button>
              <button
                type="button"
                onClick={onStartNew}
                className="flex items-center gap-2 px-6 py-4 rounded-xl bg-slate-900/90 hover:bg-slate-800 border-2 border-amber-400/60 text-amber-100 font-bold text-base shadow-lg transition-all cursor-pointer whitespace-nowrap"
              >
                <Compass className="w-5 h-5 text-amber-400" />
                開啟新遠征
              </button>
              <button
                type="button"
                onClick={onOpenSaveList}
                className="flex items-center gap-2 px-5 py-4 rounded-xl bg-slate-900/85 hover:bg-slate-800 border border-slate-600 text-slate-200 font-bold text-base shadow-lg transition-all cursor-pointer whitespace-nowrap"
              >
                <FolderOpen className="w-5 h-5" />
                讀取存檔
              </button>
            </>
          ) : (
            <button
              type="button"
              data-start="true"
              onClick={onStartNew}
              className="flex items-center gap-3 px-10 py-4 rounded-xl bg-amber-500 hover:bg-amber-400 active:scale-[0.98] text-slate-950 font-black text-xl shadow-[0_6px_0_#92400e,0_14px_28px_rgba(0,0,0,0.55)] transition-all cursor-pointer whitespace-nowrap"
            >
              <Play className="w-6 h-6 fill-current" />
              開始王國遠征
            </button>
          )}
        </div>

        <p className="text-xs md:text-sm text-slate-200/90 tracking-wide">
          按 Enter 或點擊開始 · 正義軍團反攻共濟會 · 七大戰役 44 地區一戰突破制
        </p>
      </div>
    </main>
  );
};

import React from 'react';
import { ChapterMode, SaveData } from '../types/game';
import { CHAPTER_META, CONTINENTS, REGIONS, SPECIAL_STAGES, STAGES } from '../data/world';
import { HERO_MAP } from '../data/heroes';
import {
  getDailyVaultRemaining,
  getTeamCombatPower,
  isChapter3Unlocked,
  isGoldenFramesUnlocked,
  isSpecialStagesUnlocked,
} from '../game/formulas';
import { HeroAvatar } from './HeroAvatar';
import { ArrowLeft, ArrowRight, CheckCircle2, Crown, Lock, Sparkles, Swords, Vault } from 'lucide-react';

interface ChapterSelectScreenProps {
  save: SaveData;
  onSelectChapter: (chapter: ChapterMode) => void;
  onBackToTitle: () => void;
}

export const ChapterSelectScreen: React.FC<ChapterSelectScreenProps> = ({
  save,
  onSelectChapter,
  onBackToTitle,
}) => {
  const leader = HERO_MAP[save.leaderId];
  const teamPower = getTeamCombatPower(save);
  const hasGoldenFrames = isGoldenFramesUnlocked(save);

  const ch1Stages = STAGES.filter((s) => CONTINENTS[s.continent as keyof typeof CONTINENTS]?.chapter === 1);
  const ch2Stages = STAGES.filter((s) => CONTINENTS[s.continent as keyof typeof CONTINENTS]?.chapter === 2);
  const ch3Stages = STAGES.filter((s) => CONTINENTS[s.continent as keyof typeof CONTINENTS]?.chapter === 3);
  const ch1Cleared = ch1Stages.filter((s) => Boolean(save.clearedStages[s.id])).length;
  const ch2Cleared = ch2Stages.filter((s) => Boolean(save.clearedStages[s.id])).length;
  const ch3Cleared = ch3Stages.filter((s) => Boolean(save.clearedStages[s.id])).length;

  const ch2Unlocked = save.yuannanUnlocked || save.settings.debugMode;
  const ch3Unlocked = isChapter3Unlocked(save);
  const specialUnlocked = isSpecialStagesUnlocked(save);
  const vaultRemaining = getDailyVaultRemaining(save);

  const specialStagesCleared = SPECIAL_STAGES.filter((s) => Boolean(save.clearedStages[s.id])).length;

  return (
    <div className="h-[100dvh] w-full overflow-hidden bg-slate-950 text-slate-100 flex flex-col">
      <header className="shrink-0 border-b border-slate-800 bg-slate-900/95 px-4 sm:px-6 py-3 flex flex-wrap items-center justify-between gap-3">
        <button
          type="button"
          onClick={onBackToTitle}
          className="flex items-center gap-2 px-3.5 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 border border-slate-700 text-slate-200 text-xs sm:text-sm font-bold cursor-pointer whitespace-nowrap"
        >
          <ArrowLeft className="w-4 h-4" />
          返回主畫面
        </button>

        <div className="flex items-center gap-3">
          <HeroAvatar heroId={save.leaderId} size={40} goldenFrame={hasGoldenFrames} className="shrink-0" />
          <div>
            <div className="text-sm font-black text-white flex flex-wrap items-center gap-2">
              <span>{save.commanderName}</span>
              {save.activeTitle && (
                <span className="px-2 py-0.5 rounded-md bg-amber-500/20 border border-amber-400/70 text-amber-300 text-[10px] font-black inline-flex items-center gap-1">
                  <Crown className="w-3 h-3" />
                  {save.activeTitle}
                </span>
              )}
              <span className="text-xs font-mono-num text-amber-300">Lv.{save.playerLevel}</span>
            </div>
            <div className="text-[11px] text-slate-400">
              領隊 {leader?.name} · 戰力 {teamPower} · 已解放 {save.liberatedRegions.length}/{REGIONS.length} 地區
            </div>
          </div>
        </div>
      </header>

      <main className="min-h-0 flex-1 overflow-y-auto overscroll-contain">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 py-6 sm:py-8 space-y-6">
          <div className="text-center space-y-1.5">
            <div className="text-xs font-black text-amber-300 tracking-wider uppercase">
              CAMPAIGN &amp; TRIAL SELECT
            </div>
            <h1 className="text-2xl sm:text-3xl font-black text-white">選擇出征章節</h1>
            <p className="text-xs sm:text-sm text-slate-300">
              請選擇要進入的戰役章節。進入後將專注於該章節戰線；若須切換其他章節，可隨時點擊頂部「回主畫面」按鈕。
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-5 items-stretch">
            {/* Chapter 1 Card */}
            <div className="rounded-3xl overflow-hidden border-2 border-amber-400/80 bg-slate-900/95 flex flex-col justify-between shadow-xl">
              <div>
                <div className="relative h-44 bg-slate-950 overflow-hidden">
                  <img
                    src={CONTINENTS.shihe.mapImage}
                    alt={CHAPTER_META.chapter1.fullTitle}
                    referrerPolicy="no-referrer"
                    className="w-full h-full object-cover"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-slate-900 via-slate-900/35 to-transparent" />
                  <div className="absolute top-3 left-3">
                    <span className="px-2.5 py-1 rounded-lg bg-sky-950/90 border border-sky-400/60 text-sky-200 text-[11px] font-black">
                      已開放出征
                    </span>
                  </div>
                  <div className="absolute bottom-3 left-4 right-4">
                    <div className="text-[11px] font-bold text-amber-300">CHAPTER 1</div>
                    <h2 className="text-xl sm:text-2xl font-black text-white">{CHAPTER_META.chapter1.fullTitle}</h2>
                  </div>
                </div>

                <div className="p-5 space-y-3">
                  <p className="text-xs text-slate-300 leading-relaxed">
                    {CHAPTER_META.chapter1.subtitle}。從斯和市舉旗出發，收復斯和、費雪、格魯卡、維爾多與南平五大戰役，並決戰大屯火山「英國佬」。
                  </p>
                  <div className="rounded-xl bg-slate-800/80 border border-slate-700 p-3 flex items-center justify-between text-xs">
                    <span className="text-slate-300">章節通關進度</span>
                    <span className="font-mono-num font-black text-emerald-300">
                      {ch1Cleared} / {ch1Stages.length} 關
                    </span>
                  </div>
                </div>
              </div>

              <div className="px-5 pb-5">
                <button
                  type="button"
                  data-testid="select-chapter-1"
                  onClick={() => onSelectChapter('chapter1')}
                  className="w-full py-3.5 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 font-black text-sm shadow-[0_4px_0_#92400e] cursor-pointer flex items-center justify-center gap-2"
                >
                  <Swords className="w-4 h-4" />
                  進入第一章：斯和起源
                  <ArrowRight className="w-4 h-4" />
                </button>
              </div>
            </div>

            {/* Chapter 2 Card */}
            <div
              className={`rounded-3xl overflow-hidden border-2 flex flex-col justify-between shadow-xl ${
                ch2Unlocked
                  ? 'border-purple-400/80 bg-slate-900/95'
                  : 'border-slate-700/80 bg-slate-900/65 opacity-85'
              }`}
            >
              <div>
                <div className="relative h-44 bg-slate-950 overflow-hidden">
                  <img
                    src={CONTINENTS.yuannan.mapImage}
                    alt={CHAPTER_META.chapter2.fullTitle}
                    referrerPolicy="no-referrer"
                    className={`w-full h-full object-cover ${!ch2Unlocked ? 'grayscale brightness-50' : ''}`}
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-slate-900 via-slate-900/35 to-transparent" />
                  <div className="absolute top-3 left-3">
                    {ch2Unlocked ? (
                      <span className="px-2.5 py-1 rounded-lg bg-purple-950/90 border border-purple-400/60 text-purple-200 text-[11px] font-black inline-flex items-center gap-1">
                        <CheckCircle2 className="w-3.5 h-3.5" />
                        已解鎖出征
                      </span>
                    ) : (
                      <span className="px-2.5 py-1 rounded-lg bg-rose-950/90 border border-rose-500/60 text-rose-200 text-[11px] font-black inline-flex items-center gap-1">
                        <Lock className="w-3.5 h-3.5" />
                        須先通關第一章
                      </span>
                    )}
                  </div>
                  <div className="absolute bottom-3 left-4 right-4">
                    <div className="text-[11px] font-bold text-purple-300">CHAPTER 2</div>
                    <h2 className="text-xl sm:text-2xl font-black text-white">{CHAPTER_META.chapter2.fullTitle}</h2>
                  </div>
                </div>

                <div className="p-5 space-y-3">
                  <p className="text-xs text-slate-300 leading-relaxed">
                    {CHAPTER_META.chapter2.subtitle}。橫跨原南、久互與玉田三大陸，挑戰「原南之龍」、「進擊的英國佬」與「天使之眼」！
                  </p>
                  <div className="rounded-xl bg-slate-800/80 border border-slate-700 p-3 flex items-center justify-between text-xs">
                    <span className="text-slate-300">章節通關進度</span>
                    <span className="font-mono-num font-black text-purple-300">
                      {ch2Cleared} / {ch2Stages.length} 關
                    </span>
                  </div>
                  {!ch2Unlocked && (
                    <div className="text-[11px] text-rose-300 font-bold">
                      解鎖條件：完成第一章並於南平大陸「大屯火山」擊敗「英國佬」
                    </div>
                  )}
                </div>
              </div>

              <div className="px-5 pb-5">
                <button
                  type="button"
                  data-testid="select-chapter-2"
                  disabled={!ch2Unlocked}
                  onClick={() => onSelectChapter('chapter2')}
                  className="w-full py-3.5 rounded-xl bg-purple-600 hover:bg-purple-500 disabled:bg-slate-800 disabled:text-slate-500 text-white font-black text-sm cursor-pointer disabled:cursor-not-allowed flex items-center justify-center gap-2"
                >
                  {ch2Unlocked ? (
                    <>
                      <Swords className="w-4 h-4" />
                      進入第二章：原南之役
                      <ArrowRight className="w-4 h-4" />
                    </>
                  ) : (
                    <>
                      <Lock className="w-4 h-4" />
                      第二章尚未解鎖
                    </>
                  )}
                </button>
              </div>
            </div>

            {/* Chapter 3 Card */}
            <div
              className={`rounded-3xl overflow-hidden border-2 flex flex-col justify-between shadow-xl ${
                ch3Unlocked
                  ? 'border-rose-400/85 bg-slate-900/95'
                  : 'border-slate-700/80 bg-slate-900/65 opacity-85'
              }`}
            >
              <div>
                <div className="relative h-44 bg-slate-950 overflow-hidden">
                  <img
                    src={CONTINENTS.suiyue.mapImage}
                    alt={CHAPTER_META.chapter3.fullTitle}
                    referrerPolicy="no-referrer"
                    className={`w-full h-full object-cover ${!ch3Unlocked ? 'grayscale brightness-50' : ''}`}
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-slate-900 via-slate-900/35 to-transparent" />
                  <div className="absolute top-3 left-3">
                    {ch3Unlocked ? (
                      <span className="px-2.5 py-1 rounded-lg bg-rose-950/90 border border-rose-400/70 text-rose-200 text-[11px] font-black inline-flex items-center gap-1">
                        <CheckCircle2 className="w-3.5 h-3.5" />
                        北伐總攻已解鎖
                      </span>
                    ) : (
                      <span className="px-2.5 py-1 rounded-lg bg-rose-950/90 border border-rose-500/60 text-rose-200 text-[11px] font-black inline-flex items-center gap-1">
                        <Lock className="w-3.5 h-3.5" />
                        須先通關第二章
                      </span>
                    )}
                  </div>
                  <div className="absolute bottom-3 left-4 right-4">
                    <div className="text-[11px] font-bold text-rose-300">CHAPTER 3</div>
                    <h2 className="text-xl sm:text-2xl font-black text-white">{CHAPTER_META.chapter3.fullTitle}</h2>
                  </div>
                </div>

                <div className="p-5 space-y-3">
                  <p className="text-xs text-slate-300 leading-relaxed">
                    {CHAPTER_META.chapter3.subtitle}。橫跨水月、櫻丘、坦別與八鹿四大陸，迎戰「血月」、「黑化的蕾娜」與三階段終極 Boss「共濟之神」！
                  </p>
                  <div className="rounded-xl bg-slate-800/80 border border-slate-700 p-3 flex items-center justify-between text-xs">
                    <span className="text-slate-300">章節通關進度</span>
                    <span className="font-mono-num font-black text-rose-300">
                      {ch3Cleared} / {ch3Stages.length} 關
                    </span>
                  </div>
                  {!ch3Unlocked && (
                    <div className="text-[11px] text-rose-300 font-bold">
                      解鎖條件：須先於玉田大陸「玉田市」擊敗「天使之眼」
                    </div>
                  )}
                </div>
              </div>

              <div className="px-5 pb-5">
                <button
                  type="button"
                  data-testid="select-chapter-3"
                  disabled={!ch3Unlocked}
                  onClick={() => onSelectChapter('chapter3')}
                  className="w-full py-3.5 rounded-xl bg-rose-600 hover:bg-rose-500 disabled:bg-slate-800 disabled:text-slate-500 text-white font-black text-sm cursor-pointer disabled:cursor-not-allowed flex items-center justify-center gap-2"
                >
                  {ch3Unlocked ? (
                    <>
                      <Swords className="w-4 h-4" />
                      進入第三章：北伐之戰
                      <ArrowRight className="w-4 h-4" />
                    </>
                  ) : (
                    <>
                      <Lock className="w-4 h-4" />
                      第三章尚未解鎖
                    </>
                  )}
                </button>
              </div>
            </div>

            {/* Special Stages Card */}
            <div
              className={`rounded-3xl overflow-hidden border-2 flex flex-col justify-between shadow-xl ${
                specialUnlocked
                  ? 'border-cyan-400/80 bg-slate-900/95'
                  : 'border-slate-700/80 bg-slate-900/65 opacity-85'
              }`}
            >
              <div>
                <div className="relative h-44 bg-slate-950 overflow-hidden">
                  <img
                    src={CONTINENTS.yutian.mapImage}
                    alt={CHAPTER_META.special.fullTitle}
                    referrerPolicy="no-referrer"
                    className={`w-full h-full object-cover ${!specialUnlocked ? 'grayscale brightness-50' : ''}`}
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-slate-900 via-slate-900/35 to-transparent" />
                  <div className="absolute top-3 left-3">
                    {specialUnlocked ? (
                      <span className="px-2.5 py-1 rounded-lg bg-cyan-950/90 border border-cyan-400/60 text-cyan-200 text-[11px] font-black inline-flex items-center gap-1">
                        <Sparkles className="w-3.5 h-3.5" />
                        已完成三河市解鎖
                      </span>
                    ) : (
                      <span className="px-2.5 py-1 rounded-lg bg-rose-950/90 border border-rose-500/60 text-rose-200 text-[11px] font-black inline-flex items-center gap-1">
                        <Lock className="w-3.5 h-3.5" />
                        完成三河市後開放
                      </span>
                    )}
                  </div>
                  <div className="absolute bottom-3 left-4 right-4">
                    <div className="text-[11px] font-bold text-cyan-300">SPECIAL STAGES</div>
                    <h2 className="text-xl sm:text-2xl font-black text-white">特殊關卡</h2>
                  </div>
                </div>

                <div className="p-5 space-y-3">
                  <p className="text-xs text-slate-300 leading-relaxed">
                    包含每日金庫、五大試煉關卡（都留～寧和），以及第三章解鎖的「惡魔密室」與破關獎勵「真・無限挑戰模式」！
                  </p>
                  <div className="grid grid-cols-2 gap-2 text-xs">
                    <div className="rounded-xl bg-slate-800/80 border border-slate-700 p-2.5">
                      <div className="text-[11px] text-slate-400 flex items-center gap-1">
                        <Vault className="w-3.5 h-3.5 text-amber-300" />
                        今日金庫剩餘
                      </div>
                      <div className="font-mono-num font-black text-amber-300 mt-0.5">{vaultRemaining} / 3 難度</div>
                    </div>
                    <div className="rounded-xl bg-slate-800/80 border border-slate-700 p-2.5">
                      <div className="text-[11px] text-slate-400">特殊據點通關</div>
                      <div className="font-mono-num font-black text-cyan-300 mt-0.5">{specialStagesCleared} / {SPECIAL_STAGES.length} 關</div>
                    </div>
                  </div>
                  {!specialUnlocked && (
                    <div className="text-[11px] text-rose-300 font-bold">
                      解鎖條件：於斯和大陸「三河市」擊敗 Boss「斯和不明飛獸」
                    </div>
                  )}
                </div>
              </div>

              <div className="px-5 pb-5">
                <button
                  type="button"
                  data-testid="select-chapter-special"
                  disabled={!specialUnlocked}
                  onClick={() => onSelectChapter('special')}
                  className="w-full py-3.5 rounded-xl bg-cyan-500 hover:bg-cyan-400 disabled:bg-slate-800 disabled:text-slate-500 text-slate-950 font-black text-sm cursor-pointer disabled:cursor-not-allowed flex items-center justify-center gap-2"
                >
                  {specialUnlocked ? (
                    <>
                      <Sparkles className="w-4 h-4" />
                      進入特殊關卡
                      <ArrowRight className="w-4 h-4" />
                    </>
                  ) : (
                    <>
                      <Lock className="w-4 h-4" />
                      須先完成三河市開放
                    </>
                  )}
                </button>
              </div>
            </div>
          </div>
        </div>
      </main>
    </div>
  );
};

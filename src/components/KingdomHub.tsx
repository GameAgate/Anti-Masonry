import React, { useEffect, useState } from 'react';
import {
  ChapterMode,
  ContinentId,
  HubTab,
  LiberationEventPayload,
  PotionId,
  SaveData,
  SaveSlotSummary,
  StageDef,
} from '../types/game';
import {
  CHAPTER1_EPILOGUE,
  CHAPTER3_FINALE_CREDITS,
  CHAPTER_META,
  CONTINENTS,
  REGIONS,
  STAGES,
} from '../data/world';
import { HERO_MAP } from '../data/heroes';
import { QUESTS } from '../data/quests';
import {
  getEffectiveHeroProgress,
  getPlayerExpForNextLevel,
  getQuestProgress,
  getTeamCombatPower,
  isGoldenFramesUnlocked,
  isStageUnlocked,
} from '../game/formulas';
import { HeroAvatar } from './HeroAvatar';
import {
  WorldMapView,
  SpecialStagesView,
  HeroesView,
  TeamView,
  QuestsView,
  ShopView,
  CompendiumView,
} from './HubPanels';
import { SaveSettingsPanel } from './SaveSettingsPanel';
import {
  Home,
  Map as MapIcon,
  Users,
  Shield,
  ScrollText,
  ShoppingBag,
  BookOpen,
  Settings,
  Swords,
  Coins,
  FlaskConical,
  Gem,
  Zap,
  Compass,
  Bug,
  Maximize2,
  Minimize2,
  LogOut,
  Flame,
  Crown,
} from 'lucide-react';

interface KingdomHubProps {
  save: SaveData;
  activeChapter: ChapterMode;
  activeTab: HubTab;
  onChangeTab: (tab: HubTab) => void;
  slots: SaveSlotSummary[];
  onStartBattle: (stage: StageDef) => void;
  onSelectContinent: (c: ContinentId) => void;
  onLevelUpHero: (heroId: string) => void;
  onStarUpHero: (heroId: string) => void;
  onSkillUpHero: (heroId: string) => void;
  onUnlockHero: (heroId: string) => void;
  onSetLeader: (heroId: string) => void;
  onToggleTeamMember: (heroId: string) => void;
  onClaimQuest: (questId: string) => void;
  onBuyEnergyUpgrade: () => void;
  onBuyExpPack: () => void;
  onBuyMaterialPack: () => void;
  onBuyPotion: (potionId: PotionId) => void;
  onUnlockSpeed: (speed: 2 | 3 | 4) => void;
  onManualSave: (slotId: string) => Promise<void>;
  onLoadSlot: (slotId: string) => Promise<void>;
  onDeleteSlot: (slotId: string) => Promise<void>;
  onImportSave: (imported: SaveData) => Promise<void>;
  onUpdateSettings: (patch: Partial<SaveData['settings']>) => void;
  onDebugUnlockAllStages: () => void;
  onReturnToTitle: () => void;
  pendingLiberation: LiberationEventPayload | null;
  onDismissLiberation: () => void;
}

const CHAPTER1_CONTINENTS: ContinentId[] = ['shihe', 'fisher', 'gluka', 'verdo', 'nanping'];
const CHAPTER2_CONTINENTS: ContinentId[] = ['yuannan', 'jiuhu', 'yutian'];
const CHAPTER3_CONTINENTS: ContinentId[] = ['suiyue', 'sakuragaoka', 'tanbetsu', 'yaka'];

export const KingdomHub: React.FC<KingdomHubProps> = (props) => {
  const { save, activeChapter, activeTab, onChangeTab, onStartBattle } = props;
  const [isFullscreen, setIsFullscreen] = useState(false);

  useEffect(() => {
    const syncFs = () => setIsFullscreen(Boolean(document.fullscreenElement));
    syncFs();
    document.addEventListener('fullscreenchange', syncFs);
    return () => document.removeEventListener('fullscreenchange', syncFs);
  }, []);

  const toggleFullscreen = async () => {
    try {
      if (!document.fullscreenElement) {
        await document.documentElement.requestFullscreen?.();
      } else {
        await document.exitFullscreen?.();
      }
    } catch {
      // Ignore fullscreen denial in restricted iframe contexts
    }
  };

  const leader = HERO_MAP[save.leaderId];
  const teamPower = getTeamCombatPower(save);
  const nextExp = getPlayerExpForNextLevel(save.playerLevel);
  const hasGoldenFrames = isGoldenFramesUnlocked(save);

  const chapterContinents =
    activeChapter === 'chapter3'
      ? CHAPTER3_CONTINENTS
      : activeChapter === 'chapter2'
        ? CHAPTER2_CONTINENTS
        : CHAPTER1_CONTINENTS;
  const chapterRegions = REGIONS.filter((r) => chapterContinents.includes(r.continent));
  const chapterStages = STAGES.filter(
    (s) => s.continent !== 'special' && chapterContinents.includes(s.continent),
  ).sort((a, b) => a.order - b.order);
  const nextStage =
    chapterStages.find((s) => isStageUnlocked(s, save) && !save.clearedStages[s.id]) ??
    chapterStages[chapterStages.length - 1];
  const nextStageContinent: ContinentId =
    nextStage.continent === 'special' ? 'shihe' : nextStage.continent;
  const liberatedInChapter = chapterRegions.filter((r) =>
    save.liberatedRegions.includes(r.id),
  ).length;
  const clearedInChapter = chapterStages.filter((s) => Boolean(save.clearedStages[s.id])).length;

  const activeMainQuest =
    QUESTS.find((q) => !save.claimedQuests.includes(q.id)) ?? QUESTS[QUESTS.length - 1];
  const questProg = getQuestProgress(activeMainQuest, save);

  const dockItems: { id: HubTab; label: string; icon: React.ReactNode }[] = [
    {
      id: 'home',
      label: activeChapter === 'special' ? '特殊關卡' : '王國主城',
      icon: activeChapter === 'special' ? <Flame className="w-5 h-5" /> : <Home className="w-5 h-5" />,
    },
    ...(activeChapter === 'special'
      ? []
      : [{ id: 'map' as HubTab, label: '冒險地圖', icon: <MapIcon className="w-5 h-5" /> }]),
    { id: 'heroes', label: '角色養成', icon: <Users className="w-5 h-5" /> },
    { id: 'team', label: '隊伍編成', icon: <Shield className="w-5 h-5" /> },
    { id: 'quests', label: '冒險任務', icon: <ScrollText className="w-5 h-5" /> },
    { id: 'shop', label: '王國商店', icon: <ShoppingBag className="w-5 h-5" /> },
    { id: 'compendium', label: '冒險圖鑑', icon: <BookOpen className="w-5 h-5" /> },
    { id: 'settings', label: '存檔設定', icon: <Settings className="w-5 h-5" /> },
  ];

  const headerContextLabel =
    activeChapter === 'special'
      ? CHAPTER_META.special.fullTitle
      : `${CHAPTER_META[activeChapter].fullTitle} · ${CONTINENTS[nextStageContinent].name}`;

  return (
    <div className="h-[100dvh] w-full overflow-hidden bg-slate-950 text-slate-100 flex flex-col">
      {/* Top Game Resource & Commander Bar */}
      <header className="shrink-0 bg-slate-900/95 border-b border-slate-800 px-3 sm:px-6 py-2 flex flex-wrap items-center justify-between gap-2 sm:gap-3">
        <div className="flex items-center gap-3">
          <HeroAvatar heroId={save.leaderId} size={46} goldenFrame={hasGoldenFrames} className="shrink-0" />
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <span className="font-black text-sm sm:text-base text-white">{save.commanderName}</span>
              {save.activeTitle && (
                <span className="px-2 py-0.5 rounded-md bg-amber-500/20 border border-amber-400/70 text-amber-300 text-[10px] font-black inline-flex items-center gap-1">
                  <Crown className="w-3 h-3" />
                  {save.activeTitle}
                </span>
              )}
              <span className="text-xs font-bold text-amber-300 font-mono-num">
                Lv.{save.playerLevel} ({save.playerExp}/{nextExp})
              </span>
            </div>
            <div className="text-xs text-slate-400">
              {headerContextLabel} · 領隊 {leader?.name} · 隊伍戰力{' '}
              <span className="font-mono-num text-emerald-300 font-bold">{teamPower}</span>
            </div>
          </div>
        </div>

        {/* Resources + Quick Controls */}
        <div className="flex flex-wrap items-center gap-2.5 sm:gap-4 text-xs sm:text-sm font-mono-num font-bold">
          <div className="flex items-center gap-1.5 text-amber-300" title="金幣">
            <Coins className="w-4 h-4" />
            <span>{save.settings.debugMode ? '∞ 無限' : save.resources.gold}</span>
          </div>
          <div className="flex items-center gap-1.5 text-emerald-300" title="經驗藥水">
            <FlaskConical className="w-4 h-4" />
            <span>{save.settings.debugMode ? '∞' : save.resources.expPool}</span>
          </div>
          <div className="flex items-center gap-1.5 text-sky-300" title="技能結晶">
            <Gem className="w-4 h-4" />
            <span>{save.settings.debugMode ? '∞' : save.resources.materials}</span>
          </div>
          <div className="flex items-center gap-1.5 text-purple-300" title="能量核心等級">
            <Zap className="w-4 h-4" />
            <span>能量 Lv.{save.resources.energyCapLevel}</span>
          </div>
          <button
            type="button"
            data-debug-toggle="true"
            onClick={() => props.onUpdateSettings({ debugMode: !save.settings.debugMode })}
            className={`px-2.5 py-1 rounded-lg border text-xs font-black flex items-center gap-1 cursor-pointer transition-colors ${
              save.settings.debugMode
                ? 'bg-amber-500 text-slate-950 border-amber-300'
                : 'bg-slate-800 text-slate-300 border-slate-700 hover:border-amber-400'
            }`}
            title="切換 Debug 模式（全角色滿級 最高星級 技Lv.10・無限金幣）"
          >
            <Bug className="w-3.5 h-3.5" />
            <span>{save.settings.debugMode ? 'Debug: ON' : 'Debug: OFF'}</span>
          </button>
          <button
            type="button"
            data-testid="fullscreen-toggle"
            onClick={toggleFullscreen}
            aria-label={isFullscreen ? '退出全螢幕' : '全螢幕'}
            className="px-2.5 py-1 rounded-lg bg-slate-800 hover:bg-slate-700 border border-slate-700 text-slate-200 text-xs font-bold flex items-center gap-1 cursor-pointer whitespace-nowrap"
          >
            {isFullscreen ? <Minimize2 className="w-3.5 h-3.5" /> : <Maximize2 className="w-3.5 h-3.5" />}
            <span className="hidden sm:inline">{isFullscreen ? '退出全螢幕' : '全螢幕'}</span>
          </button>
          <button
            type="button"
            data-testid="hub-return-title"
            onClick={props.onReturnToTitle}
            className="px-2.5 py-1 rounded-lg bg-rose-950/80 hover:bg-rose-900 border border-rose-500/50 text-rose-200 text-xs font-black flex items-center gap-1 cursor-pointer whitespace-nowrap"
          >
            <LogOut className="w-3.5 h-3.5" />
            <span>回主畫面</span>
          </button>
        </div>
      </header>

      {/* Main Content Workspace */}
      <main className="min-h-0 flex-1 overflow-y-auto overscroll-contain">
        {(activeTab === 'home' || activeTab === 'map') && activeChapter === 'special' ? (
          <div className="mx-auto max-w-6xl px-4 sm:px-6 py-6">
            <SpecialStagesView save={save} onStartBattle={onStartBattle} />
          </div>
        ) : activeTab === 'home' ? (
          /* Interactive Storybook Kingdom Citadel Hub */
          <div className="mx-auto max-w-6xl px-4 sm:px-6 py-4 space-y-4">
            <div className="relative rounded-3xl overflow-hidden border-2 border-amber-400/50 bg-gradient-to-b from-sky-400 via-sky-200 to-emerald-200 min-h-[380px] lg:min-h-[430px] shadow-2xl p-5 sm:p-6 flex flex-col justify-between">
              {/* Illustrated Storybook Citadel SVG Scene */}
              <svg
                viewBox="0 0 1200 460"
                className="absolute inset-0 w-full h-full object-cover pointer-events-none"
                preserveAspectRatio="xMidYMid slice"
                aria-hidden="true"
              >
                <g className="animate-cloud-drift" opacity="0.88">
                  <ellipse cx="200" cy="68" rx="90" ry="26" fill="#ffffff" />
                  <ellipse cx="620" cy="50" rx="115" ry="30" fill="#ffffff" />
                  <ellipse cx="990" cy="80" rx="95" ry="26" fill="#ffffff" />
                </g>
                {/* Distant Mountains & Lake */}
                <path d="M0 250 L180 125 L380 240 L600 115 L850 245 L1070 135 L1200 215 L1200 460 L0 460 Z" fill="#6ee7b7" opacity="0.7" />
                <path d="M0 240 Q150 225 290 250 L0 295 Z" fill="#38bdf8" opacity="0.6" />

                {/* Left Guild Harbor Ship Silhouette */}
                <g transform="translate(85, 165)" stroke="#0f172a" strokeWidth="2.5">
                  <rect x="18" y="42" width="110" height="52" rx="6" fill="#fef3c7" />
                  <polygon points="10,42 73,12 136,42" fill="#2563eb" />
                  <rect x="6" y="92" width="136" height="16" rx="4" fill="#92400e" />
                </g>

                {/* Center Royal Citadel Castle */}
                <g transform="translate(495, 76)" stroke="#0f172a" strokeWidth="2.8">
                  <rect x="28" y="92" width="154" height="106" rx="6" fill="#f1f5f9" />
                  <rect x="10" y="72" width="38" height="126" rx="4" fill="#e2e8f0" />
                  <rect x="162" y="72" width="38" height="126" rx="4" fill="#e2e8f0" />
                  <polygon points="4,72 29,34 54,72" fill="#dc2626" />
                  <polygon points="156,72 181,34 206,72" fill="#dc2626" />
                  <rect x="74" y="46" width="62" height="58" rx="4" fill="#ffffff" />
                  <polygon points="66,48 105,6 144,48" fill="#ef4444" />
                  <rect x="86" y="140" width="38" height="58" rx="16" fill="#78350f" />
                </g>

                {/* Right Training Keep */}
                <g transform="translate(945, 145)" stroke="#0f172a" strokeWidth="2.5">
                  <rect x="20" y="45" width="120" height="82" rx="5" fill="#cbd5e1" />
                  <polygon points="14,45 45,14 76,45" fill="#d97706" />
                  <polygon points="84,45 115,14 146,45" fill="#d97706" />
                  <rect x="64" y="84" width="32" height="43" rx="10" fill="#475569" />
                </g>

                {/* Rolling Courtyard Lawn & Cobblestone Plaza */}
                <ellipse cx="600" cy="405" rx="790" ry="155" fill="#86efac" />
                <ellipse cx="600" cy="360" rx="355" ry="90" fill="#fef3c7" stroke="#d97706" strokeWidth="3" opacity="0.92" />
              </svg>

              {/* Top Courtyard Overlay: Continent + Progress */}
              <div className="relative z-10 flex flex-wrap items-start justify-between gap-4">
                <div className="bg-slate-950/88 text-white rounded-2xl px-4 py-3 border border-amber-400/50 shadow-lg max-w-sm">
                  <div className="text-xs font-bold text-amber-300 flex items-center gap-1.5">
                    <Compass className="w-3.5 h-3.5" />
                    {CHAPTER_META[activeChapter].fullTitle} · {CONTINENTS[nextStageContinent].name}（{nextStage.placeName}）
                  </div>
                  <div className="font-black text-lg mt-0.5">{nextStage.name}</div>
                  <div className="text-xs text-slate-300 mt-1">
                    本章已解放{' '}
                    <span className="font-mono-num text-emerald-300 font-bold">
                      {liberatedInChapter}/{chapterRegions.length}
                    </span>{' '}
                    地區 · 通關{' '}
                    <span className="font-mono-num text-amber-300 font-bold">
                      {clearedInChapter}/{chapterStages.length}
                    </span>{' '}
                    關
                  </div>
                </div>

                {/* Active Main Quest Card */}
                <div className="bg-slate-950/88 text-white rounded-2xl px-4 py-3 border border-sky-400/50 shadow-lg max-w-xs">
                  <div className="text-xs font-bold text-sky-300">目前主要任務</div>
                  <div className="font-bold text-sm mt-0.5">{activeMainQuest.title}</div>
                  <div className="text-xs text-slate-300 mt-1 flex items-center justify-between gap-3">
                    <span>
                      進度 {questProg.current}/{questProg.target}
                    </span>
                    <button
                      type="button"
                      onClick={() => onChangeTab('quests')}
                      className="text-amber-300 underline font-bold cursor-pointer"
                    >
                      查看任務
                    </button>
                  </div>
                </div>
              </div>

              {/* Interactive Landmark Buildings + Roaming Squad Heroes */}
              <div className="relative z-10 my-8 grid grid-cols-1 md:grid-cols-3 gap-4 items-end">
                <button
                  type="button"
                  onClick={() => onChangeTab('heroes')}
                  className="bg-white/95 hover:bg-white text-slate-900 rounded-2xl p-3.5 border-2 border-slate-900 shadow-[0_4px_0_#0f172a] flex items-center gap-3 text-left transition-transform hover:-translate-y-0.5 cursor-pointer"
                >
                  <div className="w-11 h-11 rounded-xl bg-sky-500 text-white flex items-center justify-center shrink-0">
                    <Users className="w-6 h-6" />
                  </div>
                  <div>
                    <div className="font-black text-sm">王國英雄殿堂</div>
                    <div className="text-xs text-slate-600">培養等級、升星與強化奧義</div>
                  </div>
                </button>

                <div className="flex flex-col items-center justify-end gap-3">
                  <div className="flex items-end justify-center gap-2">
                    {save.team.slice(0, 4).map((heroId, i) => (
                      <div
                        key={heroId}
                        className="animate-hero-bob flex flex-col items-center"
                        style={{ animationDelay: `${i * 0.22}s` }}
                      >
                        {i === 0 && (
                          <span className="mb-1 px-2 py-0.5 rounded-lg bg-slate-900 text-amber-300 text-[10px] font-bold shadow">
                            出發遠征吧！
                          </span>
                        )}
                        <HeroAvatar heroId={heroId} size={i === 0 ? 72 : 56} goldenFrame={hasGoldenFrames} />
                      </div>
                    ))}
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => onChangeTab('shop')}
                  className="bg-white/95 hover:bg-white text-slate-900 rounded-2xl p-3.5 border-2 border-slate-900 shadow-[0_4px_0_#0f172a] flex items-center gap-3 text-left transition-transform hover:-translate-y-0.5 cursor-pointer"
                >
                  <div className="w-11 h-11 rounded-xl bg-amber-500 text-slate-950 flex items-center justify-center shrink-0">
                    <ShoppingBag className="w-6 h-6" />
                  </div>
                  <div>
                    <div className="font-black text-sm">王國補給藥水商店</div>
                    <div className="text-xs text-slate-600">採購戰術藥水與升級能量核心</div>
                  </div>
                </button>
              </div>

              {/* Primary CTA Bar */}
              <div className="relative z-10 flex flex-wrap items-center justify-center gap-4">
                <button
                  type="button"
                  data-start="true"
                  onClick={() => onStartBattle(nextStage)}
                  className="px-8 py-4 rounded-2xl bg-amber-500 hover:bg-amber-400 text-slate-950 font-black text-lg shadow-[0_5px_0_#92400e,0_10px_24px_rgba(15,23,42,0.45)] cursor-pointer flex items-center gap-2.5 whitespace-nowrap"
                >
                  <Swords className="w-6 h-6" />
                  開始冒險：{nextStage.placeName}
                </button>
                <button
                  type="button"
                  onClick={() => onChangeTab('map')}
                  className="px-6 py-4 rounded-2xl bg-slate-900/95 hover:bg-slate-800 text-white border-2 border-slate-700 font-bold text-base shadow-lg cursor-pointer whitespace-nowrap"
                >
                  瀏覽世界地圖
                </button>
              </div>
            </div>

            {/* Squad & Kingdom Summary Strip */}
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
              <div className="lg:col-span-8 rounded-2xl bg-slate-900 border border-slate-800 p-4 flex flex-col justify-between gap-3">
                <div className="flex items-center justify-between">
                  <div className="text-sm font-black text-white">目前出戰隊伍陣容</div>
                  <button
                    type="button"
                    onClick={() => onChangeTab('team')}
                    className="text-xs font-bold text-amber-300 hover:text-amber-200 cursor-pointer"
                  >
                    調整編成 →
                  </button>
                </div>
                <div className="flex items-center gap-3 overflow-x-auto pb-1">
                  {save.team.map((hid) => {
                    const h = HERO_MAP[hid];
                    const p = getEffectiveHeroProgress(save, hid);
                    if (!h) return null;
                    return (
                      <div
                        key={hid}
                        className="flex items-center gap-2.5 bg-slate-800/80 border border-slate-700 rounded-xl px-3 py-2 shrink-0"
                      >
                        <HeroAvatar heroId={hid} size={42} goldenFrame={hasGoldenFrames} />
                        <div>
                          <div className="text-xs font-black text-white">{h.name}</div>
                          <div className="text-[11px] text-slate-300">
                            Lv.{p.level} · {h.classLabel}
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>

              <div className="lg:col-span-4 rounded-2xl bg-slate-900 border border-slate-800 p-4 flex flex-col justify-between">
                <div className="text-sm font-black text-white">遠征戰績</div>
                <div className="grid grid-cols-2 gap-2 mt-2">
                  <div className="bg-slate-800/80 rounded-xl p-2.5">
                    <div className="text-[11px] text-slate-400">累計勝場</div>
                    <div className="text-sm font-black font-mono-num text-emerald-300">
                      {save.totalWins} 場
                    </div>
                  </div>
                  <div className="bg-slate-800/80 rounded-xl p-2.5">
                    <div className="text-[11px] text-slate-400">擊退魔物</div>
                    <div className="text-sm font-black font-mono-num text-amber-300">
                      {save.totalEnemiesDefeated} 隻
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        ) : (
          <div className="mx-auto max-w-6xl px-4 sm:px-6 py-6">
            {activeTab === 'map' && (
              <WorldMapView
                save={save}
                activeChapter={
                  activeChapter === 'chapter3'
                    ? 'chapter3'
                    : activeChapter === 'chapter2'
                      ? 'chapter2'
                      : 'chapter1'
                }
                onSelectContinent={props.onSelectContinent}
                onStartBattle={onStartBattle}
                onGoTeamTab={() => onChangeTab('team')}
              />
            )}
            {activeTab === 'heroes' && (
              <HeroesView
                save={save}
                onLevelUp={props.onLevelUpHero}
                onStarUp={props.onStarUpHero}
                onSkillUp={props.onSkillUpHero}
                onUnlockHero={props.onUnlockHero}
                onSetLeader={props.onSetLeader}
              />
            )}
            {activeTab === 'team' && (
              <TeamView save={save} onToggleTeamMember={props.onToggleTeamMember} />
            )}
            {activeTab === 'quests' && (
              <QuestsView save={save} onClaimQuest={props.onClaimQuest} />
            )}
            {activeTab === 'shop' && (
              <ShopView
                save={save}
                onBuyEnergyUpgrade={props.onBuyEnergyUpgrade}
                onBuyExpPack={props.onBuyExpPack}
                onBuyMaterialPack={props.onBuyMaterialPack}
                onBuyPotion={props.onBuyPotion}
                onUnlockSpeed={props.onUnlockSpeed}
              />
            )}
            {activeTab === 'compendium' && <CompendiumView save={save} />}
            {activeTab === 'settings' && (
              <SaveSettingsPanel
                save={save}
                slots={props.slots}
                onManualSave={props.onManualSave}
                onLoadSlot={props.onLoadSlot}
                onDeleteSlot={props.onDeleteSlot}
                onImportSave={props.onImportSave}
                onUpdateSettings={props.onUpdateSettings}
                onDebugUnlockAllStages={props.onDebugUnlockAllStages}
                onReturnToTitle={props.onReturnToTitle}
              />
            )}
          </div>
        )}
      </main>

      {/* Region Liberation Story & Celebration Modal */}
      {props.pendingLiberation && (
        <div className="fixed inset-0 z-50 bg-slate-950/85 flex items-center justify-center p-4">
          <div className="w-full max-w-lg max-h-[90vh] overflow-y-auto rounded-3xl bg-slate-900 border-2 border-emerald-400 p-6 sm:p-7 space-y-5 shadow-2xl">
            <div className="flex items-center justify-between gap-2 text-xs font-black">
              <span className="px-3 py-1 rounded-lg bg-rose-950 text-rose-300 line-through">
                共濟會控制中
              </span>
              <span className="text-amber-300">➔ 勢力翻轉 ➔</span>
              <span className="px-3 py-1 rounded-lg bg-emerald-500/20 border border-emerald-400 text-emerald-300">
                正義軍團已解放！
              </span>
            </div>

            <div className="text-center space-y-1">
              <div className="text-xs font-bold text-amber-300">
                {props.pendingLiberation.region.subRegionName} · #{props.pendingLiberation.region.order}
              </div>
              <h2 className="text-2xl sm:text-3xl font-black text-white">
                {props.pendingLiberation.region.placeName} 光復成功！
              </h2>
            </div>

            <p className="rounded-2xl bg-slate-800/90 border border-slate-700 p-4 text-sm text-slate-200 leading-relaxed">
              {props.pendingLiberation.region.liberationStory}
            </p>

            {props.pendingLiberation.fisherJustUnlocked && (
              <div className="rounded-2xl bg-sky-500/20 border-2 border-sky-400 p-4 text-center space-y-1">
                <div className="text-sm font-black text-sky-300">
                  第二戰役「費雪大陸」正式解鎖！
                </div>
                <div className="text-xs text-slate-200">
                  斯和大陸九大地區全面解放並擊退斯和不明飛獸，跨海戰線已開啟，可立即前往世界地圖進軍「費雪市」！
                </div>
              </div>
            )}

            {props.pendingLiberation.glukaJustUnlocked && (
              <div className="rounded-2xl bg-amber-500/20 border-2 border-amber-400 p-4 text-center space-y-1">
                <div className="text-sm font-black text-amber-300">
                  第三戰役「格魯卡大陸」正式解鎖！
                </div>
                <div className="text-xs text-slate-200">
                  費雪大陸五大地區全面解放並摧毀共濟會之眼，可前往世界地圖進軍「星良町」！
                </div>
              </div>
            )}

            {props.pendingLiberation.verdoJustUnlocked && (
              <div className="rounded-2xl bg-rose-500/20 border-2 border-rose-400 p-4 text-center space-y-1">
                <div className="text-sm font-black text-rose-300">
                  第四戰役「維爾多大陸」正式解鎖！
                </div>
                <div className="text-xs text-slate-200">
                  格魯卡大陸全境解放！前方敵軍血量 x2、攻擊力 x1.5，立即前往「維爾多市」解鎖 7 人編制！
                </div>
              </div>
            )}

            {props.pendingLiberation.nanpingJustUnlocked && (
              <div className="rounded-2xl bg-orange-500/20 border-2 border-orange-400 p-4 text-center space-y-1">
                <div className="text-sm font-black text-orange-300">
                  第五戰役「南平大陸」正式解鎖！
                </div>
                <div className="text-xs text-slate-200">
                  維爾多大陸全境光復！南平戰線敵軍血量 x4、攻擊力 x3，攻克首關「新平村」即可招募六星「阿莊」！
                </div>
              </div>
            )}

            {(props.pendingLiberation.chapter1Completed ||
              props.pendingLiberation.region.id === 'reg_nanping_7') && (
              <div className="rounded-2xl bg-amber-950/55 border-2 border-amber-400 p-4 sm:p-5 space-y-2.5">
                <div className="flex items-center justify-between gap-2">
                  <div className="text-sm font-black text-amber-300">
                    {CHAPTER1_EPILOGUE.title}
                  </div>
                  <span className="px-2 py-0.5 rounded bg-amber-500 text-slate-950 text-[10px] font-black shrink-0">
                    第一章完結感言
                  </span>
                </div>
                <div className="text-xs font-bold text-amber-100/90">
                  {CHAPTER1_EPILOGUE.subtitle}
                </div>
                <div className="space-y-2 text-xs sm:text-sm text-slate-100 leading-relaxed">
                  {CHAPTER1_EPILOGUE.paragraphs.map((para, idx) => (
                    <p key={idx}>{para}</p>
                  ))}
                </div>
              </div>
            )}

            {props.pendingLiberation.yuannanJustUnlocked && (
              <div className="rounded-2xl bg-purple-500/20 border-2 border-purple-400 p-4 text-center space-y-1">
                <div className="text-sm font-black text-purple-200">
                  第二章・原南之役「原南大陸」正式解鎖！
                </div>
                <div className="text-xs text-slate-200">
                  第一章五大陸全面解放並擊敗「英國佬」！請點擊頂部「回主畫面 → 繼續冒險 → 第二章：原南之役」啟程，攻克「南和市」即可招募四星「明天見Forever」！
                </div>
              </div>
            )}

            {props.pendingLiberation.levelCapExpandedTo && (
              <div className="rounded-2xl bg-amber-500/20 border-2 border-amber-400 p-4 text-center space-y-1">
                <div className="text-sm font-black text-amber-300">
                  英雄等級上限突破至 Lv.{props.pendingLiberation.levelCapExpandedTo}！
                </div>
                <div className="text-xs text-slate-200">
                  {props.pendingLiberation.levelCapExpandedTo >= 50
                    ? '擊敗水月大陸雪風最終 Boss「血月」！全體正義軍團英雄等級上限由 Lv.40 突破至最終極 Lv.50！'
                    : props.pendingLiberation.levelCapExpandedTo >= 40
                      ? '解放玉田大陸「北関村」古神壇！全體正義軍團英雄等級上限由 Lv.30 解放至 Lv.40！'
                      : '擊敗原南競技場強敵「原南之龍」！全體正義軍團英雄最高等級已由 Lv.20 解放至 Lv.30！'}
                </div>
              </div>
            )}

            {props.pendingLiberation.energyCapExpandedTo && (
              <div className="rounded-2xl bg-purple-500/20 border-2 border-purple-400 p-4 text-center space-y-1">
                <div className="text-sm font-black text-purple-200">
                  能量核心上限擴充至 Lv.{props.pendingLiberation.energyCapExpandedTo}！
                </div>
                <div className="text-xs text-slate-200">
                  北関村地脈核心已併入王國供能網路，王國商店的能量核心可繼續升級 +10 級至 Lv.20！
                </div>
              </div>
            )}

            {props.pendingLiberation.potionsGrantedEach && (
              <div className="rounded-2xl bg-emerald-500/20 border-2 border-emerald-400 p-4 text-center space-y-1">
                <div className="text-sm font-black text-emerald-300">
                  {props.pendingLiberation.region.placeName}戰利品補給：全 5 種藥水各 +
                  {props.pendingLiberation.potionsGrantedEach} 瓶！
                </div>
                <div className="text-xs text-slate-200">
                  幸運、力量、防禦、大砲與不死圖騰藥水已各補充{' '}
                  {props.pendingLiberation.potionsGrantedEach} 瓶至軍團倉庫！
                </div>
              </div>
            )}

            {props.pendingLiberation.jiuhuJustUnlocked && (
              <div className="rounded-2xl bg-cyan-500/20 border-2 border-cyan-400 p-4 text-center space-y-1">
                <div className="text-sm font-black text-cyan-200">
                  第七戰役「久互大陸」正式解鎖！
                </div>
                <div className="text-xs text-slate-200">
                  原南大陸全境解放！久互戰線前期敵軍血量 x6、攻擊力 x5，攻克「萊留町」可招募五星法師「大部分都沒有」，最終決戰「進擊的英國佬」在馬森市等待挑戰！
                </div>
              </div>
            )}

            {props.pendingLiberation.yutianJustUnlocked && (
              <div className="rounded-2xl bg-emerald-500/20 border-2 border-emerald-400 p-4 text-center space-y-1">
                <div className="text-sm font-black text-emerald-200">
                  第八戰役「玉田大陸」正式解鎖！
                </div>
                <div className="text-xs text-slate-200">
                  久互大陸全境光復並擊敗進擊的英國佬！玉田戰線前代敵軍血量 x7、攻擊力 x6，攻克「北関村」可領全藥水各 +5 並解放英雄 Lv.40 與能量核心 Lv.20！
                </div>
              </div>
            )}

            {props.pendingLiberation.suiyueJustUnlocked && (
              <div className="rounded-2xl bg-rose-500/20 border-2 border-rose-400 p-4 text-center space-y-1">
                <div className="text-sm font-black text-rose-200">
                  第三章・北伐之戰「水月大陸」正式解鎖！
                </div>
                <div className="text-xs text-slate-200">
                  第二章三大陸全部解放！請點擊頂部「回主畫面 → 繼續冒險 → 第三章：北伐之戰」啟程，在血月照耀下展開最終北伐！
                </div>
              </div>
            )}

            {props.pendingLiberation.sakuragaokaJustUnlocked && (
              <div className="rounded-2xl bg-pink-500/20 border-2 border-pink-400 p-4 text-center space-y-1">
                <div className="text-sm font-black text-pink-200">
                  第十戰役「櫻丘大陸」正式解鎖！
                </div>
                <div className="text-xs text-slate-200">
                  水月大陸全境解放並突破血月！櫻丘戰線共 15 座重鎮，攻克「榊山村」可領全藥水各 +10 並招募「狐狸」，東原將決戰「黑化的蕾娜」！
                </div>
              </div>
            )}

            {props.pendingLiberation.evilRoomJustUnlocked && (
              <div className="rounded-2xl bg-purple-600/25 border-2 border-purple-400 p-4 text-center space-y-1">
                <div className="text-sm font-black text-purple-200">
                  隱藏試煉關卡「惡魔密室」永久解鎖！
                </div>
                <div className="text-xs text-slate-200">
                  已可於「主畫面 → 特殊關卡」挑戰終極雙 Boss「共濟之神 × 黑洞」！
                </div>
              </div>
            )}

            {props.pendingLiberation.tanbetsuJustUnlocked && (
              <div className="rounded-2xl bg-amber-500/20 border-2 border-amber-400 p-4 text-center space-y-1">
                <div className="text-sm font-black text-amber-200">
                  第十一戰役「坦別大陸」正式解鎖！
                </div>
                <div className="text-xs text-slate-200">
                  櫻丘大陸全境解放！攻克坦別大陸「神威村」可解鎖 10 人滿編與招募「坦派斯特」，並於高平村迎戰「森林之鹿」！
                </div>
              </div>
            )}

            {props.pendingLiberation.yakaJustUnlocked && (
              <div className="rounded-2xl bg-rose-600/25 border-2 border-rose-400 p-4 text-center space-y-1">
                <div className="text-sm font-black text-rose-200">
                  最終戰役第十二章「八鹿大陸」正式解鎖！
                </div>
                <div className="text-xs text-slate-200">
                  坦別大陸全境光復！正義軍團兵臨最終要塞「八鹿大陸」，極限終戰「共濟核心・共濟之神」即將拉開序幕！
                </div>
              </div>
            )}

            {(props.pendingLiberation.gameCompletedJustNow ||
              props.pendingLiberation.region.id === 'reg_yaka_9') && (
              <div className="rounded-2xl bg-gradient-to-br from-amber-950/75 via-slate-900 to-rose-950/70 border-2 border-amber-400 p-4 sm:p-5 space-y-2.5">
                <div className="flex items-center justify-between gap-2">
                  <div className="text-sm font-black text-amber-300">
                    {CHAPTER3_FINALE_CREDITS.title}
                  </div>
                  <span className="px-2 py-0.5 rounded bg-amber-400 text-slate-950 text-[10px] font-black shrink-0">
                    全章節通關大結局
                  </span>
                </div>
                <div className="text-xs font-bold text-amber-100/90">
                  {CHAPTER3_FINALE_CREDITS.subtitle}
                </div>
                <div className="space-y-2 text-xs sm:text-sm text-slate-100 leading-relaxed">
                  {CHAPTER3_FINALE_CREDITS.paragraphs.map((para, idx) => (
                    <p key={idx}>{para}</p>
                  ))}
                </div>
                <div className="pt-2 border-t border-amber-400/30 space-y-1 text-[11px] text-amber-200/90 font-bold">
                  {CHAPTER3_FINALE_CREDITS.credits.map((line, idx) => (
                    <div key={idx}>{line}</div>
                  ))}
                </div>
              </div>
            )}

            {(props.pendingLiberation.titleAwarded ||
              props.pendingLiberation.goldenFramesJustUnlocked ||
              props.pendingLiberation.trueInfiniteJustUnlocked) && (
              <div className="rounded-2xl bg-amber-500/20 border-2 border-amber-300 p-4 text-center space-y-1.5">
                <div className="text-sm font-black text-amber-300 flex items-center justify-center gap-1.5">
                  <Crown className="w-4 h-4" />
                  破曉終局榮耀覺醒！
                </div>
                <div className="text-xs text-slate-100 space-y-0.5 font-bold">
                  {props.pendingLiberation.titleAwarded && (
                    <div>獲得傳奇稱號：「{props.pendingLiberation.titleAwarded}」</div>
                  )}
                  {props.pendingLiberation.goldenFramesJustUnlocked && (
                    <div>全體正義軍團英雄解鎖榮耀「金邊框」卡片！</div>
                  )}
                  {props.pendingLiberation.trueInfiniteJustUnlocked && (
                    <div>特殊關卡「真・無限挑戰模式」現已開啟！</div>
                  )}
                </div>
              </div>
            )}

            {props.pendingLiberation.teamCapacityExpandedTo && (
              <div className="rounded-2xl bg-emerald-500/20 border-2 border-emerald-400 p-4 text-center space-y-1">
                <div className="text-sm font-black text-emerald-300">
                  出戰隊伍陣容擴編至 {props.pendingLiberation.teamCapacityExpandedTo} 人！
                </div>
                <div className="text-xs text-slate-200">
                  現在可前往「隊伍編成」配置最多 {props.pendingLiberation.teamCapacityExpandedTo} 名英雄同時出戰！
                </div>
              </div>
            )}

            <div className="rounded-2xl bg-slate-800/70 border border-slate-700 p-4 space-y-2 text-xs">
              <div className="font-bold text-emerald-300">地區解放戰利品</div>
              <div className="grid grid-cols-3 gap-2 font-mono-num text-slate-200">
                <div>金幣 +{props.pendingLiberation.region.liberationReward.gold}</div>
                <div>經驗藥水 +{props.pendingLiberation.region.liberationReward.exp}</div>
                <div>技能結晶 +{props.pendingLiberation.region.liberationReward.materials}</div>
              </div>
              {(() => {
                const recruitedIds = props.pendingLiberation.recruitedHeroIds?.length
                  ? props.pendingLiberation.recruitedHeroIds
                  : props.pendingLiberation.recruitedHeroId
                    ? [props.pendingLiberation.recruitedHeroId]
                    : [];
                if (recruitedIds.length === 0) return null;
                return (
                  <div className="pt-2 border-t border-slate-700 space-y-2">
                    {recruitedIds.map((hid) => (
                      <div key={hid} className="flex items-center gap-3">
                        <HeroAvatar heroId={hid} size={44} goldenFrame={hasGoldenFrames} />
                        <div className="text-xs font-bold text-amber-300">
                          新英雄歸隊：{HERO_MAP[hid]?.name} 已加入正義軍團！
                        </div>
                      </div>
                    ))}
                  </div>
                );
              })()}
              {props.pendingLiberation.unlockedNextRegion && (
                <div className="pt-1 text-sky-300 font-bold">
                  下一戰區開啟：{props.pendingLiberation.unlockedNextRegion.placeName}（守將：
                  {props.pendingLiberation.unlockedNextRegion.freemasonCommander}）
                </div>
              )}
            </div>

            <button
              type="button"
              onClick={props.onDismissLiberation}
              className="w-full py-3.5 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-black text-base cursor-pointer"
            >
              確認解放戰報並繼續遠征
            </button>
          </div>
        </div>
      )}

      {/* Bottom RPG Dock (Shrink-0 Inside 100dvh Shell) */}
      <nav
        aria-label="王國主功能選單"
        className="shrink-0 z-30 bg-slate-900/95 border-t-2 border-amber-500/40 px-2 py-1.5"
      >
        <div className="mx-auto max-w-5xl flex items-center justify-between gap-1 overflow-x-auto">
          {dockItems.map((item) => {
            const active = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => onChangeTab(item.id)}
                className={`flex-1 min-w-[70px] py-1.5 px-2 rounded-xl flex flex-col items-center gap-0.5 transition-all cursor-pointer whitespace-nowrap ${
                  active
                    ? 'bg-amber-500 text-slate-950 font-black shadow-[0_3px_0_#92400e]'
                    : 'text-slate-300 hover:bg-slate-800 hover:text-white font-bold'
                }`}
              >
                {item.icon}
                <span className="text-[11px]">{item.label}</span>
              </button>
            );
          })}
        </div>
      </nav>
    </div>
  );
};

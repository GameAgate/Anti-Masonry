import React, { useEffect, useState } from 'react';
import {
  ContinentId,
  HeroClass,
  PotionId,
  RegionDef,
  SaveData,
  StageDef,
} from '../types/game';
import {
  CHAPTER_META,
  CONTINENTS,
  REGIONS,
  SPECIAL_STAGES,
  STAGES,
  VAULT_STAGES,
} from '../data/world';
import { HEROES, HERO_MAP } from '../data/heroes';
import { ENEMIES, ENEMY_MAP } from '../data/enemies';
import { QUESTS } from '../data/quests';
import {
  canHeroUpgrade,
  EXPANDED_ENERGY_CAP_LEVEL,
  EXPANDED_MAX_HERO_LEVEL,
  EXPANDED_MAX_HERO_LEVEL_40,
  EXPANDED_MAX_HERO_LEVEL_50,
  EXPANDED_MAX_TEAM_SIZE_10,
  getEffectiveHeroProgress,
  getHeroCombatPower,
  getHeroEffectiveStats,
  getHeroLevelUpCost,
  getHeroMaxStars,
  getHeroSkillUpCost,
  getHeroStarUpCost,
  getMaxEnergyCapLevel,
  getMaxHeroLevel,
  getMaxTeamSize,
  getQuestProgress,
  getRegionStatus,
  isContinentUnlocked,
  isGoldenFramesUnlocked,
  isRegionUnlocked,
  isSpeedUnlocked,
  isStageUnlocked,
  isVaultDifficultyClearedToday,
  POTION_DEFS,
  SPEED_UNLOCK_COSTS,
  validateTeamForStage,
} from '../game/formulas';
import { HeroAvatar, EnemyAvatar } from './HeroAvatar';
import {
  MapPin,
  Lock,
  Swords,
  Star,
  ArrowUpCircle,
  Sparkles,
  CheckCircle2,
  Coins,
  FlaskConical,
  Gem,
  Zap,
  Users,
  Shield,
  Flag,
  Vault,
  HelpCircle,
  FastForward,
  Flame,
  AlertTriangle,
} from 'lucide-react';

interface WorldMapViewProps {
  save: SaveData;
  activeChapter: 'chapter1' | 'chapter2' | 'chapter3';
  onSelectContinent: (c: ContinentId) => void;
  onStartBattle: (stage: StageDef) => void;
  onGoTeamTab?: () => void;
}

const CHAPTER1_CONTINENTS: ContinentId[] = ['shihe', 'fisher', 'gluka', 'verdo', 'nanping'];
const CHAPTER2_CONTINENTS: ContinentId[] = ['yuannan', 'jiuhu', 'yutian'];
const CHAPTER3_CONTINENTS: ContinentId[] = ['suiyue', 'sakuragaoka', 'tanbetsu', 'yaka'];

export const WorldMapView: React.FC<WorldMapViewProps> = ({
  save,
  activeChapter,
  onSelectContinent,
  onStartBattle,
  onGoTeamTab,
}) => {
  const chapterContinents =
    activeChapter === 'chapter3'
      ? CHAPTER3_CONTINENTS
      : activeChapter === 'chapter2'
        ? CHAPTER2_CONTINENTS
        : CHAPTER1_CONTINENTS;

  const [selectedContinent, setSelectedContinent] = useState<ContinentId>(() =>
    chapterContinents.includes(save.continent) ? save.continent : chapterContinents[0],
  );

  const effectiveContinent = chapterContinents.includes(selectedContinent)
    ? selectedContinent
    : chapterContinents[0];

  const continentRegions = REGIONS.filter((r) => r.continent === effectiveContinent).sort(
    (a, b) => a.order - b.order,
  );

  const [selectedRegionId, setSelectedRegionId] = useState<string>(() => {
    const activeReg =
      continentRegions.find((r) => getRegionStatus(r, save) === 'in_battle') ??
      continentRegions[continentRegions.length - 1];
    return activeReg.id;
  });

  const activeRegion: RegionDef =
    continentRegions.find((r) => r.id === selectedRegionId) ?? continentRegions[0];

  const regionStages = STAGES.filter((s) => s.regionId === activeRegion.id).sort(
    (a, b) => a.order - b.order,
  );

  const [selectedStageId, setSelectedStageId] = useState<string>(() => {
    const next = regionStages.find((s) => isStageUnlocked(s, save) && !save.clearedStages[s.id]);
    return (next ?? regionStages[0]).id;
  });

  useEffect(() => {
    const nextContinent = chapterContinents.includes(save.continent)
      ? save.continent
      : chapterContinents[0];
    setSelectedContinent(nextContinent);
    const nextRegs = REGIONS.filter((r) => r.continent === nextContinent).sort(
      (a, b) => a.order - b.order,
    );
    const activeReg =
      nextRegs.find((r) => getRegionStatus(r, save) === 'in_battle') ??
      nextRegs[nextRegs.length - 1];
    setSelectedRegionId(activeReg.id);
    const nextSts = STAGES.filter((s) => s.regionId === activeReg.id).sort(
      (a, b) => a.order - b.order,
    );
    const firstUnclear = nextSts.find((s) => isStageUnlocked(s, save) && !save.clearedStages[s.id]);
    setSelectedStageId((firstUnclear ?? nextSts[0]).id);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [activeChapter]);

  const activeStage: StageDef =
    regionStages.find((s) => s.id === selectedStageId) ?? regionStages[0];

  const continent = CONTINENTS[effectiveContinent];
  const isPreviewLocked = !isContinentUnlocked(effectiveContinent, save);

  const chapterRegions = REGIONS.filter((r) => chapterContinents.includes(r.continent));
  const chapterLiberatedCount = chapterRegions.filter((r) =>
    save.liberatedRegions.includes(r.id),
  ).length;

  const handleSwitchContinent = (cid: ContinentId) => {
    if (!chapterContinents.includes(cid)) return;
    setSelectedContinent(cid);
    if (isContinentUnlocked(cid, save)) {
      onSelectContinent(cid);
    }
    const nextRegs = REGIONS.filter((r) => r.continent === cid).sort((a, b) => a.order - b.order);
    const targetReg =
      nextRegs.find((r) => getRegionStatus(r, save) === 'in_battle') ?? nextRegs[0];
    setSelectedRegionId(targetReg.id);
    const nextSts = STAGES.filter((s) => s.regionId === targetReg.id).sort((a, b) => a.order - b.order);
    const firstUnclear = nextSts.find((s) => isStageUnlocked(s, save) && !save.clearedStages[s.id]);
    setSelectedStageId((firstUnclear ?? nextSts[0]).id);
  };

  const handleSelectRegion = (reg: RegionDef) => {
    setSelectedRegionId(reg.id);
    const sts = STAGES.filter((s) => s.regionId === reg.id).sort((a, b) => a.order - b.order);
    const firstUnclear = sts.find((s) => isStageUnlocked(s, save) && !save.clearedStages[s.id]);
    setSelectedStageId((firstUnclear ?? sts[0]).id);
  };

  const activeRegionStatus = getRegionStatus(activeRegion, save);
  const bossDef = ENEMY_MAP[activeRegion.bossEnemyId];
  const chapterMeta = CHAPTER_META[activeChapter];

  const latestUnlockedInChapter: ContinentId =
    [...chapterContinents].reverse().find((cid) => isContinentUnlocked(cid, save)) ??
    chapterContinents[0];

  return (
    <div className="space-y-6">
      {/* Continent Switcher + Liberation Progress */}
      <div className="space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="text-2xl font-black text-white">
              {chapterMeta.fullTitle}・戰略地圖
            </h2>
            <p className="text-xs text-slate-300 mt-0.5">
              本章節已解放{' '}
              <span className="font-mono-num font-bold text-emerald-300">
                {chapterLiberatedCount} / {chapterRegions.length}
              </span>{' '}
              個地區 · 每區只需激戰 1 場即可光復前進 · Boss 關卡享 10 倍獎勵 · 重複通關獎勵 -30%
            </p>
          </div>
        </div>

        <div
          data-testid="campaign-switcher"
          className="bg-slate-900/95 p-2.5 rounded-2xl border border-slate-700"
        >
          <div className="flex items-center gap-1.5 overflow-x-auto pb-0.5">
            <span
              className={`px-2.5 py-1 text-[11px] font-black rounded-lg border whitespace-nowrap shrink-0 ${
                activeChapter === 'chapter3'
                  ? 'text-rose-300 bg-rose-950/80 border-rose-500/40'
                  : activeChapter === 'chapter2'
                    ? 'text-purple-300 bg-purple-950/80 border-purple-500/40'
                    : 'text-sky-300 bg-sky-950/80 border-sky-500/40'
              }`}
            >
              {activeChapter === 'chapter3'
                ? '第三章・北伐之戰'
                : activeChapter === 'chapter2'
                  ? '第二章・原南之役'
                  : '第一章・斯和起源'}
            </span>
            {chapterContinents.map((cid) => {
              const locked = !isContinentUnlocked(cid, save);
              const shortLabel = CONTINENTS[cid].campaignLabel.replace(/^第[一二三]章・/, '');
              return (
                <button
                  key={cid}
                  type="button"
                  onClick={() => handleSwitchContinent(cid)}
                  className={`px-2.5 py-1.5 rounded-lg text-xs font-bold cursor-pointer transition-colors whitespace-nowrap shrink-0 flex items-center gap-1.5 ${
                    effectiveContinent === cid
                      ? 'bg-amber-500 text-slate-950'
                      : locked
                        ? 'bg-slate-800/60 text-slate-400 hover:text-slate-200'
                        : 'bg-slate-800/80 text-slate-200 hover:text-white hover:bg-slate-700'
                  }`}
                >
                  {locked && (
                    <Lock
                      className={`w-3.5 h-3.5 ${
                        effectiveContinent === cid ? 'text-slate-950' : 'text-rose-400'
                      }`}
                    />
                  )}
                  <span>
                    {shortLabel}：{CONTINENTS[cid].name}
                  </span>
                </button>
              );
            })}
          </div>
        </div>
      </div>

      {isPreviewLocked && (
        <div className="rounded-2xl bg-rose-950/75 border-2 border-rose-500/60 px-5 py-4 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <Lock className="w-6 h-6 text-rose-400 shrink-0" />
            <div>
              <div className="font-black text-sm text-rose-200">
                {continent.campaignLabel}「{continent.name}」尚未解鎖
              </div>
              <div className="text-xs text-rose-200/80 mt-0.5">
                {effectiveContinent === 'fisher'
                  ? '必須先解放斯和大陸全部 9 大地區並於三河市擊敗 Boss「斯和不明飛獸」，方能啟航前往費雪大陸！'
                  : effectiveContinent === 'gluka'
                    ? '必須先完成費雪大陸 5 大地區並於天童町摧毀 Boss「共濟會之眼」，方能踏入格魯卡大陸！'
                    : effectiveContinent === 'verdo'
                      ? '必須先完成格魯卡大陸 3 大地區並於平松町擊敗 Boss「黑化版Wujim」，方能踏入第四戰役「維爾多大陸」！'
                      : effectiveContinent === 'nanping'
                        ? '必須先完成維爾多大陸 7 大地區並於北維爾多市擊敗 Boss「異化的湯瑪斯」，方能踏入第五戰役「南平大陸」！'
                        : effectiveContinent === 'yuannan'
                          ? '必須先完成第一章・斯和起源全 31 關並於南平大陸大屯火山擊敗第一章最終 Boss「英國佬」，方能進入第二章「原南大陸」！'
                          : effectiveContinent === 'jiuhu'
                            ? '必須先完成原南大陸 6 大地區並於原南競技場擊敗 Boss「原南之龍」，方能踏入第七戰役「久互大陸」！'
                            : effectiveContinent === 'yutian'
                              ? '必須先完成久互大陸 7 大地區並於馬森市擊敗 Boss「進擊的英國佬」，方能踏入第八戰役「玉田大陸」！'
                              : effectiveContinent === 'suiyue'
                                ? '必須先完成玉田大陸 6 大地區並於玉田市擊敗 Boss「天使之眼」，方能開啟第三章「水月大陸」！'
                                : effectiveContinent === 'sakuragaoka'
                                  ? '必須先完成水月大陸 6 大地區並於雪風擊敗 Boss「血月」，方能踏入「櫻丘大陸」！'
                                  : effectiveContinent === 'tanbetsu'
                                    ? '必須先完成櫻丘大陸 15 大地區並於東原擊敗 Boss「黑化的蕾娜」，方能踏入「坦別大陸」！'
                                    : '必須先完成坦別大陸 5 大地區並於高平村擊敗 Boss「森林之鹿」，方能踏入最終「八鹿大陸」！'}
              </div>
            </div>
          </div>
          <button
            type="button"
            onClick={() => handleSwitchContinent(latestUnlockedInChapter)}
            className="px-4 py-2 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 text-xs font-black cursor-pointer whitespace-nowrap"
          >
            返回目前前線
          </button>
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left: Continent Visual Banner + Linear Region Liberation Nodes */}
        <div className="lg:col-span-7 space-y-4">
          <div className="relative h-52 rounded-2xl overflow-hidden border border-slate-700 bg-slate-950">
            <img
              src={continent.mapImage}
              alt={continent.name}
              referrerPolicy="no-referrer"
              className={`w-full h-full object-cover ${isPreviewLocked ? 'grayscale brightness-50' : ''}`}
            />
            <div className="absolute inset-0 bg-gradient-to-t from-slate-950 via-slate-950/30 to-transparent" />
            <div className="absolute top-3 right-3 flex items-center gap-2 text-[11px] font-bold">
              <span className="px-2.5 py-1 rounded-lg bg-emerald-950/90 border border-emerald-400/60 text-emerald-300">
                ■ 已解放
              </span>
              <span className="px-2.5 py-1 rounded-lg bg-amber-950/90 border border-amber-400/60 text-amber-300">
                ■ 戰鬥進行中
              </span>
              <span className="px-2.5 py-1 rounded-lg bg-rose-950/90 border border-rose-500/60 text-rose-300">
                ■ 共濟會控制中
              </span>
            </div>
            <div className="absolute bottom-4 left-5 right-5">
              <div className="text-xs font-bold text-amber-300">
                {continent.campaignLabel} · {continent.subtitle}
              </div>
              <div className="text-xl font-black text-white">{continent.name}</div>
            </div>
          </div>

          {/* Region Liberation Progression Grid */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            {continentRegions.map((reg) => {
              const status = getRegionStatus(reg, save);
              const isSelected = activeRegion.id === reg.id;
              const statusBadge =
                status === 'liberated'
                  ? { label: '已解放', cls: 'bg-emerald-500/20 border-emerald-400 text-emerald-300' }
                  : status === 'in_battle'
                    ? { label: '戰鬥進行中', cls: 'bg-amber-500/20 border-amber-400 text-amber-300' }
                    : { label: '共濟會控制中', cls: 'bg-rose-950/80 border-rose-600/60 text-rose-300' };

              const cardTone =
                status === 'liberated'
                  ? 'bg-emerald-950/35 border-emerald-500/70'
                  : status === 'in_battle'
                    ? 'bg-amber-950/25 border-amber-400/70'
                    : 'bg-rose-950/20 border-rose-900/60 opacity-80';

              return (
                <button
                  key={reg.id}
                  type="button"
                  onClick={() => handleSelectRegion(reg)}
                  className={`p-3.5 rounded-xl border-2 text-left transition-all cursor-pointer flex flex-col justify-between gap-2 ${cardTone} ${
                    isSelected ? 'ring-2 ring-amber-300 scale-[1.01]' : 'hover:brightness-110'
                  }`}
                >
                  <div className="flex items-center justify-between gap-1 text-[11px]">
                    <span className="font-mono-num font-bold text-slate-300">
                      #{reg.order} {reg.subRegionName}
                    </span>
                    {status === 'liberated' ? (
                      <Flag className="w-4 h-4 text-emerald-400 shrink-0" />
                    ) : status === 'in_battle' ? (
                      <Swords className="w-4 h-4 text-amber-400 shrink-0" />
                    ) : (
                      <Lock className="w-4 h-4 text-rose-400 shrink-0" />
                    )}
                  </div>
                  <div>
                    <div className="font-black text-base text-white">{reg.placeName}</div>
                    <div className="text-[11px] text-slate-300 truncate mt-0.5">
                      守將：{reg.freemasonCommander}
                    </div>
                  </div>
                  <span
                    className={`inline-block self-start px-2 py-0.5 rounded-md border text-[10px] font-black ${statusBadge.cls}`}
                  >
                    {statusBadge.label}
                  </span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Right: Region Garrison Info + Stage Selector + Launch */}
        <div className="lg:col-span-5 rounded-2xl bg-slate-800/90 border border-slate-700 p-5 space-y-4">
          {/* Region Header */}
          <div className="border-b border-slate-700 pb-4 space-y-2">
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-bold text-amber-400">
                地區 #{activeRegion.order} · {activeRegion.subRegionName}
              </span>
              <span
                className={`px-2.5 py-0.5 rounded-md text-xs font-black ${
                  activeRegionStatus === 'liberated'
                    ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-400/60'
                    : activeRegionStatus === 'in_battle'
                      ? 'bg-amber-500/20 text-amber-300 border border-amber-400/60'
                      : 'bg-rose-950 text-rose-300 border border-rose-600/60'
                }`}
              >
                {activeRegionStatus === 'liberated'
                  ? '正義軍團已解放'
                  : activeRegionStatus === 'in_battle'
                    ? '戰鬥進行中'
                    : '共濟會控制中'}
              </span>
            </div>
            <h3 className="text-2xl font-black text-white">{activeRegion.title}</h3>
            <p className="text-xs text-slate-300 leading-relaxed">{activeRegion.description}</p>

            {/* Freemason Commander Info */}
            {bossDef && (
              <div className="rounded-xl bg-slate-900/90 border border-slate-700 p-3 flex items-center gap-3 mt-2">
                <EnemyAvatar enemyId={bossDef.id} size={48} />
                <div className="min-w-0 flex-1">
                  <div className="text-[11px] font-bold text-rose-300">
                    {bossDef.rankLabel} · {activeRegion.freemasonGarrison}
                  </div>
                  <div className="text-sm font-black text-white truncate">{bossDef.name}</div>
                </div>
              </div>
            )}
          </div>

          {/* Stage Selector within Region */}
          <div className="space-y-2">
            <div className="text-xs font-bold text-slate-300">
              地區作戰關卡（只需打 1 場即可解放前進）
            </div>
            <div className="grid grid-cols-1 gap-2">
              {regionStages.map((st) => {
                const stUnlocked = isStageUnlocked(st, save);
                const stCleared = save.clearedStages[st.id];
                const isSel = activeStage.id === st.id;
                const isBoss = st.stageType === 'boss';
                return (
                  <button
                    key={st.id}
                    type="button"
                    onClick={() => setSelectedStageId(st.id)}
                    className={`p-3 rounded-xl border-2 text-left flex items-center justify-between gap-2 cursor-pointer ${
                      isSel
                        ? 'bg-slate-900 border-amber-400'
                        : stUnlocked
                          ? 'bg-slate-900/60 border-slate-700 hover:border-slate-500'
                          : 'bg-slate-950/60 border-slate-800 opacity-65'
                    }`}
                  >
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-1.5 text-[11px] font-bold text-amber-300">
                        <span>
                          {isBoss
                            ? '戰役最終 Boss 戰'
                            : st.stageType === 'elite'
                              ? '精銳防衛戰'
                              : st.stageType === 'event'
                                ? '危機突破戰'
                                : '地區解放戰'}{' '}
                          · 難度 {st.difficulty}/{STAGES.length}
                        </span>
                        {isBoss && (
                          <span className="px-1.5 py-0.5 rounded bg-rose-500/20 border border-rose-400/60 text-rose-200 text-[10px] font-black">
                            BOSS 10 倍獎勵
                          </span>
                        )}
                      </div>
                      <div className="text-sm font-black text-white truncate">{st.name}</div>
                    </div>
                    <div className="shrink-0">
                      {!stUnlocked ? (
                        <Lock className="w-4 h-4 text-slate-500" />
                      ) : stCleared ? (
                        <span className="text-[11px] font-black text-emerald-300 bg-emerald-950/80 border border-emerald-500/40 px-2 py-0.5 rounded-md">
                          {stCleared.bestRating} 級通關
                        </span>
                      ) : (
                        <MapPin className="w-4 h-4 text-amber-400" />
                      )}
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Active Stage Details & Liberation Reward */}
          <div className="rounded-xl bg-slate-900/80 border border-slate-700 p-3.5 space-y-2 text-xs">
            <div className="flex items-center justify-between gap-2">
              <div className="font-bold text-slate-200">任務情報：{activeStage.clearConditionText}</div>
              {activeStage.stageType === 'boss' && (
                <span className="px-2 py-0.5 rounded bg-amber-500/20 border border-amber-400/60 text-amber-300 font-black text-[10px] shrink-0">
                  10 倍獎勵
                </span>
              )}
            </div>
            <p className="text-slate-300 leading-relaxed">{activeStage.storyIntro}</p>
            <div className="pt-2 border-t border-slate-800 flex items-center justify-between text-slate-300">
              <span>敵軍要塞耐久 / 推薦戰力</span>
              <span className="font-mono-num font-bold text-amber-300">
                {activeStage.enemyBaseHp} HP / 戰力 {activeStage.recommendedPower}
              </span>
            </div>
            <div className="pt-1 flex items-center justify-between text-slate-300">
              <span>{save.clearedStages[activeStage.id] ? '重複通關獎勵（-30%）' : '首次通關獎勵'}</span>
              <span className="font-mono-num font-bold text-emerald-300">
                +{
                  (save.clearedStages[activeStage.id]
                    ? activeStage.repeatReward
                    : activeStage.firstClearReward
                  ).gold
                }
                金 · +
                {
                  (save.clearedStages[activeStage.id]
                    ? activeStage.repeatReward
                    : activeStage.firstClearReward
                  ).exp
                }
                經驗 · +
                {
                  (save.clearedStages[activeStage.id]
                    ? activeStage.repeatReward
                    : activeStage.firstClearReward
                  ).materials
                }
                結晶
              </span>
            </div>
          </div>

          <div className="rounded-xl bg-emerald-950/35 border border-emerald-600/40 p-3 text-xs space-y-1">
            <div className="font-bold text-emerald-300">
              {activeRegionStatus === 'liberated' ? '地區已解放（解放獎勵已發放）' : '地區首次解放獎勵'}
            </div>
            <div className="text-slate-200 font-mono-num">
              金幣 +{activeRegion.liberationReward.gold} · 經驗 +{activeRegion.liberationReward.exp} · 結晶 +
              {activeRegion.liberationReward.materials}
              {activeRegion.liberationReward.teamSizeUpgradeTo && (
                <span className="text-sky-300 font-bold ml-1.5">
                  · 出戰陣容上限增為 {activeRegion.liberationReward.teamSizeUpgradeTo} 人
                </span>
              )}
              {(() => {
                const recruitIds = activeRegion.liberationReward.recruitHeroIds?.length
                  ? activeRegion.liberationReward.recruitHeroIds
                  : activeRegion.liberationReward.recruitHeroId
                    ? [activeRegion.liberationReward.recruitHeroId]
                    : [];
                if (recruitIds.length === 0) return null;
                return (
                  <span className="text-amber-300 font-bold ml-1.5">
                    · 招募英雄：{recruitIds.map((id) => HERO_MAP[id]?.name ?? id).join('、')}
                  </span>
                );
              })()}
            </div>
          </div>

          {(activeStage.bannedHeroIds?.length || activeStage.requiredHeroIds?.length) && (
            <div className="rounded-xl bg-rose-950/50 border border-rose-500/60 p-3 space-y-1 text-xs">
              <div className="font-black text-rose-300 flex items-center gap-1.5">
                <AlertTriangle className="w-4 h-4 shrink-0" />
                特殊戰場編組限制
              </div>
              {activeStage.bannedHeroIds && activeStage.bannedHeroIds.length > 0 && (
                <div className="text-rose-200 font-bold">
                  禁止出戰英雄：{activeStage.bannedHeroIds.map((id) => HERO_MAP[id]?.name ?? id).join('、')}
                </div>
              )}
              {activeStage.requiredHeroIds && activeStage.requiredHeroIds.length > 0 && (
                <div className="text-amber-200 font-bold">
                  必須編入隊伍：{activeStage.requiredHeroIds.map((id) => HERO_MAP[id]?.name ?? id).join('、')}
                </div>
              )}
            </div>
          )}

          {(() => {
            const teamCheck = validateTeamForStage(
              save.team,
              save.heroes,
              activeStage,
              save.settings.debugMode,
            );
            if (!isRegionUnlocked(activeRegion, save) || !isStageUnlocked(activeStage, save)) {
              return (
                <div className="w-full py-3.5 rounded-xl bg-slate-900 border border-rose-800/60 text-rose-300 text-xs sm:text-sm font-bold text-center px-3">
                  {isPreviewLocked
                    ? effectiveContinent === 'fisher'
                      ? '須先解放斯和大陸全部 9 大地區方可出征費雪大陸'
                      : effectiveContinent === 'gluka'
                        ? '須先解放費雪大陸全部 5 大地區方可出征格魯卡大陸'
                        : effectiveContinent === 'verdo'
                          ? '須先解放格魯卡大陸全部 3 大地區方可出征維爾多大陸'
                          : effectiveContinent === 'nanping'
                            ? '須先解放維爾多大陸全部 7 大地區方可出征南平大陸'
                            : effectiveContinent === 'yuannan'
                              ? '須先解放南平大陸全部 7 大地區並擊敗英國佬方可進入第二章原南大陸'
                              : effectiveContinent === 'jiuhu'
                                ? '須先解放原南大陸全部 6 大地區並擊敗原南之龍方可出征久互大陸'
                                : effectiveContinent === 'yutian'
                                  ? '須先解放久互大陸全部 7 大地區並擊敗進擊的英國佬方可出征玉田大陸'
                                  : effectiveContinent === 'suiyue'
                                    ? '須先解放玉田大陸並擊敗天使之眼方可進入第三章水月大陸'
                                    : effectiveContinent === 'sakuragaoka'
                                      ? '須先解放水月大陸並於雪風擊敗血月方可出征櫻丘大陸'
                                      : effectiveContinent === 'tanbetsu'
                                        ? '須先解放櫻丘大陸並於東原擊敗黑化的蕾娜方可出征坦別大陸'
                                        : '須先解放坦別大陸並於高平村擊敗森林之鹿方可出征八鹿大陸'
                    : '共濟會封鎖中：請先擊破前一地區即可立即解鎖'}
                </div>
              );
            }

            if (!teamCheck.valid) {
              return (
                <div className="space-y-2">
                  <div className="w-full py-3 px-3.5 rounded-xl bg-rose-950/80 border-2 border-rose-500/70 text-rose-200 text-xs font-bold space-y-1">
                    {teamCheck.bannedInTeam.length > 0 && (
                      <div>
                        目前隊伍包含本關禁止出戰角色：
                        <span className="text-amber-300">
                          {teamCheck.bannedInTeam.map((id) => HERO_MAP[id]?.name ?? id).join('、')}
                        </span>
                      </div>
                    )}
                    {teamCheck.missingRequired.length > 0 && (
                      <div>
                        本關必須編入英雄：
                        <span className="text-amber-300">
                          {teamCheck.missingRequired.map((id) => HERO_MAP[id]?.name ?? id).join('、')}
                        </span>
                      </div>
                    )}
                  </div>
                  {onGoTeamTab && (
                    <button
                      type="button"
                      onClick={onGoTeamTab}
                      className="w-full py-3 rounded-xl bg-sky-600 hover:bg-sky-500 text-white font-black text-sm cursor-pointer flex items-center justify-center gap-2"
                    >
                      <Users className="w-4 h-4" />
                      前往隊伍編成調整陣容
                    </button>
                  )}
                </div>
              );
            }

            return (
              <button
                type="button"
                data-start="true"
                onClick={() => onStartBattle(activeStage)}
                className="w-full py-4 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 font-black text-lg shadow-[0_5px_0_#92400e] cursor-pointer flex items-center justify-center gap-2"
              >
                <Swords className="w-5 h-5" />
                進軍：{activeStage.name}
              </button>
            );
          })()}
        </div>
      </div>
    </div>
  );
};

interface SpecialStagesViewProps {
  save: SaveData;
  onStartBattle: (stage: StageDef) => void;
}

export const SpecialStagesView: React.FC<SpecialStagesViewProps> = ({ save, onStartBattle }) => {
  const isDebug = save.settings.debugMode;

  return (
    <div className="space-y-8" data-testid="special-stages-view">
      {/* Header */}
      <div className="rounded-3xl bg-gradient-to-r from-rose-950/70 via-slate-900 to-amber-950/60 border border-rose-500/40 p-5 sm:p-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <div className="text-xs font-black text-amber-300 flex items-center gap-1.5">
              <Flame className="w-4 h-4 text-rose-400" />
              {CHAPTER_META.special.fullTitle}（完成三河市後永久開放）
            </div>
            <h2 className="text-2xl font-black text-white mt-1">共濟會金庫 & 五大特殊試煉關卡</h2>
            <p className="text-xs text-slate-300 mt-1">
              包含每日三難度共濟會金庫與五座高難度主題試煉戰場；雪怪僅於特殊關卡「都留」登場。
            </p>
          </div>
          {isDebug && (
            <span className="px-3 py-1 rounded-lg bg-amber-500/20 border border-amber-400 text-amber-300 text-xs font-black">
              Debug 模式：無視每日金庫次數限制
            </span>
          )}
        </div>
      </div>

      {/* Section 1: 共濟會金庫（簡單 / 普通 / 困難） */}
      <section className="space-y-3" data-testid="vault-stages-section">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h3 className="text-lg font-black text-amber-300 flex items-center gap-2">
            <Vault className="w-5 h-5" />
            共濟會金庫（每日每難度各限挑戰勝利 1 次）
          </h3>
          <span className="text-xs text-slate-400">
            只會出現原有遠征怪物 · 每天凌晨 00:00 重置次數
          </span>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {VAULT_STAGES.map((stage) => {
            const diffKey = stage.vaultDifficulty ?? 'easy';
            const clearedToday = isVaultDifficultyClearedToday(save, diffKey);
            const canPlay = isDebug || !clearedToday;
            const tone =
              diffKey === 'hard'
                ? 'border-rose-500/60 bg-gradient-to-b from-rose-950/60 to-slate-900'
                : diffKey === 'normal'
                  ? 'border-amber-500/60 bg-gradient-to-b from-amber-950/50 to-slate-900'
                  : 'border-emerald-500/60 bg-gradient-to-b from-emerald-950/45 to-slate-900';

            return (
              <div
                key={stage.id}
                data-testid={`vault-card-${diffKey}`}
                className={`rounded-2xl border-2 p-5 flex flex-col justify-between gap-4 ${tone}`}
              >
                <div className="space-y-2.5">
                  <div className="flex items-center justify-between gap-2">
                    <span className="px-2.5 py-0.5 rounded-lg bg-slate-950/80 border border-slate-700 text-xs font-black text-amber-300">
                      難度：{stage.difficultyLabel}
                    </span>
                    <span
                      className={`px-2 py-0.5 rounded text-[11px] font-black ${
                        clearedToday
                          ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-400/50'
                          : 'bg-sky-500/20 text-sky-200 border border-sky-400/50'
                      }`}
                    >
                      {clearedToday ? '今日已完成 (0/1)' : '今日可挑戰 (1/1)'}
                    </span>
                  </div>

                  <div>
                    <h4 className="font-black text-lg text-white">{stage.name}</h4>
                    <p className="text-xs text-amber-200/90 font-bold mt-0.5">
                      {stage.clearConditionText}
                    </p>
                  </div>

                  <p className="text-xs text-slate-300 leading-relaxed">{stage.storyIntro}</p>

                  <div className="rounded-xl bg-slate-950/75 border border-slate-800 p-3 space-y-1 text-xs">
                    <div className="font-bold text-slate-400">通關固定獎勵</div>
                    <div className="font-mono-num font-black text-amber-300 flex flex-wrap gap-2">
                      <span>+{stage.firstClearReward.gold} 金幣</span>
                      <span className="text-emerald-300">+{stage.firstClearReward.exp} 經驗</span>
                      <span className="text-sky-300">+{stage.firstClearReward.materials} 結晶</span>
                    </div>
                  </div>
                </div>

                <button
                  type="button"
                  disabled={!canPlay}
                  data-start={canPlay ? 'true' : undefined}
                  onClick={() => onStartBattle(stage)}
                  className="w-full py-3 rounded-xl bg-amber-500 hover:bg-amber-400 disabled:bg-slate-800 disabled:text-slate-500 text-slate-950 font-black text-sm cursor-pointer disabled:cursor-not-allowed flex items-center justify-center gap-1.5"
                >
                  <Swords className="w-4 h-4" />
                  {!clearedToday
                    ? `搶劫金庫（${stage.difficultyLabel}）`
                    : isDebug
                      ? 'Debug 測試挑戰'
                      : '今日已通關（明日重置）'}
                </button>
              </div>
            );
          })}
        </div>
      </section>

      {/* Section 2: 特殊高難度試煉 & 第三章終局試煉 */}
      <section className="space-y-3" data-testid="special-trials-section">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h3 className="text-lg font-black text-rose-300 flex items-center gap-2">
            <Swords className="w-5 h-5" />
            特殊高難度試煉（都留～寧和・惡魔密室・真無限挑戰）
          </h3>
          <span className="text-xs text-slate-400">不限每日次數 · 可重複挑戰鍛鍊戰術陣容</span>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {SPECIAL_STAGES.map((stage) => {
            const stageUnlocked = isStageUnlocked(stage, save);
            const cleared = save.clearedStages[stage.id];
            const uniqueBossAndKeyIds = Array.from(
              new Set(
                stage.waves
                  .filter(
                    (w) =>
                      w.isBossWave ||
                      w.enemyId === 'enemy_yeti' ||
                      w.enemyId === 'boss_black_hole',
                  )
                  .map((w) => w.enemyId),
              ),
            ).slice(0, 4);
            const expectedRw = cleared ? stage.repeatReward : stage.firstClearReward;
            const isTrueInfinite = Boolean(stage.isInfiniteMode);
            const isEvilRoom = stage.id === 'special-evil-room';
            const bestWave = save.trueInfiniteBestWave ?? 0;
            const bestTime = save.trueInfiniteBestTimeSec ?? 0;

            return (
              <div
                key={stage.id}
                data-testid={`special-stage-card-${stage.id}`}
                className={`rounded-2xl border-2 transition-colors p-5 flex flex-col justify-between gap-4 ${
                  !stageUnlocked
                    ? 'bg-slate-950/75 border-slate-800 opacity-75'
                    : isTrueInfinite
                      ? 'bg-gradient-to-br from-amber-950/50 via-slate-900 to-rose-950/50 border-amber-400/75 hover:border-amber-300'
                      : isEvilRoom
                        ? 'bg-gradient-to-br from-purple-950/55 via-slate-900 to-slate-950 border-purple-500/70 hover:border-purple-400'
                        : 'bg-slate-900/90 border-slate-700 hover:border-rose-400/70'
                }`}
              >
                <div className="space-y-3">
                  <div className="flex items-center justify-between gap-2">
                    <span
                      className={`px-2.5 py-0.5 rounded-lg border text-xs font-black ${
                        stage.difficultyLabel === '上'
                          ? 'bg-rose-500/20 border-rose-400 text-rose-200'
                          : stage.difficultyLabel === '中上'
                            ? 'bg-amber-500/20 border-amber-400 text-amber-200'
                            : 'bg-sky-500/20 border-sky-400 text-sky-200'
                      }`}
                    >
                      難度：{stage.difficultyLabel ?? '中'}
                    </span>
                    {!stageUnlocked ? (
                      <span className="px-2 py-0.5 rounded bg-rose-950/90 border border-rose-500/60 text-rose-300 text-[11px] font-black inline-flex items-center gap-1">
                        <Lock className="w-3 h-3" />
                        尚未解鎖
                      </span>
                    ) : isTrueInfinite ? (
                      <span className="px-2 py-0.5 rounded bg-amber-500/20 border border-amber-400/60 text-amber-300 text-[11px] font-black">
                        最佳紀錄：第 {bestWave} 波 · {Math.floor(bestTime / 60)}:
                        {String(bestTime % 60).padStart(2, '0')}
                      </span>
                    ) : cleared ? (
                      <span className="px-2 py-0.5 rounded bg-emerald-950/90 border border-emerald-500/50 text-emerald-300 text-[11px] font-black">
                        {cleared.bestRating} 級通關（已克 {cleared.clears} 次）
                      </span>
                    ) : (
                      <span className="px-2 py-0.5 rounded bg-slate-800 border border-slate-700 text-amber-300 text-[11px] font-bold">
                        尚未通關（享首次獎勵）
                      </span>
                    )}
                  </div>

                  <div>
                    <h4 className="font-black text-xl text-white">{stage.name}</h4>
                    <div className="text-xs font-bold text-rose-300 mt-0.5">
                      {stage.clearConditionText}
                    </div>
                  </div>

                  <p className="text-xs text-slate-300 leading-relaxed">{stage.storyIntro}</p>

                  {uniqueBossAndKeyIds.length > 0 && (
                    <div className="flex flex-wrap items-center gap-2 pt-1">
                      {uniqueBossAndKeyIds.map((eid) => {
                        const edef = ENEMY_MAP[eid];
                        if (!edef) return null;
                        return (
                          <div
                            key={eid}
                            className="flex items-center gap-2 rounded-xl bg-slate-950/80 border border-slate-800 px-2.5 py-1.5"
                          >
                            <EnemyAvatar enemyId={eid} size={34} />
                            <span className="text-[11px] font-bold text-slate-200">{edef.name}</span>
                          </div>
                        );
                      })}
                    </div>
                  )}

                  {!stageUnlocked && (
                    <div className="rounded-xl bg-rose-950/60 border border-rose-500/40 px-3 py-2 text-xs font-bold text-rose-200">
                      {isEvilRoom
                        ? '解鎖條件：於第三章・櫻丘大陸最終關「東原」擊敗「黑化的蕾娜」'
                        : '解鎖條件：通關第三章最終戰「共濟核心」擊敗「共濟之神」'}
                    </div>
                  )}

                  <div className="rounded-xl bg-slate-950/75 border border-slate-800 p-3 flex flex-wrap items-center justify-between gap-2 text-xs">
                    <span className="text-slate-400">
                      {isTrueInfinite ? '無限死鬥模式（戰敗亦計波數賞金）' : `要塞 ${stage.enemyBaseHp} HP`}
                    </span>
                    <span className="font-mono-num font-bold text-emerald-300">
                      +{expectedRw.gold}金 · +{expectedRw.exp}經驗 · +{expectedRw.materials}結晶
                    </span>
                  </div>
                </div>

                <button
                  type="button"
                  disabled={!stageUnlocked}
                  data-start={stageUnlocked ? 'true' : undefined}
                  onClick={() => onStartBattle(stage)}
                  className={`w-full py-3 rounded-xl font-black text-sm flex items-center justify-center gap-2 ${
                    !stageUnlocked
                      ? 'bg-slate-800 text-slate-500 cursor-not-allowed'
                      : isTrueInfinite
                        ? 'bg-amber-500 hover:bg-amber-400 text-slate-950 cursor-pointer shadow-[0_3px_0_#92400e]'
                        : 'bg-rose-600 hover:bg-rose-500 text-white cursor-pointer shadow-[0_3px_0_#881337]'
                  }`}
                >
                  {stageUnlocked ? (
                    <>
                      <Swords className="w-4 h-4" />
                      {isTrueInfinite ? '開啟無盡試煉' : `進軍試煉：${stage.placeName}`}
                    </>
                  ) : (
                    <>
                      <Lock className="w-4 h-4" />
                      尚未達成解鎖條件
                    </>
                  )}
                </button>
              </div>
            );
          })}
        </div>
      </section>
    </div>
  );
};

interface HeroesViewProps {
  save: SaveData;
  onLevelUp: (heroId: string) => void;
  onStarUp: (heroId: string) => void;
  onSkillUp: (heroId: string) => void;
  onUnlockHero: (heroId: string) => void;
  onSetLeader: (heroId: string) => void;
}

export const HeroesView: React.FC<HeroesViewProps> = ({
  save,
  onLevelUp,
  onStarUp,
  onSkillUp,
  onUnlockHero,
  onSetLeader,
}) => {
  const [filterClass, setFilterClass] = useState<'all' | HeroClass>('all');
  const [selectedId, setSelectedId] = useState<string>(save.leaderId);

  const isDebug = save.settings.debugMode;
  const maxHeroLevel = getMaxHeroLevel(save);
  const hasGoldenFrames = isGoldenFramesUnlocked(save);
  const filtered = HEROES.filter((h) => filterClass === 'all' || h.heroClass === filterClass);
  const selectedDef = HERO_MAP[selectedId] ?? HEROES[0];
  const selectedProg = getEffectiveHeroProgress(save, selectedDef.id);
  const effStats = getHeroEffectiveStats(selectedDef, selectedProg);
  const power = getHeroCombatPower(selectedDef, selectedProg);

  const selectedMaxStars = getHeroMaxStars(selectedDef);
  const selectedUpgradeable = canHeroUpgrade(selectedDef);

  const lvCost = getHeroLevelUpCost(selectedProg.level);
  const starCost = getHeroStarUpCost(selectedProg.stars);
  const skillCost = getHeroSkillUpCost(selectedProg.skillLevel);

  return (
    <div className="space-y-5">
      {/* Header + Class Filter (Reference 3 inspired) */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-2xl font-black text-white">英雄養成與名冊</h2>
          <p className="text-xs text-slate-300 mt-0.5">
            {isDebug
              ? `Debug 模式開啟中：全 ${HEROES.length} 位可升級英雄處於 Lv.${EXPANDED_MAX_HERO_LEVEL_50} / 最高星級（含阿莊 6★） / 技能 Lv.10 巔峰狀態！`
              : `目前等級上限 Lv.${maxHeroLevel}${
                  maxHeroLevel < EXPANDED_MAX_HERO_LEVEL
                    ? '（原南競技場 Lv.30 · 北関村 Lv.40 · 雪風 Lv.50）'
                    : maxHeroLevel < EXPANDED_MAX_HERO_LEVEL_40
                      ? '（已解鎖 Lv.30 · 北関村 Lv.40 · 雪風 Lv.50）'
                      : maxHeroLevel < EXPANDED_MAX_HERO_LEVEL_50
                        ? '（已解鎖 Lv.40 · 通關第三章水月大陸「雪風」解鎖 Lv.50）'
                        : '（已解鎖最終 Lv.50 傳說上限）'
                }`}
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-1.5 bg-slate-900 p-1 rounded-xl border border-slate-700">
          {(
            [
              ['all', '全部'],
              ['warrior', '戰士'],
              ['guardian', '守衛'],
              ['archer', '弓箭手'],
              ['mage', '法師'],
              ['assassin', '刺客'],
              ['summoner', '召喚師'],
              ['support', '輔助'],
            ] as const
          ).map(([val, label]) => (
            <button
              key={val}
              type="button"
              onClick={() => setFilterClass(val)}
              className={`px-3 py-1.5 rounded-lg text-xs font-bold cursor-pointer whitespace-nowrap ${
                filterClass === val
                  ? 'bg-amber-500 text-slate-950'
                  : 'text-slate-300 hover:text-white'
              }`}
            >
              {label}
            </button>
          ))}
        </div>
      </div>

      {/* 5-column-inspired Card Grid + Detail Drawer */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <div className="lg:col-span-7 grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-3">
          {filtered.map((hero) => {
            const prog = getEffectiveHeroProgress(save, hero.id);
            const cp = getHeroCombatPower(hero, prog);
            const active = selectedDef.id === hero.id;
            return (
              <button
                key={hero.id}
                type="button"
                onClick={() => setSelectedId(hero.id)}
                className={`rounded-2xl p-3 border-2 flex flex-col items-center text-center transition-all cursor-pointer ${
                  active
                    ? 'bg-slate-800 border-amber-400 shadow-[0_0_0_2px_rgba(251,191,36,0.3)]'
                    : prog.unlocked
                      ? 'bg-slate-800/75 border-slate-700 hover:border-slate-500'
                      : 'bg-slate-900/75 border-slate-800 opacity-65'
                }`}
              >
                <div className="relative">
                  <HeroAvatar heroId={hero.id} size={76} goldenFrame={hasGoldenFrames} />
                  {save.leaderId === hero.id && (
                    <span className="absolute -top-1.5 -right-1.5 bg-amber-400 text-slate-950 text-[10px] font-black px-1.5 py-0.5 rounded-md">
                      領隊
                    </span>
                  )}
                </div>

                {/* Star Rating */}
                <div className="flex items-center gap-0.5 mt-2 text-amber-400">
                  {Array.from({ length: getHeroMaxStars(hero) }).map((_, i) => (
                    <Star
                      key={i}
                      className={`w-3 h-3 ${i < prog.stars ? 'fill-current' : 'text-slate-600'}`}
                    />
                  ))}
                </div>

                <div className="font-black text-sm text-white mt-1 truncate w-full">{hero.name}</div>
                <div className="text-[11px] text-slate-300">
                  {prog.unlocked
                    ? !canHeroUpgrade(hero)
                      ? `固定兵器 · 戰力 ${cp}`
                      : `Lv.${prog.level}/${maxHeroLevel} · 戰力 ${cp}`
                    : `未解鎖 (${hero.unlockCostGold}金)`}
                </div>
              </button>
            );
          })}
        </div>

        {/* Selected Hero Upgrade Panel */}
        <div className="lg:col-span-5 rounded-2xl bg-slate-800/90 border border-slate-700 p-5 space-y-4">
          <div className="flex items-center gap-4 border-b border-slate-700 pb-4">
            <HeroAvatar heroId={selectedDef.id} size={84} goldenFrame={hasGoldenFrames} className="shrink-0" />
            <div className="min-w-0 flex-1">
              <div className="text-xs font-bold text-amber-400">
                {selectedDef.rarity} · {selectedDef.classLabel} · {selectedDef.element}
              </div>
              <h3 className="text-xl font-black text-white truncate">{selectedDef.name}</h3>
              <div className="text-xs text-slate-300">
                {selectedDef.title} · 獲得方式：{selectedDef.obtainText}
              </div>
              <div className="text-xs font-mono-num text-emerald-300 mt-1">
                綜合戰力：{power} · {selectedUpgradeable ? `等級上限：Lv.${maxHeroLevel}` : '固定 Lv.1（不可升級）'}
              </div>
            </div>
          </div>

          {selectedDef.tacticalTags.length > 0 && (
            <div className="flex flex-wrap items-center gap-1.5" data-testid="hero-tactical-tags">
              <span className="text-[11px] font-bold text-slate-400">剋制／特性：</span>
              {selectedDef.tacticalTags.map((tag) => (
                <span
                  key={tag}
                  className="px-2 py-0.5 rounded-md bg-sky-950/80 border border-sky-400/50 text-sky-200 text-[11px] font-bold"
                >
                  {tag}
                </span>
              ))}
            </div>
          )}

          <p className="text-xs text-slate-300 leading-relaxed bg-slate-900/60 rounded-xl p-2.5 border border-slate-700/70">
            {selectedDef.lore}
          </p>

          <div className="grid grid-cols-4 gap-2 text-center">
            <div className="bg-slate-900/80 rounded-xl p-2">
              <div className="text-[11px] text-slate-400">HP</div>
              <div className="text-sm font-black font-mono-num text-emerald-400">{effStats.hp}</div>
            </div>
            <div className="bg-slate-900/80 rounded-xl p-2">
              <div className="text-[11px] text-slate-400">ATK</div>
              <div className="text-sm font-black font-mono-num text-rose-400">{effStats.atk}</div>
            </div>
            <div className="bg-slate-900/80 rounded-xl p-2">
              <div className="text-[11px] text-slate-400">DEF</div>
              <div className="text-sm font-black font-mono-num text-sky-400">{effStats.def}</div>
            </div>
            <div className="bg-slate-900/80 rounded-xl p-2">
              <div className="text-[11px] text-slate-400">能量</div>
              <div className="text-sm font-black font-mono-num text-amber-300">{effStats.cost}</div>
            </div>
          </div>

          {selectedProg.unlocked ? (
            <div className="space-y-2.5">
              {!selectedUpgradeable && (
                <div className="rounded-xl bg-amber-950/50 border border-amber-400/60 px-3 py-2 text-xs font-bold text-amber-200">
                  戰略破城兵器・固定屬性不可升級（固定直接對敵方城堡造成 2000 傷害）
                </div>
              )}

              <button
                type="button"
                disabled={
                  !selectedUpgradeable ||
                  selectedProg.level >= maxHeroLevel ||
                  (!isDebug && (save.resources.gold < lvCost.gold || save.resources.expPool < lvCost.exp))
                }
                onClick={() => onLevelUp(selectedDef.id)}
                className="w-full py-2.5 px-4 rounded-xl bg-emerald-600 hover:bg-emerald-500 disabled:bg-slate-900 disabled:text-slate-500 text-white text-sm font-bold flex items-center justify-between cursor-pointer disabled:cursor-not-allowed"
              >
                <span className="flex items-center gap-1.5">
                  <ArrowUpCircle className="w-4 h-4" />
                  {!selectedUpgradeable
                    ? '固定兵器・無法提升等級'
                    : selectedProg.level >= maxHeroLevel
                      ? maxHeroLevel < EXPANDED_MAX_HERO_LEVEL
                        ? `已達目前上限 Lv.${maxHeroLevel}（原南競技場解鎖 Lv.30）`
                        : maxHeroLevel < EXPANDED_MAX_HERO_LEVEL_40
                          ? `已達目前上限 Lv.${maxHeroLevel}（北関村解鎖 Lv.40）`
                          : maxHeroLevel < EXPANDED_MAX_HERO_LEVEL_50
                            ? `已達目前上限 Lv.${maxHeroLevel}（雪風解鎖 Lv.50）`
                            : `已達滿級 (Lv.${maxHeroLevel})`
                      : `提升等級 (Lv.${selectedProg.level} → ${selectedProg.level + 1})`}
                </span>
                {selectedUpgradeable && selectedProg.level < maxHeroLevel && (
                  <span className="font-mono-num text-xs">
                    {isDebug ? 'Debug 免費' : `${lvCost.gold}金 / ${lvCost.exp}經驗`}
                  </span>
                )}
              </button>

              <button
                type="button"
                disabled={
                  !selectedUpgradeable ||
                  selectedProg.stars >= selectedMaxStars ||
                  (!isDebug && (save.resources.materials < starCost.materials || save.resources.gold < starCost.gold))
                }
                onClick={() => onStarUp(selectedDef.id)}
                className="w-full py-2.5 px-4 rounded-xl bg-amber-500 hover:bg-amber-400 disabled:bg-slate-900 disabled:text-slate-500 text-slate-950 disabled:text-slate-500 text-sm font-bold flex items-center justify-between cursor-pointer disabled:cursor-not-allowed"
              >
                <span className="flex items-center gap-1.5">
                  <Star className="w-4 h-4" />
                  {!selectedUpgradeable
                    ? '固定 5★ 兵器・無法升星'
                    : selectedProg.stars >= selectedMaxStars
                      ? selectedMaxStars === 6
                        ? '已達最高六星'
                        : '已達最高五星'
                      : `突破升星 (${selectedProg.stars}★ → ${selectedProg.stars + 1}★)`}
                </span>
                {selectedUpgradeable && selectedProg.stars < selectedMaxStars && (
                  <span className="font-mono-num text-xs">
                    {isDebug ? 'Debug 免費' : `${starCost.materials}結晶 / ${starCost.gold}金`}
                  </span>
                )}
              </button>

              <button
                type="button"
                disabled={
                  !selectedUpgradeable ||
                  selectedProg.skillLevel >= 10 ||
                  (!isDebug && (save.resources.materials < skillCost.materials || save.resources.gold < skillCost.gold))
                }
                onClick={() => onSkillUp(selectedDef.id)}
                className="w-full py-2.5 px-4 rounded-xl bg-sky-600 hover:bg-sky-500 disabled:bg-slate-900 disabled:text-slate-500 text-white text-sm font-bold flex items-center justify-between cursor-pointer disabled:cursor-not-allowed"
              >
                <span className="flex items-center gap-1.5">
                  <Sparkles className="w-4 h-4" />
                  {!selectedUpgradeable ? '固定兵器技能・無法強化' : `技能強化 (Lv.${selectedProg.skillLevel}/10)`}
                </span>
                {selectedUpgradeable && selectedProg.skillLevel < 10 && (
                  <span className="font-mono-num text-xs">
                    {isDebug ? 'Debug 免費' : `${skillCost.materials}結晶 / ${skillCost.gold}金`}
                  </span>
                )}
              </button>

              {save.leaderId !== selectedDef.id && (
                <button
                  type="button"
                  onClick={() => onSetLeader(selectedDef.id)}
                  className="w-full py-2 px-4 rounded-xl bg-slate-700 hover:bg-slate-600 text-slate-100 text-xs font-bold cursor-pointer"
                >
                  設為主力遠征領隊
                </button>
              )}
            </div>
          ) : (
            <div className="space-y-2.5">
              <p className="text-xs text-slate-300">
                可透過關卡解放加入（{selectedDef.obtainText}），或直接消耗金幣提前招募此英雄！
              </p>
              <button
                type="button"
                disabled={!isDebug && save.resources.gold < selectedDef.unlockCostGold}
                onClick={() => onUnlockHero(selectedDef.id)}
                className="w-full py-3 px-4 rounded-xl bg-amber-500 hover:bg-amber-400 disabled:bg-slate-900 disabled:text-slate-500 text-slate-950 font-black text-sm cursor-pointer disabled:cursor-not-allowed"
              >
                {isDebug ? 'Debug 免費解鎖' : `花費 ${selectedDef.unlockCostGold} 金幣立即招募`}
              </button>
            </div>
          )}

          {/* Skills Preview */}
          <div className="space-y-2 pt-2 border-t border-slate-700">
            {selectedDef.skills.map((sk) => {
              const unlockedSk =
                selectedProg.level >= sk.unlockLevel && selectedProg.stars >= sk.unlockStars;
              return (
                <div
                  key={sk.id}
                  className={`rounded-lg p-2.5 text-xs border ${
                    unlockedSk
                      ? 'bg-slate-900/70 border-slate-700 text-slate-200'
                      : 'bg-slate-950/60 border-slate-800 text-slate-500'
                  }`}
                >
                  <div className="flex items-center justify-between font-bold">
                    <span className={unlockedSk ? 'text-amber-300' : 'text-slate-500'}>{sk.name}</span>
                    <span>{unlockedSk ? '已啟用' : `需 Lv.${sk.unlockLevel} · ${sk.unlockStars}★`}</span>
                  </div>
                  <p className="mt-1">{sk.description}</p>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
};

interface TeamViewProps {
  save: SaveData;
  onToggleTeamMember: (heroId: string) => void;
}

export const TeamView: React.FC<TeamViewProps> = ({ save, onToggleTeamMember }) => {
  const unlockedHeroes = HEROES.filter((h) => getEffectiveHeroProgress(save, h.id).unlocked);
  const maxTeamSize = getMaxTeamSize(save);
  const hasGoldenFrames = isGoldenFramesUnlocked(save);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-2xl font-black text-white">遠征隊伍編成（最多 {maxTeamSize} 人）</h2>
          <p className="text-xs text-slate-300 mt-0.5">
            點擊下方英雄加入或移出戰場部署列，均衡搭配前排守衛、近戰輸出與遠程法師／輔助！
          </p>
        </div>
        {maxTeamSize < 7 ? (
          <span className="px-3 py-1 rounded-lg bg-slate-900 border border-slate-700 text-amber-300 text-xs font-bold">
            提示：通關第四戰役「維爾多市」後，出戰陣容上限將擴編為 7 人！
          </span>
        ) : maxTeamSize < EXPANDED_MAX_TEAM_SIZE_10 ? (
          <span className="px-3 py-1 rounded-lg bg-slate-900 border border-slate-700 text-amber-300 text-xs font-bold">
            提示：通關第三章・坦別大陸「神威村」後，出戰陣容上限將再擴編為 {EXPANDED_MAX_TEAM_SIZE_10} 人！
          </span>
        ) : null}
      </div>

      {/* Active Slots (5 -> 7 -> 10 after clearing 神威村) */}
      <div
        className={`grid gap-3 ${
          maxTeamSize >= 10
            ? 'grid-cols-2 sm:grid-cols-5'
            : maxTeamSize === 7
              ? 'grid-cols-2 sm:grid-cols-4 lg:grid-cols-7'
              : 'grid-cols-2 sm:grid-cols-5'
        }`}
      >
        {Array.from({ length: maxTeamSize }).map((_, idx) => {
          const heroId = save.team[idx];
          const def = heroId ? HERO_MAP[heroId] : null;
          const prog = heroId ? getEffectiveHeroProgress(save, heroId) : null;
          return (
            <div
              key={idx}
              className="rounded-2xl bg-slate-800/90 border-2 border-slate-700 p-3.5 flex flex-col items-center text-center min-h-[172px] justify-between"
            >
              <div className="text-xs font-bold text-slate-400">部署欄位 {idx + 1}</div>
              {def && prog ? (
                <>
                  <HeroAvatar heroId={def.id} size={64} goldenFrame={hasGoldenFrames} />
                  <div>
                    <div className="font-black text-sm text-white">{def.name}</div>
                    <div className="text-[11px] text-amber-300">
                      Lv.{prog.level} · {def.baseStats.cost} 能量
                    </div>
                  </div>
                  <button
                    type="button"
                    disabled={save.team.length <= 1}
                    onClick={() => onToggleTeamMember(def.id)}
                    className="w-full py-1.5 rounded-lg bg-rose-900/60 hover:bg-rose-800 disabled:opacity-40 text-rose-200 text-xs font-bold cursor-pointer"
                  >
                    移出隊伍
                  </button>
                </>
              ) : (
                <div className="my-auto text-xs text-slate-500 flex flex-col items-center gap-1">
                  <Users className="w-6 h-6" />
                  空置欄位
                </div>
              )}
            </div>
          );
        })}
      </div>

      {/* Unlocked Pool */}
      <div className="space-y-3">
        <h3 className="text-base font-bold text-slate-200">
          可出戰英雄名冊（{unlockedHeroes.length}/{HEROES.length}）
        </h3>
        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-3">
          {unlockedHeroes.map((h) => {
            const inTeam = save.team.includes(h.id);
            const prog = getEffectiveHeroProgress(save, h.id);
            return (
              <button
                key={h.id}
                type="button"
                onClick={() => onToggleTeamMember(h.id)}
                className={`p-3 rounded-xl border-2 text-left flex items-center gap-3 cursor-pointer transition-all ${
                  inTeam
                    ? 'bg-emerald-950/50 border-emerald-400'
                    : 'bg-slate-800/70 border-slate-700 hover:border-slate-500'
                }`}
              >
                <HeroAvatar heroId={h.id} size={54} goldenFrame={hasGoldenFrames} className="shrink-0" />
                <div className="min-w-0 flex-1">
                  <div className="font-black text-sm text-white truncate">{h.name}</div>
                  <div className="text-xs text-slate-300">
                    Lv.{prog.level} · {h.baseStats.cost} 能量
                  </div>
                  {h.tacticalTags.length > 0 && (
                    <div className="flex flex-wrap gap-1 mt-1">
                      {h.tacticalTags.slice(0, 2).map((tag) => (
                        <span
                          key={tag}
                          className="px-1.5 py-0.2 rounded bg-sky-950/90 border border-sky-500/40 text-sky-200 text-[10px] font-bold"
                        >
                          {tag}
                        </span>
                      ))}
                    </div>
                  )}
                  <div className="text-[11px] font-bold text-amber-300 mt-0.5">
                    {inTeam ? '已編入隊伍（點擊移出）' : '點擊加入隊伍'}
                  </div>
                </div>
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
};

interface QuestsViewProps {
  save: SaveData;
  onClaimQuest: (questId: string) => void;
}

export const QuestsView: React.FC<QuestsViewProps> = ({ save, onClaimQuest }) => {
  const [cat, setCat] = useState<'all' | 'main' | 'side' | 'achievement'>('all');
  const list = QUESTS.filter((q) => cat === 'all' || q.category === cat);

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-2xl font-black text-white">冒險任務與王國傳記</h2>
          <p className="text-xs text-slate-300 mt-0.5">推進主線劇情與各地區建設任務，領取豐厚遠征資源</p>
        </div>
        <div className="flex items-center gap-1 bg-slate-900 p-1 rounded-xl border border-slate-700">
          {(
            [
              ['all', '全部任務'],
              ['main', '主線劇情'],
              ['side', '地區事件'],
              ['achievement', '王國成就'],
            ] as const
          ).map(([id, label]) => (
            <button
              key={id}
              type="button"
              onClick={() => setCat(id)}
              className={`px-3 py-1.5 rounded-lg text-xs font-bold cursor-pointer ${
                cat === id ? 'bg-amber-500 text-slate-950' : 'text-slate-300 hover:text-white'
              }`}
            >
              {label}
            </button>
          ))}
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {list.map((q) => {
          const prog = getQuestProgress(q, save);
          return (
            <div
              key={q.id}
              className="rounded-2xl bg-slate-800/85 border border-slate-700 p-4 flex flex-col justify-between gap-3"
            >
              <div>
                <div className="flex items-center justify-between text-xs">
                  <span className="font-bold text-amber-300">
                    {q.category === 'main' ? '主線' : q.category === 'side' ? '支線' : '成就'} · {q.regionTag}
                  </span>
                  <span className="font-mono-num text-slate-300">
                    進度 {prog.current}/{prog.target}
                  </span>
                </div>
                <h3 className="font-black text-base text-white mt-1">{q.title}</h3>
                <p className="text-xs text-slate-300 mt-1 leading-relaxed">{q.description}</p>
              </div>

              <div className="flex items-center justify-between gap-3 pt-2 border-t border-slate-700/80">
                <div className="text-xs text-slate-200 font-mono-num">
                  +{q.rewardGold}金 · +{q.rewardExp}經驗 · +{q.rewardMaterials}結晶
                </div>
                {prog.claimed ? (
                  <span className="inline-flex items-center gap-1 text-xs font-bold text-emerald-400">
                    <CheckCircle2 className="w-4 h-4" />
                    已領取
                  </span>
                ) : prog.completed ? (
                  <button
                    type="button"
                    onClick={() => onClaimQuest(q.id)}
                    className="px-4 py-1.5 rounded-lg bg-amber-500 hover:bg-amber-400 text-slate-950 text-xs font-black cursor-pointer whitespace-nowrap"
                  >
                    領取獎勵
                  </button>
                ) : (
                  <span className="text-xs text-slate-500 font-bold">進行中</span>
                )}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};

interface ShopViewProps {
  save: SaveData;
  onBuyEnergyUpgrade: () => void;
  onBuyExpPack: () => void;
  onBuyMaterialPack: () => void;
  onBuyPotion: (potionId: PotionId) => void;
  onUnlockSpeed: (speed: 2 | 3 | 4) => void;
}

export const ShopView: React.FC<ShopViewProps> = ({
  save,
  onBuyEnergyUpgrade,
  onBuyExpPack,
  onBuyMaterialPack,
  onBuyPotion,
  onUnlockSpeed,
}) => {
  const isDebug = save.settings.debugMode;
  const energyUpgradeCost = 180 + (save.resources.energyCapLevel - 1) * 140;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-2xl font-black text-white">王國補給與藥水商店</h2>
          <p className="text-xs text-slate-300 mt-0.5">
            採購戰前戰術藥水、永久解鎖戰鬥倍速、升級戰場能量中樞與英雄養成物資
          </p>
        </div>
        {isDebug && (
          <span className="px-3 py-1 rounded-lg bg-amber-500/20 border border-amber-400 text-amber-300 text-xs font-black">
            Debug 模式無限資源生效中（∞）
          </span>
        )}
      </div>

      {/* Permanent Battle Speed Unlocks */}
      <div className="space-y-3" data-testid="speed-unlock-section">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h3 className="text-base font-black text-sky-300 flex items-center gap-2">
            <FastForward className="w-4 h-4" />
            戰鬥倍速永久解鎖（1x 預設開放，解鎖後可於戰鬥中自由切換）
          </h3>
          <span className="text-xs text-slate-400">
            持有：{isDebug ? '∞' : `${save.resources.gold} 金 · ${save.resources.expPool} 經驗 · ${save.resources.materials} 結晶`}
          </span>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {([2, 3, 4] as const).map((sp) => {
            const cost = SPEED_UNLOCK_COSTS[sp];
            const unlocked = isSpeedUnlocked(save, sp);
            const affordable =
              isDebug ||
              (save.resources.gold >= cost.gold &&
                save.resources.expPool >= cost.exp &&
                save.resources.materials >= cost.materials);

            return (
              <div
                key={sp}
                data-testid={`speed-unlock-card-${sp}x`}
                className={`rounded-2xl border-2 p-4 flex flex-col justify-between gap-3 ${
                  unlocked
                    ? 'bg-emerald-950/35 border-emerald-500/60'
                    : 'bg-slate-800/90 border-slate-700'
                }`}
              >
                <div className="space-y-1.5">
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-black text-lg text-white flex items-center gap-1.5">
                      <FastForward className="w-4 h-4 text-amber-300" />
                      {sp}x 戰鬥加速
                    </span>
                    <span
                      className={`px-2 py-0.5 rounded text-[11px] font-black ${
                        unlocked
                          ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-400/50'
                          : 'bg-slate-900 text-slate-300 border border-slate-700'
                      }`}
                    >
                      {unlocked ? '已永久解鎖' : '未解鎖'}
                    </span>
                  </div>
                  <div className="text-xs text-slate-300 font-mono-num">
                    解鎖需求：{cost.gold.toLocaleString()} 金幣 + {cost.exp.toLocaleString()} 經驗
                    {cost.materials > 0 ? ` + ${cost.materials.toLocaleString()} 技能結晶` : ''}
                  </div>
                </div>

                <button
                  type="button"
                  disabled={unlocked || !affordable}
                  onClick={() => onUnlockSpeed(sp)}
                  className="w-full py-2.5 rounded-xl bg-sky-600 hover:bg-sky-500 disabled:bg-slate-900 disabled:text-slate-500 text-white font-black text-xs sm:text-sm cursor-pointer disabled:cursor-not-allowed"
                >
                  {unlocked
                    ? `已解鎖 ${sp}x 倍速`
                    : isDebug
                      ? `Debug 免費解鎖 ${sp}x`
                      : affordable
                        ? `永久解鎖 ${sp}x 倍速`
                        : '資源不足'}
                </button>
              </div>
            );
          })}
        </div>
      </div>

      {/* Tactical Potion Shop */}
      <div className="space-y-3 pt-2 border-t border-slate-800" data-testid="potion-shop-section">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h3 className="text-base font-black text-amber-300 flex items-center gap-2">
            <FlaskConical className="w-4 h-4" />
            戰術藥水商店（進入關卡前可選擇攜帶）
          </h3>
          <span className="text-xs text-slate-400">每次出戰每種藥水消耗 1 瓶</span>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {POTION_DEFS.map((p) => {
            const owned = save.potions[p.id] ?? 0;
            const affordable = isDebug || save.resources.gold >= p.costGold;
            return (
              <div
                key={p.id}
                className="rounded-2xl bg-slate-800/90 border border-slate-700 p-4 flex flex-col justify-between gap-3"
              >
                <div className="space-y-2">
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <span
                        className="w-9 h-9 rounded-xl flex items-center justify-center text-slate-950 font-black shrink-0"
                        style={{ backgroundColor: p.accentColor }}
                      >
                        <FlaskConical className="w-5 h-5" />
                      </span>
                      <div>
                        <div className="font-black text-base text-white">{p.name}</div>
                        <div className="text-[11px] font-bold text-amber-300">{p.shortEffect}</div>
                      </div>
                    </div>
                    <span className="px-2.5 py-1 rounded-lg bg-slate-900 border border-slate-700 text-xs font-mono-num font-bold text-emerald-300 shrink-0">
                      持有 {owned}
                    </span>
                  </div>
                  <p className="text-xs text-slate-300 leading-relaxed">{p.description}</p>
                </div>

                <button
                  type="button"
                  disabled={!affordable}
                  onClick={() => onBuyPotion(p.id)}
                  className="w-full py-2.5 rounded-xl bg-amber-500 hover:bg-amber-400 disabled:bg-slate-900 disabled:text-slate-500 text-slate-950 disabled:text-slate-500 font-black text-xs sm:text-sm cursor-pointer disabled:cursor-not-allowed flex items-center justify-center gap-1.5"
                >
                  <Coins className="w-4 h-4" />
                  {isDebug ? 'Debug 免費領取 +1' : `購買 1 瓶（${p.costGold} 金幣）`}
                </button>
              </div>
            );
          })}
        </div>
      </div>

      {/* Kingdom Core & Training Supplies */}
      <div className="space-y-3 pt-2 border-t border-slate-800">
        <h3 className="text-base font-bold text-slate-200 flex items-center gap-2">
          <Zap className="w-4 h-4 text-sky-400" />
          王國核心強化與養成補給
        </h3>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {(() => {
            const maxEnergyCap = getMaxEnergyCapLevel(save);
            return (
              <div className="rounded-2xl bg-slate-800/90 border border-slate-700 p-5 flex flex-col justify-between gap-4">
                <div className="space-y-2">
                  <div className="w-11 h-11 rounded-xl bg-sky-500/20 border border-sky-400 flex items-center justify-center text-sky-300">
                    <Zap className="w-6 h-6" />
                  </div>
                  <h4 className="font-black text-lg text-white">強化王國能量核心</h4>
                  <p className="text-xs text-slate-300 leading-relaxed">
                    永久提升所有戰鬥的初始能量上限 (+55) 與每秒自動恢復速度 (+2.5/s)。目前等級 Lv.{save.resources.energyCapLevel} / Lv.{maxEnergyCap}
                    {maxEnergyCap < EXPANDED_ENERGY_CAP_LEVEL && '（解放玉田大陸「北関村」後可擴充 +10 級至 Lv.20）'}
                  </p>
                </div>
                <button
                  type="button"
                  disabled={
                    (!isDebug && save.resources.gold < energyUpgradeCost) ||
                    save.resources.energyCapLevel >= maxEnergyCap
                  }
                  onClick={onBuyEnergyUpgrade}
                  className="w-full py-2.5 rounded-xl bg-sky-600 hover:bg-sky-500 disabled:bg-slate-900 disabled:text-slate-500 text-white font-black text-sm cursor-pointer disabled:cursor-not-allowed"
                >
                  {save.resources.energyCapLevel >= maxEnergyCap
                    ? maxEnergyCap < EXPANDED_ENERGY_CAP_LEVEL
                      ? '已達目前上限 Lv.10（北関村解鎖 Lv.20）'
                      : '已達最高等級 Lv.20'
                    : isDebug
                      ? '免費升級（Debug 無限金）'
                      : `升級（${energyUpgradeCost} 金幣）`}
                </button>
              </div>
            );
          })()}

          <div className="rounded-2xl bg-slate-800/90 border border-slate-700 p-5 flex flex-col justify-between gap-4">
            <div className="space-y-2">
              <div className="w-11 h-11 rounded-xl bg-emerald-500/20 border border-emerald-400 flex items-center justify-center text-emerald-300">
                <FlaskConical className="w-6 h-6" />
              </div>
              <h4 className="font-black text-lg text-white">皇家經驗補給箱</h4>
              <p className="text-xs text-slate-300 leading-relaxed">
                購買後立即獲得 220 點英雄經驗藥水，快速培養主力隊伍等級！
              </p>
            </div>
            <button
              type="button"
              disabled={!isDebug && save.resources.gold < 120}
              onClick={onBuyExpPack}
              className="w-full py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 disabled:bg-slate-900 disabled:text-slate-500 text-white font-black text-sm cursor-pointer disabled:cursor-not-allowed"
            >
              {isDebug ? '免費購買（Debug 無限金）' : '購買（120 金幣）'}
            </button>
          </div>

          <div className="rounded-2xl bg-slate-800/90 border border-slate-700 p-5 flex flex-col justify-between gap-4">
            <div className="space-y-2">
              <div className="w-11 h-11 rounded-xl bg-amber-500/20 border border-amber-400 flex items-center justify-center text-amber-300">
                <Gem className="w-6 h-6" />
              </div>
              <h4 className="font-black text-lg text-white">魔導技能結晶包</h4>
              <p className="text-xs text-slate-300 leading-relaxed">
                獲得 6 顆技能結晶，用於英雄升星突破與強化奧義威力。
              </p>
            </div>
            <button
              type="button"
              disabled={!isDebug && save.resources.gold < 160}
              onClick={onBuyMaterialPack}
              className="w-full py-2.5 rounded-xl bg-amber-500 hover:bg-amber-400 disabled:bg-slate-900 disabled:text-slate-500 text-slate-950 disabled:text-slate-500 font-black text-sm cursor-pointer disabled:cursor-not-allowed"
            >
              {isDebug ? '免費購買（Debug 無限金）' : '購買（160 金幣）'}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

const COMPENDIUM_CAMPAIGN_LIST: ContinentId[] = [
  'shihe',
  'fisher',
  'gluka',
  'verdo',
  'nanping',
  'yuannan',
  'jiuhu',
  'yutian',
  'suiyue',
  'sakuragaoka',
  'tanbetsu',
  'yaka',
];

export const CompendiumView: React.FC<{ save: SaveData }> = ({ save }) => {
  const [tab, setTab] = useState<'heroes' | 'enemies'>('heroes');
  const [chapterFilter, setChapterFilter] = useState<'all' | 1 | 2 | 3 | 'special'>('all');
  const [campaignFilter, setCampaignFilter] = useState<'all' | ContinentId>('all');
  const hasGoldenFrames = isGoldenFramesUnlocked(save);

  const handleSelectChapter = (nextChapter: 'all' | 1 | 2 | 3 | 'special') => {
    setChapterFilter(nextChapter);
    if (
      nextChapter === 'special' ||
      (nextChapter !== 'all' &&
        campaignFilter !== 'all' &&
        CONTINENTS[campaignFilter].chapter !== nextChapter)
    ) {
      setCampaignFilter('all');
    }
  };

  const handleSelectCampaign = (nextCampaign: 'all' | ContinentId) => {
    setCampaignFilter(nextCampaign);
    if (nextCampaign !== 'all') {
      setChapterFilter(CONTINENTS[nextCampaign].chapter);
    }
  };

  const filteredHeroes = HEROES.filter((h) => {
    if (chapterFilter === 'special') return false;
    const ch = CONTINENTS[h.continent].chapter;
    if (chapterFilter !== 'all' && ch !== chapterFilter) return false;
    if (campaignFilter !== 'all' && h.continent !== campaignFilter) return false;
    return true;
  });

  const filteredEnemies = ENEMIES.filter((e) => {
    if (e.continent === 'all') return chapterFilter === 'all' && campaignFilter === 'all';
    if (e.continent === 'special') {
      return (chapterFilter === 'all' || chapterFilter === 'special') && campaignFilter === 'all';
    }
    if (chapterFilter === 'special') return false;
    const ch = CONTINENTS[e.continent].chapter;
    if (chapterFilter !== 'all' && ch !== chapterFilter) return false;
    if (campaignFilter !== 'all' && e.continent !== campaignFilter) return false;
    return true;
  });

  const visibleCampaignButtons =
    chapterFilter === 'special'
      ? []
      : COMPENDIUM_CAMPAIGN_LIST.filter(
          (cid) => chapterFilter === 'all' || CONTINENTS[cid].chapter === chapterFilter,
        );

  const discoveredEnemyCount = ENEMIES.filter(
    (e) => save.seenEnemies.includes(e.id) || save.defeatedBosses.includes(e.id),
  ).length;

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-2xl font-black text-white">正義軍團・共濟會情報圖鑑</h2>
          <p className="text-xs text-slate-300 mt-0.5">
            收錄十二大戰役與特殊關卡 {HEROES.length} 位正義軍團英雄與 {ENEMIES.length} 種共濟會敵軍（已遭遇解鎖 {discoveredEnemyCount}/{ENEMIES.length}）
          </p>
        </div>
        <div className="flex items-center gap-1 bg-slate-900 p-1 rounded-xl border border-slate-700">
          <button
            type="button"
            onClick={() => setTab('heroes')}
            className={`px-4 py-1.5 rounded-lg text-xs font-bold cursor-pointer ${
              tab === 'heroes' ? 'bg-amber-500 text-slate-950' : 'text-slate-300'
            }`}
          >
            正義軍團 ({HEROES.length})
          </button>
          <button
            type="button"
            onClick={() => setTab('enemies')}
            className={`px-4 py-1.5 rounded-lg text-xs font-bold cursor-pointer ${
              tab === 'enemies' ? 'bg-amber-500 text-slate-950' : 'text-slate-300'
            }`}
          >
            共濟會階級 ({discoveredEnemyCount}/{ENEMIES.length})
          </button>
        </div>
      </div>

      {/* Chapter & Campaign Filters */}
      <div className="rounded-2xl bg-slate-900/90 border border-slate-700 p-3 space-y-2">
        <div className="flex flex-wrap items-center gap-1.5">
          <span className="text-[11px] font-bold text-slate-400 mr-1">章節篩選：</span>
          {(
            [
              ['all', '全部章節'],
              [1, '第一章・斯和起源（1-5 戰役）'],
              [2, '第二章・原南之役（6-8 戰役）'],
              [3, '第三章・北伐之戰（9-12 戰役）'],
              ['special', '特殊關卡（都留・惡魔密室）'],
            ] as const
          ).map(([val, label]) => (
            <button
              key={String(val)}
              type="button"
              onClick={() => handleSelectChapter(val)}
              className={`px-3 py-1 rounded-lg text-xs font-bold cursor-pointer ${
                chapterFilter === val
                  ? 'bg-sky-500 text-slate-950'
                  : 'bg-slate-800 text-slate-300 hover:text-white'
              }`}
            >
              {label}
            </button>
          ))}
        </div>

        <div className="flex flex-wrap items-center gap-1.5 pt-2 border-t border-slate-800">
          <span className="text-[11px] font-bold text-slate-400 mr-1">戰役地圖：</span>
          <button
            type="button"
            onClick={() => handleSelectCampaign('all')}
            className={`px-2.5 py-1 rounded-lg text-xs font-bold cursor-pointer ${
              campaignFilter === 'all'
                ? 'bg-amber-500 text-slate-950'
                : 'bg-slate-800 text-slate-300 hover:text-white'
            }`}
          >
            全部戰役
          </button>
          {visibleCampaignButtons.map((cid) => (
            <button
              key={cid}
              type="button"
              onClick={() => handleSelectCampaign(cid)}
              className={`px-2.5 py-1 rounded-lg text-xs font-bold cursor-pointer ${
                campaignFilter === cid
                  ? 'bg-amber-500 text-slate-950'
                  : 'bg-slate-800 text-slate-300 hover:text-white'
              }`}
            >
              {CONTINENTS[cid].name}
            </button>
          ))}
        </div>
      </div>

      {tab === 'heroes' ? (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {filteredHeroes.map((h) => {
            const unlocked = getEffectiveHeroProgress(save, h.id).unlocked;
            return (
              <div
                key={h.id}
                className="rounded-2xl bg-slate-800/85 border border-slate-700 p-4 flex items-start gap-4"
              >
                <HeroAvatar heroId={h.id} size={72} goldenFrame={hasGoldenFrames} className="shrink-0" />
                <div className="space-y-1 flex-1 min-w-0">
                  <div className="flex flex-wrap items-center gap-2 text-xs">
                    <span className="px-2 py-0.5 rounded bg-slate-900 border border-slate-700 text-sky-300 font-bold">
                      {CONTINENTS[h.continent].name}
                    </span>
                    <span className="font-bold text-amber-300">{h.initialStars}★</span>
                    <span>·</span>
                    <span className="font-mono-num text-sky-300 font-bold">
                      {h.baseStats.cost} 能量
                    </span>
                    <span>·</span>
                    <span className={unlocked ? 'text-emerald-400 font-bold' : 'text-slate-400'}>
                      {unlocked ? '已歸隊' : '待招募'}
                    </span>
                  </div>
                  <h3 className="font-black text-base text-white">
                    {h.name} — {h.title}
                  </h3>
                  {h.tacticalTags.length > 0 && (
                    <div className="flex flex-wrap gap-1 pt-0.5">
                      {h.tacticalTags.map((tag) => (
                        <span
                          key={tag}
                          className="px-1.5 py-0.2 rounded bg-sky-950/90 border border-sky-500/40 text-sky-200 text-[10px] font-bold"
                        >
                          {tag}
                        </span>
                      ))}
                    </div>
                  )}
                  <div className="text-[11px] font-bold text-amber-200/90">
                    獲得方式：{h.obtainText} · 功能：{h.skills[0]?.description}
                  </div>
                  <p className="text-xs text-slate-300 leading-relaxed">{h.lore}</p>
                </div>
              </div>
            );
          })}
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {filteredEnemies.map((e) => {
            const defeated = save.defeatedBosses.includes(e.id);
            const discovered = save.seenEnemies.includes(e.id) || defeated;
            if (!discovered) {
              return (
                <div
                  key={e.id}
                  data-testid={`compendium-enemy-unknown-${e.id}`}
                  className="rounded-2xl bg-slate-900/80 border border-slate-800 p-4 flex items-start gap-4 opacity-80"
                >
                  <div className="w-16 h-16 rounded-2xl bg-slate-950 border-2 border-slate-700 flex items-center justify-center text-slate-500 shrink-0">
                    <HelpCircle className="w-8 h-8" />
                  </div>
                  <div className="space-y-1 flex-1 min-w-0">
                    <div className="flex flex-wrap items-center gap-2 text-xs">
                      <span className="px-2 py-0.5 rounded-md bg-slate-950 border border-slate-700 text-slate-400 font-black">
                        {e.isBoss ? '??? Boss' : '未知敵軍'}
                      </span>
                      <span className="px-2 py-0.5 rounded-md bg-slate-950 border border-slate-800 text-slate-500 font-bold">
                        初次登場：???
                      </span>
                      <span className="font-mono-num text-slate-500">HP ??? / ATK ???</span>
                    </div>
                    <h3 className="font-black text-base text-slate-400 flex items-center gap-1.5">
                      <Lock className="w-3.5 h-3.5 text-slate-500 shrink-0" />
                      <span>???</span>
                    </h3>
                    <p className="text-xs text-slate-500 leading-relaxed">
                      尚未遭遇 · 於戰場首度交鋒後解鎖情報與弱點能力紀錄
                    </p>
                  </div>
                </div>
              );
            }

            return (
              <div
                key={e.id}
                data-testid={`compendium-enemy-${e.id}`}
                className="rounded-2xl bg-slate-800/85 border border-slate-700 p-4 flex items-start gap-4"
              >
                <EnemyAvatar enemyId={e.id} size={64} />
                <div className="space-y-1 flex-1 min-w-0">
                  <div className="flex flex-wrap items-center gap-2 text-xs">
                    <span
                      className={`px-2 py-0.5 rounded-md font-black ${
                        e.rank === 'supreme'
                          ? 'bg-purple-950 text-purple-200 border border-purple-400/60'
                          : e.rank === 'general'
                            ? 'bg-rose-950 text-rose-300 border border-rose-500/60'
                            : e.rank === 'commander'
                              ? 'bg-amber-950 text-amber-300 border border-amber-500/60'
                              : e.rank === 'elite'
                                ? 'bg-sky-950 text-sky-300'
                                : 'bg-slate-900 text-slate-300'
                      }`}
                    >
                      {e.rankLabel}
                    </span>
                    <span className="px-2 py-0.5 rounded-md bg-slate-900 border border-slate-700 text-amber-300 font-bold">
                      初次登場：{e.firstAppearance}
                    </span>
                    <span className="font-mono-num text-slate-300">
                      HP {e.hp} / ATK {e.atk}
                    </span>
                  </div>
                  <h3 className="font-black text-base text-white flex items-center gap-1.5">
                    <Shield className="w-3.5 h-3.5 text-rose-400 shrink-0" />
                    <span className="truncate">{e.name}</span>
                    {e.isBoss && defeated && (
                      <span className="text-[11px] font-bold text-emerald-400 ml-auto shrink-0">
                        已擊破
                      </span>
                    )}
                  </h3>
                  <p className="text-xs text-slate-300 leading-relaxed">{e.description}</p>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};

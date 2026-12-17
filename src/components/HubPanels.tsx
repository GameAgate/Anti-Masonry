import React, { useState } from 'react';
import { ContinentId, HeroClass, PotionId, RegionDef, SaveData, StageDef } from '../types/game';
import { CONTINENTS, REGIONS, STAGES } from '../data/world';
import { HEROES, HERO_MAP } from '../data/heroes';
import { ENEMIES, ENEMY_MAP } from '../data/enemies';
import { QUESTS } from '../data/quests';
import {
  EXPANDED_MAX_HERO_LEVEL,
  getEffectiveHeroProgress,
  getHeroCombatPower,
  getHeroEffectiveStats,
  getHeroLevelUpCost,
  getHeroMaxStars,
  getHeroSkillUpCost,
  getHeroStarUpCost,
  getMaxHeroLevel,
  getMaxTeamSize,
  getQuestProgress,
  getRegionStatus,
  isContinentUnlocked,
  isRegionUnlocked,
  isStageUnlocked,
  POTION_DEFS,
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
} from 'lucide-react';

interface WorldMapViewProps {
  save: SaveData;
  onSelectContinent: (c: ContinentId) => void;
  onStartBattle: (stage: StageDef) => void;
}

export const WorldMapView: React.FC<WorldMapViewProps> = ({
  save,
  onSelectContinent,
  onStartBattle,
}) => {
  const [selectedContinent, setSelectedContinent] = useState<ContinentId>(save.continent);
  const continentRegions = REGIONS.filter((r) => r.continent === selectedContinent).sort(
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

  const activeStage: StageDef =
    regionStages.find((s) => s.id === selectedStageId) ?? regionStages[0];

  const continent = CONTINENTS[selectedContinent];
  const isPreviewLocked = !isContinentUnlocked(selectedContinent, save);

  const handleSwitchContinent = (cid: ContinentId) => {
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

  return (
    <div className="space-y-6">
      {/* Continent Switcher + Liberation Progress */}
      <div className="space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="text-2xl font-black text-white">王國遠征戰略地圖（第一章 & 第二章）</h2>
            <p className="text-xs text-slate-300 mt-0.5">
              已解放{' '}
              <span className="font-mono-num font-bold text-emerald-300">
                {save.liberatedRegions.length} / {REGIONS.length}
              </span>{' '}
              個地區 · 每區只需激戰 1 場即可光復前進 · Boss 關卡享 10 倍獎勵 · 重複通關獎勵 -30%
            </p>
          </div>
        </div>

        <div
          data-testid="campaign-switcher"
          className="bg-slate-900/95 p-2.5 rounded-2xl border border-slate-700 space-y-2"
        >
          {/* Row 1: Chapter 1 Campaigns */}
          <div className="flex items-center gap-1.5 overflow-x-auto pb-0.5">
            <span className="px-2.5 py-1 text-[11px] font-black text-sky-300 bg-sky-950/80 rounded-lg border border-sky-500/40 whitespace-nowrap shrink-0">
              第一章
            </span>
            {(['shihe', 'fisher', 'gluka', 'verdo', 'nanping'] as ContinentId[]).map((cid) => {
              const locked = !isContinentUnlocked(cid, save);
              const shortLabel = CONTINENTS[cid].campaignLabel.replace(/^第一章・/, '');
              return (
                <button
                  key={cid}
                  type="button"
                  onClick={() => handleSwitchContinent(cid)}
                  className={`px-2.5 py-1.5 rounded-lg text-xs font-bold cursor-pointer transition-colors whitespace-nowrap shrink-0 flex items-center gap-1.5 ${
                    selectedContinent === cid
                      ? 'bg-amber-500 text-slate-950'
                      : locked
                        ? 'bg-slate-800/60 text-slate-400 hover:text-slate-200'
                        : 'bg-slate-800/80 text-slate-200 hover:text-white hover:bg-slate-700'
                  }`}
                >
                  {locked && (
                    <Lock
                      className={`w-3.5 h-3.5 ${
                        selectedContinent === cid ? 'text-slate-950' : 'text-rose-400'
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

          {/* Row 2: Chapter 2 Campaigns */}
          <div className="flex items-center gap-1.5 pt-2 border-t border-slate-800 overflow-x-auto pb-0.5">
            <span className="px-2.5 py-1 text-[11px] font-black text-purple-300 bg-purple-950/80 rounded-lg border border-purple-500/40 whitespace-nowrap shrink-0">
              第二章
            </span>
            {(['yuannan', 'jiuhu'] as ContinentId[]).map((cid) => {
              const locked = !isContinentUnlocked(cid, save);
              const shortLabel = CONTINENTS[cid].campaignLabel.replace(/^第二章・/, '');
              return (
                <button
                  key={cid}
                  type="button"
                  onClick={() => handleSwitchContinent(cid)}
                  className={`px-2.5 py-1.5 rounded-lg text-xs font-bold cursor-pointer transition-colors whitespace-nowrap shrink-0 flex items-center gap-1.5 ${
                    selectedContinent === cid
                      ? 'bg-amber-500 text-slate-950'
                      : locked
                        ? 'bg-slate-800/60 text-slate-400 hover:text-slate-200'
                        : 'bg-slate-800/80 text-slate-200 hover:text-white hover:bg-slate-700'
                  }`}
                >
                  {locked && (
                    <Lock
                      className={`w-3.5 h-3.5 ${
                        selectedContinent === cid ? 'text-slate-950' : 'text-rose-400'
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
                {continent.chapter === 2 ? '第二章・' : '第一章・'}
                {continent.campaignLabel}「{continent.name}」尚未解鎖
              </div>
              <div className="text-xs text-rose-200/80 mt-0.5">
                {selectedContinent === 'fisher'
                  ? '必須先解放斯和大陸全部 9 大地區並於三河市擊敗 Boss「斯和不明飛獸」，方能啟航前往費雪大陸！'
                  : selectedContinent === 'gluka'
                    ? '必須先完成費雪大陸 5 大地區並於天童町摧毀 Boss「共濟會之眼」，方能踏入格魯卡大陸！'
                    : selectedContinent === 'verdo'
                      ? '必須先完成格魯卡大陸 3 大地區並於平松町擊敗 Boss「黑化版Wujim」，方能踏入第四戰役「維爾多府」！'
                      : selectedContinent === 'nanping'
                        ? '必須先完成維爾多府 7 大地區並於北維爾多市擊敗 Boss「異化的湯瑪斯」，方能踏入第五戰役「南平縣」！'
                        : selectedContinent === 'yuannan'
                          ? '必須先完成第一章全 31 關並於南平縣大屯火山擊敗第一章最終 Boss「英國佬」，方能進入第二章「原南府」！'
                          : '必須先完成原南府 6 大地區並於原南競技場擊敗 Boss「原南之龍」，方能踏入第七戰役「久互縣」！'}
              </div>
            </div>
          </div>
          <button
            type="button"
            onClick={() =>
              handleSwitchContinent(
                save.jiuhuUnlocked
                  ? 'jiuhu'
                  : save.yuannanUnlocked
                    ? 'yuannan'
                    : save.nanpingUnlocked
                      ? 'nanping'
                      : save.verdoUnlocked
                        ? 'verdo'
                        : save.glukaUnlocked
                          ? 'gluka'
                          : save.fisherUnlocked
                            ? 'fisher'
                            : 'shihe',
              )
            }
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

          {isRegionUnlocked(activeRegion, save) && isStageUnlocked(activeStage, save) ? (
            <button
              type="button"
              data-start="true"
              onClick={() => onStartBattle(activeStage)}
              className="w-full py-4 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 font-black text-lg shadow-[0_5px_0_#92400e] cursor-pointer flex items-center justify-center gap-2"
            >
              <Swords className="w-5 h-5" />
              進軍：{activeStage.name}
            </button>
          ) : (
            <div className="w-full py-3.5 rounded-xl bg-slate-900 border border-rose-800/60 text-rose-300 text-xs sm:text-sm font-bold text-center px-3">
              {isPreviewLocked
                ? selectedContinent === 'fisher'
                  ? '須先解放斯和大陸全部 9 大地區方可出征費雪大陸'
                  : selectedContinent === 'gluka'
                    ? '須先解放費雪大陸全部 5 大地區方可出征格魯卡大陸'
                    : selectedContinent === 'verdo'
                      ? '須先解放格魯卡大陸全部 3 大地區方可出征維爾多府'
                      : selectedContinent === 'nanping'
                        ? '須先解放維爾多府全部 7 大地區方可出征南平縣'
                        : selectedContinent === 'yuannan'
                          ? '須先解放南平縣全部 7 大地區並擊敗英國佬方可進入第二章原南府'
                          : '須先解放原南府全部 6 大地區並擊敗原南之龍方可出征久互縣'
                : '共濟會封鎖中：請先擊破前一地區即可立即解鎖'}
            </div>
          )}
        </div>
      </div>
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
  const filtered = HEROES.filter((h) => filterClass === 'all' || h.heroClass === filterClass);
  const selectedDef = HERO_MAP[selectedId] ?? HEROES[0];
  const selectedProg = getEffectiveHeroProgress(save, selectedDef.id);
  const effStats = getHeroEffectiveStats(selectedDef, selectedProg);
  const power = getHeroCombatPower(selectedDef, selectedProg);

  const selectedMaxStars = getHeroMaxStars(selectedDef);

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
              ? `Debug 模式開啟中：全 ${HEROES.length} 位英雄已自動解鎖並處於 Lv.${EXPANDED_MAX_HERO_LEVEL} / 最高星級（含阿莊 6★） / 技能 Lv.10 巔峰狀態！`
              : `目前等級上限 Lv.${maxHeroLevel}${maxHeroLevel < EXPANDED_MAX_HERO_LEVEL ? '（通關「原南競技場」可解鎖至 Lv.30）' : '（已解鎖 Lv.30 巔峰培養）'}`}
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
                  <HeroAvatar heroId={hero.id} size={76} />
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
                  {prog.unlocked ? `Lv.${prog.level}/${maxHeroLevel} · 戰力 ${cp}` : `未解鎖 (${hero.unlockCostGold}金)`}
                </div>
              </button>
            );
          })}
        </div>

        {/* Selected Hero Upgrade Panel */}
        <div className="lg:col-span-5 rounded-2xl bg-slate-800/90 border border-slate-700 p-5 space-y-4">
          <div className="flex items-center gap-4 border-b border-slate-700 pb-4">
            <HeroAvatar heroId={selectedDef.id} size={84} className="shrink-0" />
            <div className="min-w-0 flex-1">
              <div className="text-xs font-bold text-amber-400">
                {selectedDef.rarity} · {selectedDef.classLabel} · {selectedDef.element}
              </div>
              <h3 className="text-xl font-black text-white truncate">{selectedDef.name}</h3>
              <div className="text-xs text-slate-300">
                {selectedDef.title} · 獲得方式：{selectedDef.obtainText}
              </div>
              <div className="text-xs font-mono-num text-emerald-300 mt-1">
                綜合戰力：{power} · 等級上限：Lv.{maxHeroLevel}
              </div>
            </div>
          </div>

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
              <button
                type="button"
                disabled={
                  selectedProg.level >= maxHeroLevel ||
                  (!isDebug && (save.resources.gold < lvCost.gold || save.resources.expPool < lvCost.exp))
                }
                onClick={() => onLevelUp(selectedDef.id)}
                className="w-full py-2.5 px-4 rounded-xl bg-emerald-600 hover:bg-emerald-500 disabled:bg-slate-900 disabled:text-slate-500 text-white text-sm font-bold flex items-center justify-between cursor-pointer disabled:cursor-not-allowed"
              >
                <span className="flex items-center gap-1.5">
                  <ArrowUpCircle className="w-4 h-4" />
                  {selectedProg.level >= maxHeroLevel
                    ? maxHeroLevel < EXPANDED_MAX_HERO_LEVEL
                      ? `已達目前上限 Lv.${maxHeroLevel}（通關原南競技場解鎖 Lv.30）`
                      : `已達滿級 (Lv.${maxHeroLevel})`
                    : `提升等級 (Lv.${selectedProg.level} → ${selectedProg.level + 1})`}
                </span>
                {selectedProg.level < maxHeroLevel && (
                  <span className="font-mono-num text-xs">
                    {isDebug ? 'Debug 免費' : `${lvCost.gold}金 / ${lvCost.exp}經驗`}
                  </span>
                )}
              </button>

              <button
                type="button"
                disabled={
                  selectedProg.stars >= selectedMaxStars ||
                  (!isDebug && (save.resources.materials < starCost.materials || save.resources.gold < starCost.gold))
                }
                onClick={() => onStarUp(selectedDef.id)}
                className="w-full py-2.5 px-4 rounded-xl bg-amber-500 hover:bg-amber-400 disabled:bg-slate-900 disabled:text-slate-500 text-slate-950 disabled:text-slate-500 text-sm font-bold flex items-center justify-between cursor-pointer disabled:cursor-not-allowed"
              >
                <span className="flex items-center gap-1.5">
                  <Star className="w-4 h-4" />
                  {selectedProg.stars >= selectedMaxStars
                    ? selectedMaxStars === 6
                      ? '已達最高六星'
                      : '已達最高五星'
                    : `突破升星 (${selectedProg.stars}★ → ${selectedProg.stars + 1}★)`}
                </span>
                {selectedProg.stars < selectedMaxStars && (
                  <span className="font-mono-num text-xs">
                    {isDebug ? 'Debug 免費' : `${starCost.materials}結晶 / ${starCost.gold}金`}
                  </span>
                )}
              </button>

              <button
                type="button"
                disabled={
                  selectedProg.skillLevel >= 10 ||
                  (!isDebug && (save.resources.materials < skillCost.materials || save.resources.gold < skillCost.gold))
                }
                onClick={() => onSkillUp(selectedDef.id)}
                className="w-full py-2.5 px-4 rounded-xl bg-sky-600 hover:bg-sky-500 disabled:bg-slate-900 disabled:text-slate-500 text-white text-sm font-bold flex items-center justify-between cursor-pointer disabled:cursor-not-allowed"
              >
                <span className="flex items-center gap-1.5">
                  <Sparkles className="w-4 h-4" />
                  技能強化 (Lv.{selectedProg.skillLevel}/10)
                </span>
                {selectedProg.skillLevel < 10 && (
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

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-2xl font-black text-white">遠征隊伍編成（最多 {maxTeamSize} 人）</h2>
          <p className="text-xs text-slate-300 mt-0.5">
            點擊下方英雄加入或移出戰場部署列，均衡搭配前排守衛、近戰輸出與遠程法師／輔助！
          </p>
        </div>
        {maxTeamSize < 7 && (
          <span className="px-3 py-1 rounded-lg bg-slate-900 border border-slate-700 text-amber-300 text-xs font-bold">
            提示：通關第四戰役「維爾多市」後，出戰陣容上限將擴編為 7 人！
          </span>
        )}
      </div>

      {/* Active Slots (5 -> 7 after clearing 維爾多市) */}
      <div
        className={`grid gap-3 ${
          maxTeamSize === 7 ? 'grid-cols-2 sm:grid-cols-4 lg:grid-cols-7' : 'grid-cols-2 sm:grid-cols-5'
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
                  <HeroAvatar heroId={def.id} size={64} />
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
                <HeroAvatar heroId={h.id} size={54} className="shrink-0" />
                <div className="min-w-0 flex-1">
                  <div className="font-black text-sm text-white truncate">{h.name}</div>
                  <div className="text-xs text-slate-300">
                    Lv.{prog.level} · {h.baseStats.cost} 能量
                  </div>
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
}

export const ShopView: React.FC<ShopViewProps> = ({
  save,
  onBuyEnergyUpgrade,
  onBuyExpPack,
  onBuyMaterialPack,
  onBuyPotion,
}) => {
  const isDebug = save.settings.debugMode;
  const energyUpgradeCost = 180 + (save.resources.energyCapLevel - 1) * 140;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-2xl font-black text-white">王國補給與藥水商店</h2>
          <p className="text-xs text-slate-300 mt-0.5">採購戰前戰術藥水、升級戰場能量中樞與英雄養成物資</p>
        </div>
        {isDebug && (
          <span className="px-3 py-1 rounded-lg bg-amber-500/20 border border-amber-400 text-amber-300 text-xs font-black">
            Debug 模式無限金幣生效中（∞）
          </span>
        )}
      </div>

      {/* Tactical Potion Shop */}
      <div className="space-y-3" data-testid="potion-shop-section">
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
          <div className="rounded-2xl bg-slate-800/90 border border-slate-700 p-5 flex flex-col justify-between gap-4">
            <div className="space-y-2">
              <div className="w-11 h-11 rounded-xl bg-sky-500/20 border border-sky-400 flex items-center justify-center text-sky-300">
                <Zap className="w-6 h-6" />
              </div>
              <h4 className="font-black text-lg text-white">強化王國能量核心</h4>
              <p className="text-xs text-slate-300 leading-relaxed">
                永久提升所有戰鬥的初始能量上限 (+55) 與每秒自動恢復速度 (+2.5/s)。目前等級 Lv.{save.resources.energyCapLevel}
              </p>
            </div>
            <button
              type="button"
              disabled={(!isDebug && save.resources.gold < energyUpgradeCost) || save.resources.energyCapLevel >= 10}
              onClick={onBuyEnergyUpgrade}
              className="w-full py-2.5 rounded-xl bg-sky-600 hover:bg-sky-500 disabled:bg-slate-900 disabled:text-slate-500 text-white font-black text-sm cursor-pointer disabled:cursor-not-allowed"
            >
              {save.resources.energyCapLevel >= 10
                ? '已達最高等級'
                : isDebug
                  ? '免費升級（Debug 無限金）'
                  : `升級（${energyUpgradeCost} 金幣）`}
            </button>
          </div>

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
];

export const CompendiumView: React.FC<{ save: SaveData }> = ({ save }) => {
  const [tab, setTab] = useState<'heroes' | 'enemies'>('heroes');
  const [chapterFilter, setChapterFilter] = useState<'all' | 1 | 2>('all');
  const [campaignFilter, setCampaignFilter] = useState<'all' | ContinentId>('all');

  const handleSelectChapter = (nextChapter: 'all' | 1 | 2) => {
    setChapterFilter(nextChapter);
    if (
      nextChapter !== 'all' &&
      campaignFilter !== 'all' &&
      CONTINENTS[campaignFilter].chapter !== nextChapter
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
    const ch = CONTINENTS[h.continent].chapter;
    if (chapterFilter !== 'all' && ch !== chapterFilter) return false;
    if (campaignFilter !== 'all' && h.continent !== campaignFilter) return false;
    return true;
  });

  const filteredEnemies = ENEMIES.filter((e) => {
    if (e.continent === 'all') return chapterFilter === 'all' && campaignFilter === 'all';
    const ch = CONTINENTS[e.continent].chapter;
    if (chapterFilter !== 'all' && ch !== chapterFilter) return false;
    if (campaignFilter !== 'all' && e.continent !== campaignFilter) return false;
    return true;
  });

  const visibleCampaignButtons = COMPENDIUM_CAMPAIGN_LIST.filter(
    (cid) => chapterFilter === 'all' || CONTINENTS[cid].chapter === chapterFilter,
  );

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-2xl font-black text-white">正義軍團・共濟會情報圖鑑</h2>
          <p className="text-xs text-slate-300 mt-0.5">
            收錄第一章至第二章共七大戰役 {HEROES.length} 位正義軍團英雄與 {ENEMIES.length} 種共濟會敵軍及 Boss 檔案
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
            共濟會階級 ({ENEMIES.length})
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
              [1, '第一章（1-5 戰役）'],
              [2, '第二章（6-7 戰役）'],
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
                <HeroAvatar heroId={h.id} size={72} className="shrink-0" />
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
            return (
              <div
                key={e.id}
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

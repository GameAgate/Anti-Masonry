import React, { useEffect, useState, useCallback } from 'react';
import {
  AppPhase,
  ContinentId,
  HubTab,
  LiberationEventPayload,
  PotionId,
  SaveData,
  SaveSlotSummary,
  StageDef,
} from './types/game';
import { REGION_MAP, REGIONS, STAGES } from './data/world';
import { HERO_MAP } from './data/heroes';
import { QUESTS } from './data/quests';
import {
  applyLuckyPotionToReward,
  areAllFisherRegionsLiberated,
  areAllGlukaRegionsLiberated,
  areAllNanpingRegionsLiberated,
  areAllShiheRegionsLiberated,
  areAllVerdoRegionsLiberated,
  areAllYuannanRegionsLiberated,
  createNewSave,
  EXPANDED_MAX_HERO_LEVEL,
  getEffectiveHeroProgress,
  getHeroLevelUpCost,
  getHeroMaxStars,
  getHeroSkillUpCost,
  getHeroStarUpCost,
  getMaxHeroLevel,
  getMaxTeamSize,
  getMaxTeamSizeForProgress,
  getPlayerExpForNextLevel,
  getQuestProgress,
  isContinentUnlocked,
  isLevel30UnlockedForProgress,
  isRegionReadyToLiberate,
  isStageUnlocked,
  MAX_HERO_SKILL_LEVEL,
  POTION_DEFS,
  POTION_MAP,
  shouldHideNextStageButton,
} from './game/formulas';
import {
  deleteSaveSlot,
  listAllSaves,
  loadGameFromSlot,
  loadMostRecentSave,
  saveGameToSlot,
} from './storage/saveManager';
import { soundEngine } from './audio/soundEngine';
import { TitleScreen } from './components/TitleScreen';
import { OnboardingFlow } from './components/OnboardingFlow';
import { KingdomHub } from './components/KingdomHub';
import { BattleView } from './components/BattleView';
import { BattleResultPayload } from './phaser/BattleScene';
import { Check, FlaskConical, RotateCw, ShoppingBag, Smartphone, Swords, X } from 'lucide-react';

export default function App() {
  const [phase, setPhase] = useState<AppPhase>('title');
  const [hubTab, setHubTab] = useState<HubTab>('home');
  const [save, setSave] = useState<SaveData | null>(null);
  const [slots, setSlots] = useState<SaveSlotSummary[]>([]);
  const [activeStage, setActiveStage] = useState<StageDef>(STAGES[0]);
  const [potionPromptStage, setPotionPromptStage] = useState<StageDef | null>(null);
  const [selectedPotions, setSelectedPotions] = useState<PotionId[]>([]);
  const [activeBattlePotions, setActiveBattlePotions] = useState<PotionId[]>([]);
  const [pendingLiberation, setPendingLiberation] = useState<LiberationEventPayload | null>(null);
  const [lastVictoryRecruitedIds, setLastVictoryRecruitedIds] = useState<string[]>([]);
  const [booted, setBooted] = useState(false);

  const refreshSlots = useCallback(async () => {
    const list = await listAllSaves();
    setSlots(list);
    return list;
  }, []);

  useEffect(() => {
    let mounted = true;
    (async () => {
      const recent = await loadMostRecentSave();
      await refreshSlots();
      if (!mounted) return;

      const params = new URLSearchParams(window.location.search);
      const autostart = params.get('autostart') === '1';

      if (recent) {
        setSave(recent);
        soundEngine.setSettings(recent.settings.sfxEnabled, recent.settings.bgmEnabled);
        if (autostart) {
          setPhase('hub');
        }
      } else if (autostart) {
        const starter = createNewSave({
          slotId: 'slot-1',
          commanderName: '斯和遠征軍',
          continent: 'shihe',
          leaderId: 'game',
        });
        const saved = await saveGameToSlot(starter);
        await refreshSlots();
        if (!mounted) return;
        setSave(saved);
        setPhase('hub');
      }
      setBooted(true);
    })();
    return () => {
      mounted = false;
    };
  }, [refreshSlots]);

  useEffect(() => {
    if (phase === 'title') {
      document.body.dataset.state = 'title';
      soundEngine.stopBgm();
    } else if (phase === 'onboarding') {
      document.body.dataset.state = 'title';
    } else if (phase === 'hub') {
      document.body.dataset.state = 'playing';
      soundEngine.startBgm('hub');
    }
  }, [phase]);

  const commitSave = useCallback(
    async (next: SaveData) => {
      setSave(next);
      await saveGameToSlot(next);
      await refreshSlots();
    },
    [refreshSlots],
  );

  const handleOnboardingComplete = async (params: {
    continent: ContinentId;
    leaderId: string;
    commanderName: string;
    slotId: string;
  }) => {
    soundEngine.playClick();
    const fresh = createNewSave(params);
    await commitSave(fresh);
    setHubTab('home');
    setPhase('hub');
  };

  const handleContinue = async () => {
    soundEngine.playClick();
    if (save) {
      setHubTab('home');
      setPhase('hub');
      return;
    }
    const recent = await loadMostRecentSave();
    if (recent) {
      setSave(recent);
      setHubTab('home');
      setPhase('hub');
    } else {
      setPhase('onboarding');
    }
  };

  const handleStartBattle = (stage: StageDef) => {
    soundEngine.playClick();
    setSelectedPotions([]);
    setPotionPromptStage(stage);
  };

  const handleTogglePromptPotion = (pid: PotionId) => {
    if (!save) return;
    const owned = save.potions[pid] ?? 0;
    if (!save.settings.debugMode && owned <= 0) return;
    soundEngine.playClick();
    setSelectedPotions((prev) =>
      prev.includes(pid) ? prev.filter((item) => item !== pid) : [...prev, pid],
    );
  };

  const handleConfirmLaunchBattle = async () => {
    if (!potionPromptStage || !save) return;
    soundEngine.playClick();
    const isDebug = save.settings.debugMode;
    const used = [...selectedPotions];

    if (!isDebug && used.length > 0) {
      const nextPotions = { ...save.potions };
      for (const pid of used) {
        nextPotions[pid] = Math.max(0, (nextPotions[pid] ?? 0) - 1);
      }
      await commitSave({
        ...save,
        potions: nextPotions,
      });
    }

    setActiveBattlePotions(used);
    setLastVictoryRecruitedIds([]);
    setActiveStage(potionPromptStage);
    setPotionPromptStage(null);
    setPhase('battle');
  };

  const handleBattleVictory = useCallback(
    (result: BattleResultPayload) => {
      let liberationPayload: LiberationEventPayload | null = null;
      let recruitedOnWin: string[] = [];

      setSave((prev) => {
        if (!prev) return prev;
        const stage = STAGES.find((s) => s.id === result.stageId);
        if (!stage) return prev;
        const region = REGION_MAP[stage.regionId];
        const isFirst = !prev.clearedStages[stage.id];
        const baseReward = isFirst ? stage.firstClearReward : stage.repeatReward;
        const reward = applyLuckyPotionToReward(baseReward, activeBattlePotions);

        const existingClear = prev.clearedStages[stage.id];
        const ratingRank = { S: 3, A: 2, B: 1 };
        const bestRating =
          existingClear && ratingRank[existingClear.bestRating] > ratingRank[result.rating]
            ? existingClear.bestRating
            : result.rating;
        const bestTimeSec = existingClear
          ? Math.min(existingClear.bestTimeSec, result.elapsedSec)
          : result.elapsedSec;

        const nextClearedStages = {
          ...prev.clearedStages,
          [stage.id]: {
            bestRating,
            bestTimeSec,
            clears: (existingClear?.clears ?? 0) + 1,
          },
        };

        let bonusGold = 0;
        let bonusExp = 0;
        let bonusMaterials = 0;

        const nextHeroes = { ...prev.heroes };

        const nextDefeatedBosses =
          stage.isRegionBossStage && region && !prev.defeatedBosses.includes(region.bossEnemyId)
            ? [...prev.defeatedBosses, region.bossEnemyId]
            : prev.defeatedBosses;

        let nextLiberatedRegions = prev.liberatedRegions;
        let nextClaimedRegionRewards = prev.claimedRegionRewards;
        let nextTeam = [...prev.team];
        let nextFisherUnlocked = prev.fisherUnlocked;
        let nextGlukaUnlocked = prev.glukaUnlocked;
        let nextVerdoUnlocked = prev.verdoUnlocked;
        let nextNanpingUnlocked = prev.nanpingUnlocked;
        let nextYuannanUnlocked = prev.yuannanUnlocked;
        let nextJiuhuUnlocked = prev.jiuhuUnlocked;
        let nextChapter1EpilogueSeen = prev.chapter1EpilogueSeen;
        let nextContinent = prev.continent;
        let nextStoryProgress = prev.storyProgress;

        if (
          region &&
          isRegionReadyToLiberate(region.id, nextClearedStages) &&
          !prev.liberatedRegions.includes(region.id)
        ) {
          nextLiberatedRegions = [...prev.liberatedRegions, region.id];
          nextClaimedRegionRewards = [...prev.claimedRegionRewards, region.id];
          nextStoryProgress = Math.max(prev.storyProgress, nextLiberatedRegions.length);

          const nextMaxTeamSize = getMaxTeamSizeForProgress(nextClearedStages, nextLiberatedRegions);
          const libRw = region.liberationReward;
          bonusGold += libRw.gold;
          bonusExp += libRw.exp;
          bonusMaterials += libRw.materials;

          const recruitIds = libRw.recruitHeroIds ?? (libRw.recruitHeroId ? [libRw.recruitHeroId] : []);
          const recruitedHeroIds: string[] = [];
          for (const rid of recruitIds) {
            if (nextHeroes[rid] && !nextHeroes[rid].unlocked) {
              recruitedHeroIds.push(rid);
              nextHeroes[rid] = {
                ...nextHeroes[rid],
                unlocked: true,
              };
              if (nextTeam.length < nextMaxTeamSize && !nextTeam.includes(rid)) {
                nextTeam = [...nextTeam, rid];
              }
            }
          }
          const recruitedHeroId = recruitedHeroIds[0];

          const wasFisherLocked = !prev.fisherUnlocked;
          if (areAllShiheRegionsLiberated(nextLiberatedRegions)) {
            nextFisherUnlocked = true;
            if (wasFisherLocked) {
              nextContinent = 'fisher';
            }
          }

          const wasGlukaLocked = !prev.glukaUnlocked;
          if (nextFisherUnlocked && areAllFisherRegionsLiberated(nextLiberatedRegions)) {
            nextGlukaUnlocked = true;
            if (wasGlukaLocked) {
              nextContinent = 'gluka';
            }
          }

          const wasVerdoLocked = !prev.verdoUnlocked;
          if (nextGlukaUnlocked && areAllGlukaRegionsLiberated(nextLiberatedRegions)) {
            nextVerdoUnlocked = true;
            if (wasVerdoLocked) {
              nextContinent = 'verdo';
            }
          }

          const wasNanpingLocked = !prev.nanpingUnlocked;
          if (nextVerdoUnlocked && areAllVerdoRegionsLiberated(nextLiberatedRegions)) {
            nextNanpingUnlocked = true;
            if (wasNanpingLocked) {
              nextContinent = 'nanping';
            }
          }

          const wasYuannanLocked = !prev.yuannanUnlocked;
          if (nextNanpingUnlocked && areAllNanpingRegionsLiberated(nextLiberatedRegions)) {
            nextYuannanUnlocked = true;
            if (wasYuannanLocked) {
              nextContinent = 'yuannan';
            }
          }

          const wasJiuhuLocked = !prev.jiuhuUnlocked;
          if (nextYuannanUnlocked && areAllYuannanRegionsLiberated(nextLiberatedRegions)) {
            nextJiuhuUnlocked = true;
            if (wasJiuhuLocked) {
              nextContinent = 'jiuhu';
            }
          }

          const chapter1Completed = region.id === 'reg_nanping_7';
          if (chapter1Completed) {
            nextChapter1EpilogueSeen = true;
          }

          const wasLv30 = isLevel30UnlockedForProgress(prev.clearedStages, prev.liberatedRegions);
          const isNowLv30 = isLevel30UnlockedForProgress(nextClearedStages, nextLiberatedRegions);
          const levelCapExpandedTo = !wasLv30 && isNowLv30 ? EXPANDED_MAX_HERO_LEVEL : undefined;

          recruitedOnWin = recruitedHeroIds;

          const nextRegion = REGIONS.find((r) => r.order === region.order + 1);
          liberationPayload = {
            region,
            unlockedNextRegion: nextRegion,
            fisherJustUnlocked: wasFisherLocked && nextFisherUnlocked,
            glukaJustUnlocked: wasGlukaLocked && nextGlukaUnlocked,
            verdoJustUnlocked: wasVerdoLocked && nextVerdoUnlocked,
            nanpingJustUnlocked: wasNanpingLocked && nextNanpingUnlocked,
            yuannanJustUnlocked: wasYuannanLocked && nextYuannanUnlocked,
            jiuhuJustUnlocked: wasJiuhuLocked && nextJiuhuUnlocked,
            chapter1Completed,
            teamCapacityExpandedTo: libRw.teamSizeUpgradeTo,
            levelCapExpandedTo,
            recruitedHeroId,
            recruitedHeroIds,
          };
        }

        let nextPlayerLevel = prev.playerLevel;
        let nextPlayerExp = prev.playerExp + reward.exp + bonusExp;
        while (nextPlayerExp >= getPlayerExpForNextLevel(nextPlayerLevel)) {
          nextPlayerExp -= getPlayerExpForNextLevel(nextPlayerLevel);
          nextPlayerLevel += 1;
        }

        const updated: SaveData = {
          ...prev,
          continent: nextContinent,
          playerLevel: nextPlayerLevel,
          playerExp: nextPlayerExp,
          resources: {
            ...prev.resources,
            gold: prev.resources.gold + reward.gold + bonusGold,
            expPool: prev.resources.expPool + reward.exp + bonusExp,
            materials: prev.resources.materials + reward.materials + bonusMaterials,
          },
          heroes: nextHeroes,
          team: nextTeam,
          clearedStages: nextClearedStages,
          liberatedRegions: nextLiberatedRegions,
          defeatedBosses: nextDefeatedBosses,
          claimedRegionRewards: nextClaimedRegionRewards,
          fisherUnlocked: nextFisherUnlocked,
          glukaUnlocked: nextGlukaUnlocked,
          verdoUnlocked: nextVerdoUnlocked,
          nanpingUnlocked: nextNanpingUnlocked,
          yuannanUnlocked: nextYuannanUnlocked,
          jiuhuUnlocked: nextJiuhuUnlocked,
          chapter1EpilogueSeen: nextChapter1EpilogueSeen,
          storyProgress: nextStoryProgress,
          totalWins: prev.totalWins + 1,
          totalEnemiesDefeated: prev.totalEnemiesDefeated + result.enemiesDefeated,
        };

        saveGameToSlot(updated).then(() => refreshSlots());
        return updated;
      });

      setLastVictoryRecruitedIds(recruitedOnWin);
      if (liberationPayload) {
        setPendingLiberation(liberationPayload);
      }
    },
    [refreshSlots, activeBattlePotions],
  );

  // Progression Handlers
  const handleLevelUpHero = (heroId: string) => {
    if (!save) return;
    const isDebug = save.settings.debugMode;
    const prog = save.heroes[heroId];
    const maxHeroLevel = getMaxHeroLevel(save);
    if (!prog || (!prog.unlocked && !isDebug) || prog.level >= maxHeroLevel) return;
    const cost = getHeroLevelUpCost(prog.level);
    if (!isDebug && (save.resources.gold < cost.gold || save.resources.expPool < cost.exp)) return;

    soundEngine.playSkill();
    commitSave({
      ...save,
      resources: isDebug
        ? save.resources
        : {
            ...save.resources,
            gold: save.resources.gold - cost.gold,
            expPool: save.resources.expPool - cost.exp,
          },
      heroes: {
        ...save.heroes,
        [heroId]: { ...prog, level: Math.min(maxHeroLevel, prog.level + 1) },
      },
    });
  };

  const handleStarUpHero = (heroId: string) => {
    if (!save) return;
    const isDebug = save.settings.debugMode;
    const prog = save.heroes[heroId];
    const maxStars = getHeroMaxStars(heroId);
    if (!prog || (!prog.unlocked && !isDebug) || prog.stars >= maxStars) return;
    const cost = getHeroStarUpCost(prog.stars);
    if (!isDebug && (save.resources.materials < cost.materials || save.resources.gold < cost.gold)) return;

    soundEngine.playVictory();
    commitSave({
      ...save,
      resources: isDebug
        ? save.resources
        : {
            ...save.resources,
            gold: save.resources.gold - cost.gold,
            materials: save.resources.materials - cost.materials,
          },
      heroes: {
        ...save.heroes,
        [heroId]: {
          ...prog,
          stars: Math.min(maxStars, prog.stars + 1),
        },
      },
    });
  };

  const handleSkillUpHero = (heroId: string) => {
    if (!save) return;
    const isDebug = save.settings.debugMode;
    const prog = save.heroes[heroId];
    if (!prog || (!prog.unlocked && !isDebug) || prog.skillLevel >= MAX_HERO_SKILL_LEVEL) return;
    const cost = getHeroSkillUpCost(prog.skillLevel);
    if (!isDebug && (save.resources.materials < cost.materials || save.resources.gold < cost.gold)) return;

    soundEngine.playSkill();
    commitSave({
      ...save,
      resources: isDebug
        ? save.resources
        : {
            ...save.resources,
            gold: save.resources.gold - cost.gold,
            materials: save.resources.materials - cost.materials,
          },
      heroes: {
        ...save.heroes,
        [heroId]: { ...prog, skillLevel: Math.min(MAX_HERO_SKILL_LEVEL, prog.skillLevel + 1) },
      },
    });
  };

  const handleUnlockHero = (heroId: string) => {
    if (!save) return;
    const def = HERO_MAP[heroId];
    const prog = save.heroes[heroId];
    if (!def || !prog || prog.unlocked) return;
    const maxTeam = getMaxTeamSize(save);

    if (save.settings.debugMode) {
      soundEngine.playVictory();
      commitSave({
        ...save,
        heroes: {
          ...save.heroes,
          [heroId]: { ...prog, unlocked: true },
        },
        team: save.team.length < maxTeam && !save.team.includes(heroId) ? [...save.team, heroId] : save.team,
      });
      return;
    }

    if (save.resources.gold >= def.unlockCostGold) {
      soundEngine.playVictory();
      commitSave({
        ...save,
        resources: { ...save.resources, gold: save.resources.gold - def.unlockCostGold },
        heroes: {
          ...save.heroes,
          [heroId]: { ...prog, unlocked: true },
        },
        team: save.team.length < maxTeam ? [...save.team, heroId] : save.team,
      });
    }
  };

  const handleSetLeader = (heroId: string) => {
    if (!save) return;
    const eff = getEffectiveHeroProgress(save, heroId);
    if (!eff.unlocked) return;
    soundEngine.playClick();
    const maxTeam = getMaxTeamSize(save);
    const team = save.team.includes(heroId)
      ? save.team
      : [heroId, ...save.team].slice(0, maxTeam);
    commitSave({ ...save, leaderId: heroId, team });
  };

  const handleToggleTeamMember = (heroId: string) => {
    if (!save) return;
    const eff = getEffectiveHeroProgress(save, heroId);
    if (!eff.unlocked) return;
    soundEngine.playClick();
    const maxTeam = getMaxTeamSize(save);
    const exists = save.team.includes(heroId);
    if (exists) {
      if (save.team.length <= 1) return;
      commitSave({ ...save, team: save.team.filter((id) => id !== heroId) });
    } else {
      if (save.team.length >= maxTeam) return;
      commitSave({ ...save, team: [...save.team, heroId] });
    }
  };

  const handleClaimQuest = (questId: string) => {
    if (!save) return;
    const q = QUESTS.find((item) => item.id === questId);
    if (!q) return;
    const prog = getQuestProgress(q, save);
    if (!prog.completed || prog.claimed) return;

    soundEngine.playVictory();
    commitSave({
      ...save,
      resources: {
        ...save.resources,
        gold: save.resources.gold + q.rewardGold,
        expPool: save.resources.expPool + q.rewardExp,
        materials: save.resources.materials + q.rewardMaterials,
      },
      claimedQuests: [...save.claimedQuests, q.id],
    });
  };

  const handleBuyEnergyUpgrade = () => {
    if (!save || save.resources.energyCapLevel >= 10) return;
    const isDebug = save.settings.debugMode;
    const cost = 180 + (save.resources.energyCapLevel - 1) * 140;
    if (!isDebug && save.resources.gold < cost) return;
    soundEngine.playSkill();
    commitSave({
      ...save,
      resources: {
        ...save.resources,
        gold: isDebug ? save.resources.gold : save.resources.gold - cost,
        energyCapLevel: save.resources.energyCapLevel + 1,
      },
    });
  };

  const handleBuyExpPack = () => {
    if (!save) return;
    const isDebug = save.settings.debugMode;
    if (!isDebug && save.resources.gold < 120) return;
    soundEngine.playClick();
    commitSave({
      ...save,
      resources: {
        ...save.resources,
        gold: isDebug ? save.resources.gold : save.resources.gold - 120,
        expPool: save.resources.expPool + 220,
      },
    });
  };

  const handleBuyMaterialPack = () => {
    if (!save) return;
    const isDebug = save.settings.debugMode;
    if (!isDebug && save.resources.gold < 160) return;
    soundEngine.playClick();
    commitSave({
      ...save,
      resources: {
        ...save.resources,
        gold: isDebug ? save.resources.gold : save.resources.gold - 160,
        materials: save.resources.materials + 6,
      },
    });
  };

  const handleBuyPotion = (potionId: PotionId) => {
    if (!save) return;
    const def = POTION_MAP[potionId];
    if (!def) return;
    const isDebug = save.settings.debugMode;
    if (!isDebug && save.resources.gold < def.costGold) return;
    soundEngine.playSkill();
    commitSave({
      ...save,
      resources: {
        ...save.resources,
        gold: isDebug ? save.resources.gold : save.resources.gold - def.costGold,
      },
      potions: {
        ...save.potions,
        [potionId]: (save.potions[potionId] ?? 0) + 1,
      },
    });
  };

  const handleDebugUnlockAllStages = () => {
    if (!save || !save.settings.debugMode) return;
    soundEngine.playVictory();
    const allCleared: SaveData['clearedStages'] = { ...save.clearedStages };
    for (const st of STAGES) {
      if (!allCleared[st.id]) {
        allCleared[st.id] = { bestRating: 'S', bestTimeSec: 30, clears: 1 };
      }
    }
    commitSave({
      ...save,
      clearedStages: allCleared,
      liberatedRegions: REGIONS.map((r) => r.id),
      fisherUnlocked: true,
      glukaUnlocked: true,
      verdoUnlocked: true,
      nanpingUnlocked: true,
      yuannanUnlocked: true,
      jiuhuUnlocked: true,
      potions: {
        lucky: Math.max(5, save.potions.lucky ?? 0),
        power: Math.max(5, save.potions.power ?? 0),
        defense: Math.max(5, save.potions.defense ?? 0),
        cannon: Math.max(5, save.potions.cannon ?? 0),
        undying_totem: Math.max(5, save.potions.undying_totem ?? 0),
      },
      chapter1EpilogueSeen: true,
    });
  };

  if (!booted) {
    return (
      <div className="min-h-screen bg-slate-950 text-slate-200 flex items-center justify-center font-bold">
        載入斯和物語王國資料中...
      </div>
    );
  }

  const portraitLockOverlay = (
    <div
      data-testid="portrait-lock-overlay"
      className="portrait-lock-overlay fixed inset-0 z-[100] bg-slate-950/96 text-slate-100 flex-col items-center justify-center p-6 text-center gap-4"
    >
      <div className="w-20 h-20 rounded-2xl bg-amber-500/20 border-2 border-amber-400 flex items-center justify-center text-amber-300 relative">
        <Smartphone className="w-10 h-10 -rotate-90" />
        <RotateCw className="w-5 h-5 absolute -top-2 -right-2 text-amber-200 animate-spin" />
      </div>
      <h2 className="text-xl font-black text-white">請將手機橫向放置</h2>
      <p className="text-sm text-slate-300 max-w-xs leading-relaxed">
        《斯和物語：王國遠征》為橫向即時策略塔防 RPG，請將裝置旋轉為橫螢幕模式以獲得最佳操作視野與七英雄部署列體驗。
      </p>
    </div>
  );

  if (phase === 'title') {
    return (
      <>
        {portraitLockOverlay}
        <TitleScreen
          recentSave={slots[0] ?? null}
          onStartNew={() => {
            soundEngine.playClick();
            setPhase('onboarding');
          }}
          onContinue={handleContinue}
          onOpenSaveList={() => {
            soundEngine.playClick();
            if (save) {
              setHubTab('settings');
              setPhase('hub');
            } else {
              setPhase('onboarding');
            }
          }}
        />
      </>
    );
  }

  if (phase === 'onboarding') {
    return (
      <>
        {portraitLockOverlay}
        <OnboardingFlow
          onBackToTitle={() => setPhase('title')}
          onComplete={handleOnboardingComplete}
        />
      </>
    );
  }

  if (phase === 'battle' && save) {
    const orderedStages = [...STAGES].sort((a, b) => a.order - b.order);
    const idx = orderedStages.findIndex((s) => s.id === activeStage.id);
    const candidateNext = idx >= 0 && idx + 1 < orderedStages.length ? orderedStages[idx + 1] : null;
    const nextStage = candidateNext && isStageUnlocked(candidateNext, save) ? candidateNext : null;
    const hideNextBtn = shouldHideNextStageButton({
      stage: activeStage,
      recruitedHeroIds: lastVictoryRecruitedIds,
    });
    const hideNextReason = hideNextBtn
      ? activeStage.stageType === 'boss' || activeStage.isRegionBossStage
        ? 'boss'
        : 'hero'
      : null;

    return (
      <>
        {portraitLockOverlay}
        <BattleView
          stage={activeStage}
          save={save}
          activePotions={activeBattlePotions}
          onExitToHub={() => {
            setLastVictoryRecruitedIds([]);
            setActiveBattlePotions([]);
            setPhase('hub');
          }}
          onBeforeRetry={() => {
            setLastVictoryRecruitedIds([]);
            setActiveBattlePotions([]);
          }}
          onVictory={handleBattleVictory}
          hasNextStage={Boolean(nextStage) && !hideNextBtn}
          hideNextReason={hideNextReason}
          onGoNextStage={() => {
            if (nextStage && !hideNextBtn) {
              setPendingLiberation(null);
              setLastVictoryRecruitedIds([]);
              setActiveBattlePotions([]);
              setActiveStage(nextStage);
            }
          }}
        />
      </>
    );
  }

  if (!save) return null;

  return (
    <>
      {portraitLockOverlay}
      <KingdomHub
        save={save}
        activeTab={hubTab}
        onChangeTab={(tab) => {
          soundEngine.playClick();
          setHubTab(tab);
        }}
        slots={slots}
        onStartBattle={handleStartBattle}
        onSelectContinent={(c) => {
          if (!isContinentUnlocked(c, save)) return;
          commitSave({ ...save, continent: c });
        }}
        onLevelUpHero={handleLevelUpHero}
        onStarUpHero={handleStarUpHero}
        onSkillUpHero={handleSkillUpHero}
        onUnlockHero={handleUnlockHero}
        onSetLeader={handleSetLeader}
        onToggleTeamMember={handleToggleTeamMember}
        onClaimQuest={handleClaimQuest}
        onBuyEnergyUpgrade={handleBuyEnergyUpgrade}
        onBuyExpPack={handleBuyExpPack}
        onBuyMaterialPack={handleBuyMaterialPack}
        onBuyPotion={handleBuyPotion}
        onManualSave={async (slotId) => {
          await commitSave({ ...save, slotId });
        }}
        onLoadSlot={async (slotId) => {
          const loaded = await loadGameFromSlot(slotId);
          if (loaded) {
            setSave(loaded);
            soundEngine.setSettings(loaded.settings.sfxEnabled, loaded.settings.bgmEnabled);
            await refreshSlots();
          }
        }}
        onDeleteSlot={async (slotId) => {
          await deleteSaveSlot(slotId);
          await refreshSlots();
        }}
        onImportSave={async (imported) => {
          await commitSave(imported);
        }}
        onUpdateSettings={(patch) => {
          const nextSettings = { ...save.settings, ...patch };
          soundEngine.setSettings(nextSettings.sfxEnabled, nextSettings.bgmEnabled);
          commitSave({ ...save, settings: nextSettings });
        }}
        onDebugUnlockAllStages={handleDebugUnlockAllStages}
        onReturnToTitle={() => setPhase('title')}
        pendingLiberation={pendingLiberation}
        onDismissLiberation={() => {
          soundEngine.playClick();
          setPendingLiberation(null);
          setHubTab('map');
        }}
      />

      {/* Pre-Battle Potion Preparation Modal */}
      {potionPromptStage && (
        <div
          data-testid="prebattle-potion-modal"
          className="fixed inset-0 z-50 bg-slate-950/85 flex items-center justify-center p-4"
        >
          <div className="w-full max-w-lg max-h-[92vh] overflow-y-auto rounded-3xl bg-slate-900 border-2 border-amber-400/70 p-5 sm:p-6 space-y-4 shadow-2xl">
            <div className="flex items-start justify-between gap-3 border-b border-slate-800 pb-3">
              <div>
                <div className="text-xs font-bold text-amber-300 flex items-center gap-1.5">
                  <FlaskConical className="w-4 h-4" />
                  出征前藥水整備
                </div>
                <h2 className="text-xl font-black text-white mt-0.5">{potionPromptStage.name}</h2>
                <p className="text-xs text-slate-400 mt-0.5">
                  敵軍要塞 {potionPromptStage.enemyBaseHp} HP · 勾選本場要攜帶的戰術藥水（進場時消耗 1 瓶）
                </p>
              </div>
              <button
                type="button"
                aria-label="關閉出征整備"
                onClick={() => setPotionPromptStage(null)}
                className="p-2 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="space-y-2">
              {POTION_DEFS.map((p) => {
                const owned = save.potions[p.id] ?? 0;
                const canUse = save.settings.debugMode || owned > 0;
                const selected = selectedPotions.includes(p.id);
                return (
                  <button
                    key={p.id}
                    type="button"
                    disabled={!canUse}
                    onClick={() => handleTogglePromptPotion(p.id)}
                    className={`w-full p-3 rounded-xl border-2 text-left flex items-center justify-between gap-3 transition-all ${
                      selected
                        ? 'bg-amber-500/15 border-amber-400 cursor-pointer'
                        : canUse
                          ? 'bg-slate-800/80 border-slate-700 hover:border-slate-500 cursor-pointer'
                          : 'bg-slate-950/60 border-slate-800 opacity-55 cursor-not-allowed'
                    }`}
                  >
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="font-black text-sm text-white">{p.name}</span>
                        <span
                          className="px-2 py-0.5 rounded text-[10px] font-black text-slate-950"
                          style={{ backgroundColor: p.accentColor }}
                        >
                          {p.shortEffect}
                        </span>
                        <span className="text-xs font-mono-num text-slate-300">
                          持有：{save.settings.debugMode ? '∞' : owned}
                        </span>
                      </div>
                      <p className="text-[11px] text-slate-300 mt-1">{p.description}</p>
                    </div>
                    <div
                      className={`w-6 h-6 rounded-lg border-2 flex items-center justify-center shrink-0 ${
                        selected
                          ? 'bg-amber-400 border-amber-300 text-slate-950'
                          : 'bg-slate-900 border-slate-600 text-transparent'
                      }`}
                    >
                      <Check className="w-4 h-4" />
                    </div>
                  </button>
                );
              })}
            </div>

            <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-slate-800">
              <button
                type="button"
                onClick={() => {
                  setPotionPromptStage(null);
                  setHubTab('shop');
                }}
                className="px-3.5 py-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 border border-slate-600 text-amber-300 text-xs font-bold cursor-pointer flex items-center gap-1.5"
              >
                <ShoppingBag className="w-4 h-4" />
                前往藥水商店
              </button>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setPotionPromptStage(null)}
                  className="px-4 py-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 text-xs font-bold cursor-pointer"
                >
                  取消
                </button>
                <button
                  type="button"
                  data-start="true"
                  onClick={handleConfirmLaunchBattle}
                  className="px-5 py-2.5 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 font-black text-sm cursor-pointer flex items-center gap-1.5 shadow-[0_3px_0_#92400e]"
                >
                  <Swords className="w-4 h-4" />
                  {selectedPotions.length > 0
                    ? `攜帶 ${selectedPotions.length} 種藥水出擊`
                    : '直接出陣迎戰'}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </>
  );
}

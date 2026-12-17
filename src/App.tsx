import React, { useEffect, useState, useCallback } from 'react';
import {
  AppPhase,
  ChapterMode,
  ContinentId,
  HubTab,
  LiberationEventPayload,
  PotionId,
  SaveData,
  SaveSlotSummary,
  StageDef,
} from './types/game';
import { getStageById, REGION_MAP, REGIONS, STAGES } from './data/world';
import { ENEMY_MAP } from './data/enemies';
import { HERO_MAP } from './data/heroes';
import { QUESTS } from './data/quests';
import {
  applyLuckyPotionToReward,
  areAllFisherRegionsLiberated,
  areAllGlukaRegionsLiberated,
  areAllJiuhuRegionsLiberated,
  areAllNanpingRegionsLiberated,
  areAllSakuragaokaRegionsLiberated,
  areAllShiheRegionsLiberated,
  areAllSuiyueRegionsLiberated,
  areAllTanbetsuRegionsLiberated,
  areAllVerdoRegionsLiberated,
  areAllYuannanRegionsLiberated,
  areAllYutianRegionsLiberated,
  canHeroUpgrade,
  createNewSave,
  DAILY_FARM_LIMIT,
  DAILY_FARM_STAGE_ID,
  EXPANDED_ENERGY_CAP_LEVEL,
  EXPANDED_MAX_HERO_LEVEL,
  EXPANDED_MAX_HERO_LEVEL_40,
  EXPANDED_MAX_HERO_LEVEL_50,
  getEffectiveHeroProgress,
  getHeroLevelUpCost,
  getHeroMaxStars,
  getHeroSkillUpCost,
  getHeroStarUpCost,
  getLocalDateKey,
  getMaxEnergyCapLevel,
  getMaxHeroLevel,
  getMaxTeamSize,
  getMaxTeamSizeForProgress,
  getPlayerExpForNextLevel,
  getQuestProgress,
  isChapter3Unlocked,
  isContinentUnlocked,
  isEnergyCap20UnlockedForProgress,
  isLevel30UnlockedForProgress,
  isLevel40UnlockedForProgress,
  isLevel50UnlockedForProgress,
  isRegionReadyToLiberate,
  isSpecialStagesUnlocked,
  isSpeedUnlocked,
  isStageUnlocked,
  isVaultDifficultyClearedToday,
  MAX_HERO_SKILL_LEVEL,
  POTION_DEFS,
  POTION_MAP,
  shouldHideNextStageButton,
  SPEED_UNLOCK_COSTS,
  validateTeamForStage,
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
import { ChapterSelectScreen } from './components/ChapterSelectScreen';
import { KingdomHub } from './components/KingdomHub';
import { BattleView } from './components/BattleView';
import { BattleResultPayload } from './phaser/BattleScene';
import {
  AlertTriangle,
  Check,
  FlaskConical,
  RotateCw,
  ShoppingBag,
  Smartphone,
  Swords,
  Users,
  X,
} from 'lucide-react';

const CHAPTER1_CONTINENTS: ContinentId[] = ['shihe', 'fisher', 'gluka', 'verdo', 'nanping'];
const CHAPTER2_CONTINENTS: ContinentId[] = ['yuannan', 'jiuhu', 'yutian'];
const CHAPTER3_CONTINENTS: ContinentId[] = ['suiyue', 'sakuragaoka', 'tanbetsu', 'yaka'];

export default function App() {
  const [phase, setPhase] = useState<AppPhase>('title');
  const [activeChapter, setActiveChapter] = useState<ChapterMode>('chapter1');
  const [hubTab, setHubTab] = useState<HubTab>('home');
  const [save, setSave] = useState<SaveData | null>(null);
  const [slots, setSlots] = useState<SaveSlotSummary[]>([]);
  const [activeStage, setActiveStage] = useState<StageDef>(STAGES[0]);
  const [potionPromptStage, setPotionPromptStage] = useState<StageDef | null>(null);
  const [selectedPotions, setSelectedPotions] = useState<PotionId[]>([]);
  const [activeBattlePotions, setActiveBattlePotions] = useState<PotionId[]>([]);
  const [pendingLiberation, setPendingLiberation] = useState<LiberationEventPayload | null>(null);
  const [teamWarningModal, setTeamWarningModal] = useState<{
    stage: StageDef;
    bannedNames: string[];
    missingNames: string[];
  } | null>(null);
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
    } else if (phase === 'onboarding' || phase === 'chapter_select') {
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
    setActiveChapter('chapter1');
    setHubTab('home');
    setPhase('hub');
  };

  const handleContinue = async () => {
    soundEngine.playClick();
    if (save) {
      setPhase('chapter_select');
      return;
    }
    const recent = await loadMostRecentSave();
    if (recent) {
      setSave(recent);
      setPhase('chapter_select');
    } else {
      setPhase('onboarding');
    }
  };

  const handleSelectChapter = (chapter: ChapterMode) => {
    if (!save) return;
    if (chapter === 'chapter2' && !save.yuannanUnlocked && !save.settings.debugMode) return;
    if (chapter === 'chapter3' && !isChapter3Unlocked(save)) return;
    if (chapter === 'special' && !isSpecialStagesUnlocked(save)) return;

    soundEngine.playClick();
    setActiveChapter(chapter);
    setHubTab('home');

    if (chapter === 'chapter1' && !CHAPTER1_CONTINENTS.includes(save.continent)) {
      const ch1Continent: ContinentId = save.nanpingUnlocked
        ? 'nanping'
        : save.verdoUnlocked
          ? 'verdo'
          : save.glukaUnlocked
            ? 'gluka'
            : save.fisherUnlocked
              ? 'fisher'
              : 'shihe';
      commitSave({ ...save, continent: ch1Continent });
    } else if (chapter === 'chapter2' && !CHAPTER2_CONTINENTS.includes(save.continent)) {
      const ch2Continent: ContinentId = save.yutianUnlocked
        ? 'yutian'
        : save.jiuhuUnlocked
          ? 'jiuhu'
          : 'yuannan';
      commitSave({ ...save, continent: ch2Continent });
    } else if (chapter === 'chapter3' && !CHAPTER3_CONTINENTS.includes(save.continent)) {
      const ch3Continent: ContinentId = save.yakaUnlocked
        ? 'yaka'
        : save.tanbetsuUnlocked
          ? 'tanbetsu'
          : save.sakuragaokaUnlocked
            ? 'sakuragaoka'
            : 'suiyue';
      commitSave({ ...save, continent: ch3Continent });
    }

    setPhase('hub');
  };

  const handleStartBattle = (stage: StageDef) => {
    if (save) {
      if (!save.settings.debugMode) {
        if (!isStageUnlocked(stage, save)) return;
        if (stage.vaultDifficulty && isVaultDifficultyClearedToday(save, stage.vaultDifficulty)) {
          return;
        }
        if (
          !stage.vaultDifficulty &&
          stage.id === DAILY_FARM_STAGE_ID &&
          isVaultDifficultyClearedToday(save, 'easy')
        ) {
          return;
        }
      }
      const teamCheck = validateTeamForStage(
        save.team,
        save.heroes,
        stage,
        save.settings.debugMode,
      );
      if (!teamCheck.valid) {
        soundEngine.playClick();
        setTeamWarningModal({
          stage,
          bannedNames: teamCheck.bannedInTeam.map((id) => HERO_MAP[id]?.name ?? id),
          missingNames: teamCheck.missingRequired.map((id) => HERO_MAP[id]?.name ?? id),
        });
        return;
      }
    }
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

  const handleEnemyFirstEncounter = useCallback(
    (enemyId: string) => {
      setSave((prev) => {
        if (!prev || prev.seenEnemies.includes(enemyId)) return prev;
        const updated: SaveData = {
          ...prev,
          seenEnemies: [...prev.seenEnemies, enemyId],
        };
        saveGameToSlot(updated).then(() => refreshSlots());
        return updated;
      });
    },
    [refreshSlots],
  );

  const handleInfiniteAttemptEnd = useCallback(
    (result: BattleResultPayload) => {
      setSave((prev) => {
        if (!prev) return prev;
        const wave = Math.max(1, result.infiniteWave ?? 1);
        const waveBonus = applyLuckyPotionToReward(
          {
            gold: wave * 4000,
            exp: wave * 2500,
            shards: 0,
            shardHeroId: 'game',
            materials: wave * 120,
          },
          activeBattlePotions,
        );

        let nextPlayerLevel = prev.playerLevel;
        let nextPlayerExp = prev.playerExp + waveBonus.exp;
        while (nextPlayerExp >= getPlayerExpForNextLevel(nextPlayerLevel)) {
          nextPlayerExp -= getPlayerExpForNextLevel(nextPlayerLevel);
          nextPlayerLevel += 1;
        }

        const updated: SaveData = {
          ...prev,
          playerLevel: nextPlayerLevel,
          playerExp: nextPlayerExp,
          resources: {
            ...prev.resources,
            gold: prev.resources.gold + waveBonus.gold,
            expPool: prev.resources.expPool + waveBonus.exp,
            materials: prev.resources.materials + waveBonus.materials,
          },
          trueInfiniteBestWave: Math.max(prev.trueInfiniteBestWave ?? 0, wave),
          trueInfiniteBestTimeSec: Math.max(prev.trueInfiniteBestTimeSec ?? 0, result.elapsedSec),
          totalEnemiesDefeated: prev.totalEnemiesDefeated + result.enemiesDefeated,
        };

        saveGameToSlot(updated).then(() => refreshSlots());
        return updated;
      });
    },
    [refreshSlots, activeBattlePotions],
  );

  const handleBattleVictory = useCallback(
    (result: BattleResultPayload) => {
      let liberationPayload: LiberationEventPayload | null = null;
      let recruitedOnWin: string[] = [];

      setSave((prev) => {
        if (!prev) return prev;
        const stage = getStageById(result.stageId);
        if (!stage) return prev;

        // Special handling for Freemason Vault difficulties (簡單 / 普通 / 困難, each 1/day)
        if (stage.vaultDifficulty || stage.id === DAILY_FARM_STAGE_ID) {
          const diffKey = stage.vaultDifficulty ?? 'easy';
          const reward = applyLuckyPotionToReward(stage.firstClearReward, activeBattlePotions);
          const todayKey = getLocalDateKey();
          const baseVault =
            prev.dailyVault?.date === todayKey
              ? prev.dailyVault
              : { date: todayKey, easy: false, normal: false, hard: false };
          const nextDailyVault = {
            ...baseVault,
            date: todayKey,
            [diffKey]: true,
          };
          const completedVaultCount =
            (nextDailyVault.easy ? 1 : 0) +
            (nextDailyVault.normal ? 1 : 0) +
            (nextDailyVault.hard ? 1 : 0);
          const nextDailyFarm = {
            date: todayKey,
            count: Math.min(DAILY_FARM_LIMIT, completedVaultCount),
          };

          const existingClear = prev.clearedStages[stage.id];
          const ratingRank = { S: 3, A: 2, B: 1 };
          const bestRating =
            existingClear && ratingRank[existingClear.bestRating] > ratingRank[result.rating]
              ? existingClear.bestRating
              : result.rating;
          const bestTimeSec = existingClear
            ? Math.min(existingClear.bestTimeSec, result.elapsedSec)
            : result.elapsedSec;

          let nextPlayerLevel = prev.playerLevel;
          let nextPlayerExp = prev.playerExp + reward.exp;
          while (nextPlayerExp >= getPlayerExpForNextLevel(nextPlayerLevel)) {
            nextPlayerExp -= getPlayerExpForNextLevel(nextPlayerLevel);
            nextPlayerLevel += 1;
          }

          const updated: SaveData = {
            ...prev,
            playerLevel: nextPlayerLevel,
            playerExp: nextPlayerExp,
            resources: {
              ...prev.resources,
              gold: prev.resources.gold + reward.gold,
              expPool: prev.resources.expPool + reward.exp,
              materials: prev.resources.materials + reward.materials,
            },
            clearedStages: {
              ...prev.clearedStages,
              [stage.id]: {
                bestRating,
                bestTimeSec,
                clears: (existingClear?.clears ?? 0) + 1,
              },
            },
            dailyVault: nextDailyVault,
            dailyFarm: nextDailyFarm,
            totalWins: prev.totalWins + 1,
            totalEnemiesDefeated: prev.totalEnemiesDefeated + result.enemiesDefeated,
          };

          saveGameToSlot(updated).then(() => refreshSlots());
          return updated;
        }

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

        if (stage.isInfiniteMode) {
          const wave = Math.max(1, result.infiniteWave ?? 1);
          const waveBonus = applyLuckyPotionToReward(
            {
              gold: wave * 4000,
              exp: wave * 2500,
              shards: 0,
              shardHeroId: 'game',
              materials: wave * 120,
            },
            activeBattlePotions,
          );
          bonusGold += waveBonus.gold;
          bonusExp += waveBonus.exp;
          bonusMaterials += waveBonus.materials;
        }

        const nextHeroes = { ...prev.heroes };
        const nextPotions = { ...prev.potions };

        const defeatedSet = new Set(prev.defeatedBosses);
        if (stage.isRegionBossStage && region) {
          defeatedSet.add(region.bossEnemyId);
        }
        if (stage.continent === 'special') {
          for (const w of stage.waves) {
            if (ENEMY_MAP[w.enemyId]?.isBoss) {
              defeatedSet.add(w.enemyId);
            }
          }
        }
        const nextDefeatedBosses = Array.from(defeatedSet);

        let nextLiberatedRegions = prev.liberatedRegions;
        let nextClaimedRegionRewards = prev.claimedRegionRewards;
        let nextTeam = [...prev.team];
        let nextFisherUnlocked = prev.fisherUnlocked;
        let nextGlukaUnlocked = prev.glukaUnlocked;
        let nextVerdoUnlocked = prev.verdoUnlocked;
        let nextNanpingUnlocked = prev.nanpingUnlocked;
        let nextYuannanUnlocked = prev.yuannanUnlocked;
        let nextJiuhuUnlocked = prev.jiuhuUnlocked;
        let nextYutianUnlocked = prev.yutianUnlocked;
        let nextSuiyueUnlocked = prev.suiyueUnlocked;
        let nextSakuragaokaUnlocked = prev.sakuragaokaUnlocked;
        let nextTanbetsuUnlocked = prev.tanbetsuUnlocked;
        let nextYakaUnlocked = prev.yakaUnlocked;
        let nextEvilRoomUnlocked = Boolean(prev.evilRoomUnlocked);
        let nextGameCompleted = Boolean(prev.gameCompleted);
        let nextTrueInfiniteUnlocked = Boolean(prev.trueInfiniteUnlocked);
        let nextGoldenFramesUnlocked = Boolean(prev.goldenFramesUnlocked);
        const nextTitles = new Set<string>(prev.titles ?? []);
        let nextActiveTitle = prev.activeTitle;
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

          const wasYutianLocked = !prev.yutianUnlocked;
          if (nextJiuhuUnlocked && areAllJiuhuRegionsLiberated(nextLiberatedRegions)) {
            nextYutianUnlocked = true;
            if (wasYutianLocked) {
              nextContinent = 'yutian';
            }
          }

          const wasSuiyueLocked = !prev.suiyueUnlocked;
          if (nextYutianUnlocked && areAllYutianRegionsLiberated(nextLiberatedRegions)) {
            nextSuiyueUnlocked = true;
            if (wasSuiyueLocked) {
              nextContinent = 'suiyue';
            }
          }

          const wasSakuragaokaLocked = !prev.sakuragaokaUnlocked;
          if (nextSuiyueUnlocked && areAllSuiyueRegionsLiberated(nextLiberatedRegions)) {
            nextSakuragaokaUnlocked = true;
            if (wasSakuragaokaLocked) {
              nextContinent = 'sakuragaoka';
            }
          }

          const wasTanbetsuLocked = !prev.tanbetsuUnlocked;
          if (nextSakuragaokaUnlocked && areAllSakuragaokaRegionsLiberated(nextLiberatedRegions)) {
            nextTanbetsuUnlocked = true;
            if (wasTanbetsuLocked) {
              nextContinent = 'tanbetsu';
            }
          }

          const wasYakaLocked = !prev.yakaUnlocked;
          if (nextTanbetsuUnlocked && areAllTanbetsuRegionsLiberated(nextLiberatedRegions)) {
            nextYakaUnlocked = true;
            if (wasYakaLocked) {
              nextContinent = 'yaka';
            }
          }

          const chapter1Completed = region.id === 'reg_nanping_7';
          if (chapter1Completed) {
            nextChapter1EpilogueSeen = true;
          }

          const wasEvilRoomLocked = !prev.evilRoomUnlocked;
          if (region.id === 'reg_sakuragaoka_15') {
            nextEvilRoomUnlocked = true;
          }
          const evilRoomJustUnlocked = wasEvilRoomLocked && nextEvilRoomUnlocked;

          const wasGameCompleted = Boolean(prev.gameCompleted);
          const wasGoldenFramesLocked = !prev.goldenFramesUnlocked;
          const wasTrueInfiniteLocked = !prev.trueInfiniteUnlocked;
          let titleAwarded: string | undefined;
          if (region.id === 'reg_yaka_9') {
            nextGameCompleted = true;
            nextTrueInfiniteUnlocked = true;
            nextGoldenFramesUnlocked = true;
            if (!nextTitles.has('破曉終結者')) {
              nextTitles.add('破曉終結者');
              titleAwarded = '破曉終結者';
            }
            nextActiveTitle = '破曉終結者';
          }
          const gameCompletedJustNow = !wasGameCompleted && nextGameCompleted;
          const goldenFramesJustUnlocked = wasGoldenFramesLocked && nextGoldenFramesUnlocked;
          const trueInfiniteJustUnlocked = wasTrueInfiniteLocked && nextTrueInfiniteUnlocked;

          const wasLv30 = isLevel30UnlockedForProgress(prev.clearedStages, prev.liberatedRegions);
          const isNowLv30 = isLevel30UnlockedForProgress(nextClearedStages, nextLiberatedRegions);
          const wasLv40 = isLevel40UnlockedForProgress(prev.clearedStages, prev.liberatedRegions);
          const isNowLv40 = isLevel40UnlockedForProgress(nextClearedStages, nextLiberatedRegions);
          const wasLv50 = isLevel50UnlockedForProgress(prev.clearedStages, prev.liberatedRegions);
          const isNowLv50 = isLevel50UnlockedForProgress(nextClearedStages, nextLiberatedRegions);
          const levelCapExpandedTo =
            !wasLv50 && isNowLv50
              ? EXPANDED_MAX_HERO_LEVEL_50
              : !wasLv40 && isNowLv40
                ? EXPANDED_MAX_HERO_LEVEL_40
                : !wasLv30 && isNowLv30
                  ? EXPANDED_MAX_HERO_LEVEL
                  : undefined;

          const wasEnergy20 = isEnergyCap20UnlockedForProgress(prev.clearedStages, prev.liberatedRegions);
          const isNowEnergy20 = isEnergyCap20UnlockedForProgress(nextClearedStages, nextLiberatedRegions);
          const energyCapExpandedTo =
            !wasEnergy20 && isNowEnergy20 ? EXPANDED_ENERGY_CAP_LEVEL : undefined;

          let potionsGrantedEach: number | undefined;
          if (region.id === 'reg_yutian_3') {
            potionsGrantedEach = 5;
            for (const pDef of POTION_DEFS) {
              nextPotions[pDef.id] = (nextPotions[pDef.id] ?? 0) + 5;
            }
          } else if (region.id === 'reg_sakuragaoka_8') {
            potionsGrantedEach = 10;
            for (const pDef of POTION_DEFS) {
              nextPotions[pDef.id] = (nextPotions[pDef.id] ?? 0) + 10;
            }
          }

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
            yutianJustUnlocked: wasYutianLocked && nextYutianUnlocked,
            suiyueJustUnlocked: wasSuiyueLocked && nextSuiyueUnlocked,
            sakuragaokaJustUnlocked: wasSakuragaokaLocked && nextSakuragaokaUnlocked,
            tanbetsuJustUnlocked: wasTanbetsuLocked && nextTanbetsuUnlocked,
            yakaJustUnlocked: wasYakaLocked && nextYakaUnlocked,
            chapter1Completed,
            evilRoomJustUnlocked,
            gameCompletedJustNow,
            goldenFramesJustUnlocked,
            trueInfiniteJustUnlocked,
            titleAwarded,
            teamCapacityExpandedTo: libRw.teamSizeUpgradeTo,
            levelCapExpandedTo,
            energyCapExpandedTo,
            potionsGrantedEach,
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
          potions: nextPotions,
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
          yutianUnlocked: nextYutianUnlocked,
          suiyueUnlocked: nextSuiyueUnlocked,
          sakuragaokaUnlocked: nextSakuragaokaUnlocked,
          tanbetsuUnlocked: nextTanbetsuUnlocked,
          yakaUnlocked: nextYakaUnlocked,
          evilRoomUnlocked: nextEvilRoomUnlocked,
          gameCompleted: nextGameCompleted,
          trueInfiniteUnlocked: nextTrueInfiniteUnlocked,
          goldenFramesUnlocked: nextGoldenFramesUnlocked,
          titles: Array.from(nextTitles),
          activeTitle: nextActiveTitle,
          trueInfiniteBestWave: stage.isInfiniteMode
            ? Math.max(prev.trueInfiniteBestWave ?? 0, result.infiniteWave ?? 1)
            : prev.trueInfiniteBestWave,
          trueInfiniteBestTimeSec: stage.isInfiniteMode
            ? Math.max(prev.trueInfiniteBestTimeSec ?? 0, result.elapsedSec)
            : prev.trueInfiniteBestTimeSec,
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
    if (!save || !canHeroUpgrade(heroId)) return;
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
    if (!save || !canHeroUpgrade(heroId)) return;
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
    if (!save || !canHeroUpgrade(heroId)) return;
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
    if (!save) return;
    const maxEnergyCap = getMaxEnergyCapLevel(save);
    if (save.resources.energyCapLevel >= maxEnergyCap) return;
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

  const handleUnlockSpeed = (targetSpeed: 2 | 3 | 4) => {
    if (!save) return;
    if (isSpeedUnlocked(save, targetSpeed)) return;
    const cost = SPEED_UNLOCK_COSTS[targetSpeed];
    const isDebug = save.settings.debugMode;
    if (
      !isDebug &&
      (save.resources.gold < cost.gold ||
        save.resources.expPool < cost.exp ||
        save.resources.materials < cost.materials)
    ) {
      return;
    }

    soundEngine.playVictory();
    const speedKey = targetSpeed === 2 ? 'x2' : targetSpeed === 3 ? 'x3' : 'x4';
    const nextUnlocked = {
      ...save.unlockedSpeeds,
      [speedKey]: true,
    };
    commitSave({
      ...save,
      resources: isDebug
        ? save.resources
        : {
            ...save.resources,
            gold: save.resources.gold - cost.gold,
            expPool: save.resources.expPool - cost.exp,
            materials: save.resources.materials - cost.materials,
          },
      unlockedSpeeds: nextUnlocked,
      settings: {
        ...save.settings,
        defaultSpeed: targetSpeed,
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
    const titleSet = new Set(save.titles ?? []);
    titleSet.add('破曉終結者');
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
      yutianUnlocked: true,
      suiyueUnlocked: true,
      sakuragaokaUnlocked: true,
      tanbetsuUnlocked: true,
      yakaUnlocked: true,
      evilRoomUnlocked: true,
      gameCompleted: true,
      trueInfiniteUnlocked: true,
      goldenFramesUnlocked: true,
      titles: Array.from(titleSet),
      activeTitle: '破曉終結者',
      potions: {
        lucky: Math.max(10, save.potions.lucky ?? 0),
        power: Math.max(10, save.potions.power ?? 0),
        defense: Math.max(10, save.potions.defense ?? 0),
        cannon: Math.max(10, save.potions.cannon ?? 0),
        undying_totem: Math.max(10, save.potions.undying_totem ?? 0),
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

  if (phase === 'chapter_select' && save) {
    return (
      <>
        {portraitLockOverlay}
        <ChapterSelectScreen
          save={save}
          onSelectChapter={handleSelectChapter}
          onBackToTitle={() => {
            soundEngine.playClick();
            setPhase('title');
          }}
        />
      </>
    );
  }

  if (phase === 'battle' && save) {
    const allowedContinents =
      activeStage.continent === 'special'
        ? null
        : CHAPTER1_CONTINENTS.includes(activeStage.continent)
          ? CHAPTER1_CONTINENTS
          : CHAPTER2_CONTINENTS.includes(activeStage.continent)
            ? CHAPTER2_CONTINENTS
            : CHAPTER3_CONTINENTS;
    const orderedStages = allowedContinents
      ? STAGES.filter(
          (s) => s.continent !== 'special' && allowedContinents.includes(s.continent),
        ).sort((a, b) => a.order - b.order)
      : [];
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
          onEnemyFirstEncounter={handleEnemyFirstEncounter}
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
          onInfiniteAttemptEnd={handleInfiniteAttemptEnd}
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
        activeChapter={activeChapter}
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
        onUnlockSpeed={handleUnlockSpeed}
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
      {/* Team Restriction Warning Modal */}
      {teamWarningModal && (
        <div
          data-testid="team-restriction-modal"
          className="fixed inset-0 z-50 bg-slate-950/85 flex items-center justify-center p-4"
        >
          <div className="w-full max-w-md rounded-3xl bg-slate-900 border-2 border-rose-500/80 p-6 space-y-4 shadow-2xl">
            <div className="flex items-start gap-3">
              <div className="w-11 h-11 rounded-2xl bg-rose-500/20 border border-rose-400 flex items-center justify-center text-rose-300 shrink-0">
                <AlertTriangle className="w-6 h-6" />
              </div>
              <div>
                <h2 className="text-lg font-black text-white">隊伍編組不符合本關限制</h2>
                <div className="text-xs font-bold text-amber-300 mt-0.5">
                  {teamWarningModal.stage.name}
                </div>
              </div>
            </div>

            <div className="rounded-2xl bg-slate-950/80 border border-slate-800 p-4 space-y-2 text-xs font-bold">
              {teamWarningModal.bannedNames.length > 0 && (
                <div className="text-rose-200">
                  禁止出戰的隊友仍在陣中：
                  <span className="text-amber-300">{teamWarningModal.bannedNames.join('、')}</span>
                </div>
              )}
              {teamWarningModal.missingNames.length > 0 && (
                <div className="text-rose-200">
                  必須編入隊伍出戰的英雄：
                  <span className="text-amber-300">{teamWarningModal.missingNames.join('、')}</span>
                </div>
              )}
            </div>

            <div className="flex items-center gap-3">
              <button
                type="button"
                onClick={() => setTeamWarningModal(null)}
                className="flex-1 py-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-bold cursor-pointer"
              >
                返回檢查
              </button>
              <button
                type="button"
                onClick={() => {
                  setTeamWarningModal(null);
                  setHubTab('team');
                }}
                className="flex-1 py-2.5 rounded-xl bg-sky-600 hover:bg-sky-500 text-white text-xs font-black cursor-pointer flex items-center justify-center gap-1.5"
              >
                <Users className="w-4 h-4" />
                前往隊伍編成
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}

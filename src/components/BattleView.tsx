import React, { useEffect, useRef, useState, useCallback } from 'react';
import Phaser from 'phaser';
import { BattleSnapshot, BattleSpeed, PotionId, SaveData, StageDef } from '../types/game';
import { BattleResultPayload, BattleScene } from '../phaser/BattleScene';
import { HERO_MAP } from '../data/heroes';
import { ENEMY_MAP } from '../data/enemies';
import {
  applyLuckyPotionToReward,
  DAILY_FARM_STAGE_ID,
  getEffectiveHeroProgress,
  getHeroEffectiveStats,
  getInitialBattleMaxEnergy,
  getUnlockedBattleSpeed,
  getUnlockedSpeeds,
  isGoldenFramesUnlocked,
  POTION_MAP,
} from '../game/formulas';
import { HeroAvatar, EnemyAvatar } from './HeroAvatar';
import { BgmTheme, soundEngine } from '../audio/soundEngine';
import {
  Pause,
  Play,
  FastForward,
  Volume2,
  VolumeX,
  Zap,
  Sparkles,
  LogOut,
  RotateCcw,
  ArrowRight,
  Trophy,
  Skull,
  Maximize2,
  Minimize2,
  AlertTriangle,
  X,
  Shuffle,
  Lock,
} from 'lucide-react';

interface BattleViewProps {
  stage: StageDef;
  save: SaveData;
  activePotions?: PotionId[];
  onEnemyFirstEncounter?: (enemyId: string) => void;
  onExitToHub: () => void;
  onBeforeRetry?: () => void;
  onVictory: (result: BattleResultPayload) => void;
  onInfiniteAttemptEnd?: (result: BattleResultPayload) => void;
  onGoNextStage?: () => void;
  hasNextStage: boolean;
  hideNextReason?: 'boss' | 'hero' | null;
}

export const BattleView: React.FC<BattleViewProps> = ({
  stage,
  save,
  activePotions = [],
  onEnemyFirstEncounter,
  onExitToHub,
  onBeforeRetry,
  onVictory,
  onInfiniteAttemptEnd,
  onGoNextStage,
  hasNextStage,
  hideNextReason,
}) => {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const sceneRef = useRef<BattleScene | null>(null);
  const gameRef = useRef<Phaser.Game | null>(null);
  const onVictoryRef = useRef(onVictory);
  onVictoryRef.current = onVictory;
  const onInfiniteEndRef = useRef(onInfiniteAttemptEnd);
  onInfiniteEndRef.current = onInfiniteAttemptEnd;
  const onFirstEncounterRef = useRef(onEnemyFirstEncounter);
  onFirstEncounterRef.current = onEnemyFirstEncounter;

  const unlockedSpeeds = getUnlockedSpeeds(save);
  const [speed, setSpeed] = useState<BattleSpeed>(() => getUnlockedBattleSpeed(save));
  const [speedLockHint, setSpeedLockHint] = useState<string | null>(null);
  const [paused, setPaused] = useState(false);
  const [muted, setMuted] = useState(!save.settings.sfxEnabled && !save.settings.bgmEnabled);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [battleResult, setBattleResult] = useState<BattleResultPayload | null>(null);
  const battleResultRef = useRef<BattleResultPayload | null>(null);
  battleResultRef.current = battleResult;
  const [battleAttempt, setBattleAttempt] = useState(0);
  const [confirmAction, setConfirmAction] = useState<'retreat' | 'retry' | null>(null);

  // First-encounter enemy banner queue
  const [encounterBanner, setEncounterBanner] = useState<{
    enemyId: string;
    key: number;
  } | null>(null);
  const seenLocalRef = useRef<Set<string>>(new Set(save.seenEnemies));
  const bannerTimerRef = useRef<number | null>(null);
  const tenseBgmTimerRef = useRef<number | null>(null);
  const speedHintTimerRef = useRef<number | null>(null);

  // Angel Eye fake popup ad & shuffle white flash
  const [angelPopupVisible, setAngelPopupVisible] = useState(false);
  const lastAngelPopupIdRef = useRef(0);
  const angelPopupTimerRef = useRef<number | null>(null);
  const [showWhiteFlash, setShowWhiteFlash] = useState(false);
  const wasShuffledRef = useRef(false);
  const lastLowHpWarnAtRef = useRef(0);
  const [visibleDialogue, setVisibleDialogue] = useState<{ speaker: string; text: string; key: number } | null>(null);
  const lastDialogueKeyRef = useRef(0);
  const dialogueTimerRef = useRef<number | null>(null);
  const p3ResonanceBgmSwitchedRef = useRef(false);

  const [snap, setSnap] = useState<BattleSnapshot>({
    playerBaseHp: 1000,
    playerBaseMaxHp: 1000,
    enemyBaseHp: stage.enemyBaseHp,
    enemyBaseMaxHp: stage.enemyBaseHp,
    energy: 110,
    maxEnergy: getInitialBattleMaxEnergy(save.resources.energyCapLevel, 1),
    energyLevel: 1,
    energyUpgradeCost: 65,
    elapsedSec: 0,
    cooldowns: {},
    activeSkillCooldown: 0,
    activeSkillMaxCooldown: 18,
    allyCount: 0,
    enemyCount: 0,
    bossActive: false,
    enemiesDefeated: 0,
    unitsDeployed: [],
    outcome: 'playing',
  });

  useEffect(() => {
    seenLocalRef.current = new Set(save.seenEnemies);
  }, [save.seenEnemies]);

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

  useEffect(() => {
    document.body.dataset.state = battleResult ? 'gameover' : paused ? 'paused' : 'playing';
  }, [battleResult, paused]);

  const isBossBattleStage =
    stage.stageType === 'boss' ||
    stage.isRegionBossStage ||
    stage.waves.some((w) => w.isBossWave);

  const baseBgmTrack: BgmTheme =
    stage.id === 'special-evil-room'
      ? 'evil_room_battle'
      : stage.id === 'yaka-9'
        ? 'yaka_battle'
        : isBossBattleStage
          ? 'boss_battle'
          : stage.continent === 'yaka'
            ? 'yaka_battle'
            : stage.continent === 'tanbetsu'
              ? 'tanbetsu_battle'
              : stage.continent === 'sakuragaoka'
                ? 'sakuragaoka_battle'
                : stage.continent === 'suiyue'
                  ? 'suiyue_battle'
                  : stage.continent === 'yutian'
                    ? 'yutian_battle'
                    : stage.continent === 'jiuhu'
                      ? 'jiuhu_battle'
                      : stage.continent === 'yuannan'
                        ? 'yuannan_battle'
                        : stage.continent === 'nanping'
                          ? 'nanping_battle'
                          : stage.continent === 'verdo'
                            ? 'verdo_battle'
                            : stage.continent === 'gluka'
                              ? 'gluka_battle'
                              : stage.continent === 'fisher'
                                ? 'fisher_battle'
                                : 'shihe_battle';

  useEffect(() => {
    soundEngine.startBgm(baseBgmTrack);
    p3ResonanceBgmSwitchedRef.current = false;
    try {
      const orient = window.screen?.orientation as unknown as {
        lock?: (orientation: string) => Promise<void>;
      };
      orient?.lock?.('landscape')?.catch(() => {});
    } catch {
      // Orientation lock is best-effort only
    }
    return () => {
      soundEngine.startBgm('hub');
      if (bannerTimerRef.current) window.clearTimeout(bannerTimerRef.current);
      if (tenseBgmTimerRef.current) window.clearTimeout(tenseBgmTimerRef.current);
      if (speedHintTimerRef.current) window.clearTimeout(speedHintTimerRef.current);
      if (angelPopupTimerRef.current) window.clearTimeout(angelPopupTimerRef.current);
      if (dialogueTimerRef.current) window.clearTimeout(dialogueTimerRef.current);
    };
  }, [stage.id, baseBgmTrack]);

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    lastAngelPopupIdRef.current = 0;
    lastDialogueKeyRef.current = 0;
    p3ResonanceBgmSwitchedRef.current = false;
    wasShuffledRef.current = false;
    setAngelPopupVisible(false);
    setEncounterBanner(null);
    setVisibleDialogue(null);

    const scene = new BattleScene({
      stage,
      save,
      activePotions,
      onEnemyFirstEncounter: (enemyId) => {
        if (!seenLocalRef.current.has(enemyId)) {
          seenLocalRef.current.add(enemyId);
          onFirstEncounterRef.current?.(enemyId);
          setEncounterBanner({ enemyId, key: Date.now() });
          if (bannerTimerRef.current) window.clearTimeout(bannerTimerRef.current);
          bannerTimerRef.current = window.setTimeout(() => {
            setEncounterBanner(null);
          }, 3200);

          // New unseen monster triggers tense BGM temporarily, then restores stage BGM
          soundEngine.startBgm('tense_encounter');
          if (tenseBgmTimerRef.current) window.clearTimeout(tenseBgmTimerRef.current);
          tenseBgmTimerRef.current = window.setTimeout(() => {
            if (!battleResultRef.current) {
              soundEngine.startBgm(p3ResonanceBgmSwitchedRef.current ? 'god_phase3_battle' : baseBgmTrack);
            }
          }, 10500);
        }
      },
      onSnapshot: (nextSnap) => setSnap(nextSnap),
      onBattleEnd: (res) => {
        if (tenseBgmTimerRef.current) window.clearTimeout(tenseBgmTimerRef.current);
        setBattleResult(res);
        setAngelPopupVisible(false);
        setConfirmAction(null);
        if (res.outcome === 'victory') {
          onVictoryRef.current(res);
        } else if (stage.isInfiniteMode) {
          onInfiniteEndRef.current?.(res);
        }
      },
    });
    sceneRef.current = scene;

    const game = new Phaser.Game({
      type: Phaser.CANVAS,
      parent: container,
      width: 1280,
      height: 640,
      backgroundColor: '#0f172a',
      fps: {
        limit: 30,
      },
      scale: {
        mode: Phaser.Scale.FIT,
        autoCenter: Phaser.Scale.CENTER_BOTH,
      },
      scene: [scene],
    });
    gameRef.current = game;

    return () => {
      sceneRef.current = null;
      game.destroy(true);
      gameRef.current = null;
    };
    // Mount cleanly per stage or retry
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [stage.id, battleAttempt]);

  const toggleSpeed = useCallback(() => {
    if (unlockedSpeeds.length <= 1) {
      setSpeedLockHint('請先至王國商店永久解鎖 2x / 3x / 4x 戰鬥倍速！');
      if (speedHintTimerRef.current) window.clearTimeout(speedHintTimerRef.current);
      speedHintTimerRef.current = window.setTimeout(() => setSpeedLockHint(null), 2800);
      return;
    }
    setSpeed((prev) => {
      const idx = unlockedSpeeds.indexOf(prev);
      const next = unlockedSpeeds[(idx + 1) % unlockedSpeeds.length] ?? 1;
      sceneRef.current?.setSpeed(next);
      return next;
    });
  }, [unlockedSpeeds]);

  const togglePause = useCallback(() => {
    if (battleResult) return;
    setPaused((prev) => {
      const next = !prev;
      sceneRef.current?.setPaused(next);
      if (next) {
        gameRef.current?.loop.sleep();
      } else {
        gameRef.current?.loop.wake();
      }
      return next;
    });
  }, [battleResult]);

  const toggleMute = useCallback(() => {
    setMuted((prev) => {
      const next = !prev;
      soundEngine.setSettings(!next, !next);
      return next;
    });
  }, []);

  const displayedSlotOrder: string[] =
    snap.shuffledSlotOrder && snap.shuffledSlotOrder.length > 0
      ? snap.shuffledSlotOrder
          .map((slotIdx) => save.team[slotIdx])
          .filter((id): id is string => Boolean(id))
      : save.team;
  const deployCostMultiplier = snap.deployCostMultiplier ?? 1;
  const isPlayerLowHp =
    snap.outcome === 'playing' &&
    snap.playerBaseHp > 0 &&
    snap.playerBaseHp / Math.max(1, snap.playerBaseMaxHp) < 0.3;

  // Periodic warning chime when player castle HP drops below 30%
  useEffect(() => {
    if (!isPlayerLowHp || paused || battleResult) return;
    const now = Date.now();
    if (now - lastLowHpWarnAtRef.current >= 2500) {
      lastLowHpWarnAtRef.current = now;
      soundEngine.playWarning();
    }
    const iv = window.setInterval(() => {
      if (!paused && !battleResult) {
        lastLowHpWarnAtRef.current = Date.now();
        soundEngine.playWarning();
      }
    }, 2600);
    return () => window.clearInterval(iv);
  }, [isPlayerLowHp, paused, battleResult]);

  // Trigger Angel Eye fake popup ad card when angelPopupTriggerId increments (3s auto-dismiss)
  useEffect(() => {
    const trig = snap.angelPopupTriggerId ?? 0;
    if (trig > lastAngelPopupIdRef.current && snap.outcome === 'playing') {
      lastAngelPopupIdRef.current = trig;
      setAngelPopupVisible(true);
      soundEngine.playWarning();
      if (angelPopupTimerRef.current) window.clearTimeout(angelPopupTimerRef.current);
      angelPopupTimerRef.current = window.setTimeout(() => {
        setAngelPopupVisible(false);
      }, 3000);
    }
  }, [snap.angelPopupTriggerId, snap.outcome]);

  // Trigger brief white flash when deploy slots are freshly shuffled
  useEffect(() => {
    const isShuffledNow = Boolean(snap.shuffledSlotOrder && snap.shuffledSlotOrder.length > 0);
    if (isShuffledNow && !wasShuffledRef.current) {
      wasShuffledRef.current = true;
      setShowWhiteFlash(true);
      const t = window.setTimeout(() => setShowWhiteFlash(false), 550);
      return () => window.clearTimeout(t);
    }
    if (!isShuffledNow) {
      wasShuffledRef.current = false;
    }
  }, [snap.shuffledSlotOrder]);

  // Phase 3 Dawn Resonance BGM transition
  useEffect(() => {
    if (snap.p3ResonanceActive && !p3ResonanceBgmSwitchedRef.current && !battleResult) {
      p3ResonanceBgmSwitchedRef.current = true;
      soundEngine.startBgm('god_phase3_battle');
    }
  }, [snap.p3ResonanceActive, battleResult]);

  // Boss dialogue toast auto-dismiss
  useEffect(() => {
    if (snap.bossDialogue && snap.bossDialogue.key > lastDialogueKeyRef.current) {
      lastDialogueKeyRef.current = snap.bossDialogue.key;
      setVisibleDialogue(snap.bossDialogue);
      if (dialogueTimerRef.current) window.clearTimeout(dialogueTimerRef.current);
      dialogueTimerRef.current = window.setTimeout(() => setVisibleDialogue(null), 4600);
    }
  }, [snap.bossDialogue]);

  // Keyboard hotkeys: 1-9,0 deploy (up to 10 slots), E energy up, Space skill, P/Esc pause
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'p' || e.key === 'P' || e.key === 'Escape') {
        e.preventDefault();
        if (confirmAction) {
          setConfirmAction(null);
        } else {
          togglePause();
        }
        return;
      }
      if (paused || battleResult || confirmAction) return;
      if ((e.key >= '1' && e.key <= '9') || e.key === '0') {
        const idx = e.key === '0' ? 9 : Number(e.key) - 1;
        const heroId = displayedSlotOrder[idx];
        if (heroId) sceneRef.current?.deployHero(heroId);
      } else if (e.key === 'e' || e.key === 'E') {
        sceneRef.current?.upgradeInBattleEnergy();
      } else if (e.key === ' ') {
        e.preventDefault();
        sceneRef.current?.triggerLeaderSkill();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [paused, battleResult, confirmAction, displayedSlotOrder, togglePause]);

  const executeRetry = () => {
    setConfirmAction(null);
    onBeforeRetry?.();
    setBattleResult(null);
    setPaused(false);
    setBattleAttempt((a) => a + 1);
  };

  const leaderDef = HERO_MAP[save.leaderId];
  const playerPct = Math.max(0, Math.min(100, (snap.playerBaseHp / snap.playerBaseMaxHp) * 100));
  const enemyPct = Math.max(0, Math.min(100, (snap.enemyBaseHp / snap.enemyBaseMaxHp) * 100));
  const energyPct = Math.max(0, Math.min(100, (snap.energy / snap.maxEnergy) * 100));

  const formatClock = (sec: number) => {
    const m = Math.floor(sec / 60);
    const s = sec % 60;
    return `${m}:${s.toString().padStart(2, '0')}`;
  };

  const isDailyFarm = Boolean(stage.vaultDifficulty) || stage.id === DAILY_FARM_STAGE_ID;
  const isFirstClear = isDailyFarm || !save.clearedStages[stage.id];
  const baseExpectedReward = isFirstClear ? stage.firstClearReward : stage.repeatReward;
  const expectedReward = applyLuckyPotionToReward(baseExpectedReward, activePotions);
  const encounterEnemy = encounterBanner ? ENEMY_MAP[encounterBanner.enemyId] : null;

  const hasGoldenFrames = isGoldenFramesUnlocked(save);

  return (
    <div className="relative h-[100dvh] w-[100dvw] overflow-hidden bg-slate-950 flex flex-col select-none">
      {/* Low-HP Pulsing Red Vignette (<30%) */}
      {isPlayerLowHp && (
        <div
          data-testid="low-hp-vignette"
          className="pointer-events-none fixed inset-0 z-10 border-[6px] border-rose-500/75 shadow-[inset_0_0_52px_rgba(244,63,94,0.68)] animate-hp-danger"
        />
      )}

      {/* Golden Spore Storm Vignette */}
      {snap.sporeStormActive && !battleResult && (
        <div className="pointer-events-none fixed inset-0 z-10 border-[4px] border-amber-400/70 shadow-[inset_0_0_48px_rgba(250,204,21,0.32)]" />
      )}

      {/* P3 Dawn Resonance Vignette */}
      {snap.p3ResonanceActive && !battleResult && (
        <div className="pointer-events-none fixed inset-0 z-10 border-[4px] border-sky-400/80 shadow-[inset_0_0_54px_rgba(56,189,248,0.28)]" />
      )}

      {/* White Flash Overlay on Angel Eye Slot Shuffle */}
      {showWhiteFlash && (
        <div className="pointer-events-none fixed inset-0 z-30 bg-white animate-white-flash" />
      )}

      {/* Speed Lock Hint Banner */}
      {speedLockHint && (
        <div className="fixed top-16 left-1/2 -translate-x-1/2 z-40 rounded-xl bg-slate-950/95 border border-amber-400 px-4 py-2 text-xs font-black text-amber-200 shadow-2xl pointer-events-none">
          {speedLockHint}
        </div>
      )}

      {/* Top Battle HUD */}
      <header className="shrink-0 relative z-20 bg-slate-950/90 border-b border-slate-800 px-2.5 sm:px-5 py-2 flex items-center justify-between gap-2 sm:gap-3">
        {/* Player Base HP */}
        <div className="flex-1 max-w-xs space-y-1">
          <div className="flex items-center justify-between text-xs font-bold gap-1">
            <span className={`flex items-center gap-1 ${isPlayerLowHp ? 'text-rose-400 animate-pulse' : 'text-sky-300'}`}>
              我方主城
              {isPlayerLowHp && (
                <span className="px-1.5 py-0.2 rounded bg-rose-600 text-white text-[10px] font-black">
                  主城瀕危
                </span>
              )}
            </span>
            <span className="font-mono-num text-white">
              {snap.playerBaseHp} / {snap.playerBaseMaxHp}
            </span>
          </div>
          <div className="h-3.5 w-full rounded-full bg-slate-800 border border-slate-700 overflow-hidden">
            <div
              className={`h-full transition-colors ${isPlayerLowHp ? 'bg-rose-500' : 'bg-sky-500'}`}
              style={{ width: `${playerPct}%` }}
            />
          </div>
        </div>

        {/* Center Stage Name & Timer + Controls */}
        <div className="flex items-center gap-1 sm:gap-2 shrink-0">
          <div className="text-center">
            <div className="text-xs font-bold text-amber-300 hidden md:block">{stage.name}</div>
            <div className="text-sm font-black font-mono-num text-white">
              {formatClock(snap.elapsedSec)}
            </div>
          </div>

          <button
            type="button"
            onClick={toggleSpeed}
            aria-label="切換戰鬥速度"
            className={`px-2 sm:px-2.5 py-1.5 rounded-lg text-xs font-black border cursor-pointer flex items-center gap-1 whitespace-nowrap ${
              speed > 1
                ? 'bg-amber-500 border-amber-300 text-slate-950'
                : 'bg-slate-800 border-slate-600 text-slate-200 hover:bg-slate-700'
            }`}
          >
            <FastForward className="w-3.5 h-3.5" />
            {speed}x
          </button>

          <button
            type="button"
            onClick={togglePause}
            aria-label="暫停戰鬥"
            className="p-1.5 sm:p-2 rounded-lg bg-slate-800 hover:bg-slate-700 border border-slate-600 text-slate-200 cursor-pointer"
          >
            {paused ? <Play className="w-4 h-4" /> : <Pause className="w-4 h-4" />}
          </button>

          <button
            type="button"
            onClick={toggleMute}
            aria-label="切換音效"
            className="p-1.5 sm:p-2 rounded-lg bg-slate-800 hover:bg-slate-700 border border-slate-600 text-slate-200 cursor-pointer"
          >
            {muted ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
          </button>

          <button
            type="button"
            data-testid="battle-fullscreen-toggle"
            onClick={toggleFullscreen}
            aria-label={isFullscreen ? '退出全螢幕' : '全螢幕'}
            className="p-1.5 sm:p-2 rounded-lg bg-slate-800 hover:bg-slate-700 border border-slate-600 text-slate-200 cursor-pointer"
          >
            {isFullscreen ? <Minimize2 className="w-4 h-4" /> : <Maximize2 className="w-4 h-4" />}
          </button>

          <button
            type="button"
            onClick={() => setConfirmAction('retreat')}
            aria-label="撤退返回主城"
            title="撤退返回主城"
            className="hidden sm:inline-flex items-center gap-1 px-2 py-1.5 rounded-lg bg-rose-950/80 hover:bg-rose-900 border border-rose-500/50 text-rose-200 text-xs font-bold cursor-pointer whitespace-nowrap"
          >
            <LogOut className="w-3.5 h-3.5" />
            撤退
          </button>
        </div>

        {/* Enemy Base HP */}
        <div className="flex-1 max-w-xs space-y-1">
          <div className="flex items-center justify-between text-xs font-bold">
            <span className="font-mono-num text-white">
              {snap.enemyBaseHp} / {snap.enemyBaseMaxHp}
            </span>
            <span className="text-rose-400">敵軍要塞</span>
          </div>
          <div className="h-3.5 w-full rounded-full bg-slate-800 border border-slate-700 overflow-hidden">
            <div
              className="h-full bg-rose-500 ml-auto"
              style={{ width: `${enemyPct}%` }}
            />
          </div>
        </div>
      </header>

      {/* Boss HP Banner if active (Supports Multi-Segment God/BlackHole Bars & Statuses) */}
      {snap.bossActive && snap.bossHp !== undefined && snap.bossMaxHp && (
        <div className="absolute top-14 left-1/2 -translate-x-1/2 z-20 w-80 sm:w-[440px] bg-slate-950/92 border border-rose-500/75 rounded-xl px-4 py-2 shadow-xl pointer-events-none space-y-1">
          <div className="flex items-center justify-between text-xs font-black gap-2">
            <span className="text-rose-300 flex items-center gap-1.5 flex-wrap">
              BOSS · {snap.bossName}
              {snap.bossPhase && snap.bossPhase > 1 && (
                <span className="px-1.5 py-0.5 rounded bg-rose-600 text-white text-[10px]">
                  P{snap.bossPhase}
                </span>
              )}
              {snap.bossBarSegments && snap.bossBarSegments > 1 && (
                <span className="px-1.5 py-0.5 rounded bg-amber-500 text-slate-950 text-[10px] font-black">
                  ×{(snap.bossBarLayerIndex ?? 0) + 1} 血條
                </span>
              )}
              {snap.bossFlyingActive && (
                <span className="px-1.5 py-0.5 rounded bg-sky-600/80 text-white text-[10px]">
                  🩸 升空模式
                </span>
              )}
              {snap.bossAbsorbShieldActive && (
                <span className="px-1.5 py-0.5 rounded bg-purple-600 text-white text-[10px] animate-pulse">
                  🟣 吸星回血（停手！）
                </span>
              )}
              {snap.bossShieldActive && !snap.bossAbsorbShieldActive && (
                <span className="px-1.5 py-0.5 rounded bg-purple-600/80 text-white text-[10px]">
                  護盾減傷
                </span>
              )}
              {snap.bossInvincibleActive && (
                <span className="px-1.5 py-0.5 rounded bg-sky-500 text-slate-950 text-[10px] font-black">
                  無敵模式
                </span>
              )}
              {snap.bossDeathCountdownSec !== undefined && (
                <span className="px-1.5 py-0.5 rounded bg-amber-400 text-slate-950 text-[10px] font-black animate-pulse">
                  💥 倒數 {snap.bossDeathCountdownSec.toFixed(1)}s！
                </span>
              )}
            </span>
            <span className="font-mono-num text-white shrink-0">
              {snap.bossHp.toLocaleString()} / {snap.bossMaxHp.toLocaleString()}
            </span>
          </div>

          {snap.bossBarSegments && snap.bossBarSegments > 1 ? (
            <div className="h-2.5 w-full rounded-full bg-slate-800 overflow-hidden grid gap-0.5" style={{ gridTemplateColumns: `repeat(${snap.bossBarSegments}, minmax(0, 1fr))` }}>
              {Array.from({ length: snap.bossBarSegments }).map((_, segIdx) => {
                const segSize = snap.bossMaxHp! / snap.bossBarSegments!;
                const segStart = segIdx * segSize;
                const segFill = Math.max(0, Math.min(1, (snap.bossHp! - segStart) / segSize));
                const colors = ['bg-rose-500', 'bg-orange-500', 'bg-amber-400', 'bg-purple-500', 'bg-cyan-400'];
                return (
                  <div key={segIdx} className="h-full bg-slate-800 overflow-hidden rounded-sm">
                    <div
                      className={`h-full ${colors[segIdx % colors.length]} transition-all duration-150`}
                      style={{ width: `${segFill * 100}%` }}
                    />
                  </div>
                );
              })}
            </div>
          ) : (
            <div className="h-2.5 w-full rounded-full bg-slate-800 overflow-hidden">
              <div
                className="h-full bg-rose-500 transition-all duration-150"
                style={{ width: `${Math.max(0, (snap.bossHp / snap.bossMaxHp) * 100)}%` }}
              />
            </div>
          )}

          {snap.bossWindupLabel && (
            <div className="pt-1 space-y-0.5">
              <div className="flex items-center justify-between text-[10px] font-black text-amber-300">
                <span>⚠️ {snap.bossWindupLabel}</span>
                <span>{Math.round((snap.bossWindupProgress ?? 0) * 100)}%</span>
              </div>
              <div className="h-1.5 w-full rounded-full bg-slate-800 overflow-hidden">
                <div
                  className="h-full bg-amber-400 transition-all duration-100"
                  style={{ width: `${Math.max(0, Math.min(100, (snap.bossWindupProgress ?? 0) * 100))}%` }}
                />
              </div>
            </div>
          )}
        </div>
      )}

      {/* Boss Dialogue & Field Aura Badges */}
      <div className="pointer-events-none fixed top-28 sm:top-32 left-1/2 -translate-x-1/2 z-20 flex flex-col items-center gap-1.5 w-[90vw] max-w-lg">
        {visibleDialogue && !battleResult && (
          <div className="rounded-xl bg-slate-950/92 border border-purple-400/80 px-3.5 py-1.5 text-center shadow-2xl">
            <span className="text-[11px] font-black text-amber-300 mr-1.5">{visibleDialogue.speaker}：</span>
            <span className="text-xs font-bold text-slate-100">{visibleDialogue.text}</span>
          </div>
        )}
        <div className="flex flex-wrap items-center justify-center gap-1.5">
          {snap.infiniteWave !== undefined && (
            <span className="px-2.5 py-0.5 rounded-lg bg-amber-500/90 text-slate-950 text-[11px] font-black shadow">
              ♾ 真・無限挑戰 第 {snap.infiniteWave} 波
            </span>
          )}
          {snap.p3ResonanceActive && (
            <span className="px-2.5 py-0.5 rounded-lg bg-sky-500/90 text-slate-950 text-[11px] font-black shadow">
              ✨ 破曉共鳴：能量回復 +50%
            </span>
          )}
          {snap.sporeStormActive && (
            <span className="px-2.5 py-0.5 rounded-lg bg-amber-400/90 text-slate-950 text-[11px] font-black shadow">
              ✨ 金色孢子風暴：遠距失準・降攻
            </span>
          )}
        </div>
      </div>

      {/* First-Encounter Enemy Alert Banner (Non-blocking) */}
      {encounterEnemy && encounterBanner && (
        <button
          key={encounterBanner.key}
          type="button"
          data-testid="first-encounter-banner"
          onClick={() => setEncounterBanner(null)}
          className={`fixed left-1/2 -translate-x-1/2 z-30 w-[92vw] max-w-md rounded-2xl px-3.5 py-2.5 border-2 shadow-2xl flex items-center gap-3 text-left cursor-pointer ${
            snap.bossActive ? 'top-28 sm:top-30' : 'top-16'
          } ${
            encounterEnemy.isBoss
              ? 'bg-rose-950/95 border-rose-400 text-rose-100'
              : 'bg-slate-900/95 border-amber-400 text-slate-100'
          }`}
        >
          <EnemyAvatar enemyId={encounterEnemy.id} size={44} />
          <div className="min-w-0 flex-1">
            <div className="flex items-center gap-1.5 text-[11px] font-black">
              <AlertTriangle
                className={`w-3.5 h-3.5 shrink-0 ${
                  encounterEnemy.isBoss ? 'text-rose-300' : 'text-amber-300'
                }`}
              />
              <span className={encounterEnemy.isBoss ? 'text-rose-300' : 'text-amber-300'}>
                {encounterEnemy.isBoss ? 'WARNING：強敵 BOSS 初登場！' : '新敵人情報解鎖！'}
              </span>
              <span className="text-white font-black truncate">· {encounterEnemy.name}</span>
            </div>
            <p className="text-[11px] text-slate-300 line-clamp-1 mt-0.5">
              {encounterEnemy.description}
            </p>
          </div>
          <X className="w-4 h-4 text-slate-400 shrink-0" />
        </button>
      )}

      {/* Boss Angel Eye Fake Popup Ad / Coupon Overlay */}
      {angelPopupVisible && !battleResult && (
        <div
          data-testid="angel-eye-popup-ad"
          className="fixed bottom-20 right-3 sm:right-6 z-30 w-64 sm:w-72 rounded-2xl bg-gradient-to-br from-rose-950 via-slate-900 to-amber-950 border-2 border-amber-300 p-3 shadow-2xl space-y-1.5"
        >
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-black text-amber-300 flex items-center gap-1">
              <AlertTriangle className="w-3.5 h-3.5 text-rose-400" />
              共濟會系統更新・專屬優惠券！
            </span>
            <button
              type="button"
              aria-label="關閉共濟會洗腦彈窗"
              onClick={() => setAngelPopupVisible(false)}
              className="p-1 rounded-md bg-rose-600 hover:bg-rose-500 text-white cursor-pointer"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
          <p className="text-[11px] text-slate-200 leading-snug">
            🎉 恭喜獲得「共濟會 99% 幻覺折扣券」與「緊急系統重啟通知」！點擊右上角 ✕ 立即驅散（3 秒後自動消失）
          </p>
        </div>
      )}

      {/* Active Potions Strip */}
      {activePotions.length > 0 && (
        <div className="pointer-events-none absolute top-14 left-3 z-20 flex flex-wrap items-center gap-1.5">
          {activePotions.map((pid) => {
            const p = POTION_MAP[pid];
            if (!p) return null;
            const isUsedTotem = pid === 'undying_totem' && snap.undyingTotemTriggered;
            return (
              <span
                key={pid}
                className={`px-2 py-0.5 rounded-md border text-[10px] font-black shadow ${
                  isUsedTotem
                    ? 'bg-slate-900/90 border-slate-600 text-slate-400 line-through'
                    : 'bg-slate-950/90 border-amber-400/60 text-amber-200'
                }`}
              >
                {p.name}
                {pid === 'undying_totem' && (isUsedTotem ? ' (已復活)' : ' (待命)')}
              </span>
            );
          })}
        </div>
      )}

      {/* Phaser 3 Battle Viewport */}
      <div className="relative min-h-0 flex-1 w-full bg-slate-900 flex items-center justify-center overflow-hidden">
        <div ref={mountRef} data-testid="battle-canvas-container" className="w-full h-full" />
      </div>

      {/* Bottom Deployment Dock (Responsive for Desktop & Mobile Landscape) */}
      <footer className="shrink-0 relative z-20 bg-slate-950/95 border-t border-slate-800 px-2 sm:px-5 py-1.5 sm:py-2 flex items-center justify-between gap-1.5 sm:gap-3">
        {/* Energy Meter + In-Battle Upgrade */}
        <div className="flex items-center gap-1.5 sm:gap-2.5 shrink-0">
          <div className="w-20 sm:w-32 md:w-36 space-y-0.5 sm:space-y-1">
            <div className="flex items-center justify-between text-[10px] sm:text-xs font-bold">
              <span className="text-amber-300 flex items-center gap-0.5 sm:gap-1">
                <Zap className="w-3 h-3 sm:w-3.5 sm:h-3.5 fill-current" />
                Lv.{snap.energyLevel}
                {deployCostMultiplier > 1 && (
                  <span className="px-1 rounded bg-rose-600 text-white text-[9px] font-black animate-pulse">
                    通膨×{deployCostMultiplier}
                  </span>
                )}
              </span>
              <span className="font-mono-num text-white">
                {snap.energy}/{snap.maxEnergy}
              </span>
            </div>
            <div className="h-2.5 sm:h-3 w-full rounded-full bg-slate-800 border border-slate-700 overflow-hidden">
              <div
                className="h-full bg-amber-400 transition-all duration-100"
                style={{ width: `${energyPct}%` }}
              />
            </div>
          </div>

          <button
            type="button"
            disabled={snap.energyLevel >= 5 || snap.energy < snap.energyUpgradeCost}
            onClick={() => sceneRef.current?.upgradeInBattleEnergy()}
            className="px-2 sm:px-2.5 py-1.5 sm:py-2 rounded-lg sm:rounded-xl bg-sky-600 hover:bg-sky-500 disabled:bg-slate-800 disabled:text-slate-500 text-white text-[10px] sm:text-xs font-black border border-sky-400/50 disabled:border-slate-700 cursor-pointer disabled:cursor-not-allowed whitespace-nowrap"
          >
            {snap.energyLevel >= 5 ? '滿級' : `擴充 (${snap.energyUpgradeCost})`}
          </button>
        </div>

        {/* Unit Deployment Cards */}
        <div className="flex-1 min-w-0 flex items-center justify-center gap-1 sm:gap-2 overflow-x-auto py-0.5 relative">
          {snap.shuffledSlotOrder && snap.shuffledSlotOrder.length > 0 && (
            <span className="hidden md:inline-flex items-center gap-1 px-2 py-1 rounded-lg bg-purple-950/90 border border-purple-400 text-[10px] font-black text-purple-200 shrink-0 animate-pulse">
              <Shuffle className="w-3 h-3" />
              洗牌中
            </span>
          )}
          {displayedSlotOrder.map((heroId, idx) => {
            const def = HERO_MAP[heroId];
            const prog = getEffectiveHeroProgress(save, heroId);
            if (!def || !prog.unlocked) return null;
            const originalIdx = save.team.indexOf(heroId);
            const isSlotLocked = Boolean(snap.lockedSlotIndices?.includes(originalIdx));
            const stats = getHeroEffectiveStats(def, prog);
            const deployCost = stats.cost * deployCostMultiplier;
            const cd = snap.cooldowns[heroId] ?? 0;
            const canDeploy = cd <= 0 && snap.energy >= deployCost && !paused && !battleResult && !isSlotLocked;

            return (
              <button
                key={heroId}
                type="button"
                disabled={!canDeploy}
                onClick={() => sceneRef.current?.deployHero(heroId)}
                aria-label={`部署 ${def.name}（消耗 ${deployCost} 能量）`}
                className={`relative rounded-lg sm:rounded-xl border-2 p-1 sm:p-1.5 flex flex-col items-center transition-all cursor-pointer shrink-0 overflow-hidden ${
                  displayedSlotOrder.length > 5
                    ? 'w-[50px] sm:w-[62px] md:w-[76px]'
                    : 'w-[64px] sm:w-[76px] md:w-24'
                } ${
                  isSlotLocked
                    ? 'bg-rose-950/80 border-rose-500 opacity-75 cursor-not-allowed'
                    : canDeploy
                      ? hasGoldenFrames
                        ? 'bg-slate-800 border-amber-300 shadow-[0_0_12px_rgba(251,191,36,0.45)] hover:-translate-y-0.5'
                        : 'bg-slate-800 border-amber-400 hover:-translate-y-0.5 animate-ready-glow'
                      : 'bg-slate-900 border-slate-700 opacity-65 cursor-not-allowed'
                }`}
              >
                <span className="hidden sm:inline-block absolute top-1 left-1 text-[10px] font-mono-num font-bold text-slate-300 bg-slate-950/80 px-1 rounded">
                  {idx === 9 ? '0' : idx + 1}
                </span>
                {save.leaderId === heroId && (
                  <span className="hidden md:inline-block absolute top-1 right-1 text-[10px] font-bold text-amber-300">
                    領隊
                  </span>
                )}
                {isSlotLocked && (
                  <div className="absolute inset-0 z-10 bg-slate-950/70 flex flex-col items-center justify-center text-rose-300">
                    <Lock className="w-4 h-4" />
                    <span className="text-[9px] font-black">封印</span>
                  </div>
                )}
                <div className="scale-[0.78] sm:scale-100 origin-center -my-1 sm:my-0">
                  <HeroAvatar heroId={heroId} size={44} goldenFrame={hasGoldenFrames} />
                </div>
                <div className="w-full text-[10px] sm:text-[11px] font-bold text-white truncate text-center">
                  {def.name}
                </div>
                <div
                  className={`text-[10px] sm:text-[11px] font-mono-num font-black ${
                    deployCostMultiplier > 1 ? 'text-rose-400' : 'text-amber-300'
                  }`}
                >
                  {cd > 0 ? `${cd.toFixed(1)}s` : `${deployCost}`}
                </div>
              </button>
            );
          })}
        </div>

        {/* Leader Royal Active Skill */}
        <button
          type="button"
          disabled={snap.activeSkillCooldown > 0 || paused || Boolean(battleResult)}
          onClick={() => sceneRef.current?.triggerLeaderSkill()}
          className="px-2.5 sm:px-3.5 py-2 sm:py-2.5 rounded-lg sm:rounded-xl bg-amber-500 hover:bg-amber-400 disabled:bg-slate-800 disabled:text-slate-500 text-slate-950 font-black text-[11px] sm:text-xs flex items-center gap-1 sm:gap-1.5 cursor-pointer disabled:cursor-not-allowed shrink-0 whitespace-nowrap"
        >
          <Sparkles className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
          {snap.activeSkillCooldown > 0
            ? `${snap.activeSkillCooldown.toFixed(1)}s`
            : `${leaderDef?.name ?? '領隊'}奧義`}
        </button>
      </footer>

      {/* Pause Modal */}
      {paused && !battleResult && !confirmAction && (
        <div className="fixed inset-0 z-40 bg-slate-950/80 flex items-center justify-center p-4">
          <div className="w-full max-w-sm rounded-2xl bg-slate-900 border-2 border-slate-700 p-6 text-center space-y-5 shadow-2xl">
            <h2 className="text-2xl font-black text-white">戰鬥暫停</h2>
            <p className="text-sm text-slate-300">{stage.name}</p>
            <div className="flex flex-col gap-3">
              <button
                type="button"
                onClick={togglePause}
                className="w-full py-3 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 font-black cursor-pointer"
              >
                繼續戰鬥
              </button>
              <button
                type="button"
                onClick={() => setConfirmAction('retry')}
                className="w-full py-3 rounded-xl bg-slate-800 hover:bg-slate-700 text-white font-bold cursor-pointer flex items-center justify-center gap-2"
              >
                <RotateCcw className="w-4 h-4" />
                重新開始關卡
              </button>
              <button
                type="button"
                onClick={() => setConfirmAction('retreat')}
                className="w-full py-3 rounded-xl bg-rose-900/60 hover:bg-rose-800/80 text-rose-200 font-bold cursor-pointer flex items-center justify-center gap-2"
              >
                <LogOut className="w-4 h-4" />
                撤退返回主城
              </button>
            </div>
          </div>
        </div>
      )}

      {/* 2-Step Retreat / Retry Confirmation Modal */}
      {confirmAction && !battleResult && (
        <div
          data-testid="retreat-confirm-modal"
          className="fixed inset-0 z-50 bg-slate-950/85 flex items-center justify-center p-4"
        >
          <div className="w-full max-w-sm rounded-2xl bg-slate-900 border-2 border-rose-500/80 p-6 text-center space-y-4 shadow-2xl">
            <div className="w-12 h-12 mx-auto rounded-2xl bg-rose-500/20 border border-rose-400 flex items-center justify-center text-rose-300">
              <AlertTriangle className="w-6 h-6" />
            </div>
            <h2 className="text-xl font-black text-white">
              {confirmAction === 'retreat' ? '確定要撤退返回主城嗎？' : '確定要重新開始本關卡嗎？'}
            </h2>
            <p className="text-xs text-slate-300 leading-relaxed">
              {confirmAction === 'retreat'
                ? '撤退後本次戰鬥進度將會清除，且進場前消耗的戰術藥水無法退回。'
                : '重新開始將重置雙方主城血量與場上戰況，已攜帶的藥水效果維持生效。'}
            </p>
            <div className="flex items-center gap-3 pt-1">
              <button
                type="button"
                onClick={() => setConfirmAction(null)}
                className="flex-1 py-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 font-bold text-sm cursor-pointer"
              >
                取消返回
              </button>
              <button
                type="button"
                onClick={() => {
                  if (confirmAction === 'retreat') {
                    setConfirmAction(null);
                    onExitToHub();
                  } else {
                    executeRetry();
                  }
                }}
                className="flex-1 py-2.5 rounded-xl bg-rose-600 hover:bg-rose-500 text-white font-black text-sm cursor-pointer"
              >
                {confirmAction === 'retreat' ? '確定撤退' : '確定重開'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Victory / Defeat Modal */}
      {battleResult && (
        <div className="fixed inset-0 z-40 bg-slate-950/85 flex items-center justify-center p-4">
          <div className="w-full max-w-md rounded-2xl bg-slate-900 border-2 border-amber-400/70 p-6 space-y-5 shadow-2xl">
            <div className="flex flex-col items-center text-center gap-2">
              {battleResult.outcome === 'victory' ? (
                <>
                  <div className="w-14 h-14 rounded-2xl bg-amber-500/20 border border-amber-400 flex items-center justify-center text-amber-300">
                    <Trophy className="w-8 h-8" />
                  </div>
                  <h2 className="text-2xl font-black text-amber-300">遠征勝利！</h2>
                </>
              ) : (
                <>
                  <div className="w-14 h-14 rounded-2xl bg-rose-500/20 border border-rose-400 flex items-center justify-center text-rose-300">
                    <Skull className="w-8 h-8" />
                  </div>
                  <h2 className="text-2xl font-black text-rose-400">主城陷落・戰敗</h2>
                </>
              )}
              <p className="text-sm text-slate-300">{stage.name}</p>
            </div>

            <div className="grid grid-cols-3 gap-2.5 text-center">
              <div className="rounded-xl bg-slate-800 p-3">
                <div className="text-xs text-slate-400">通關時間</div>
                <div className="text-base font-black font-mono-num text-white">
                  {formatClock(battleResult.elapsedSec)}
                </div>
              </div>
              <div className="rounded-xl bg-slate-800 p-3">
                <div className="text-xs text-slate-400">戰鬥評價</div>
                <div className="text-base font-black text-amber-300">
                  {battleResult.outcome === 'victory' ? `${battleResult.rating} 級` : '—'}
                </div>
              </div>
              <div className="rounded-xl bg-slate-800 p-3">
                <div className="text-xs text-slate-400">擊敗敵軍</div>
                <div className="text-base font-black font-mono-num text-emerald-300">
                  {battleResult.enemiesDefeated}
                </div>
              </div>
            </div>

            {battleResult.outcome === 'victory' ? (
              <div className="rounded-xl bg-slate-800/80 border border-slate-700 p-4 space-y-2">
                <div className="flex items-center justify-between gap-2">
                  <div className="text-xs font-bold text-amber-300">
                    {isDailyFarm
                      ? '共濟會金庫全額賞金（今日該難度已領取）'
                      : isFirstClear
                        ? '首次通關豐厚獎勵'
                        : '重複通關戰利品（-30%）'}
                  </div>
                  <div className="flex items-center gap-1.5">
                    {activePotions.includes('lucky') && (
                      <span className="px-2 py-0.5 rounded bg-amber-500/20 border border-amber-400/60 text-amber-300 text-[10px] font-black">
                        幸運藥水 ×2
                      </span>
                    )}
                    {Boolean(stage.bossRewardMultiplier) ? (
                      <span className="px-2 py-0.5 rounded bg-rose-500/20 border border-rose-400/60 text-rose-200 text-[10px] font-black">
                        BOSS 關卡 · 10 倍獎勵
                      </span>
                    ) : (
                      stage.continent === 'special' &&
                      !isDailyFarm && (
                        <span className="px-2 py-0.5 rounded bg-purple-500/20 border border-purple-400/60 text-purple-200 text-[10px] font-black">
                          特殊試煉關卡
                        </span>
                      )
                    )}
                  </div>
                </div>
                <div className="grid grid-cols-3 gap-2 text-xs text-slate-200 font-mono-num">
                  <div>金幣 +{expectedReward.gold}</div>
                  <div>經驗藥水 +{expectedReward.exp}</div>
                  <div>技能結晶 +{expectedReward.materials}</div>
                </div>
              </div>
            ) : stage.isInfiniteMode ? (
              (() => {
                const wave = Math.max(1, battleResult.infiniteWave ?? 1);
                const mul = activePotions.includes('lucky') ? 2 : 1;
                return (
                  <div className="rounded-xl bg-amber-950/50 border border-amber-400/60 p-4 space-y-2">
                    <div className="text-xs font-black text-amber-300">
                      真・無限挑戰波數結算（挺進至第 {wave} 波）
                    </div>
                    <div className="grid grid-cols-3 gap-2 text-xs text-slate-100 font-mono-num">
                      <div>金幣 +{wave * 4000 * mul}</div>
                      <div>經驗 +{wave * 2500 * mul}</div>
                      <div>結晶 +{wave * 120 * mul}</div>
                    </div>
                  </div>
                );
              })()
            ) : (
              <p className="text-xs text-slate-300 text-center">
                提示：可返回角色頁面提升英雄等級，或在戰鬥中優先擴充能量上限再部署高階單位！
              </p>
            )}

            {battleResult.outcome === 'victory' && !hasNextStage && hideNextReason && (
              <div className="rounded-xl bg-sky-950/70 border border-sky-400/60 px-3.5 py-2.5 text-center text-xs font-bold text-sky-200">
                {hideNextReason === 'boss'
                  ? 'Boss 討伐成功！請先返回主城查看解放戰報與最新章節進度。'
                  : '新英雄已加入正義軍團！請先返回主城整備隊伍陣容再繼續遠征。'}
              </div>
            )}

            <div className="flex flex-wrap gap-3">
              {battleResult.outcome === 'victory' && hasNextStage && onGoNextStage && (
                <button
                  type="button"
                  data-start="true"
                  onClick={onGoNextStage}
                  className="flex-1 py-3 px-4 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 font-black cursor-pointer flex items-center justify-center gap-1.5 whitespace-nowrap"
                >
                  挑戰下一關
                  <ArrowRight className="w-4 h-4" />
                </button>
              )}
              <button
                type="button"
                onClick={executeRetry}
                className="flex-1 py-3 px-4 rounded-xl bg-slate-800 hover:bg-slate-700 text-white font-bold cursor-pointer flex items-center justify-center gap-1.5 whitespace-nowrap"
              >
                <RotateCcw className="w-4 h-4" />
                再次挑戰
              </button>
              <button
                type="button"
                onClick={onExitToHub}
                className="flex-1 py-3 px-4 rounded-xl bg-sky-600 hover:bg-sky-500 text-white font-bold cursor-pointer whitespace-nowrap"
              >
                返回主城
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

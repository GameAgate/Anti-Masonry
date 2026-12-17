import Phaser from 'phaser';
import { BattleSnapshot, BattleSpeed, EnemyDef, HeroDef, PotionId, SaveData, StageDef, StageTheme } from '../types/game';
import { HERO_MAP } from '../data/heroes';
import { ENEMY_MAP } from '../data/enemies';
import {
  computeBattleRating,
  computeDamage,
  getBattleEnergyRegenPerSec,
  getEffectiveHeroProgress,
  getEnemyEffectiveCombatStats,
  getHeroEffectiveStats,
  getInBattleEnergyUpgradeCost,
  getInitialBattleMaxEnergy,
  getPlayerBaseMaxHp,
  getUnlockedBattleSpeed,
} from '../game/formulas';
import { ensureBattleTextures } from './textureFactory';
import { soundEngine } from '../audio/soundEngine';

interface UnitEntity {
  id: string;
  side: 'ally' | 'enemy';
  name: string;
  sprite: Phaser.GameObjects.Image;
  hpBarBg: Phaser.GameObjects.Rectangle;
  hpBarFill: Phaser.GameObjects.Rectangle;
  statusText: Phaser.GameObjects.Text;
  x: number;
  y: number;
  hp: number;
  maxHp: number;
  atk: number;
  def: number;
  range: number;
  speed: number;
  attackSpeed: number;
  attackTimer: number;
  aoeRadius: number;
  isFlying: boolean;
  isBoss: boolean;
  isLargeUnit: boolean;
  isRocket?: boolean;
  bossPhase: number;
  bossSkillTimer: number;
  darkShieldState?: 'idle' | 'defending';
  darkShieldTimer?: number;
  britishInvincibleState?: 'cooldown' | 'active';
  britishInvincibleTimer?: number;
  earthquakeTimer?: number;
  yetiStompTimer?: number;
  altonSpawnTimer?: number;
  butterflyChargeTimer?: number;
  damageReduction: number;
  knockbackResist: number;
  hitFlashTimer: number;
  attackAnimTimer: number;
  walkPhase: number;
  koTimer: number; // > 0 when dying
  heroId?: string;
  enemyId?: string;
  curseTimer?: number; // 南辰 every 15s -500 all enemies
  bombTimer?: number; // WF every 3s heavy bomb
  instantKillTimer?: number; // 大部分都沒有 every 5s random instant kill non-boss
  poisonTimer?: number;
  poisonTickTimer?: number;
  poisonDps?: number;
  slowTimer?: number;
  slowFactor?: number;
  stunTimer?: number;
  atkDownTimer?: number;
  atkDownMult?: number;
  reflectRatio?: number;
  liuuuuBerserkTriggered?: boolean;
  omgReviveUsed?: boolean;
  shieldAmount: number;
  atkBuffMult: number;
  atkBuffTimer: number;
  goldDrop: number;
  crossShieldTriggered?: boolean;
  deathCountdownStarted?: boolean;
  deathCountdownTimer?: number;
  angelPopupTimer?: number;
  angelInflationTimer?: number;
  angelShuffleTimer?: number;
  psychicWaveTimer?: number; // 狐狸 every 3s
  burnTimer?: number;
  burnTickTimer?: number;
  burnDps?: number;
  rootTimer?: number;
  isMirroredHero?: boolean;
  mirrorSpawnTimer?: number;
  leinaWindupTimer?: number;
  leinaWindupDmg?: number;
  leinaAbsorbTimer?: number;
  leinaAbsorbActiveTimer?: number;
  deerChargeWindup?: number;
  deerVineTimer?: number;
  deerSporeTimer?: number;
  deerTreeSummoned?: boolean;
  sacredTreeHealTimer?: number;
  godPhase?: 1 | 2 | 3;
  godLaserTimer?: number;
  godEliteTimer?: number;
  godFlightCycleTimer?: number;
  godLockTimer?: number;
  godCausalShieldTimer?: number;
  godJudgmentTimer?: number;
  godCoreStarted?: boolean;
  godCoreTimer?: number;
  blackHolePullTimer?: number;
  blackHoleEnergyTimer?: number;
}

interface PoisonPuddle {
  sprite: Phaser.GameObjects.Ellipse;
  x: number;
  radius: number;
  life: number;
}

interface ProjectileEntity {
  sprite: Phaser.GameObjects.Image;
  side: 'ally' | 'enemy';
  sourceUnit?: UnitEntity;
  x: number;
  y: number;
  targetX: number;
  vx: number;
  vy: number;
  gravity?: number;
  damage: number;
  aoeRadius: number;
  isBomb?: boolean;
  isCrit?: boolean;
  isPoisonWave?: boolean;
  poisonDps?: number;
  is5gWave?: boolean;
  isChickenBurn?: boolean;
  burnDps?: number;
  isSmokeDebuff?: boolean;
  isVolcanicAshSlow?: boolean;
  isBellStun?: boolean;
  life: number;
}

interface FloatingTextEntity {
  text: Phaser.GameObjects.Text;
  vy: number;
  life: number;
}

export interface BattleResultPayload {
  outcome: 'victory' | 'defeat';
  stageId: string;
  elapsedSec: number;
  rating: 'S' | 'A' | 'B';
  unitsDeployed: string[];
  enemiesDefeated: number;
  playerHpRatio: number;
  infiniteWave?: number;
}

export interface BattleBridge {
  stage: StageDef;
  save: SaveData;
  activePotions?: PotionId[];
  onSnapshot: (snap: BattleSnapshot) => void;
  onBattleEnd: (result: BattleResultPayload) => void;
  onEnemyFirstEncounter?: (enemyId: string) => void;
}

const WORLD_WIDTH = 1280;
const WORLD_HEIGHT = 640;
const GROUND_Y = 475;
const PLAYER_BASE_X = 110;
const ENEMY_BASE_X = 1170;

const THEME_PALETTES: Record<
  StageTheme,
  { skyTop: number; skyBottom: number; hillFar: number; hillNear: number; ground: number; road: number }
> = {
  city: { skyTop: 0x38bdf8, skyBottom: 0xe0f2fe, hillFar: 0x64748b, hillNear: 0x22c55e, ground: 0x4ade80, road: 0xd6d3d1 },
  village: { skyTop: 0x0ea5e9, skyBottom: 0xfef9c3, hillFar: 0x15803d, hillNear: 0x16a34a, ground: 0x4ade80, road: 0xd9b382 },
  ruins: { skyTop: 0x1e1b4b, skyBottom: 0x475569, hillFar: 0x334155, hillNear: 0x475569, ground: 0x64748b, road: 0x94a3b8 },
  road: { skyTop: 0x38bdf8, skyBottom: 0xfde68a, hillFar: 0x65a30d, hillNear: 0x4d7c0f, ground: 0x84cc16, road: 0xc2a378 },
  forest: { skyTop: 0x0284c7, skyBottom: 0xbbf7d0, hillFar: 0x065f46, hillNear: 0x047857, ground: 0x10b981, road: 0xb48a5a },
  skyport: { skyTop: 0x2563eb, skyBottom: 0xbae6fd, hillFar: 0x94a3b8, hillNear: 0x38bdf8, ground: 0xcbd5e1, road: 0xe2e8f0 },
  castle: { skyTop: 0x7c2d12, skyBottom: 0xfdba74, hillFar: 0x44403c, hillNear: 0x57534e, ground: 0x65a30d, road: 0xa8a29e },
  rift: { skyTop: 0x3b0764, skyBottom: 0x9333ea, hillFar: 0x4c1d95, hillNear: 0x5b21b6, ground: 0x312e81, road: 0x6d28d9 },
  mystic_forest: { skyTop: 0x064e3b, skyBottom: 0x34d399, hillFar: 0x065f46, hillNear: 0x059669, ground: 0x10b981, road: 0x6ee7b7 },
  abandoned_town: { skyTop: 0x334155, skyBottom: 0x94a3b8, hillFar: 0x475569, hillNear: 0x3f6212, ground: 0x65a30d, road: 0xa16207 },
  labyrinth: { skyTop: 0x0f172a, skyBottom: 0x312e81, hillFar: 0x1e1b4b, hillNear: 0x3730a3, ground: 0x334155, road: 0x475569 },
  volcano: { skyTop: 0x450a0a, skyBottom: 0xdc2626, hillFar: 0x292524, hillNear: 0x57534e, ground: 0x44403c, road: 0x78350f },
  arena: { skyTop: 0x4a044e, skyBottom: 0xf43f5e, hillFar: 0x701a75, hillNear: 0x9d174d, ground: 0x4c1d95, road: 0xfde047 },
  iron_tower: { skyTop: 0x1e1b4b, skyBottom: 0x6366f1, hillFar: 0x312e81, hillNear: 0x3730a3, ground: 0x475569, road: 0x94a3b8 },
  yutian_village: { skyTop: 0x1e1b4b, skyBottom: 0xa5b4fc, hillFar: 0x4338ca, hillNear: 0x4f46e5, ground: 0x334155, road: 0xcbd5e1 },
  slime_marsh: { skyTop: 0x042f2e, skyBottom: 0x2dd4bf, hillFar: 0x115e59, hillNear: 0x0f766e, ground: 0x134e4a, road: 0x5eead4 },
  vault: { skyTop: 0x451a03, skyBottom: 0xfbbf24, hillFar: 0x78350f, hillNear: 0xb45309, ground: 0x92400e, road: 0xfde047 },
  moonlight: { skyTop: 0x1e1b4b, skyBottom: 0x9f1239, hillFar: 0x312e81, hillNear: 0x4c1d95, ground: 0x1e293b, road: 0x64748b },
  sakura: { skyTop: 0x4c0519, skyBottom: 0xfbcfe8, hillFar: 0x831843, hillNear: 0x9d174d, ground: 0x4a044e, road: 0xf9a8d4 },
  core: { skyTop: 0x450a0a, skyBottom: 0xf59e0b, hillFar: 0x292524, hillNear: 0x78350f, ground: 0x1c1917, road: 0xd97706 },
  void: { skyTop: 0x09090b, skyBottom: 0x4c1d95, hillFar: 0x18181b, hillNear: 0x2e1065, ground: 0x09090b, road: 0x581c87 },
};

export class BattleScene extends Phaser.Scene {
  private bridge: BattleBridge;
  private activePotions: PotionId[] = [];
  private undyingTotemAvailable = false;
  private undyingTotemTriggered = false;
  private speedMultiplier: BattleSpeed = 1;
  private isPaused = false;

  private playerBaseSprite!: Phaser.GameObjects.Image;
  private enemyBaseSprite!: Phaser.GameObjects.Image;
  private playerBaseHp = 1000;
  private playerBaseMaxHp = 1000;
  private enemyBaseHp = 1000;
  private enemyBaseMaxHp = 1000;
  private baseHitFlashP = 0;
  private baseHitFlashE = 0;

  private energy = 110;
  private energyLevel = 1;
  private elapsedSec = 0;
  private cooldowns: Record<string, number> = {};
  private activeSkillCooldown = 0;
  private readonly activeSkillMaxCooldown = 18;

  private units: UnitEntity[] = [];
  private poisonPuddles: PoisonPuddle[] = [];
  private projectiles: ProjectileEntity[] = [];
  private floatingTexts: FloatingTextEntity[] = [];
  private clouds: Phaser.GameObjects.Ellipse[] = [];
  private trees: Phaser.GameObjects.Triangle[] = [];
  private firedWaveEvents = new Set<string>();
  private seenEnemiesInSession: Set<string>;

  private deployCostMultiplier = 1;
  private deployCostInflationTimer = 0;
  private shuffledSlotOrder: number[] | undefined = undefined;
  private shuffleTimer = 0;
  private lockedSlotIndices: number[] = [];
  private lockedSlotsTimer = 0;
  private sporeStormTimer = 0;
  private p3ResonanceActive = false;
  private godBgmSwitched = false;
  private bossDialogue: { speaker: string; text: string; key: number } | undefined = undefined;
  private dialogueKey = 0;
  private infiniteWave = 1;
  private angelPopupTriggerId = 0;

  private unitsDeployed: string[] = [];
  private enemiesDefeated = 0;
  private outcome: 'playing' | 'victory' | 'defeat' = 'playing';
  private snapshotTimer = 0;
  private entityCounter = 0;

  constructor(bridge: BattleBridge) {
    super('BattleScene');
    this.bridge = bridge;
    this.activePotions = bridge.activePotions ?? [];
    this.speedMultiplier = getUnlockedBattleSpeed(bridge.save);
    this.seenEnemiesInSession = new Set<string>(bridge.save.seenEnemies ?? []);
  }

  public create(): void {
    ensureBattleTextures(this);

    this.activePotions = this.bridge.activePotions ?? [];
    const rawPlayerMaxHp = getPlayerBaseMaxHp(this.bridge.save, this.bridge.stage);
    this.playerBaseMaxHp = this.activePotions.includes('defense')
      ? Math.round(rawPlayerMaxHp * 1.7)
      : rawPlayerMaxHp;
    this.playerBaseHp = this.playerBaseMaxHp;
    this.undyingTotemAvailable = this.activePotions.includes('undying_totem');
    this.undyingTotemTriggered = false;
    this.enemyBaseMaxHp = this.bridge.stage.enemyBaseHp;
    this.enemyBaseHp = this.enemyBaseMaxHp;
    this.energyLevel = 1;
    this.energy = 110;
    this.elapsedSec = 0;
    this.outcome = 'playing';

    for (const heroId of this.bridge.save.team) {
      this.cooldowns[heroId] = 0;
    }

    this.buildEnvironment(this.bridge.stage.theme);
    this.buildBases();
    if (this.activePotions.length > 0) {
      const potionLabels: string[] = [];
      if (this.activePotions.includes('defense')) potionLabels.push('防禦藥水 +70%');
      if (this.activePotions.includes('power')) potionLabels.push('力量藥水 ×2');
      if (this.activePotions.includes('cannon')) potionLabels.push('大砲藥水就緒');
      if (this.activePotions.includes('undying_totem')) potionLabels.push('不死圖騰護體');
      if (potionLabels.length > 0) {
        this.spawnFloatingText(PLAYER_BASE_X + 160, GROUND_Y - 165, potionLabels.join(' · '), '#fde047');
      }
    }
    this.pushSnapshot();
  }

  private createStatusText(x: number, y: number): Phaser.GameObjects.Text {
    return this.add
      .text(x, y, '', {
        fontFamily: 'Noto Sans TC, sans-serif',
        fontSize: '12px',
        fontStyle: 'bold',
        color: '#fef08a',
        stroke: '#0f172a',
        strokeThickness: 3,
      })
      .setOrigin(0.5)
      .setDepth(905)
      .setVisible(false);
  }

  private buildEnvironment(theme: StageTheme): void {
    const pal = THEME_PALETTES[theme];

    const skyBands = 6;
    for (let i = 0; i < skyBands; i++) {
      const t = i / (skyBands - 1);
      const color = Phaser.Display.Color.Interpolate.ColorWithColor(
        Phaser.Display.Color.ValueToColor(pal.skyTop),
        Phaser.Display.Color.ValueToColor(pal.skyBottom),
        100,
        t * 100,
      );
      const hex = Phaser.Display.Color.GetColor(color.r, color.g, color.b);
      this.add.rectangle(WORLD_WIDTH / 2, (i + 0.5) * (420 / skyBands), WORLD_WIDTH, 420 / skyBands + 2, hex);
    }

    this.add.circle(1040, 105, 42, 0xfef08a, 0.85);
    this.add.circle(1040, 105, 62, 0xfef08a, 0.2);

    for (let i = 0; i < 6; i++) {
      const cx = 120 + i * 230;
      const cy = 70 + (i % 3) * 42;
      const cloud = this.add.ellipse(cx, cy, 130 + (i % 2) * 40, 38, 0xffffff, 0.72);
      this.clouds.push(cloud);
    }

    for (let i = 0; i < 7; i++) {
      this.add.triangle(
        i * 220 + 80,
        395,
        -150,
        120,
        0,
        -95 - (i % 3) * 35,
        150,
        120,
        pal.hillFar,
        0.7,
      );
    }

    this.add.ellipse(320, 420, 740, 150, pal.hillNear, 0.9);
    this.add.ellipse(980, 425, 760, 165, pal.hillNear, 0.9);

    for (let i = 0; i < 12; i++) {
      const tx = 70 + i * 105;
      const tree = this.add.triangle(tx, 392, -22, 26, 0, -34, 22, 26, pal.hillFar, 0.88);
      this.trees.push(tree);
    }

    this.add.rectangle(WORLD_WIDTH / 2, 535, WORLD_WIDTH, 220, pal.ground);
    this.add.rectangle(WORLD_WIDTH / 2, GROUND_Y + 12, WORLD_WIDTH, 76, pal.road);
    this.add.rectangle(WORLD_WIDTH / 2, GROUND_Y - 26, WORLD_WIDTH, 4, 0x0f172a, 0.14);
    this.add.rectangle(WORLD_WIDTH / 2, GROUND_Y + 50, WORLD_WIDTH, 5, 0x0f172a, 0.14);
  }

  private buildBases(): void {
    this.playerBaseSprite = this.add
      .image(PLAYER_BASE_X, GROUND_Y - 58, 'base_player')
      .setDepth(5)
      .setOrigin(0.5, 0.5);

    this.enemyBaseSprite = this.add
      .image(ENEMY_BASE_X, GROUND_Y - 58, 'base_enemy')
      .setDepth(5)
      .setOrigin(0.5, 0.5);
  }

  public setSpeed(speed: BattleSpeed): void {
    this.speedMultiplier = speed;
  }

  public setPaused(paused: boolean): void {
    this.isPaused = paused;
  }

  private heroHasTag(heroId: string | undefined, tag: string): boolean {
    if (!heroId) return false;
    return Boolean(HERO_MAP[heroId]?.tacticalTags?.includes(tag));
  }

  private clearPoisonPuddlesNear(centerX: number, radius = 190): boolean {
    let cleared = false;
    for (let i = this.poisonPuddles.length - 1; i >= 0; i--) {
      const p = this.poisonPuddles[i];
      if (Math.abs(p.x - centerX) <= radius) {
        p.sprite.destroy();
        this.poisonPuddles.splice(i, 1);
        cleared = true;
      }
    }
    if (cleared) {
      this.spawnFloatingText(centerX, GROUND_Y - 52, '清除毒液！', '#38bdf8');
    }
    return cleared;
  }

  public deployHero(heroId: string): boolean {
    if (this.outcome !== 'playing' || this.isPaused) return false;
    if (this.bridge.stage.bannedHeroIds?.includes(heroId)) return false;
    const slotIdx = this.bridge.save.team.indexOf(heroId);
    if (slotIdx >= 0 && this.lockedSlotIndices.includes(slotIdx)) return false;

    const heroDef: HeroDef | undefined = HERO_MAP[heroId];
    const prog = getEffectiveHeroProgress(this.bridge.save, heroId);
    if (!heroDef || !prog.unlocked) return false;

    const stats = getHeroEffectiveStats(heroDef, prog);
    const effectiveCost = Math.round(stats.cost * this.deployCostMultiplier);
    if ((this.cooldowns[heroId] ?? 0) > 0) return false;
    if (this.energy < effectiveCost) return false;

    this.energy -= effectiveCost;
    this.cooldowns[heroId] = stats.cooldown;
    this.unitsDeployed.push(heroId);

    const isRocket = heroDef.skills.some((s) => s.effectType === 'rocket_strike');
    const isGiant = heroId === 'chenchen' || heroId === 'azhuang' || heroId === 'forever_tomorrow';
    const targetScale =
      heroId === 'azhuang'
        ? 1.38
        : heroId === 'chenchen'
          ? 1.32
          : heroId === 'forever_tomorrow'
            ? 1.26
            : isRocket
              ? 1.05
              : heroId === 'fox'
                ? 1.05
                : heroId === 'hero_0807kcb' || heroId === 'lew'
                  ? 1.02
                  : heroId === 'tempest' || heroId === 'patrick'
                    ? 0.98
                    : 0.92;
    const laneY = isRocket ? GROUND_Y - 52 : GROUND_Y + (Math.random() * 24 - 12);
    const sprite = this.add
      .image(PLAYER_BASE_X + 46, laneY - (isGiant ? 38 : 26), `hero_${heroId}`)
      .setDepth(isRocket ? 860 : 10 + Math.round(laneY))
      .setScale(0.2);

    this.tweens.add({
      targets: sprite,
      scaleX: targetScale,
      scaleY: targetScale,
      duration: 180,
      ease: 'Back.easeOut',
    });

    const barW = isGiant ? 62 : 44;
    const hpBarBg = this.add
      .rectangle(sprite.x, sprite.y - (isGiant ? 62 : 46), barW, 6, 0x0f172a, isRocket ? 0 : 0.85)
      .setDepth(900);
    const hpBarFill = this.add
      .rectangle(
        sprite.x - (barW - 2) / 2,
        sprite.y - (isGiant ? 62 : 46),
        barW - 2,
        4,
        isRocket ? 0xf97316 : 0x22c55e,
      )
      .setOrigin(0, 0.5)
      .setDepth(901);
    if (isRocket) {
      hpBarBg.setVisible(false);
      hpBarFill.setVisible(false);
    }
    const statusText = this.createStatusText(sprite.x, sprite.y - (isGiant ? 76 : 58));

    const powerPotionMul = this.activePotions.includes('power') ? 2 : 1;
    const effectiveAtkStat = Math.round(stats.atk * powerPotionMul);

    const unit: UnitEntity = {
      id: `ally_${++this.entityCounter}`,
      side: 'ally',
      name: heroDef.name,
      sprite,
      hpBarBg,
      hpBarFill,
      statusText,
      x: sprite.x,
      y: laneY,
      hp: stats.hp,
      maxHp: stats.hp,
      atk: effectiveAtkStat,
      def: stats.def,
      range: stats.range,
      speed: isRocket ? 820 : stats.speed,
      attackSpeed: stats.attackSpeed,
      attackTimer: 0.15,
      aoeRadius:
        heroId === 'bread'
          ? 215
          : heroId === 'tempest'
            ? 130
            : heroId === 'azhuang'
              ? 120
              : heroId === 'hero_0807kcb'
                ? 115
                : heroId === 'fox'
                  ? 95
                  : heroId === 'chenchen'
                    ? 88
                    : heroId === 'forever_tomorrow'
                      ? 86
                      : heroId === 'leina'
                        ? 85
                        : heroDef.heroClass === 'mage'
                          ? 78
                          : heroId === 'patrick'
                            ? 55
                            : heroId === 'omg'
                              ? 54
                              : 0,
      isFlying: isRocket,
      isBoss: false,
      isLargeUnit: isGiant,
      isRocket,
      bossPhase: 1,
      bossSkillTimer: 0,
      damageReduction: 0,
      knockbackResist:
        heroId === 'lew'
          ? 0.7
          : heroId === 'azhuang'
            ? 0.65
            : heroId === 'forever_tomorrow'
              ? 0.55
              : heroId === 'fox'
                ? 0.5
                : isGiant
                  ? 0.45
                  : heroId === 'patrick'
                    ? 0.4
                    : heroDef.heroClass === 'guardian'
                      ? 0.5
                      : 0.1,
      hitFlashTimer: 0,
      attackAnimTimer: 0,
      walkPhase: Math.random() * Math.PI * 2,
      koTimer: 0,
      heroId,
      curseTimer: heroId === 'nanchen' ? 15 : undefined,
      bombTimer: heroId === 'wf' ? 3.0 : undefined,
      instantKillTimer: heroId === 'mostly_none' ? 5.0 : undefined,
      psychicWaveTimer: heroId === 'fox' ? 3.0 : undefined,
      liuuuuBerserkTriggered: false,
      omgReviveUsed: false,
      shieldAmount:
        heroId === 'lew' || heroId === 'wujim'
          ? Math.round(stats.hp * 0.35)
          : heroId === 'forever_tomorrow'
            ? Math.round(stats.hp * 0.28)
            : heroId === 'azhuang'
              ? Math.round(stats.hp * 0.25)
              : 0,
      atkBuffMult: 1,
      atkBuffTimer: 0,
      goldDrop: 0,
    };

    this.units.push(unit);
    if (isRocket) {
      soundEngine.playSkill();
      this.spawnFloatingText(sprite.x + 20, laneY - 56, '台大火箭發射！目標敵城！', '#fde047');
    } else {
      soundEngine.playDeploy();
    }
    this.spawnBurstParticles(sprite.x, laneY - 10, isRocket ? 0xf97316 : 0xfef08a, 10);
    this.pushSnapshot();
    return true;
  }

  public upgradeInBattleEnergy(): boolean {
    if (this.outcome !== 'playing' || this.isPaused) return false;
    if (this.energyLevel >= 5) return false;
    const cost = getInBattleEnergyUpgradeCost(this.energyLevel);
    if (this.energy < cost) return false;
    this.energy -= cost;
    this.energyLevel += 1;
    soundEngine.playSkill();
    this.spawnFloatingText(PLAYER_BASE_X + 10, GROUND_Y - 125, `能量上限 Lv.${this.energyLevel}`, '#38bdf8');
    this.pushSnapshot();
    return true;
  }

  public triggerLeaderSkill(): boolean {
    if (this.outcome !== 'playing' || this.isPaused) return false;
    if (this.activeSkillCooldown > 0) return false;

    const leaderId = this.bridge.save.leaderId;
    const leaderDef = HERO_MAP[leaderId];
    const prog = getEffectiveHeroProgress(this.bridge.save, leaderId);
    if (!leaderDef) return false;

    const stats = getHeroEffectiveStats(leaderDef, prog);
    const skillMult = 2.6 + (prog.skillLevel - 1) * 0.25;
    const cannonPotionActive = this.activePotions.includes('cannon');
    this.activeSkillCooldown = this.activeSkillMaxCooldown;
    soundEngine.playSkill();
    this.cameras.main.shake(180, 0.008);

    const beamColor = cannonPotionActive ? 0x10b981 : 0xfacc15;
    const beam = this.add.rectangle(WORLD_WIDTH / 2, GROUND_Y - 70, WORLD_WIDTH - 220, 72, beamColor, 0.45).setDepth(850);
    this.tweens.add({
      targets: beam,
      alpha: 0,
      scaleY: 1.7,
      duration: 420,
      onComplete: () => beam.destroy(),
    });

    this.spawnFloatingText(
      WORLD_WIDTH / 2,
      GROUND_Y - 130,
      cannonPotionActive ? `${leaderDef.name}・劇毒大砲奧義！` : `${leaderDef.name}・王國奧義！`,
      cannonPotionActive ? '#6ee7b7' : '#fef08a',
    );

    const leaderEffectiveAtk = stats.atk * (this.activePotions.includes('power') ? 2 : 1);
    for (const u of this.units) {
      if (u.koTimer > 0) continue;
      if (u.side === 'enemy') {
        const dmg = computeDamage(leaderEffectiveAtk, u.def, skillMult);
        this.damageUnit(u, dmg, 48);
        if (cannonPotionActive && u.koTimer === 0 && u.hp > 0) {
          u.poisonTimer = Math.max(u.poisonTimer ?? 0, 6.0);
          u.poisonTickTimer = 1.0;
          u.poisonDps = Math.max(25, Math.round(leaderEffectiveAtk * 0.45));
          u.slowTimer = Math.max(u.slowTimer ?? 0, 6.0);
          u.slowFactor = 0.55;
        }
      } else {
        const heal = Math.round(u.maxHp * 0.25);
        u.hp = Math.min(u.maxHp, u.hp + heal);
        u.atkBuffMult = 1.25;
        u.atkBuffTimer = 7;
        this.spawnFloatingText(u.x, u.y - 60, `+${heal}`, '#4ade80');
      }
    }

    this.pushSnapshot();
    return true;
  }

  private spawnMiniMinion(x: number, laneY: number): void {
    const diffScale = 1 + (this.bridge.stage.difficulty - 1) * 0.045;
    const clampedX = Phaser.Math.Clamp(x, PLAYER_BASE_X + 60, ENEMY_BASE_X - 30);
    const maxHp = Math.round(280 * diffScale);
    const atk = Math.round(52 * diffScale);

    const sprite = this.add
      .image(clampedX, laneY - 18, 'enemy_mini_minion')
      .setDepth(10 + Math.round(laneY))
      .setScale(0.84);

    const hpBarBg = this.add.rectangle(sprite.x, sprite.y - 34, 34, 5, 0x0f172a, 0.85).setDepth(900);
    const hpBarFill = this.add
      .rectangle(sprite.x - 16, sprite.y - 34, 32, 3, 0xef4444)
      .setOrigin(0, 0.5)
      .setDepth(901);
    const statusText = this.createStatusText(sprite.x, sprite.y - 46);

    this.units.push({
      id: `enemy_${++this.entityCounter}`,
      side: 'enemy',
      name: '小人兵',
      sprite,
      hpBarBg,
      hpBarFill,
      statusText,
      x: clampedX,
      y: laneY,
      hp: maxHp,
      maxHp,
      atk,
      def: 8,
      range: 48,
      speed: 108,
      attackSpeed: 1.45,
      attackTimer: 0.2,
      aoeRadius: 0,
      isFlying: false,
      isBoss: false,
      isLargeUnit: false,
      bossPhase: 1,
      bossSkillTimer: 0,
      damageReduction: 0,
      knockbackResist: 0.1,
      hitFlashTimer: 0,
      attackAnimTimer: 0,
      walkPhase: Math.random() * Math.PI * 2,
      koTimer: 0,
      enemyId: 'enemy_mini_minion',
      shieldAmount: 0,
      atkBuffMult: 1,
      atkBuffTimer: 0,
      goldDrop: 12,
    });
  }

  private setBossDialogue(speaker: string, text: string): void {
    this.dialogueKey += 1;
    this.bossDialogue = { speaker, text, key: this.dialogueKey };
    this.pushSnapshot();
  }

  private spawnSacredDeerTree(x: number): void {
    const clampedX = Phaser.Math.Clamp(x, PLAYER_BASE_X + 120, ENEMY_BASE_X - 40);
    const laneY = GROUND_Y + 6;
    const maxHp = 5000;
    const sprite = this.add.image(clampedX, laneY - 42, 'enemy_sacred_deer_tree').setDepth(10 + Math.round(laneY)).setScale(1.1);
    const hpBarBg = this.add.rectangle(sprite.x, sprite.y - 68, 66, 6, 0x0f172a, 0.85).setDepth(900);
    const hpBarFill = this.add.rectangle(sprite.x - 32, sprite.y - 68, 64, 4, 0x22c55e).setOrigin(0, 0.5).setDepth(901);
    const statusText = this.createStatusText(sprite.x, sprite.y - 82);

    this.units.push({
      id: `enemy_${++this.entityCounter}`,
      side: 'enemy',
      name: '金鹿聖樹',
      sprite,
      hpBarBg,
      hpBarFill,
      statusText,
      x: clampedX,
      y: laneY,
      hp: maxHp,
      maxHp,
      atk: 0,
      def: 35,
      range: 0,
      speed: 0,
      attackSpeed: 0.1,
      attackTimer: 99,
      aoeRadius: 0,
      isFlying: false,
      isBoss: false,
      isLargeUnit: true,
      bossPhase: 1,
      bossSkillTimer: 0,
      sacredTreeHealTimer: 1.0,
      damageReduction: 0,
      knockbackResist: 1.0,
      hitFlashTimer: 0,
      attackAnimTimer: 0,
      walkPhase: 0,
      koTimer: 0,
      enemyId: 'sacred_deer_tree',
      shieldAmount: 0,
      atkBuffMult: 1,
      atkBuffTimer: 0,
      goldDrop: 600,
    });
    this.spawnFloatingText(clampedX, laneY - 95, '金鹿聖樹降臨！(5000 HP 持續治療)', '#facc15');
    this.spawnBurstParticles(clampedX, laneY - 30, 0xfacc15, 20);
  }

  private spawnMirrorHero(bossX: number): void {
    const allies = this.units.filter((u) => u.side === 'ally' && u.koTimer === 0 && !u.isRocket && u.heroId);
    if (allies.length === 0) return;

    let strongest = allies[0];
    let bestScore = -1;
    for (const a of allies) {
      const def = HERO_MAP[a.heroId!];
      const score = (def?.baseStats.cost ?? 100) * 10 + a.atk;
      if (score > bestScore) {
        bestScore = score;
        strongest = a;
      }
    }
    const heroId = strongest.heroId!;
    const laneY = GROUND_Y + (Math.random() * 20 - 10);
    const spawnX = Phaser.Math.Clamp(bossX - 45, PLAYER_BASE_X + 90, ENEMY_BASE_X - 50);
    const mirrorHp = Math.min(45000, Math.max(3000, Math.round(strongest.maxHp * 1.45)));
    const mirrorAtk = Math.min(1800, Math.max(180, Math.round(strongest.atk * 0.9)));

    const sprite = this.add.image(spawnX, laneY - 30, `hero_${heroId}`).setDepth(10 + Math.round(laneY)).setScale(1.04);
    sprite.setFlipX(true);
    sprite.setTint(0xa855f7);

    const hpBarBg = this.add.rectangle(sprite.x, sprite.y - 52, 52, 6, 0x0f172a, 0.85).setDepth(900);
    const hpBarFill = this.add.rectangle(sprite.x - 25, sprite.y - 52, 50, 4, 0xc084fc).setOrigin(0, 0.5).setDepth(901);
    const statusText = this.createStatusText(sprite.x, sprite.y - 66);

    this.units.push({
      id: `enemy_${++this.entityCounter}`,
      side: 'enemy',
      name: `黑化鏡像・${strongest.name}`,
      sprite,
      hpBarBg,
      hpBarFill,
      statusText,
      x: spawnX,
      y: laneY,
      hp: mirrorHp,
      maxHp: mirrorHp,
      atk: mirrorAtk,
      def: strongest.def,
      range: strongest.range,
      speed: strongest.speed,
      attackSpeed: strongest.attackSpeed,
      attackTimer: 0.25,
      aoeRadius: strongest.aoeRadius,
      isFlying: false,
      isBoss: false,
      isLargeUnit: strongest.isLargeUnit,
      isMirroredHero: true,
      bossPhase: 1,
      bossSkillTimer: 0,
      damageReduction: 0,
      knockbackResist: strongest.knockbackResist,
      hitFlashTimer: 0,
      attackAnimTimer: 0,
      walkPhase: Math.random() * Math.PI * 2,
      koTimer: 0,
      heroId,
      shieldAmount: 0,
      atkBuffMult: 1,
      atkBuffTimer: 0,
      goldDrop: 350,
    });
    this.spawnFloatingText(spawnX, laneY - 76, `黑化鏡像召喚：${strongest.name}！`, '#c084fc');
    this.spawnBurstParticles(spawnX, laneY - 25, 0xa855f7, 16);
    soundEngine.playWarning();
  }

  private spawnEnemy(enemyId: string, isBossOverride = false): void {
    const def: EnemyDef | undefined = ENEMY_MAP[enemyId];
    if (!def) return;
    const isBoss = def.isBoss || isBossOverride;

    if (!this.seenEnemiesInSession.has(enemyId)) {
      this.seenEnemiesInSession.add(enemyId);
      this.bridge.onEnemyFirstEncounter?.(enemyId);
    }

    const baseCombat = getEnemyEffectiveCombatStats(def, this.bridge.stage, isBossOverride);
    const infiniteScale = this.bridge.stage.isInfiniteMode ? 1 + (this.infiniteWave - 1) * 0.25 : 1;
    const maxHp = Math.round(baseCombat.hp * infiniteScale);
    const atk = Math.round(baseCombat.atk * infiniteScale);

    const isSlenderman = enemyId === 'enemy_slenderman';
    const isBigUfo = enemyId === 'enemy_big_ufo';
    const isAlton = enemyId === 'enemy_alton';
    const isSkyJellyfish = enemyId === 'enemy_sky_jellyfish';
    const isButterfly = enemyId === 'enemy_freemason_butterfly';
    const isStorm = enemyId === 'enemy_freemason_storm';
    const isCommunistTrio = enemyId === 'enemy_communist_trio';
    const isBlueSlime = enemyId === 'enemy_blue_slime';
    const isGiant = enemyId === 'enemy_freemason_giant';
    const isLizardIntern = enemyId === 'enemy_lizard_intern';
    const is5gWalker = enemyId === 'enemy_5g_walker';
    const isScarecrow = enemyId === 'enemy_scarecrow';
    const isTurtle = enemyId === 'enemy_freemason_turtle';
    const isFilth = enemyId === 'enemy_freemason_filth';
    const isCrossThomas = enemyId === 'enemy_cross_thomas';
    const isYeti = enemyId === 'enemy_yeti';
    const isPigman = enemyId === 'enemy_freemason_pigman';
    const isNanliangLew = enemyId === 'enemy_nanliang_lew';
    const isOtter = enemyId === 'enemy_freemason_otter';
    const isBell = enemyId === 'enemy_freemason_bell';
    const isEraser = enemyId === 'enemy_freemason_eraser';

    const isLargeUnit =
      isBoss ||
      isSlenderman ||
      isSkyJellyfish ||
      isButterfly ||
      isStorm ||
      isGiant ||
      is5gWalker ||
      isCrossThomas ||
      isYeti ||
      isPigman ||
      isNanliangLew ||
      isOtter ||
      isBell ||
      isEraser;

    const scale = def.isBoss
      ? enemyId === 'boss_freemason_god' || enemyId === 'boss_black_hole'
        ? 1.24
        : enemyId === 'boss_blood_moon' || enemyId === 'boss_dark_leina' || enemyId === 'boss_forest_deer'
          ? 1.18
          : enemyId === 'boss_yuannan_dragon' ||
              enemyId === 'boss_attacking_british_guy' ||
              enemyId === 'boss_angel_eye' ||
              isYeti
            ? 1.15
            : 1.06
      : isCrossThomas
        ? isBossOverride
          ? 1.62
          : 1.44
        : isOtter
          ? 1.46
          : isBell
            ? 1.42
            : isGiant
              ? 1.48
              : isStorm || isNanliangLew
                ? 1.36
                : is5gWalker || isPigman
                  ? 1.34
                  : isButterfly || isEraser
                    ? 1.32
                    : isSkyJellyfish
                      ? 1.28
                      : isSlenderman
                        ? 1.24
                        : isTurtle
                          ? 1.22
                          : isScarecrow
                            ? 1.15
                            : isBigUfo
                              ? 1.12
                              : isFilth
                                ? 1.08
                                : isCommunistTrio
                                  ? 1.05
                                  : isAlton
                                    ? 1.04
                                    : isBlueSlime
                                      ? 0.86
                                      : isLizardIntern
                                        ? 0.84
                                        : 0.96;

    const laneY = def.isFlying ? GROUND_Y - 56 + (Math.random() * 14 - 7) : GROUND_Y + (Math.random() * 24 - 12);
    const sprite = this.add
      .image(ENEMY_BASE_X - 48, laneY - (isBoss ? 58 : isLargeUnit ? 38 : 24), `enemy_${enemyId}`)
      .setDepth(10 + Math.round(laneY))
      .setScale(scale);

    const barW = isBoss ? 92 : isLargeUnit ? 58 : 44;
    const hpBarBg = this.add
      .rectangle(sprite.x, sprite.y - (isBoss ? 86 : isLargeUnit ? 62 : 44), barW, 6, 0x0f172a, 0.85)
      .setDepth(900);
    const hpBarFill = this.add
      .rectangle(sprite.x - (barW - 2) / 2, sprite.y - (isBoss ? 86 : isLargeUnit ? 62 : 44), barW - 2, 4, 0xef4444)
      .setOrigin(0, 0.5)
      .setDepth(901);
    const statusText = this.createStatusText(sprite.x, sprite.y - (isBoss ? 100 : isLargeUnit ? 76 : 56));

    const isDarkWujim = enemyId === 'boss_dark_wujim';
    const isShieldGuo = enemyId === 'enemy_guo_qiye';
    const isMutatedThomas = enemyId === 'boss_mutated_thomas';
    const isBritishGuy = enemyId === 'boss_british_guy';
    const isAttackingBritish = enemyId === 'boss_attacking_british_guy';
    const isAngelEye = enemyId === 'boss_angel_eye';
    const isBloodMoon = enemyId === 'boss_blood_moon';
    const isDarkLeina = enemyId === 'boss_dark_leina';
    const isForestDeer = enemyId === 'boss_forest_deer';
    const isFreemasonGod = enemyId === 'boss_freemason_god';
    const isBlackHole = enemyId === 'boss_black_hole';

    this.units.push({
      id: `enemy_${++this.entityCounter}`,
      side: 'enemy',
      name: def.name,
      sprite,
      hpBarBg,
      hpBarFill,
      statusText,
      x: sprite.x,
      y: laneY,
      hp: maxHp,
      maxHp,
      atk,
      def: def.def,
      range: def.range,
      speed: def.speed,
      attackSpeed: def.attackSpeed,
      attackTimer: 0.3,
      aoeRadius: def.aoeRadius,
      isFlying: def.isFlying,
      isBoss,
      isLargeUnit,
      bossPhase: 1,
      bossSkillTimer: isBritishGuy ? 3.0 : isMutatedThomas ? 10 : isBoss ? 20 : 0,
      darkShieldState: isDarkWujim ? 'idle' : undefined,
      darkShieldTimer: isDarkWujim ? 10 : undefined,
      britishInvincibleState: isBritishGuy || isAttackingBritish ? 'cooldown' : undefined,
      britishInvincibleTimer: isAttackingBritish ? 5.0 : isBritishGuy ? 7.0 : undefined,
      earthquakeTimer: isAttackingBritish ? 7.0 : undefined,
      yetiStompTimer: isYeti ? 3.5 : undefined,
      altonSpawnTimer: isAlton ? 3.5 : undefined,
      butterflyChargeTimer: isButterfly ? 4.5 : undefined,
      reflectRatio: isScarecrow ? 0.32 : undefined,
      crossShieldTriggered: false,
      deathCountdownStarted: false,
      angelPopupTimer: isAngelEye || isBloodMoon || isDarkLeina ? 16.0 : undefined,
      angelInflationTimer: isAngelEye ? 11.0 : isBloodMoon || isDarkLeina ? 18.0 : isBlackHole ? 17.0 : undefined,
      angelShuffleTimer: isAngelEye ? 14.0 : isBloodMoon || isDarkLeina ? 15.0 : undefined,
      mirrorSpawnTimer: isBloodMoon || isDarkLeina ? 22.0 : isBlackHole ? 20.0 : undefined,
      leinaAbsorbTimer: isDarkLeina ? 16.0 : undefined,
      deerChargeWindup: isForestDeer ? 11.0 : undefined,
      deerVineTimer: isForestDeer ? 9.0 : undefined,
      deerSporeTimer: isForestDeer ? 15.0 : undefined,
      deerTreeSummoned: false,
      godPhase: isFreemasonGod ? 1 : undefined,
      godLaserTimer: isFreemasonGod ? 8.0 : undefined,
      godEliteTimer: isFreemasonGod ? 13.0 : undefined,
      godFlightCycleTimer: isFreemasonGod ? 12.0 : undefined,
      godLockTimer: isFreemasonGod ? 16.0 : undefined,
      godCausalShieldTimer: isFreemasonGod ? 20.0 : undefined,
      godJudgmentTimer: isFreemasonGod ? 14.0 : undefined,
      godCoreStarted: false,
      blackHolePullTimer: isBlackHole ? 6.0 : undefined,
      blackHoleEnergyTimer: isBlackHole ? 10.0 : undefined,
      damageReduction: 0,
      knockbackResist: def.knockbackResist,
      hitFlashTimer: 0,
      attackAnimTimer: 0,
      walkPhase: Math.random() * Math.PI * 2,
      koTimer: 0,
      enemyId,
      shieldAmount: isShieldGuo ? Math.round(maxHp * 0.3) : 0,
      atkBuffMult: 1,
      atkBuffTimer: 0,
      goldDrop: def.goldDrop,
    });

    if (isNanliangLew) {
      let killedGameCount = 0;
      for (const ally of this.units) {
        if (ally.side === 'ally' && ally.koTimer === 0 && !ally.isRocket && ally.heroId === 'game') {
          ally.hp = 0;
          ally.koTimer = 0.35;
          killedGameCount += 1;
          this.spawnFloatingText(ally.x, ally.y - 62, '南良降臨・Game 陣亡！', '#facc15');
          this.spawnBurstParticles(ally.x, ally.y - 24, 0xfacc15, 10);
        }
      }
      if (killedGameCount > 0) {
        this.cameras.main.shake(200, 0.01);
        soundEngine.playWarning();
        this.spawnFloatingText(WORLD_WIDTH / 2, 195, `南良Lew 出場效果！全場 ${killedGameCount} 隻 Game 立即死亡！`, '#fde047');
      }
    }

    if (isBoss) {
      this.cameras.main.shake(260, 0.01);
      this.spawnFloatingText(WORLD_WIDTH / 2, 170, `BOSS 降臨：${def.name} (HP ${maxHp.toLocaleString()})`, '#f87171');
      if (isBloodMoon) {
        this.setBossDialogue('血月', '猩紅夜空已將世界吞噬…你們還想往哪逃？');
      } else if (isDarkLeina) {
        this.setBossDialogue('黑化的蕾娜', '看看這具女皇軀殼吧…你們的攻擊只會成為我的養分！');
      } else if (isForestDeer) {
        this.setBossDialogue('森林之鹿', '踏入禁林者，將永遠化作金鹿聖樹的養分！');
      } else if (isFreemasonGod) {
        this.setBossDialogue('共濟之神', '凡人竟敢直視真理核心…準備迎接三階神罰！');
      } else if (isBlackHole) {
        this.setBossDialogue('黑洞', '連光與時間都無法逃離的事件視界…徹底被吞噬吧！');
      }
    }
  }

  private triggerWhiteShuffleFlash(): void {
    const flash = this.add
      .rectangle(WORLD_WIDTH / 2, WORLD_HEIGHT / 2, WORLD_WIDTH, WORLD_HEIGHT, 0xffffff, 0.78)
      .setDepth(995);
    this.tweens.add({
      targets: flash,
      alpha: 0,
      duration: 420,
      onComplete: () => flash.destroy(),
    });
  }

  private buildShuffledSlotOrder(teamSize: number): number[] | undefined {
    if (teamSize < 2) return undefined;
    const order = Array.from({ length: teamSize }, (_, idx) => idx);
    for (let i = order.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      const tmp = order[i];
      order[i] = order[j];
      order[j] = tmp;
    }
    const isIdentity = order.every((v, idx) => v === idx);
    if (isIdentity) {
      const first = order[0];
      order[0] = order[1];
      order[1] = first;
    }
    return order;
  }

  public update(_time: number, rawDeltaMs: number): void {
    for (const c of this.clouds) {
      c.x += 0.12;
      if (c.x > WORLD_WIDTH + 90) c.x = -90;
    }

    if (this.outcome !== 'playing' || this.isPaused) return;

    const dt = Math.min(rawDeltaMs / 1000, 0.05);
    const steps = this.speedMultiplier;
    const realStepDt = dt / steps;

    for (let s = 0; s < steps; s++) {
      if (this.outcome !== 'playing') break;
      this.stepSimulation(dt, realStepDt);
    }

    this.snapshotTimer += dt;
    if (this.snapshotTimer >= 0.09) {
      this.snapshotTimer = 0;
      this.pushSnapshot();
    }
  }

  private stepSimulation(simDt: number, realDt: number): void {
    this.elapsedSec += simDt;

    if (this.deployCostInflationTimer > 0) {
      this.deployCostInflationTimer = Math.max(0, this.deployCostInflationTimer - simDt);
      if (this.deployCostInflationTimer <= 0) {
        this.deployCostMultiplier = 1;
      }
    }
    if (this.shuffleTimer > 0) {
      this.shuffleTimer = Math.max(0, this.shuffleTimer - simDt);
      if (this.shuffleTimer <= 0) {
        this.shuffledSlotOrder = undefined;
      }
    }
    if (this.lockedSlotsTimer > 0) {
      this.lockedSlotsTimer = Math.max(0, this.lockedSlotsTimer - simDt);
      if (this.lockedSlotsTimer <= 0) {
        this.lockedSlotIndices = [];
      }
    }
    if (this.sporeStormTimer > 0) {
      this.sporeStormTimer = Math.max(0, this.sporeStormTimer - simDt);
    }

    const metaCapLv = this.bridge.save.resources.energyCapLevel;
    const maxEnergy = getInitialBattleMaxEnergy(metaCapLv, this.energyLevel);
    const regenBase = getBattleEnergyRegenPerSec(metaCapLv, this.energyLevel);
    const regen = this.p3ResonanceActive ? regenBase * 1.5 : regenBase;
    this.energy = Math.min(maxEnergy, this.energy + regen * simDt);

    for (const heroId of Object.keys(this.cooldowns)) {
      if (this.cooldowns[heroId] > 0) {
        this.cooldowns[heroId] = Math.max(0, this.cooldowns[heroId] - simDt);
      }
    }
    if (this.activeSkillCooldown > 0) {
      this.activeSkillCooldown = Math.max(0, this.activeSkillCooldown - simDt);
    }

    this.processWaves();

    if (this.baseHitFlashP > 0) {
      this.baseHitFlashP -= realDt;
      this.playerBaseSprite.setTint(this.baseHitFlashP > 0 ? 0xff7777 : 0xffffff);
    }
    if (this.baseHitFlashE > 0) {
      this.baseHitFlashE -= realDt;
      this.enemyBaseSprite.setTint(this.baseHitFlashE > 0 ? 0xff7777 : 0xffffff);
    }

    this.updateUnits(simDt, realDt);
    this.updatePoisonPuddles(simDt);
    this.updateProjectiles(simDt);
    this.updateFloatingTexts(realDt);

    if (this.enemyBaseHp <= 0 && this.outcome === 'playing') {
      this.finishBattle('victory');
    } else if (this.playerBaseHp <= 0 && this.outcome === 'playing') {
      if (this.undyingTotemAvailable && !this.undyingTotemTriggered) {
        this.triggerUndyingTotem();
      } else {
        this.finishBattle('defeat');
      }
    }
  }

  private triggerUndyingTotem(): void {
    this.undyingTotemTriggered = true;
    this.undyingTotemAvailable = false;
    this.playerBaseHp = this.playerBaseMaxHp;
    this.cameras.main.shake(300, 0.014);
    soundEngine.playSkill();
    this.spawnBurstParticles(PLAYER_BASE_X + 20, GROUND_Y - 70, 0xfacc15, 30);
    this.spawnFloatingText(PLAYER_BASE_X + 120, GROUND_Y - 155, '不死圖騰發動！主堡 100% 滿血復活！', '#facc15');
    for (const u of this.units) {
      if (u.side === 'enemy' && u.koTimer === 0) {
        u.x = Math.min(ENEMY_BASE_X - 40, u.x + 150);
      }
    }
  }

  private spawnPoisonPuddle(x: number): void {
    const clampedX = Phaser.Math.Clamp(x, PLAYER_BASE_X + 40, ENEMY_BASE_X - 40);
    const sprite = this.add.ellipse(clampedX, GROUND_Y + 12, 136, 28, 0x84cc16, 0.55).setDepth(6);
    sprite.setStrokeStyle(2, 0x4d7c0f, 0.8);
    this.poisonPuddles.push({
      sprite,
      x: clampedX,
      radius: 68,
      life: 8.5,
    });
    this.spawnFloatingText(clampedX, GROUND_Y - 36, '毒液區殘留（緩速）', '#bef264');
  }

  private applyStatusDebuff(
    target: UnitEntity,
    debuff: {
      poisonDuration?: number;
      poisonDps?: number;
      slowDuration?: number;
      slowFactor?: number;
      stunDuration?: number;
      atkDownDuration?: number;
      atkDownMult?: number;
    },
  ): void {
    if (target.side === 'ally' && this.heroHasTag(target.heroId, '免疫異常')) {
      return;
    }
    if (debuff.poisonDuration && debuff.poisonDps) {
      target.poisonTimer = Math.max(target.poisonTimer ?? 0, debuff.poisonDuration);
      target.poisonTickTimer = target.poisonTickTimer ?? 1.0;
      target.poisonDps = Math.max(target.poisonDps ?? 0, debuff.poisonDps);
    }
    if (debuff.slowDuration) {
      target.slowTimer = Math.max(target.slowTimer ?? 0, debuff.slowDuration);
      target.slowFactor = debuff.slowFactor ?? 0.55;
    }
    if (debuff.stunDuration) {
      target.stunTimer = Math.max(target.stunTimer ?? 0, debuff.stunDuration);
    }
    if (debuff.atkDownDuration) {
      target.atkDownTimer = Math.max(target.atkDownTimer ?? 0, debuff.atkDownDuration);
      target.atkDownMult = debuff.atkDownMult ?? 0.65;
    }
  }

  private updatePoisonPuddles(simDt: number): void {
    const allies = this.units.filter((u) => u.side === 'ally' && u.koTimer === 0 && !u.isRocket && !u.isFlying);
    for (let i = this.poisonPuddles.length - 1; i >= 0; i--) {
      const puddle = this.poisonPuddles[i];
      puddle.life -= simDt;
      puddle.sprite.alpha = Math.min(0.65, (puddle.life / 8.5) * 0.65);

      let purifiedByHero = false;
      for (const ally of allies) {
        if (this.heroHasTag(ally.heroId, '清毒液') && Math.abs(ally.x - puddle.x) <= puddle.radius + 32) {
          purifiedByHero = true;
          break;
        }
        if (Math.abs(ally.x - puddle.x) <= puddle.radius) {
          this.applyStatusDebuff(ally, { slowDuration: 1.3, slowFactor: 0.55 });
        }
      }

      if (purifiedByHero) {
        this.spawnFloatingText(puddle.x, GROUND_Y - 52, '清除毒液！', '#38bdf8');
        puddle.sprite.destroy();
        this.poisonPuddles.splice(i, 1);
        continue;
      }

      if (puddle.life <= 0) {
        puddle.sprite.destroy();
        this.poisonPuddles.splice(i, 1);
      }
    }
  }

  private processWaves(): void {
    const waves = this.bridge.stage.waves;
    waves.forEach((w, wIdx) => {
      for (let i = 0; i < w.count; i++) {
        const key = `${wIdx}_${i}`;
        if (this.firedWaveEvents.has(key)) continue;
        const spawnAt = w.timeSec + i * w.intervalSec;
        if (this.elapsedSec >= spawnAt) {
          this.firedWaveEvents.add(key);
          this.spawnEnemy(w.enemyId, Boolean(w.isBossWave));
        }
      }
    });

    // 真・無限挑戰模式：每 12 秒無限推進波次並強化怪物
    if (this.bridge.stage.isInfiniteMode && this.elapsedSec > 28) {
      const infCycle = Math.floor((this.elapsedSec - 28) / 12);
      const infKey = `true_inf_${infCycle}`;
      if (!this.firedWaveEvents.has(infKey)) {
        this.firedWaveEvents.add(infKey);
        this.infiniteWave = infCycle + 2;
        const infEnemyPool = [
          'enemy_freemason_villager',
          'enemy_freemason_pigman',
          'enemy_nanliang_lew',
          'enemy_monkey',
          'enemy_freemason_snake',
          'enemy_freemason_otter',
          'enemy_volcanic_ash',
          'enemy_freemason_bell',
          'enemy_freemason_eraser',
          'enemy_frank_watermelon',
        ];
        const e1 = infEnemyPool[infCycle % infEnemyPool.length];
        const e2 = infEnemyPool[(infCycle + 3) % infEnemyPool.length];
        this.spawnEnemy(e1);
        this.spawnEnemy(e2);
        if (this.infiniteWave >= 4) {
          this.spawnEnemy(infEnemyPool[(infCycle + 6) % infEnemyPool.length]);
        }
        if (this.infiniteWave % 3 === 0) {
          const infBossPool = [
            'boss_shihe_beast',
            'boss_freemason_eye',
            'boss_dark_wujim',
            'boss_mutated_thomas',
            'boss_british_guy',
            'boss_yuannan_dragon',
            'boss_attacking_british_guy',
            'boss_angel_eye',
            'boss_blood_moon',
            'boss_dark_leina',
            'boss_forest_deer',
          ];
          const bPick = infBossPool[Math.floor(this.infiniteWave / 3) % infBossPool.length];
          this.spawnEnemy(bPick, true);
        }
        this.spawnFloatingText(WORLD_WIDTH / 2, 195, `真・無限挑戰 第 ${this.infiniteWave} 波 (強敵 +${(this.infiniteWave - 1) * 25}%)！`, '#fbbf24');
      }
      return;
    }

    // Endless backup wave after 65s
    if (this.elapsedSec > 65) {
      const cycle = Math.floor((this.elapsedSec - 65) / 14);
      const key = `endless_${cycle}`;
      if (!this.firedWaveEvents.has(key)) {
        this.firedWaveEvents.add(key);
        const sid = this.bridge.stage.id;
        // 西鵴村: 只有 Velo 而且很多
        if (sid === 'jiuhu-2') {
          this.spawnEnemy('enemy_velo');
          this.spawnEnemy('enemy_velo');
          return;
        }
        // 黑鉄村: 全部都是史萊姆
        if (sid === 'yutian-5') {
          this.spawnEnemy(cycle % 2 === 0 ? 'enemy_slime' : 'enemy_blue_slime');
          this.spawnEnemy('enemy_blue_slime');
          return;
        }
        // 津久野村: 全部都是史萊姆和 UFO
        if (sid === 'sakuragaoka-6') {
          const tsukunoPool = ['enemy_slime', 'enemy_blue_slime', 'enemy_ufo', 'enemy_big_ufo'];
          this.spawnEnemy(tsukunoPool[cycle % tsukunoPool.length]);
          this.spawnEnemy(tsukunoPool[(cycle + 1) % tsukunoPool.length]);
          return;
        }
        // 惡魔密室: 第三章高難精銳支援黑洞
        if (sid === 'special-evil-room') {
          const evilPool = ['enemy_volcanic_ash', 'enemy_freemason_bell', 'enemy_freemason_otter', 'enemy_frank_watermelon'];
          this.spawnEnemy(evilPool[cycle % evilPool.length]);
          return;
        }
        // 共濟會金庫（簡單）：只出現小型怪物
        if (sid === 'vault-easy' || sid === 'daily-freemason-vault') {
          const smallPool = [
            'enemy_slime',
            'enemy_ufo',
            'enemy_donation_box',
            'enemy_velo',
            'enemy_alien',
            'enemy_lizard_intern',
            'enemy_blue_slime',
          ];
          this.spawnEnemy(smallPool[cycle % smallPool.length]);
          return;
        }
        // 共濟會金庫（普通）：只出現大型怪物（無 Boss）
        if (sid === 'vault-normal') {
          const largePool = [
            'enemy_chimney_god',
            'enemy_tiger_lizard',
            'enemy_big_ufo',
            'enemy_slenderman',
            'enemy_sky_jellyfish',
            'enemy_freemason_butterfly',
            'enemy_freemason_storm',
            'enemy_freemason_giant',
            'enemy_5g_walker',
          ];
          this.spawnEnemy(largePool[cycle % largePool.length]);
          return;
        }
        // 共濟會金庫（困難）：Boss 大混合
        if (sid === 'vault-hard') {
          const bossPool = [
            'boss_shihe_beast',
            'boss_freemason_eye',
            'boss_dark_wujim',
            'boss_mutated_thomas',
            'boss_british_guy',
            'boss_yuannan_dragon',
            'boss_attacking_british_guy',
            'boss_angel_eye',
          ];
          this.spawnEnemy(bossPool[cycle % bossPool.length], true);
          return;
        }
        // 特殊關卡
        if (sid === 'special-tsuru') {
          const tsuruPool = ['enemy_slenderman', 'enemy_freemason_storm', 'enemy_big_ufo', 'enemy_yeti'];
          const pick = tsuruPool[cycle % tsuruPool.length];
          this.spawnEnemy(pick, pick === 'enemy_yeti');
          return;
        }
        if (sid === 'special-aono') {
          const aonoPool = ['enemy_velo', 'enemy_lizard_intern', 'enemy_alton', 'enemy_tiger_lizard'];
          this.spawnEnemy(aonoPool[cycle % aonoPool.length]);
          return;
        }
        if (sid === 'special-takanashi') {
          const takanashiPool = ['enemy_blue_slime', 'enemy_freemason_butterfly', 'enemy_freemason_storm', 'enemy_freemason_turtle'];
          this.spawnEnemy(takanashiPool[cycle % takanashiPool.length]);
          return;
        }
        if (sid === 'special-harusuna') {
          if (cycle % 2 === 0) this.spawnEnemy('boss_mutated_thomas', true);
          return;
        }
        if (sid === 'special-neiwa') {
          const neiwaPool = ['enemy_velo', 'enemy_communist_trio', 'enemy_freemason_giant', 'enemy_blue_slime'];
          this.spawnEnemy(neiwaPool[cycle % neiwaPool.length]);
          return;
        }

        const ord = this.bridge.stage.order;
        const pool: string[] = ['enemy_slime', 'enemy_guo_qiye'];
        if (ord >= 3) pool.push('enemy_ufo');
        if (ord >= 8) pool.push('enemy_donation_box');
        if (ord >= 10) pool.push('enemy_velo');
        if (ord >= 12) pool.push('enemy_alien');
        if (ord >= 16) pool.push('enemy_chimney_god');
        if (ord >= 18) pool.push('enemy_tiger_lizard');
        if (ord >= 19) pool.push('enemy_big_ufo');
        if (ord >= 21) pool.push('enemy_shopping_bag');
        if (ord >= 23) pool.push('enemy_slenderman');
        if (ord >= 25) pool.push('enemy_alton');
        if (ord >= 27) pool.push('enemy_sky_jellyfish');
        if (ord >= 32) pool.push('enemy_blue_slime', 'enemy_communist_trio', 'enemy_freemason_butterfly');
        if (ord >= 34) pool.push('enemy_freemason_storm');
        if (ord >= 38) pool.push('enemy_freemason_giant');
        if (ord >= 40) pool.push('enemy_lizard_intern');
        if (ord >= 41) pool.push('enemy_5g_walker');
        if (ord >= 42) pool.push('enemy_scarecrow');
        if (ord >= 45) pool.push('enemy_freemason_turtle');
        if (ord >= 46) pool.push('enemy_freemason_filth');
        if (ord >= 48) pool.push('enemy_cross_thomas');
        if (ord >= 51) pool.push('enemy_freemason_villager');
        if (ord >= 52) pool.push('enemy_freemason_pigman');
        if (ord >= 53) pool.push('enemy_nanliang_lew');
        if (ord >= 55) pool.push('enemy_monkey');
        if (ord >= 57) pool.push('enemy_freemason_snake');
        if (ord >= 58) pool.push('enemy_freemason_otter');
        if (ord >= 61) pool.push('enemy_volcanic_ash');
        if (ord >= 67) pool.push('enemy_freemason_bell');
        if (ord >= 72) pool.push('enemy_freemason_eraser');
        if (ord >= 74) pool.push('enemy_frank_watermelon');
        const pick = pool[cycle % pool.length];
        this.spawnEnemy(pick);
      }
    }
  }

  private throwWfBomb(wfUnit: UnitEntity, enemies: UnitEntity[]): void {
    let targetX = ENEMY_BASE_X - 45;
    let nearestDist = Infinity;
    for (const foe of enemies) {
      const d = foe.x - wfUnit.x;
      if (d >= -30 && d < 390 && d < nearestDist) {
        nearestDist = d;
        targetX = foe.x;
      }
    }
    const clampedTargetX = Phaser.Math.Clamp(targetX, wfUnit.x + 40, ENEMY_BASE_X - 35);
    const dist = Math.max(40, clampedTargetX - wfUnit.x);
    const flightTime = 0.55;
    const vx = dist / flightTime;
    const gravity = 640;
    const startY = wfUnit.y - 34;
    const endY = GROUND_Y - 12;
    const vy = (endY - startY - 0.5 * gravity * flightTime * flightTime) / flightTime;

    const bombDamage = Math.round(wfUnit.atk * wfUnit.atkBuffMult * 2.65);
    const sprite = this.add.image(wfUnit.x + 12, startY, 'proj_bomb').setDepth(820);

    this.projectiles.push({
      sprite,
      side: 'ally',
      x: wfUnit.x + 12,
      y: startY,
      targetX: clampedTargetX,
      vx,
      vy,
      gravity,
      damage: bombDamage,
      aoeRadius: 130,
      isBomb: true,
      life: flightTime + 0.15,
    });

    this.spawnFloatingText(wfUnit.x, wfUnit.y - 60, '大炸彈投擲！', '#fb923c');
    soundEngine.playSkill();
  }

  private triggerNanchenCurse(nanchen: UnitEntity, enemies: UnitEntity[]): void {
    this.cameras.main.shake(140, 0.006);
    const flash = this.add.rectangle(WORLD_WIDTH / 2, GROUND_Y - 70, WORLD_WIDTH - 220, 88, 0x38bdf8, 0.35).setDepth(845);
    this.tweens.add({
      targets: flash,
      alpha: 0,
      duration: 380,
      onComplete: () => flash.destroy(),
    });

    this.spawnFloatingText(nanchen.x, nanchen.y - 76, '南辰神罰咒語！全敵 -500！', '#38bdf8');
    soundEngine.playSkill();
    this.clearPoisonPuddlesNear(WORLD_WIDTH / 2, WORLD_WIDTH);

    for (const foe of enemies) {
      if (foe.koTimer > 0) continue;
      this.damageUnit(foe, 500, 12, false, nanchen);
    }
  }

  private handleEnemyKilled(target: UnitEntity): void {
    if (target.side !== 'enemy') return;
    this.enemiesDefeated += 1;
    const maxE = getInitialBattleMaxEnergy(this.bridge.save.resources.energyCapLevel, this.energyLevel);
    if (target.isBoss) {
      // 每次boss死掉時 補滿能量
      this.energy = maxE;
      this.spawnFloatingText(target.x, target.y - 105, 'BOSS 擊破！能量補滿！', '#facc15');
      this.spawnBurstParticles(target.x, target.y - 40, 0xfacc15, 22);
    } else {
      this.energy = Math.min(maxE, this.energy + target.goldDrop * 0.65);
    }
    if (target.enemyId === 'enemy_lizard_intern') {
      this.spawnPoisonPuddle(target.x);
    }
  }

  private castMostlyNoneInstantKill(caster: UnitEntity, enemies: UnitEntity[]): void {
    const nonBossEnemies = enemies.filter((e) => !e.isBoss && e.koTimer === 0 && e.hp > 0);
    if (nonBossEnemies.length === 0) return;
    const victim = nonBossEnemies[Math.floor(Math.random() * nonBossEnemies.length)];

    const beam = this.add
      .line(0, 0, caster.x + 12, caster.y - 32, victim.x, victim.y - 26, 0xc084fc, 0.9)
      .setOrigin(0, 0)
      .setLineWidth(4)
      .setDepth(860);
    this.tweens.add({
      targets: beam,
      alpha: 0,
      duration: 340,
      onComplete: () => beam.destroy(),
    });

    this.spawnFloatingText(caster.x, caster.y - 68, '即死咒術！', '#c084fc');
    this.spawnFloatingText(victim.x, victim.y - 62, '即死！', '#e879f9');
    this.spawnBurstParticles(victim.x, victim.y - 24, 0xc084fc, 16);
    soundEngine.playSkill();

    victim.hp = 0;
    victim.koTimer = 0.35;
    this.handleEnemyKilled(victim);
  }

  private formatStatusBadges(u: UnitEntity): string {
    const tags: string[] = [];
    if (u.godCoreStarted) {
      tags.push(`⚡核心 ${Math.max(1, Math.ceil(u.godCoreTimer ?? 0))}s`);
    } else if (u.deathCountdownStarted) {
      tags.push(`💥倒數 ${Math.max(1, Math.ceil(u.deathCountdownTimer ?? 0))}s`);
    }
    if (u.leinaAbsorbActiveTimer && u.leinaAbsorbActiveTimer > 0) {
      tags.push(u.enemyId === 'boss_freemason_god' ? '💠因果盾' : '🟣吸星回血');
    }
    if ((u.enemyId === 'boss_blood_moon' && u.bossPhase >= 2) || (u.enemyId === 'boss_freemason_god' && u.isFlying)) {
      tags.push('🩸升空');
    }
    if (u.burnTimer && u.burnTimer > 0) tags.push('🔥燙傷');
    if (u.rootTimer && u.rootTimer > 0) tags.push('🌿定身');
    if (u.stunTimer && u.stunTimer > 0) tags.push('💫麻痺');
    if (u.slowTimer && u.slowTimer > 0) tags.push('🐌緩速');
    if (u.atkDownTimer && u.atkDownTimer > 0) tags.push('⬇減攻');
    if (u.poisonTimer && u.poisonTimer > 0) tags.push('☠中毒');
    if (u.reflectRatio && u.reflectRatio > 0) tags.push('🛡反傷');
    if (!u.deathCountdownStarted && u.britishInvincibleState === 'active') tags.push('✨無敵');
    else if (u.darkShieldState === 'defending' || u.crossShieldTriggered) tags.push('🛡減傷50%');
    return tags.slice(0, 3).join(' ');
  }

  private updateUnits(simDt: number, realDt: number): void {
    const allies = this.units.filter((u) => u.side === 'ally' && u.koTimer === 0 && !u.isRocket);
    const enemies = this.units.filter((u) => u.side === 'enemy' && u.koTimer === 0);

    for (let i = this.units.length - 1; i >= 0; i--) {
      const u = this.units[i];

      if (u.koTimer > 0) {
        u.koTimer -= realDt;
        u.sprite.alpha = Math.max(0, u.koTimer / 0.35);
        u.sprite.y -= 18 * realDt;
        u.sprite.angle += (u.side === 'ally' ? -90 : 90) * realDt;
        u.statusText.setVisible(false);
        if (u.koTimer <= 0) {
          u.sprite.destroy();
          u.hpBarBg.destroy();
          u.hpBarFill.destroy();
          u.statusText.destroy();
          this.units.splice(i, 1);
        }
        continue;
      }

      // 台大火箭 ballistic flight straight to enemy castle (-2000 HP)
      if (u.isRocket) {
        u.x += u.speed * simDt;
        u.sprite.x = u.x;
        u.sprite.y = u.y - 26;
        if (Math.random() < 0.45) {
          this.spawnBurstParticles(u.x - 28, u.sprite.y, 0xf97316, 2);
        }
        if (u.x >= ENEMY_BASE_X - 42) {
          this.enemyBaseHp = Math.max(0, this.enemyBaseHp - 2000);
          this.baseHitFlashE = 0.2;
          this.cameras.main.shake(260, 0.012);
          this.spawnBurstParticles(ENEMY_BASE_X - 18, GROUND_Y - 68, 0xf97316, 26);
          this.spawnBurstParticles(ENEMY_BASE_X - 18, GROUND_Y - 68, 0xfacc15, 16);
          this.spawnFloatingText(ENEMY_BASE_X - 24, GROUND_Y - 140, '台大火箭命中要塞！-2000！', '#fde047');
          soundEngine.playHit(true);
          u.sprite.destroy();
          u.hpBarBg.destroy();
          u.hpBarFill.destroy();
          u.statusText.destroy();
          this.units.splice(i, 1);
        }
        continue;
      }

      if (u.hitFlashTimer > 0) {
        u.hitFlashTimer -= realDt;
      }
      if (u.slowTimer && u.slowTimer > 0) {
        u.slowTimer = Math.max(0, u.slowTimer - simDt);
        if (u.slowTimer <= 0) u.slowFactor = 1;
      }
      if (u.stunTimer && u.stunTimer > 0) {
        u.stunTimer = Math.max(0, u.stunTimer - simDt);
      }
      if (u.rootTimer && u.rootTimer > 0) {
        u.rootTimer = Math.max(0, u.rootTimer - simDt);
      }
      if (u.atkDownTimer && u.atkDownTimer > 0) {
        u.atkDownTimer = Math.max(0, u.atkDownTimer - simDt);
        if (u.atkDownTimer <= 0) u.atkDownMult = 1;
      }

      if (u.hitFlashTimer > 0) {
        u.sprite.setTint(0xffaaaa);
      } else if (u.deathCountdownStarted || u.godCoreStarted) {
        const pulseRed = Math.floor(this.elapsedSec * 10) % 2 === 0;
        u.sprite.setTint(pulseRed ? 0xef4444 : 0xfacc15);
      } else if (u.leinaAbsorbActiveTimer && u.leinaAbsorbActiveTimer > 0) {
        u.sprite.setTint(0xc084fc);
      } else if (u.damageReduction >= 1) {
        u.sprite.setTint(0x38bdf8);
      } else if (u.stunTimer && u.stunTimer > 0) {
        u.sprite.setTint(0x67e8f9);
      } else if (u.burnTimer && u.burnTimer > 0) {
        u.sprite.setTint(0xfb923c);
      } else if (u.rootTimer && u.rootTimer > 0) {
        u.sprite.setTint(0x4ade80);
      } else if (u.poisonTimer && u.poisonTimer > 0) {
        u.sprite.setTint(0xa3e635);
      } else if (u.slowTimer && u.slowTimer > 0) {
        u.sprite.setTint(0x86efac);
      } else if (u.darkShieldState === 'defending' || u.crossShieldTriggered) {
        u.sprite.setTint(0xa855f7);
      } else if (u.isMirroredHero) {
        u.sprite.setTint(0xa855f7);
      } else if (u.liuuuuBerserkTriggered) {
        u.sprite.setTint(0xfca5a5);
      } else {
        u.sprite.setTint(0xffffff);
      }

      // 血月 / 天使之眼 3s Death Countdown (同歸於盡倒數)
      if (u.deathCountdownStarted) {
        u.deathCountdownTimer = Math.max(0, (u.deathCountdownTimer ?? 0) - simDt);
        const swell = 1.15 + Math.sin(this.elapsedSec * 20) * 0.08;
        u.sprite.setScale(swell);
        if (u.deathCountdownTimer <= 0) {
          this.detonateAngelEyeFinalExplosion(u, allies);
          continue;
        }
      }

      // 共濟之神 Phase 3 核心鎖血倒數 (5 秒內打破 50,000 護盾即刻擊殺)
      if (u.godCoreStarted) {
        u.godCoreTimer = Math.max(0, (u.godCoreTimer ?? 0) - simDt);
        const swell = 1.24 + Math.sin(this.elapsedSec * 22) * 0.08;
        u.sprite.setScale(swell);
        if (u.godCoreTimer <= 0) {
          u.godCoreStarted = false;
          u.shieldAmount = 0;
          u.hp = Math.min(u.maxHp, 150000);
          this.cameras.main.shake(380, 0.018);
          soundEngine.playHit(true);
          this.spawnFloatingText(u.x, u.y - 120, '神之核心未打破！神罰反噬 +150,000 HP！', '#ef4444');
          for (const ally of allies) {
            if (ally.koTimer > 0) continue;
            this.damageUnit(ally, computeDamage(u.atk, ally.def, 2.5), -50, true, u);
          }
        }
      }

      // Burn DoT from 0807kcb 烤雞燙傷
      if (u.burnTimer && u.burnTimer > 0 && u.burnDps) {
        u.burnTimer = Math.max(0, u.burnTimer - simDt);
        u.burnTickTimer = (u.burnTickTimer ?? 0.8) - simDt;
        if (u.burnTickTimer <= 0) {
          u.burnTickTimer = 0.8;
          const burnDmg = Math.max(10, u.burnDps);
          if (u.leinaAbsorbActiveTimer && u.leinaAbsorbActiveTimer > 0) {
            u.hp = Math.min(u.maxHp, u.hp + burnDmg);
          } else {
            u.hp -= burnDmg;
            this.spawnFloatingText(u.x, u.y - 58, `🔥燙傷 -${burnDmg}`, '#fb923c');
            this.checkHalfHpPassives(u);
            if (u.hp <= 0) {
              if ((u.enemyId === 'boss_angel_eye' || u.enemyId === 'boss_blood_moon') && !u.deathCountdownStarted) {
                this.startAngelEyeDeathCountdown(u);
              } else if (u.enemyId === 'boss_freemason_god' && !u.godCoreStarted) {
                u.godCoreStarted = true;
                u.godCoreTimer = 5.0;
                u.hp = 1;
                u.shieldAmount = 50000;
                this.spawnFloatingText(u.x, u.y - 120, '⚡ 共濟神之核心啟動！5秒內擊破 50,000 護盾！', '#fde047');
              } else if (!u.deathCountdownStarted && !u.godCoreStarted) {
                u.hp = 0;
                u.koTimer = 0.35;
                this.handleEnemyKilled(u);
                continue;
              }
            }
          }
        }
      }

      // Poison DoT from 虎頭蜥蜴人, 共濟會穢物, 共濟蛇, 坦派斯特, or 大砲藥水
      if (u.poisonTimer && u.poisonTimer > 0 && u.poisonDps) {
        u.poisonTimer = Math.max(0, u.poisonTimer - simDt);
        u.poisonTickTimer = (u.poisonTickTimer ?? 1.0) - simDt;
        if (u.poisonTickTimer <= 0) {
          u.poisonTickTimer = 1.0;
          const poisonDmg = Math.max(4, u.poisonDps);
          u.hp -= poisonDmg;
          this.spawnFloatingText(u.x, u.y - 54, `中毒 -${poisonDmg}`, '#a3e635');
          this.checkHalfHpPassives(u);
          if (u.hp <= 0) {
            if ((u.enemyId === 'boss_angel_eye' || u.enemyId === 'boss_blood_moon') && !u.deathCountdownStarted) {
              this.startAngelEyeDeathCountdown(u);
            } else if (u.enemyId === 'boss_freemason_god' && !u.godCoreStarted) {
              u.godCoreStarted = true;
              u.godCoreTimer = 5.0;
              u.hp = 1;
              u.shieldAmount = 50000;
              this.spawnFloatingText(u.x, u.y - 120, '⚡ 共濟神之核心啟動！5秒內擊破 50,000 護盾！', '#fde047');
            } else if (!u.deathCountdownStarted && !u.godCoreStarted) {
              u.hp = 0;
              u.koTimer = 0.35;
              this.handleEnemyKilled(u);
              continue;
            }
          }
        }
      }

      if (u.atkBuffTimer > 0) {
        u.atkBuffTimer -= simDt;
        if (u.atkBuffTimer <= 0) u.atkBuffMult = 1;
      }

      // 狐狸: 每 3 秒發出一次念力電波，彈退並傷害敵人
      if (u.psychicWaveTimer !== undefined && !(u.stunTimer && u.stunTimer > 0)) {
        u.psychicWaveTimer -= simDt;
        if (u.psychicWaveTimer <= 0) {
          u.psychicWaveTimer = 3.0;
          const waveTargets = u.side === 'ally' ? enemies : allies;
          const waveRing = this.add.circle(u.x, u.y - 24, 46, 0xfb923c, 0.25).setStrokeStyle(3, 0xfde047, 0.9).setDepth(835);
          this.tweens.add({ targets: waveRing, alpha: 0, scale: 3.4, duration: 360, onComplete: () => waveRing.destroy() });
          this.spawnFloatingText(u.x, u.y - 72, '靈狐電波震懾！', '#fde047');
          soundEngine.playSkill();
          for (const target of waveTargets) {
            if (Math.abs(target.x - u.x) <= 220) {
              const wDmg = computeDamage(u.atk * u.atkBuffMult, target.def, 1.85);
              this.damageUnit(target, wDmg, u.side === 'ally' ? 34 : -34, true, u);
            }
          }
        }
      }

      // 金鹿聖樹: 每 1 秒治療森林之鹿 1% 最大血量
      if (u.enemyId === 'sacred_deer_tree' && u.sacredTreeHealTimer !== undefined) {
        u.sacredTreeHealTimer -= simDt;
        if (u.sacredTreeHealTimer <= 0) {
          u.sacredTreeHealTimer = 1.0;
          for (const foe of enemies) {
            if (foe.enemyId === 'boss_forest_deer' && foe.koTimer === 0 && foe.hp > 0) {
              const healAmt = Math.round(foe.maxHp * 0.01);
              foe.hp = Math.min(foe.maxHp, foe.hp + healAmt);
              this.spawnFloatingText(foe.x, foe.y - 98, `聖樹治療 +${healAmt.toLocaleString()}`, '#4ade80');
            }
          }
        }
        u.statusText.setVisible(false);
        u.hpBarBg.x = u.sprite.x;
        u.hpBarBg.y = u.sprite.y - 68;
        u.hpBarFill.x = u.sprite.x - 32;
        u.hpBarFill.y = u.sprite.y - 68;
        u.hpBarFill.width = Math.max(0, 64 * (u.hp / u.maxHp));
        continue;
      }

      // WF: throws heavy bomb every 3 seconds
      if (u.bombTimer !== undefined && !(u.stunTimer && u.stunTimer > 0)) {
        u.bombTimer -= simDt;
        if (u.bombTimer <= 0) {
          u.bombTimer = 3.0;
          this.throwWfBomb(u, enemies);
        }
      }

      // 大部分都沒有: every 5s random instant kill non-boss enemy
      if (u.instantKillTimer !== undefined && !(u.stunTimer && u.stunTimer > 0)) {
        u.instantKillTimer -= simDt;
        if (u.instantKillTimer <= 0) {
          u.instantKillTimer = 5.0;
          this.castMostlyNoneInstantKill(u, enemies);
        }
      }

      // 南辰: every 15s casts curse dealing 500 damage to all enemies
      if (u.curseTimer !== undefined && !(u.stunTimer && u.stunTimer > 0)) {
        u.curseTimer -= simDt;
        if (u.curseTimer <= 0) {
          u.curseTimer = 15.0;
          this.triggerNanchenCurse(u, enemies);
        }
      }

      // Alton: spawns 小人兵 nearby
      if (u.altonSpawnTimer !== undefined) {
        u.altonSpawnTimer -= simDt;
        if (u.altonSpawnTimer <= 0) {
          u.altonSpawnTimer = 4.5;
          const activeMinions = enemies.filter((e) => e.enemyId === 'enemy_mini_minion').length;
          if (activeMinions < 10) {
            this.spawnMiniMinion(u.x - 18, GROUND_Y + (Math.random() * 20 - 10));
            if (activeMinions < 9) {
              this.spawnMiniMinion(u.x - 32, GROUND_Y + (Math.random() * 20 - 10));
            }
            this.spawnFloatingText(u.x, u.y - 62, '召喚小人兵增援！', '#f59e0b');
            soundEngine.playSkill();
          }
        }
      }

      // 共濟會蝴蝶: periodic forward charge lunge with high burst AoE
      if (u.butterflyChargeTimer !== undefined) {
        u.butterflyChargeTimer -= simDt;
        if (u.butterflyChargeTimer <= 0) {
          u.butterflyChargeTimer = 4.5;
          u.x = Math.max(PLAYER_BASE_X + 42, u.x - 76);
          u.attackAnimTimer = 0.16;
          this.spawnFloatingText(u.x, u.y - 68, '蝴蝶衝鋒！', '#fb7185');
          this.spawnBurstParticles(u.x - 20, u.y - 24, 0xf43f5e, 10);
          for (const ally of allies) {
            if (Math.abs(ally.x - u.x) <= 95) {
              const chargeDmg = computeDamage(u.atk, ally.def, 1.38);
              this.damageUnit(ally, chargeDmg, -18, true);
            }
          }
        }
      }

      // Boss special behaviors
      if (u.isBoss) {
        if (u.bossPhase === 1 && u.hp <= u.maxHp * 0.5) {
          u.bossPhase = 2;
          this.cameras.main.shake(200, 0.008);
          this.spawnBurstParticles(u.x, u.y - 40, 0xef4444, 16);
        }

        if (u.enemyId === 'boss_shihe_beast') {
          // 斯和不明飛獸: 每20秒吼一次火焰 傷害高
          u.bossSkillTimer -= simDt;
          if (u.bossSkillTimer <= 0) {
            u.bossSkillTimer = 20.0;
            this.spawnFloatingText(u.x, u.y - 98, '斯和不明飛獸・烈焰咆哮！', '#fb923c');
            const flameWave = this.add.rectangle(u.x - 140, GROUND_Y - 30, 280, 56, 0xf97316, 0.45).setDepth(835);
            this.tweens.add({
              targets: flameWave,
              alpha: 0,
              scaleY: 1.4,
              duration: 420,
              onComplete: () => flameWave.destroy(),
            });
            soundEngine.playHit(true);
            for (const target of allies) {
              if (u.x - target.x >= -40 && u.x - target.x <= 290) {
                const dmg = computeDamage(u.atk, target.def, 2.2);
                this.damageUnit(target, dmg, -26);
              }
            }
          }
        } else if (u.enemyId === 'boss_freemason_eye') {
          // 共濟會之眼: 每20秒掃射一次 傷害高
          u.bossSkillTimer -= simDt;
          if (u.bossSkillTimer <= 0) {
            u.bossSkillTimer = 20.0;
            this.spawnFloatingText(u.x, u.y - 98, '共濟會之眼・毀滅掃射！', '#f43f5e');
            const sweepBeam = this.add.rectangle(u.x - 210, GROUND_Y - 40, 420, 42, 0xef4444, 0.55).setDepth(840);
            this.tweens.add({
              targets: sweepBeam,
              alpha: 0,
              scaleY: 1.5,
              duration: 450,
              onComplete: () => sweepBeam.destroy(),
            });
            soundEngine.playHit(true);
            for (const target of allies) {
              if (u.x - target.x >= -40 && u.x - target.x <= 430) {
                const dmg = computeDamage(u.atk, target.def, 2.3);
                this.damageUnit(target, dmg, -24);
              }
            }
          }
        } else if (u.enemyId === 'boss_dark_wujim' && u.darkShieldTimer !== undefined) {
          // 黑化版Wujim: 每10秒進入防禦狀態 拿盾牌減少50%傷害 10秒後有15秒CD
          u.darkShieldTimer -= simDt;
          if (u.darkShieldTimer <= 0) {
            if (u.darkShieldState === 'idle') {
              u.darkShieldState = 'defending';
              u.darkShieldTimer = 10.0;
              u.damageReduction = 0.5;
              this.spawnFloatingText(u.x, u.y - 102, '黑化舉盾防禦！減傷 50%！', '#c084fc');
              this.spawnBurstParticles(u.x, u.y - 40, 0xa855f7, 14);
            } else {
              u.darkShieldState = 'idle';
              u.darkShieldTimer = 15.0; // 15s CD after 10s shield ends
              u.damageReduction = 0;
              this.spawnFloatingText(u.x, u.y - 102, '盾牌防禦解除（15秒冷卻）', '#94a3b8');
            }
          }
        } else if (u.enemyId === 'boss_mutated_thomas') {
          // 異化的湯瑪斯: 每10秒讓場上所有人除了他以外（包含我方與敵方）血量減半
          u.bossSkillTimer -= simDt;
          if (u.bossSkillTimer <= 0) {
            u.bossSkillTimer = 10.0;
            this.cameras.main.shake(220, 0.009);
            this.spawnFloatingText(u.x, u.y - 105, '異化湯瑪斯・末日汽笛！全場血量減半！', '#f43f5e');
            const wave = this.add.rectangle(WORLD_WIDTH / 2, GROUND_Y - 50, WORLD_WIDTH, 110, 0xdc2626, 0.28).setDepth(842);
            this.tweens.add({
              targets: wave,
              alpha: 0,
              duration: 460,
              onComplete: () => wave.destroy(),
            });
            soundEngine.playSkill();
            for (const other of this.units) {
              if (other.id === u.id || other.koTimer > 0 || other.isRocket) continue;
              other.hp = Math.max(1, Math.floor(other.hp * 0.5));
              other.hitFlashTimer = 0.12;
              this.spawnFloatingText(other.x, other.y - 52, '血量減半！', '#fb7185');
              this.spawnBurstParticles(other.x, other.y - 24, 0xdc2626, 6);
              this.checkHalfHpPassives(other);
            }
          }
        } else if (u.enemyId === 'boss_british_guy') {
          // 英國佬: 每3秒發射波讓我方血量減半 + 每10秒啟動無敵模式3秒之後冷卻7秒
          u.bossSkillTimer -= simDt;
          if (u.bossSkillTimer <= 0) {
            u.bossSkillTimer = 3.0;
            this.spawnFloatingText(u.x, u.y - 106, '英國佬・半血衝擊波！', '#fb7185');
            const wave = this.add.rectangle(WORLD_WIDTH / 2, GROUND_Y - 50, WORLD_WIDTH, 96, 0xef4444, 0.24).setDepth(842);
            this.tweens.add({
              targets: wave,
              alpha: 0,
              duration: 360,
              onComplete: () => wave.destroy(),
            });
            soundEngine.playSkill();
            for (const ally of allies) {
              ally.hp = Math.max(1, Math.floor(ally.hp * 0.5));
              ally.hitFlashTimer = 0.12;
              this.spawnFloatingText(ally.x, ally.y - 52, '血量減半！', '#fb7185');
              this.spawnBurstParticles(ally.x, ally.y - 24, 0xef4444, 5);
              this.checkHalfHpPassives(ally);
            }
          }

          if (u.britishInvincibleTimer !== undefined) {
            u.britishInvincibleTimer -= simDt;
            if (u.britishInvincibleTimer <= 0) {
              if (u.britishInvincibleState === 'cooldown') {
                u.britishInvincibleState = 'active';
                u.britishInvincibleTimer = 3.0;
                u.damageReduction = 1;
                this.spawnFloatingText(u.x, u.y - 124, '啟動無敵模式（3秒）！', '#38bdf8');
                this.spawnBurstParticles(u.x, u.y - 45, 0x38bdf8, 16);
              } else {
                u.britishInvincibleState = 'cooldown';
                u.britishInvincibleTimer = 7.0;
                u.damageReduction = 0;
                this.spawnFloatingText(u.x, u.y - 124, '無敵解除（冷卻 7 秒）', '#94a3b8');
              }
            }
          }
        } else if (u.enemyId === 'boss_attacking_british_guy') {
          // 進擊的英國佬: 10秒無敵 5秒冷卻 + 每7秒發射大地震
          if (u.britishInvincibleTimer !== undefined) {
            u.britishInvincibleTimer -= simDt;
            if (u.britishInvincibleTimer <= 0) {
              if (u.britishInvincibleState === 'cooldown') {
                u.britishInvincibleState = 'active';
                u.britishInvincibleTimer = 10.0;
                u.damageReduction = 1;
                this.spawnFloatingText(u.x, u.y - 124, '無敵模式啟動（10秒）！', '#38bdf8');
                this.spawnBurstParticles(u.x, u.y - 45, 0x38bdf8, 18);
              } else {
                u.britishInvincibleState = 'cooldown';
                u.britishInvincibleTimer = 5.0;
                u.damageReduction = 0;
                this.spawnFloatingText(u.x, u.y - 124, '無敵解除（冷卻 5 秒）', '#94a3b8');
              }
            }
          }

          if (u.earthquakeTimer !== undefined) {
            u.earthquakeTimer -= simDt;
            if (u.earthquakeTimer <= 0) {
              u.earthquakeTimer = 7.0;
              this.cameras.main.shake(260, 0.011);
              this.spawnFloatingText(u.x, u.y - 104, '進擊的英國佬・大地震！', '#f97316');
              const quakeBand = this.add.rectangle(WORLD_WIDTH / 2, GROUND_Y + 6, WORLD_WIDTH, 34, 0xf97316, 0.35).setDepth(838);
              this.tweens.add({
                targets: quakeBand,
                alpha: 0,
                scaleY: 1.5,
                duration: 420,
                onComplete: () => quakeBand.destroy(),
              });
              soundEngine.playHit(true);
              for (const ally of allies) {
                if (ally.isFlying) continue;
                const eqDmg = computeDamage(u.atk, ally.def, 1.45);
                this.damageUnit(ally, eqDmg, -24, false);
              }
            }
          }
        } else if (u.enemyId === 'boss_angel_eye' && !u.deathCountdownStarted) {
          // 天使之眼能力 1: 假警報 / 彈窗廣告（共濟會洗腦）每 18 秒觸發一次
          if (u.angelPopupTimer !== undefined) {
            u.angelPopupTimer -= simDt;
            if (u.angelPopupTimer <= 0) {
              u.angelPopupTimer = 18.0;
              this.angelPopupTriggerId += 1;
              this.spawnFloatingText(u.x, u.y - 115, '共濟會洗腦彈窗廣告！', '#f472b6');
              soundEngine.playWarning();
              this.pushSnapshot();
            }
          }

          // 天使之眼能力 2: 能量條通膨 / 倒扣（舉起印鈔機，接下來 5 秒我方費用翻倍）
          if (u.angelInflationTimer !== undefined) {
            u.angelInflationTimer -= simDt;
            if (u.angelInflationTimer <= 0) {
              u.angelInflationTimer = 16.0;
              this.deployCostMultiplier = 2;
              this.deployCostInflationTimer = 5.0;
              this.spawnBurstParticles(u.x, u.y - 45, 0x4ade80, 18);
              this.spawnFloatingText(u.x, u.y - 128, '印鈔機啟動！角色召喚費用翻倍 5 秒！', '#4ade80');
              soundEngine.playSkill();
              this.pushSnapshot();
            }
          }

          // 天使之眼能力 3: 出兵順序大洗牌（閃白光，底部出兵格順序隨機打亂 8 秒）
          if (u.angelShuffleTimer !== undefined) {
            u.angelShuffleTimer -= simDt;
            if (u.angelShuffleTimer <= 0) {
              u.angelShuffleTimer = 19.0;
              const shuffled = this.buildShuffledSlotOrder(this.bridge.save.team.length);
              if (shuffled) {
                this.shuffledSlotOrder = shuffled;
                this.shuffleTimer = 8.0;
                this.triggerWhiteShuffleFlash();
                this.spawnFloatingText(WORLD_WIDTH / 2, 195, '白光閃現！出兵順序大洗牌 8 秒！', '#e2e8f0');
                soundEngine.playWarning();
                this.pushSnapshot();
              }
            }
          }
        } else if (u.enemyId === 'enemy_yeti' && u.yetiStompTimer !== undefined) {
          // 雪怪: 每震地板一次發動超音波與大地震，高傷害 + 緩速 + 中毒
          u.yetiStompTimer -= simDt;
          if (u.yetiStompTimer <= 0) {
            u.yetiStompTimer = 4.2;
            u.attackAnimTimer = 0.2;
            this.cameras.main.shake(260, 0.012);
            this.spawnFloatingText(u.x, u.y - 108, '雪怪震地！超音波・地震・緩速劇毒！', '#38bdf8');
            const quakeBand = this.add
              .rectangle(u.x - 170, GROUND_Y + 6, 420, 32, 0x38bdf8, 0.38)
              .setDepth(838);
            const sonicRing = this.add
              .circle(u.x - 20, u.y - 34, 48, 0x22d3ee, 0.28)
              .setStrokeStyle(4, 0x7dd3fc, 0.9)
              .setDepth(839);
            this.tweens.add({
              targets: quakeBand,
              alpha: 0,
              scaleY: 1.5,
              duration: 420,
              onComplete: () => quakeBand.destroy(),
            });
            this.tweens.add({
              targets: sonicRing,
              alpha: 0,
              scale: 4.5,
              duration: 460,
              onComplete: () => sonicRing.destroy(),
            });
            this.spawnBurstParticles(u.x - 30, GROUND_Y, 0xbae6fd, 16);
            soundEngine.playHit(true);

            for (const ally of allies) {
              if (Math.abs(ally.x - u.x) <= 420) {
                const stompDmg = computeDamage(u.atk, ally.def, 1.48);
                this.damageUnit(ally, stompDmg, -26, true, u);
                if (ally.koTimer === 0) {
                  this.applyStatusDebuff(ally, {
                    slowDuration: 4.0,
                    slowFactor: 0.5,
                    poisonDuration: 4.5,
                    poisonDps: Math.max(16, Math.round(u.atk * 0.28)),
                  });
                }
              }
            }
          }
        } else if (u.enemyId === 'boss_blood_moon' && !u.deathCountdownStarted) {
          // 血月二階段：半血升空飛行 + 回復一層護盾
          if (u.bossPhase === 2 && !u.isFlying) {
            u.isFlying = true;
            u.y = GROUND_Y - 58;
            u.shieldAmount += Math.round(u.maxHp * 0.12);
            this.spawnFloatingText(u.x, u.y - 122, '🩸 血月外殼爆開升空！獲得護盾！', '#fb7185');
            this.setBossDialogue('血月', '二階段升空模式開啟！地上部隊休想碰到本尊！');
            soundEngine.playWarning();
          }
          if (u.angelInflationTimer !== undefined) {
            u.angelInflationTimer -= simDt;
            if (u.angelInflationTimer <= 0) {
              u.angelInflationTimer = 18.0;
              this.deployCostMultiplier = 2;
              this.deployCostInflationTimer = 5.0;
              this.spawnFloatingText(u.x, u.y - 125, '印鈔機啟動！角色召喚費用翻倍 5 秒！', '#4ade80');
              soundEngine.playSkill();
              this.pushSnapshot();
            }
          }
          if (u.mirrorSpawnTimer !== undefined) {
            u.mirrorSpawnTimer -= simDt;
            if (u.mirrorSpawnTimer <= 0) {
              u.mirrorSpawnTimer = 22.0;
              this.spawnMirrorHero(u.x);
            }
          }
          if (u.angelShuffleTimer !== undefined) {
            u.angelShuffleTimer -= simDt;
            if (u.angelShuffleTimer <= 0) {
              u.angelShuffleTimer = 15.0;
              const shuffled = this.buildShuffledSlotOrder(this.bridge.save.team.length);
              if (shuffled) {
                this.shuffledSlotOrder = shuffled;
                this.shuffleTimer = 8.0;
                this.triggerWhiteShuffleFlash();
                this.spawnFloatingText(WORLD_WIDTH / 2, 195, '白光閃現！出兵格洗牌 8 秒！', '#e2e8f0');
                soundEngine.playWarning();
                this.pushSnapshot();
              }
            }
          }
          if (u.angelPopupTimer !== undefined) {
            u.angelPopupTimer -= simDt;
            if (u.angelPopupTimer <= 0) {
              u.angelPopupTimer = 20.0;
              this.angelPopupTriggerId += 1;
              this.pushSnapshot();
            }
          }
        } else if (u.enemyId === 'boss_dark_leina') {
          if (u.leinaAbsorbActiveTimer && u.leinaAbsorbActiveTimer > 0) {
            u.leinaAbsorbActiveTimer = Math.max(0, u.leinaAbsorbActiveTimer - simDt);
            if (u.leinaAbsorbActiveTimer <= 0) {
              this.spawnFloatingText(u.x, u.y - 110, '吸星大法結束！', '#94a3b8');
            }
          }
          if (u.leinaWindupTimer && u.leinaWindupTimer > 0) {
            u.leinaWindupTimer -= simDt;
            if (u.leinaWindupTimer <= 0) {
              u.leinaWindupTimer = 0;
              u.leinaWindupDmg = 0;
              u.leinaAbsorbActiveTimer = 4.0;
              this.spawnFloatingText(u.x, u.y - 122, '🟣 吸星大法發動！4 秒內傷害 1:1 轉回血！', '#e879f9');
              this.spawnBurstParticles(u.x, u.y - 45, 0xa855f7, 22);
              soundEngine.playWarning();
            }
          } else if (u.leinaAbsorbTimer !== undefined) {
            u.leinaAbsorbTimer -= simDt;
            if (u.leinaAbsorbTimer <= 0) {
              u.leinaAbsorbTimer = 16.0;
              u.leinaWindupTimer = 1.5;
              u.leinaWindupDmg = 0;
              this.spawnFloatingText(u.x, u.y - 125, '⚠️ 準備施放吸星大法！1.5秒內集火打斷！', '#f43f5e');
              this.setBossDialogue('黑化的蕾娜', '別白費力氣了…吸星大法即將完成吟唱！');
              soundEngine.playWarning();
            }
          }
          if (u.angelInflationTimer !== undefined) {
            u.angelInflationTimer -= simDt;
            if (u.angelInflationTimer <= 0) {
              u.angelInflationTimer = 18.0;
              this.deployCostMultiplier = 2;
              this.deployCostInflationTimer = 5.0;
              this.spawnFloatingText(u.x, u.y - 125, '通貨膨脹！召喚費用翻倍 5 秒！', '#4ade80');
              soundEngine.playSkill();
              this.pushSnapshot();
            }
          }
          if (u.mirrorSpawnTimer !== undefined) {
            u.mirrorSpawnTimer -= simDt;
            if (u.mirrorSpawnTimer <= 0) {
              u.mirrorSpawnTimer = 22.0;
              this.spawnMirrorHero(u.x);
            }
          }
          if (u.angelShuffleTimer !== undefined) {
            u.angelShuffleTimer -= simDt;
            if (u.angelShuffleTimer <= 0) {
              u.angelShuffleTimer = 15.0;
              const shuffled = this.buildShuffledSlotOrder(this.bridge.save.team.length);
              if (shuffled) {
                this.shuffledSlotOrder = shuffled;
                this.shuffleTimer = 8.0;
                this.triggerWhiteShuffleFlash();
                this.spawnFloatingText(WORLD_WIDTH / 2, 195, '出兵格隨機洗牌 8 秒！', '#e2e8f0');
                soundEngine.playWarning();
                this.pushSnapshot();
              }
            }
          }
        } else if (u.enemyId === 'boss_forest_deer') {
          if (!u.deerTreeSummoned && u.hp <= u.maxHp * 0.5) {
            u.deerTreeSummoned = true;
            this.spawnSacredDeerTree(u.x - 50);
            this.setBossDialogue('森林之鹿', '現身吧，金鹿聖樹！將森林的生命源源不斷賜予吾身！');
          }
          if (u.deerChargeWindup !== undefined) {
            u.deerChargeWindup -= simDt;
            if (u.deerChargeWindup <= 0) {
              u.deerChargeWindup = 11.0;
              u.x = Math.max(PLAYER_BASE_X + 75, u.x - 90);
              this.cameras.main.shake(220, 0.01);
              this.spawnFloatingText(u.x, u.y - 110, '🦌 鹿角狂野衝撞！', '#facc15');
              soundEngine.playHit(true);
              for (const ally of allies) {
                if (Math.abs(ally.x - u.x) <= 210) {
                  this.damageUnit(ally, computeDamage(u.atk, ally.def, 2.0), -42, true, u);
                }
              }
            }
          }
          if (u.deerVineTimer !== undefined) {
            u.deerVineTimer -= simDt;
            if (u.deerVineTimer <= 0) {
              u.deerVineTimer = 9.0;
              this.spawnFloatingText(u.x, u.y - 102, '🌿 藤蔓纏繞！前排英雄定身 4 秒！', '#4ade80');
              soundEngine.playSkill();
              const frontAllies = [...allies].sort((a, b) => b.x - a.x).slice(0, 4);
              for (const ally of frontAllies) {
                if (!this.heroHasTag(ally.heroId, '免疫異常')) {
                  ally.rootTimer = Math.max(ally.rootTimer ?? 0, 4.0);
                  this.spawnBurstParticles(ally.x, ally.y - 12, 0x22c55e, 8);
                }
              }
            }
          }
          if (u.deerSporeTimer !== undefined) {
            u.deerSporeTimer -= simDt;
            if (u.deerSporeTimer <= 0) {
              u.deerSporeTimer = 15.0;
              this.sporeStormTimer = 5.0;
              this.spawnFloatingText(WORLD_WIDTH / 2, 190, '✨ 金色孢子風暴！遠距單位命中率下降且全軍降攻！', '#fde047');
              soundEngine.playWarning();
              for (const ally of allies) {
                this.applyStatusDebuff(ally, { atkDownDuration: 5.0, atkDownMult: 0.65 });
              }
            }
          }
        } else if (u.enemyId === 'boss_freemason_god' && !u.godCoreStarted) {
          if (u.leinaAbsorbActiveTimer && u.leinaAbsorbActiveTimer > 0) {
            u.leinaAbsorbActiveTimer = Math.max(0, u.leinaAbsorbActiveTimer - simDt);
          }
          if (u.godPhase === 1 && u.hp <= u.maxHp * 0.65) {
            u.godPhase = 2;
            u.bossPhase = 2;
            this.cameras.main.shake(260, 0.012);
            this.setBossDialogue('共濟之神', '二階段覺醒：重力切換與因果封鎖！');
            soundEngine.playWarning();
          } else if (u.godPhase === 2 && u.hp <= u.maxHp * 0.25) {
            u.godPhase = 3;
            u.bossPhase = 3;
            u.isFlying = false;
            u.y = GROUND_Y;
            this.p3ResonanceActive = true;
            this.cameras.main.shake(320, 0.014);
            this.setBossDialogue('共濟之神', '這就是最終三階段的終末審判…！破曉共鳴軍團迎戰！');
            this.spawnFloatingText(WORLD_WIDTH / 2, 190, '✨ 破曉共鳴覺醒！能量回復速率 +50%！', '#38bdf8');
            soundEngine.playSkill();
            this.pushSnapshot();
          }

          if (u.godPhase === 1) {
            if (u.godLaserTimer !== undefined) {
              u.godLaserTimer -= simDt;
              if (u.godLaserTimer <= 0) {
                u.godLaserTimer = 8.0;
                const laser = this.add.rectangle(WORLD_WIDTH / 2, GROUND_Y - 45, WORLD_WIDTH, 44, 0xfbbf24, 0.45).setDepth(840);
                this.tweens.add({ targets: laser, alpha: 0, duration: 420, onComplete: () => laser.destroy() });
                this.spawnFloatingText(u.x, u.y - 122, '☀ 共濟神輝全場雷射！', '#fbbf24');
                soundEngine.playHit(true);
                for (const ally of allies) {
                  this.damageUnit(ally, computeDamage(u.atk, ally.def, 1.45), -18, false, u);
                }
              }
            }
            if (u.godEliteTimer !== undefined) {
              u.godEliteTimer -= simDt;
              if (u.godEliteTimer <= 0) {
                u.godEliteTimer = 13.0;
                this.spawnEnemy(Math.random() < 0.5 ? 'enemy_freemason_bell' : 'enemy_freemason_otter');
              }
            }
          } else if (u.godPhase === 2) {
            if (u.godFlightCycleTimer !== undefined) {
              u.godFlightCycleTimer -= simDt;
              if (u.godFlightCycleTimer <= 0) {
                u.godFlightCycleTimer = 12.0;
                u.isFlying = !u.isFlying;
                u.y = u.isFlying ? GROUND_Y - 58 : GROUND_Y;
                this.spawnFloatingText(u.x, u.y - 122, u.isFlying ? '🩸 神明升空浮空態！' : '⬇ 神明降臨地面態！', '#38bdf8');
              }
            }
            if (u.godLockTimer !== undefined) {
              u.godLockTimer -= simDt;
              if (u.godLockTimer <= 0 && this.bridge.save.team.length >= 2) {
                u.godLockTimer = 16.0;
                const teamLen = this.bridge.save.team.length;
                const idxA = Math.floor(Math.random() * teamLen);
                let idxB = Math.floor(Math.random() * teamLen);
                if (idxB === idxA) idxB = (idxA + 1) % teamLen;
                this.lockedSlotIndices = [idxA, idxB];
                this.lockedSlotsTimer = 5.0;
                this.spawnFloatingText(WORLD_WIDTH / 2, 195, '🔒 神之鎖格！隨機 2 格出兵欄位封印 5 秒！', '#f43f5e');
                soundEngine.playWarning();
                this.pushSnapshot();
              }
            }
            if (u.godCausalShieldTimer !== undefined) {
              u.godCausalShieldTimer -= simDt;
              if (u.godCausalShieldTimer <= 0) {
                u.godCausalShieldTimer = 20.0;
                u.leinaAbsorbActiveTimer = 3.5;
                this.spawnFloatingText(u.x, u.y - 125, '💠 反相因果盾展開（3.5 秒受傷轉回血）！', '#c084fc');
                soundEngine.playWarning();
              }
            }
          } else if (u.godPhase === 3) {
            if (u.godJudgmentTimer !== undefined) {
              u.godJudgmentTimer -= simDt;
              if (u.godJudgmentTimer <= 0) {
                u.godJudgmentTimer = 14.0;
                this.cameras.main.shake(280, 0.013);
                const wave = this.add.rectangle(WORLD_WIDTH / 2, GROUND_Y - 55, WORLD_WIDTH, 120, 0xf59e0b, 0.32).setDepth(842);
                this.tweens.add({ targets: wave, alpha: 0, duration: 450, onComplete: () => wave.destroy() });
                this.spawnFloatingText(u.x, u.y - 128, '⚡ 終末神罰審判！', '#fde047');
                soundEngine.playHit(true);
                for (const ally of allies) {
                  this.damageUnit(ally, computeDamage(u.atk, ally.def, 1.8), -32, true, u);
                }
              }
            }
          }
        } else if (u.enemyId === 'boss_black_hole') {
          if (u.blackHolePullTimer !== undefined) {
            u.blackHolePullTimer -= simDt;
            if (u.blackHolePullTimer <= 0) {
              u.blackHolePullTimer = 6.0;
              this.cameras.main.shake(220, 0.011);
              this.spawnFloatingText(u.x, u.y - 125, '🕳 事件視界強重力牽引！全軍向黑洞扯近！', '#a855f7');
              this.spawnBurstParticles(u.x - 40, GROUND_Y - 30, 0xa855f7, 22);
              soundEngine.playWarning();
              for (const ally of allies) {
                ally.x = Math.min(u.x - 36, ally.x + 95);
                if (u.x - ally.x <= 185) {
                  this.damageUnit(ally, computeDamage(u.atk, ally.def, 1.35), 0, true, u);
                }
              }
            }
          }
          if (u.blackHoleEnergyTimer !== undefined) {
            u.blackHoleEnergyTimer -= simDt;
            if (u.blackHoleEnergyTimer <= 0) {
              u.blackHoleEnergyTimer = 10.0;
              this.energy = Math.max(0, Math.floor(this.energy * 0.75));
              this.spawnFloatingText(PLAYER_BASE_X + 120, GROUND_Y - 120, '時間畸變！被吞噬 25% 出兵能量！', '#c084fc');
              soundEngine.playWarning();
            }
          }
          if (u.mirrorSpawnTimer !== undefined) {
            u.mirrorSpawnTimer -= simDt;
            if (u.mirrorSpawnTimer <= 0) {
              u.mirrorSpawnTimer = 20.0;
              this.spawnMirrorHero(u.x);
            }
          }
          if (u.angelInflationTimer !== undefined) {
            u.angelInflationTimer -= simDt;
            if (u.angelInflationTimer <= 0) {
              u.angelInflationTimer = 17.0;
              this.deployCostMultiplier = 2;
              this.deployCostInflationTimer = 5.0;
              this.spawnFloatingText(u.x, u.y - 125, '重力扭曲通膨！召喚費用翻倍 5 秒！', '#4ade80');
              this.pushSnapshot();
            }
          }
        }
      }

      const foes = u.side === 'ally' ? enemies : allies;
      const targetBaseX = u.side === 'ally' ? ENEMY_BASE_X - 45 : PLAYER_BASE_X + 45;
      const isBreadEarthquake = u.heroId === 'bread';
      const isStunned = Boolean(u.stunTimer && u.stunTimer > 0) || Boolean(u.leinaWindupTimer && u.leinaWindupTimer > 0) || Boolean(u.godCoreStarted);
      const isRooted = Boolean(u.rootTimer && u.rootTimer > 0);
      const effectiveSpeed = u.speed * (u.slowTimer && u.slowTimer > 0 ? u.slowFactor ?? 0.55 : 1);

      let nearestFoe: UnitEntity | null = null;
      let nearestDist = Infinity;
      for (const foe of foes) {
        if (isBreadEarthquake && foe.isFlying) continue;
        const dist = u.side === 'ally' ? foe.x - u.x : u.x - foe.x;
        if (dist >= -25 && dist < nearestDist) {
          nearestDist = dist;
          nearestFoe = foe;
        }
      }

      const distToBase = u.side === 'ally' ? targetBaseX - u.x : u.x - targetBaseX;
      const inRangeOfFoe = nearestFoe !== null && nearestDist <= u.range;
      const inRangeOfBase = distToBase <= u.range;

      // 坦率的西瓜：一接近即刻自爆造成極高傷害並死亡
      if (u.enemyId === 'enemy_frank_watermelon' && (inRangeOfFoe || inRangeOfBase) && !isStunned) {
        this.cameras.main.shake(220, 0.011);
        this.spawnBurstParticles(u.x, u.y - 24, 0xef4444, 24);
        this.spawnBurstParticles(u.x, u.y - 24, 0x22c55e, 14);
        this.spawnFloatingText(u.x, u.y - 78, '🍉 西瓜自爆大引爆！', '#ef4444');
        soundEngine.playHit(true);
        for (const ally of allies) {
          if (Math.abs(ally.x - u.x) <= u.aoeRadius) {
            this.damageUnit(ally, computeDamage(u.atk, ally.def, 1.0), -36, true, u);
          }
        }
        if (inRangeOfBase) {
          const baseBomb = Math.min(4500, Math.round(u.atk * 0.65));
          this.playerBaseHp = Math.max(0, this.playerBaseHp - baseBomb);
          this.baseHitFlashP = 0.14;
          this.spawnFloatingText(PLAYER_BASE_X, GROUND_Y - 130, `西瓜爆擊主堡 -${baseBomb}！`, '#ef4444');
        }
        u.hp = 0;
        u.koTimer = 0.25;
        this.handleEnemyKilled(u);
        continue;
      }

      if (!isStunned) {
        if (inRangeOfFoe || inRangeOfBase) {
          u.attackTimer -= simDt;
          if (u.attackTimer <= 0) {
            u.attackTimer = 1 / u.attackSpeed;
            u.attackAnimTimer = 0.16;
            if (u.enemyId === 'enemy_monkey') {
              u.x = Math.max(PLAYER_BASE_X + 35, u.x - 36);
              this.spawnFloatingText(u.x, u.y - 54, '🐒 飛撲！', '#ef4444');
            }
            this.performAttack(u, inRangeOfFoe ? nearestFoe : null, !inRangeOfFoe && inRangeOfBase);
          }
        } else if (!isRooted) {
          const dir = u.side === 'ally' ? 1 : -1;
          u.x += dir * effectiveSpeed * simDt;
          u.walkPhase += effectiveSpeed * simDt * 0.14;
        }
      }

      const bob = Math.abs(Math.sin(u.walkPhase)) * 4;
      let lunge = 0;
      if (u.attackAnimTimer > 0) {
        u.attackAnimTimer -= realDt;
        lunge = (u.side === 'ally' ? 1 : -1) * Math.sin((u.attackAnimTimer / 0.16) * Math.PI) * 12;
      }

      const baseVisualY = u.y - (u.isLargeUnit ? (u.isBoss ? 58 : 38) : u.isFlying ? 28 : 24);
      u.sprite.x = u.x + lunge;
      u.sprite.y = baseVisualY - bob;
      u.sprite.setDepth(10 + Math.round(u.y));

      const barW = u.isBoss ? 90 : u.isLargeUnit ? 62 : 42;
      const barY = u.sprite.y - (u.isBoss ? 86 : u.isLargeUnit ? 62 : 44);
      u.hpBarBg.x = u.sprite.x;
      u.hpBarBg.y = barY;
      u.hpBarFill.x = u.sprite.x - barW / 2;
      u.hpBarFill.y = barY;
      u.hpBarFill.width = Math.max(0, barW * (u.hp / u.maxHp));

      const badgeLabel = this.formatStatusBadges(u);
      if (badgeLabel) {
        u.statusText.setText(badgeLabel);
        u.statusText.setPosition(u.sprite.x, barY - 12);
        u.statusText.setVisible(true);
      } else {
        u.statusText.setVisible(false);
      }
    }
  }

  private performAttack(attacker: UnitEntity, target: UnitEntity | null, hitBase: boolean): void {
    const isRanged = attacker.range > 100;
    const atkDownMul = attacker.atkDownTimer && attacker.atkDownTimer > 0 ? attacker.atkDownMult ?? 0.65 : 1;
    const effectiveAtk = attacker.atk * attacker.atkBuffMult * atkDownMul;

    // LBY rapid consecutive double-hit combo!
    if (attacker.heroId === 'lby') {
      if (target) {
        const dmg1 = computeDamage(effectiveAtk, target.def, 1);
        this.damageUnit(target, dmg1, 6, false);
        this.time.delayedCall(95, () => {
          if (this.outcome !== 'playing' || this.isPaused || attacker.koTimer > 0) return;
          if (target.koTimer === 0 && target.hp > 0) {
            const dmg2 = computeDamage(effectiveAtk, target.def, 0.8);
            this.damageUnit(target, dmg2, 8, true);
          }
        });
      } else if (hitBase) {
        const b1 = Math.max(8, Math.round(effectiveAtk * 0.9));
        const b2 = Math.max(6, Math.round(effectiveAtk * 0.75));
        this.enemyBaseHp = Math.max(0, this.enemyBaseHp - (b1 + b2));
        this.baseHitFlashE = 0.09;
        this.spawnFloatingText(ENEMY_BASE_X, GROUND_Y - 130, `連攻 -${b1} -${b2}`, '#67e8f9');
      }
      soundEngine.playHit(false);
      return;
    }

    // 共產三人幫: rapid 3-hit melee combo
    if (attacker.enemyId === 'enemy_communist_trio') {
      if (target) {
        const dmg1 = computeDamage(effectiveAtk, target.def, 0.72);
        this.damageUnit(target, dmg1, -5, false);
        this.time.delayedCall(80, () => {
          if (this.outcome !== 'playing' || this.isPaused || attacker.koTimer > 0) return;
          if (target.koTimer === 0 && target.hp > 0) {
            const dmg2 = computeDamage(effectiveAtk, target.def, 0.65);
            this.damageUnit(target, dmg2, -5, false);
          }
        });
        this.time.delayedCall(160, () => {
          if (this.outcome !== 'playing' || this.isPaused || attacker.koTimer > 0) return;
          if (target.koTimer === 0 && target.hp > 0) {
            const dmg3 = computeDamage(effectiveAtk, target.def, 0.78);
            this.damageUnit(target, dmg3, -8, true);
          }
        });
      } else if (hitBase) {
        const baseTriDmg = Math.max(12, Math.round(effectiveAtk * 1.4));
        this.playerBaseHp = Math.max(0, this.playerBaseHp - baseTriDmg);
        this.baseHitFlashP = 0.09;
        this.spawnFloatingText(PLAYER_BASE_X, GROUND_Y - 130, `三人連擊 -${baseTriDmg}`, '#f87171');
      }
      soundEngine.playHit(false);
      return;
    }

    if (this.sporeStormTimer > 0 && attacker.side === 'ally' && isRanged && Math.random() < 0.35) {
      this.spawnFloatingText(attacker.x, attacker.y - 54, '孢子致盲 MISS!', '#fde047');
      return;
    }

    if (isRanged && target) {
      let projKey = 'proj_star';
      if (attacker.side === 'enemy') {
        projKey =
          attacker.enemyId === 'enemy_ufo'
            ? 'proj_arrow'
            : attacker.enemyId === 'enemy_big_ufo'
              ? 'proj_big_arrow'
              : attacker.enemyId === 'enemy_donation_box' || attacker.enemyId === 'enemy_freemason_bell'
                ? 'proj_white_ball'
                : attacker.enemyId === 'enemy_tiger_lizard'
                  ? 'proj_poison_wave'
                  : attacker.enemyId === 'enemy_alton'
                    ? 'proj_cannon'
                    : attacker.enemyId === 'enemy_sky_jellyfish'
                      ? 'proj_jelly_wave'
                      : attacker.enemyId === 'enemy_freemason_storm'
                        ? 'proj_storm_bolt'
                        : attacker.enemyId === 'enemy_5g_walker' || attacker.enemyId === 'enemy_freemason_pigman'
                          ? 'proj_5g_wave'
                          : attacker.enemyId === 'enemy_nanliang_lew'
                            ? 'proj_coin'
                            : 'proj_void';
      } else {
        projKey =
          attacker.heroId === 'sub'
            ? 'proj_arrow'
            : attacker.heroId === 'leina'
              ? 'proj_magic_orb'
              : attacker.heroId === 'zzz'
                ? 'proj_bullet'
                : attacker.heroId === 'liuuuu'
                  ? 'proj_orb'
                  : attacker.heroId === 'wf'
                    ? 'proj_bolt'
                    : attacker.heroId === 'azhuang'
                      ? 'proj_azhuang_wave'
                      : attacker.heroId === 'mostly_none'
                        ? 'proj_mostly_none'
                        : attacker.heroId === 'hero_0807kcb'
                          ? 'proj_chicken'
                          : attacker.heroId === 'tempest'
                            ? 'proj_smoke'
                            : 'proj_star';
      }

      const sprite = this.add.image(attacker.x, attacker.y - 26, projKey).setDepth(800);
      const dx = target.x - attacker.x;
      const dy = target.y - 26 - (attacker.y - 26);
      const dist = Math.max(1, Math.hypot(dx, dy));
      const spd =
        attacker.heroId === 'zzz'
          ? 620
          : attacker.enemyId === 'enemy_alton' || attacker.enemyId === 'enemy_freemason_storm'
            ? 580
            : attacker.enemyId === 'enemy_donation_box'
              ? 540
              : attacker.enemyId === 'enemy_big_ufo'
                ? 520
                : 460;
      const dmg = computeDamage(effectiveAtk, target.def, 1);

      if (attacker.enemyId === 'enemy_alien') {
        this.spawnBurstParticles(attacker.x - 16, attacker.y - 26, 0xbef264, 6);
      } else if (attacker.enemyId === 'enemy_chimney_god') {
        this.spawnBurstParticles(target.x, target.y - 20, 0x84cc16, 8);
      } else if (attacker.enemyId === 'enemy_tiger_lizard') {
        this.spawnBurstParticles(attacker.x - 14, attacker.y - 26, 0xa3e635, 6);
      } else if (attacker.enemyId === 'enemy_sky_jellyfish') {
        this.spawnBurstParticles(attacker.x - 16, attacker.y - 26, 0xe879f9, 6);
      } else if (attacker.enemyId === 'enemy_freemason_storm') {
        this.spawnBurstParticles(attacker.x - 16, attacker.y - 26, 0x6ee7b7, 7);
      } else if (attacker.enemyId === 'enemy_5g_walker') {
        this.spawnBurstParticles(attacker.x - 16, attacker.y - 42, 0x22d3ee, 8);
      } else if (attacker.heroId === 'azhuang') {
        this.spawnBurstParticles(attacker.x + 18, attacker.y - 26, 0x2dd4bf, 6);
      } else if (attacker.heroId === 'hero_0807kcb') {
        this.spawnBurstParticles(attacker.x + 16, attacker.y - 26, 0xf97316, 6);
      } else if (attacker.heroId === 'tempest') {
        this.spawnBurstParticles(attacker.x + 16, attacker.y - 26, 0x14b8a6, 6);
      } else if (attacker.enemyId === 'enemy_nanliang_lew') {
        this.spawnBurstParticles(attacker.x - 16, attacker.y - 26, 0xfacc15, 7);
      }

      const isPoisonWave = attacker.enemyId === 'enemy_tiger_lizard';
      const is5gWave = attacker.enemyId === 'enemy_5g_walker';
      const isChickenBurn = attacker.heroId === 'hero_0807kcb';
      const isSmokeDebuff = attacker.heroId === 'tempest';
      const isVolcanicAshSlow = attacker.enemyId === 'enemy_volcanic_ash';
      const isBellStun = attacker.enemyId === 'enemy_freemason_bell';
      this.projectiles.push({
        sprite,
        side: attacker.side,
        sourceUnit: attacker,
        x: attacker.x,
        y: attacker.y - 26,
        targetX: target.x,
        vx: (dx / dist) * spd,
        vy: (dy / dist) * spd,
        damage: dmg,
        aoeRadius: attacker.aoeRadius,
        isPoisonWave,
        poisonDps: isPoisonWave ? Math.max(12, Math.round(effectiveAtk * 0.35)) : undefined,
        is5gWave,
        isChickenBurn,
        burnDps: isChickenBurn ? Math.max(45, Math.round(effectiveAtk * 0.95)) : undefined,
        isSmokeDebuff,
        isVolcanicAshSlow,
        isBellStun,
        life: 1.5,
      });
      return;
    }

    if (target) {
      if (attacker.side === 'ally' && this.heroHasTag(attacker.heroId, '清毒液')) {
        this.clearPoisonPuddlesNear(attacker.x, 180);
        this.clearPoisonPuddlesNear(target.x, 160);
      }

      const isCrit = attacker.heroId === 'nanaya' || (attacker.heroId === 'derek' && Math.random() < 0.28);
      const isBread = attacker.heroId === 'bread';
      const mult = isCrit ? 1.75 : 1;
      if (isBread) {
        const quakeRing = this.add.ellipse(target.x, GROUND_Y + 6, attacker.aoeRadius * 1.4, 24, 0xfbbf24, 0.36).setDepth(790);
        this.tweens.add({
          targets: quakeRing,
          alpha: 0,
          scaleX: 1.25,
          scaleY: 1.35,
          duration: 280,
          onComplete: () => quakeRing.destroy(),
        });
        this.cameras.main.shake(80, 0.004);
      } else if (attacker.heroId === 'forever_tomorrow') {
        this.spawnBurstParticles(target.x, target.y - 24, 0xf472b6, 6);
        this.spawnBurstParticles(target.x, target.y - 24, 0x38bdf8, 5);
      } else if (attacker.enemyId === 'boss_yuannan_dragon') {
        this.spawnBurstParticles(target.x, target.y - 24, 0xbe185d, 8);
      }

      if (attacker.aoeRadius > 0) {
        const foes = this.units.filter(
          (u) =>
            u.side !== attacker.side &&
            u.koTimer === 0 &&
            !u.isRocket &&
            !(isBread && u.isFlying) &&
            Math.abs(u.x - target.x) <= attacker.aoeRadius,
        );
        const kb =
          attacker.heroId === 'chenchen'
            ? 24
            : attacker.enemyId === 'enemy_freemason_turtle'
              ? -52
              : attacker.side === 'ally'
                ? 14
                : -14;
        foes.forEach((f) => {
          const dmg = computeDamage(effectiveAtk, f.def, mult);
          this.damageUnit(f, dmg, kb, isCrit, attacker);
          if ((attacker.enemyId === 'enemy_freemason_filth' || attacker.enemyId === 'enemy_freemason_snake') && f.koTimer === 0) {
            this.applyStatusDebuff(f, {
              poisonDuration: 4.5,
              poisonDps: Math.max(22, Math.round(effectiveAtk * 0.38)),
            });
          } else if (attacker.enemyId === 'enemy_freemason_eraser' && f.koTimer === 0) {
            this.applyStatusDebuff(f, { slowDuration: 4.0, slowFactor: 0.45 });
          } else if (attacker.enemyId === 'enemy_yeti' && f.koTimer === 0) {
            this.applyStatusDebuff(f, {
              slowDuration: 3.5,
              slowFactor: 0.52,
              poisonDuration: 4.0,
              poisonDps: Math.max(15, Math.round(effectiveAtk * 0.25)),
            });
          }
        });
      } else {
        const dmg = computeDamage(effectiveAtk, target.def, mult);
        const kb =
          attacker.heroId === 'wujim' || attacker.heroId === 'patrick'
            ? 18
            : attacker.enemyId === 'enemy_freemason_turtle'
              ? -52
              : attacker.side === 'ally'
                ? 8
                : -8;
        this.damageUnit(target, dmg, kb, isCrit, attacker);
        if ((attacker.enemyId === 'enemy_freemason_filth' || attacker.enemyId === 'enemy_freemason_snake') && target.koTimer === 0) {
          this.applyStatusDebuff(target, {
            poisonDuration: 4.5,
            poisonDps: Math.max(22, Math.round(effectiveAtk * 0.38)),
          });
        } else if (attacker.enemyId === 'enemy_freemason_eraser' && target.koTimer === 0) {
          this.applyStatusDebuff(target, { slowDuration: 4.0, slowFactor: 0.45 });
        } else if (attacker.enemyId === 'enemy_yeti' && target.koTimer === 0) {
          this.applyStatusDebuff(target, {
            slowDuration: 3.5,
            slowFactor: 0.52,
            poisonDuration: 4.0,
            poisonDps: Math.max(15, Math.round(effectiveAtk * 0.25)),
          });
        }
      }
      if (attacker.enemyId === 'enemy_shopping_bag') {
        this.energy = Math.max(0, this.energy - 5);
        this.spawnFloatingText(attacker.x, attacker.y - 54, '-5 能量', '#c084fc');
      }
      soundEngine.playHit(attacker.isBoss || isCrit || isBread);
    } else if (hitBase) {
      const baseCrit = attacker.heroId === 'nanaya';
      const baseDmg = Math.max(8, Math.round(effectiveAtk * (baseCrit ? 1.5 : 0.85)));
      if (attacker.side === 'ally') {
        this.enemyBaseHp = Math.max(0, this.enemyBaseHp - baseDmg);
        this.baseHitFlashE = 0.08;
        this.spawnFloatingText(ENEMY_BASE_X, GROUND_Y - 130, baseCrit ? `爆擊 -${baseDmg}!` : `-${baseDmg}`, '#fbbf24');
      } else {
        this.playerBaseHp = Math.max(0, this.playerBaseHp - baseDmg);
        this.baseHitFlashP = 0.08;
        this.cameras.main.shake(90, 0.004);
        this.spawnFloatingText(PLAYER_BASE_X, GROUND_Y - 130, `-${baseDmg}`, '#f87171');
        if (attacker.enemyId === 'enemy_shopping_bag') {
          this.energy = Math.max(0, this.energy - 5);
          this.spawnFloatingText(attacker.x, attacker.y - 54, '-5 能量', '#c084fc');
        }
      }
      soundEngine.playHit(true);
    }
  }

  private startAngelEyeDeathCountdown(boss: UnitEntity): void {
    boss.deathCountdownStarted = true;
    boss.deathCountdownTimer = 3.0;
    boss.hp = 1;
    boss.leinaWindupDmg = 0;
    boss.damageReduction = boss.enemyId === 'boss_blood_moon' ? 0.25 : 1;
    this.cameras.main.shake(260, 0.012);
    soundEngine.playWarning();
    const label = boss.enemyId === 'boss_blood_moon' ? '🩸 血月瀕死暴走 3 秒倒數！持續集火可打斷！' : '天使之眼啟動 3 秒同歸於盡倒數！';
    this.spawnFloatingText(boss.x, boss.y - 118, label, '#ef4444');
    this.pushSnapshot();
  }

  private detonateAngelEyeFinalExplosion(boss: UnitEntity, allies: UnitEntity[]): void {
    this.cameras.main.shake(380, 0.018);
    const boomFlash = this.add
      .rectangle(WORLD_WIDTH / 2, WORLD_HEIGHT / 2, WORLD_WIDTH, WORLD_HEIGHT, 0xef4444, 0.48)
      .setDepth(995);
    this.tweens.add({
      targets: boomFlash,
      alpha: 0,
      duration: 460,
      onComplete: () => boomFlash.destroy(),
    });
    this.spawnBurstParticles(boss.x, boss.y - 35, 0xef4444, 34);
    this.spawnBurstParticles(boss.x, boss.y - 35, 0xfacc15, 22);
    this.spawnFloatingText(boss.x, boss.y - 120, '天使之眼・同歸於盡大引爆！', '#ef4444');
    soundEngine.playHit(true);

    for (const ally of allies) {
      if (ally.koTimer > 0 || ally.isRocket) continue;
      const blastDmg = computeDamage(boss.atk, ally.def, 2.8);
      this.damageUnit(ally, blastDmg, -45, true, boss);
    }

    boss.deathCountdownStarted = false;
    boss.deathCountdownTimer = 0;
    boss.hp = 0;
    boss.koTimer = 0.35;
    this.handleEnemyKilled(boss);
  }

  private checkHalfHpPassives(target: UnitEntity): void {
    // 扛者十字架的湯瑪斯(紫色人): 血量低於 500 (或半血) 時啟動 50% 減傷防護罩
    if (
      target.enemyId === 'enemy_cross_thomas' &&
      !target.crossShieldTriggered &&
      target.hp > 0 &&
      target.hp < Math.max(500, Math.round(target.maxHp * 0.5))
    ) {
      target.crossShieldTriggered = true;
      target.damageReduction = 0.5;
      this.spawnFloatingText(target.x, target.y - 78, '紫色十字架防護罩！減傷 50%！', '#c084fc');
      this.spawnBurstParticles(target.x, target.y - 30, 0xa855f7, 16);
      soundEngine.playSkill();
    }

    // Liuuuu: 被打成半血時攻擊力 x3
    if (
      target.heroId === 'liuuuu' &&
      !target.liuuuuBerserkTriggered &&
      target.hp > 0 &&
      target.hp <= target.maxHp * 0.5
    ) {
      target.liuuuuBerserkTriggered = true;
      target.atk = Math.round(target.atk * 3);
      this.spawnFloatingText(target.x, target.y - 72, '半血復仇怒火！攻擊 x3！', '#f43f5e');
      this.spawnBurstParticles(target.x, target.y - 24, 0xf43f5e, 14);
      soundEngine.playSkill();
    }

    // Omg: 被打成半血時自動回復成滿血一次
    if (
      target.heroId === 'omg' &&
      !target.omgReviveUsed &&
      target.hp > 0 &&
      target.hp <= target.maxHp * 0.5
    ) {
      target.omgReviveUsed = true;
      target.hp = target.maxHp;
      this.spawnFloatingText(target.x, target.y - 72, '半血觸發！自動回復滿血！', '#4ade80');
      this.spawnBurstParticles(target.x, target.y - 24, 0x4ade80, 14);
      soundEngine.playSkill();
    }
  }

  private damageUnit(
    target: UnitEntity,
    dmg: number,
    knockbackX: number,
    isCrit = false,
    sourceUnit?: UnitEntity,
  ): void {
    if (target.koTimer > 0 || target.isRocket) return;

    if (target.damageReduction >= 1) {
      target.hitFlashTimer = 0.05;
      this.spawnFloatingText(
        target.x,
        target.y - (target.isBoss ? 86 : 48),
        target.deathCountdownStarted ? '倒數引爆中！' : '無敵！',
        target.deathCountdownStarted ? '#ef4444' : '#38bdf8',
      );
      return;
    }

    let adjustedDmg = dmg;
    if (sourceUnit?.side === 'ally' && sourceUnit.heroId === 'leina' && target.enemyId === 'boss_dark_leina') {
      adjustedDmg = Math.round(adjustedDmg * 3);
    } else if (sourceUnit?.side === 'ally' && sourceUnit.heroId === 'game' && target.enemyId === 'boss_freemason_god') {
      adjustedDmg = Math.round(adjustedDmg * 1.5);
    }

    const isShieldBreaker = Boolean(
      sourceUnit?.side === 'ally' && this.heroHasTag(sourceUnit.heroId, '破盾'),
    );

    // 破盾標籤：無視 50% 敵方減傷罩，並對護盾造成雙倍傷害
    const effectiveDr =
      target.damageReduction > 0
        ? isShieldBreaker
          ? target.damageReduction * 0.5
          : target.damageReduction
        : 0;
    let remaining = effectiveDr > 0 ? Math.max(1, Math.round(adjustedDmg * (1 - effectiveDr))) : adjustedDmg;

    // 吸星大法 / 反相因果盾：傷害 1:1 轉成回血
    if (target.leinaAbsorbActiveTimer && target.leinaAbsorbActiveTimer > 0) {
      target.hp = Math.min(target.maxHp, target.hp + remaining);
      target.hitFlashTimer = 0.05;
      this.spawnFloatingText(target.x, target.y - 98, `🟣吸星回血 +${remaining}`, '#e879f9');
      return;
    }

    // 黑化的蕾娜前搖打斷判定
    if (target.enemyId === 'boss_dark_leina' && target.leinaWindupTimer && target.leinaWindupTimer > 0) {
      target.leinaWindupDmg = (target.leinaWindupDmg ?? 0) + remaining;
      if (target.leinaWindupDmg >= 12000) {
        target.leinaWindupTimer = 0;
        target.leinaWindupDmg = 0;
        target.stunTimer = 3.0;
        const breakDmg = Math.round(target.maxHp * 0.05);
        target.hp = Math.max(1, target.hp - breakDmg);
        this.cameras.main.shake(220, 0.01);
        soundEngine.playSkill();
        this.spawnFloatingText(target.x, target.y - 125, `⚡ 破防打斷！暈眩3秒 -${breakDmg.toLocaleString()}！`, '#fde047');
        this.setBossDialogue('黑化的蕾娜', '唔…竟然打斷了我的吸星詠唱…！');
      }
    }

    // 血月 3 秒倒數打斷判定
    if (target.enemyId === 'boss_blood_moon' && target.deathCountdownStarted) {
      target.leinaWindupDmg = (target.leinaWindupDmg ?? 0) + remaining;
      this.spawnFloatingText(target.x, target.y - 96, `打斷輸出 -${remaining}`, '#fde047');
      if (target.leinaWindupDmg >= 16000) {
        target.deathCountdownStarted = false;
        target.hp = 0;
        target.koTimer = 0.35;
        this.spawnFloatingText(target.x, target.y - 120, '💥 爆破成功打斷！血月殞落！', '#fde047');
        this.handleEnemyKilled(target);
      }
      return;
    }

    if (target.shieldAmount > 0) {
      if (isShieldBreaker) {
        const shieldHit = remaining * 2;
        const absorbed = Math.min(target.shieldAmount, shieldHit);
        target.shieldAmount -= absorbed;
        remaining = Math.max(0, Math.round((shieldHit - absorbed) / 2));
        this.spawnFloatingText(target.x, target.y - 68, '破盾！', '#38bdf8');
      } else {
        const absorbed = Math.min(target.shieldAmount, remaining);
        target.shieldAmount -= absorbed;
        remaining -= absorbed;
      }

      if (target.enemyId === 'boss_freemason_god' && target.godCoreStarted && target.shieldAmount <= 0) {
        target.godCoreStarted = false;
        target.hp = 0;
        target.koTimer = 0.35;
        this.cameras.main.shake(340, 0.015);
        this.spawnFloatingText(target.x, target.y - 128, '☀ 神之核心擊碎！共濟之神徹底殞落！', '#fde047');
        this.handleEnemyKilled(target);
        return;
      }
    }

    if (target.godCoreStarted) return;

    target.hp -= remaining;
    target.hitFlashTimer = 0.07;

    if (knockbackX !== 0) {
      const actualKb = knockbackX * (1 - target.knockbackResist);
      target.x = Phaser.Math.Clamp(target.x + actualKb, PLAYER_BASE_X + 20, ENEMY_BASE_X - 20);
    }

    this.spawnFloatingText(
      target.x,
      target.y - (target.isBoss ? 86 : target.isLargeUnit ? 62 : 48),
      isCrit ? `爆擊 -${remaining}!` : `-${remaining}`,
      isCrit ? '#fde047' : target.side === 'enemy' ? '#ffffff' : '#fca5a5',
    );
    this.spawnBurstParticles(target.x, target.y - 24, target.side === 'enemy' ? 0xfbbf24 : 0xef4444, 5);

    this.checkHalfHpPassives(target);

    if (target.reflectRatio && remaining > 0 && sourceUnit && sourceUnit.koTimer === 0 && !sourceUnit.isRocket) {
      const reflectedDmg = Math.max(4, Math.round(remaining * target.reflectRatio));
      this.spawnFloatingText(sourceUnit.x, sourceUnit.y - 68, `反傷 -${reflectedDmg}`, '#facc15');
      this.damageUnit(sourceUnit, reflectedDmg, 0, false, undefined);
    }

    if (target.hp <= 0) {
      if ((target.enemyId === 'boss_angel_eye' || target.enemyId === 'boss_blood_moon') && !target.deathCountdownStarted) {
        this.startAngelEyeDeathCountdown(target);
        return;
      }
      if (target.enemyId === 'boss_freemason_god' && !target.godCoreStarted) {
        target.godCoreStarted = true;
        target.godCoreTimer = 5.0;
        target.hp = 1;
        target.shieldAmount = 50000;
        this.cameras.main.shake(260, 0.012);
        soundEngine.playWarning();
        this.spawnFloatingText(target.x, target.y - 125, '⚡ 神之核心鎖血啟動！5秒內打破 50,000 護盾！', '#fde047');
        this.setBossDialogue('共濟之神', '別想這麼輕易終結本神！神之核心展開！！');
        return;
      }
      target.hp = 0;
      target.koTimer = 0.35;
      this.handleEnemyKilled(target);
    }
  }

  private updateProjectiles(simDt: number): void {
    for (let i = this.projectiles.length - 1; i >= 0; i--) {
      const p = this.projectiles[i];
      p.life -= simDt;
      if (p.gravity) {
        p.vy += p.gravity * simDt;
      }
      p.x += p.vx * simDt;
      p.y += p.vy * simDt;
      p.sprite.x = p.x;
      p.sprite.y = p.y;

      // WF Bomb projectile explodes on enemy contact or ground landing
      if (p.isBomb) {
        const foes = this.units.filter((u) => u.side === 'enemy' && u.koTimer === 0);
        const hitEnemy = foes.some((f) => Math.abs(f.x - p.x) <= 28 && Math.abs(f.y - 24 - p.y) <= 45);
        const hitGround = p.y >= GROUND_Y - 12 || p.x >= p.targetX;

        if (hitEnemy || hitGround || p.life <= 0) {
          for (const areaFoe of foes) {
            if (Math.abs(areaFoe.x - p.x) <= p.aoeRadius) {
              const dmg = computeDamage(p.damage, areaFoe.def, 1);
              this.damageUnit(areaFoe, dmg, 24, true);
            }
          }
          if (Math.abs(ENEMY_BASE_X - p.x) <= p.aoeRadius) {
            const baseBombDmg = Math.max(25, Math.round(p.damage * 0.7));
            this.enemyBaseHp = Math.max(0, this.enemyBaseHp - baseBombDmg);
            this.baseHitFlashE = 0.1;
            this.spawnFloatingText(ENEMY_BASE_X, GROUND_Y - 130, `轟炸 -${baseBombDmg}`, '#fb923c');
          }
          this.cameras.main.shake(95, 0.004);
          this.spawnBurstParticles(p.x, p.y, 0xf97316, 16);
          soundEngine.playHit(true);
          p.sprite.destroy();
          this.projectiles.splice(i, 1);
        }
        continue;
      }

      let hit = false;
      const foes = this.units.filter((u) => u.side !== p.side && u.koTimer === 0 && !u.isRocket);
      for (const foe of foes) {
        if (Math.abs(foe.x - p.x) <= 26) {
          hit = true;
          if (p.aoeRadius > 0) {
            for (const areaFoe of foes) {
              if (Math.abs(areaFoe.x - p.x) <= p.aoeRadius) {
                this.damageUnit(areaFoe, p.damage, p.side === 'ally' ? 10 : -10, p.isCrit, p.sourceUnit);
                if (p.isPoisonWave && p.poisonDps && areaFoe.koTimer === 0) {
                  this.applyStatusDebuff(areaFoe, { poisonDuration: 4.0, poisonDps: p.poisonDps });
                }
                if (p.is5gWave && areaFoe.koTimer === 0) {
                  this.applyStatusDebuff(areaFoe, { stunDuration: 1.35, atkDownDuration: 4.5, atkDownMult: 0.65 });
                }
                if (p.isChickenBurn && p.burnDps && areaFoe.koTimer === 0) {
                  areaFoe.burnTimer = Math.max(areaFoe.burnTimer ?? 0, 5.0);
                  areaFoe.burnTickTimer = areaFoe.burnTickTimer ?? 0.8;
                  areaFoe.burnDps = Math.max(areaFoe.burnDps ?? 0, p.burnDps);
                }
                if (p.isSmokeDebuff && areaFoe.koTimer === 0) {
                  this.applyStatusDebuff(areaFoe, {
                    poisonDuration: 5.0,
                    poisonDps: Math.max(30, Math.round(p.damage * 0.45)),
                    slowDuration: 4.5,
                    slowFactor: 0.48,
                  });
                }
                if (p.isVolcanicAshSlow && areaFoe.koTimer === 0) {
                  this.applyStatusDebuff(areaFoe, { slowDuration: 3.5, slowFactor: 0.5 });
                }
                if (p.isBellStun && areaFoe.koTimer === 0) {
                  this.applyStatusDebuff(areaFoe, { stunDuration: 3.0 });
                }
              }
            }
          } else {
            this.damageUnit(foe, p.damage, p.side === 'ally' ? 6 : -6, p.isCrit, p.sourceUnit);
            if (p.isPoisonWave && p.poisonDps && foe.koTimer === 0) {
              this.applyStatusDebuff(foe, { poisonDuration: 4.0, poisonDps: p.poisonDps });
            }
            if (p.is5gWave && foe.koTimer === 0) {
              this.applyStatusDebuff(foe, { stunDuration: 1.35, atkDownDuration: 4.5, atkDownMult: 0.65 });
            }
            if (p.isChickenBurn && p.burnDps && foe.koTimer === 0) {
              foe.burnTimer = Math.max(foe.burnTimer ?? 0, 5.0);
              foe.burnTickTimer = foe.burnTickTimer ?? 0.8;
              foe.burnDps = Math.max(foe.burnDps ?? 0, p.burnDps);
            }
            if (p.isSmokeDebuff && foe.koTimer === 0) {
              this.applyStatusDebuff(foe, {
                poisonDuration: 5.0,
                poisonDps: Math.max(30, Math.round(p.damage * 0.45)),
                slowDuration: 4.5,
                slowFactor: 0.48,
              });
            }
            if (p.isVolcanicAshSlow && foe.koTimer === 0) {
              this.applyStatusDebuff(foe, { slowDuration: 3.5, slowFactor: 0.5 });
            }
            if (p.isBellStun && foe.koTimer === 0) {
              this.applyStatusDebuff(foe, { stunDuration: 3.0 });
            }
          }
          soundEngine.playHit(false);
          break;
        }
      }

      if (hit || p.life <= 0) {
        p.sprite.destroy();
        this.projectiles.splice(i, 1);
      }
    }
  }

  private spawnBurstParticles(x: number, y: number, color: number, count: number): void {
    for (let i = 0; i < count; i++) {
      const p = this.add.circle(x, y, 3.2, color, 0.9).setDepth(820);
      const angle = Math.random() * Math.PI * 2;
      const dist = 16 + Math.random() * 28;
      this.tweens.add({
        targets: p,
        x: x + Math.cos(angle) * dist,
        y: y + Math.sin(angle) * dist - 8,
        alpha: 0,
        scale: 0.2,
        duration: 280,
        onComplete: () => p.destroy(),
      });
    }
  }

  private spawnFloatingText(x: number, y: number, label: string, color: string): void {
    const text = this.add
      .text(x, y, label, {
        fontFamily: 'Noto Sans TC, sans-serif',
        fontSize: '15px',
        fontStyle: 'bold',
        color,
        stroke: '#0f172a',
        strokeThickness: 3,
      })
      .setOrigin(0.5)
      .setDepth(950);
    this.floatingTexts.push({ text, vy: -34, life: 0.65 });
  }

  private updateFloatingTexts(dt: number): void {
    for (let i = this.floatingTexts.length - 1; i >= 0; i--) {
      const ft = this.floatingTexts[i];
      ft.life -= dt;
      ft.text.y += ft.vy * dt;
      ft.text.alpha = Math.max(0, ft.life / 0.65);
      if (ft.life <= 0) {
        ft.text.destroy();
        this.floatingTexts.splice(i, 1);
      }
    }
  }

  private finishBattle(result: 'victory' | 'defeat'): void {
    this.outcome = result;
    this.deployCostMultiplier = 1;
    this.deployCostInflationTimer = 0;
    this.shuffledSlotOrder = undefined;
    this.shuffleTimer = 0;
    this.lockedSlotIndices = [];
    this.lockedSlotsTimer = 0;
    this.sporeStormTimer = 0;
    this.p3ResonanceActive = false;
    this.cameras.main.shake(280, 0.012);
    if (result === 'victory') {
      soundEngine.playVictory();
      this.spawnBurstParticles(ENEMY_BASE_X, GROUND_Y - 70, 0xfacc15, 24);
    } else {
      soundEngine.playDefeat();
      this.spawnBurstParticles(PLAYER_BASE_X, GROUND_Y - 70, 0xef4444, 24);
    }
    this.pushSnapshot();

    const hpRatio = Math.max(0, this.playerBaseHp / this.playerBaseMaxHp);
    this.bridge.onBattleEnd({
      outcome: result,
      stageId: this.bridge.stage.id,
      elapsedSec: Math.round(this.elapsedSec),
      rating: computeBattleRating(hpRatio, this.elapsedSec),
      unitsDeployed: Array.from(new Set(this.unitsDeployed)),
      enemiesDefeated: this.enemiesDefeated,
      playerHpRatio: hpRatio,
      infiniteWave: this.bridge.stage.isInfiniteMode ? this.infiniteWave : undefined,
    });
  }

  private pushSnapshot(): void {
    const metaCapLv = this.bridge.save.resources.energyCapLevel;
    const activeBosses = this.units.filter((u) => u.isBoss && u.koTimer === 0);
    const boss = activeBosses[0];
    const bossLabel = boss
      ? activeBosses.length > 1
        ? `${boss.name}（場上共 ${activeBosses.length} 隻BOSS）`
        : boss.name
      : undefined;

    let bossWindupLabel: string | undefined;
    let bossWindupProgress: number | undefined;
    if (boss) {
      if (boss.leinaWindupTimer && boss.leinaWindupTimer > 0) {
        bossWindupLabel = '吸星大法詠唱中（集火可打斷）';
        bossWindupProgress = Number(Math.min(1, (boss.leinaWindupDmg ?? 0) / 12000).toFixed(2));
      } else if (boss.godCoreStarted) {
        bossWindupLabel = `神之核心鎖血護盾 (${Math.ceil(boss.godCoreTimer ?? 0)}s)`;
        bossWindupProgress = Number(Math.max(0, Math.min(1, boss.shieldAmount / 50000)).toFixed(2));
      } else if (boss.deerChargeWindup !== undefined && boss.deerChargeWindup <= 2.0) {
        bossWindupLabel = '鹿角狂野衝撞準備中！';
        bossWindupProgress = Number(((2.0 - boss.deerChargeWindup) / 2.0).toFixed(2));
      }
    }

    const bossBarSegments = boss
      ? boss.enemyId === 'boss_freemason_god'
        ? 4
        : boss.enemyId === 'boss_black_hole'
          ? 5
          : 1
      : undefined;
    const bossBarLayerIndex =
      boss && bossBarSegments && bossBarSegments > 1
        ? Math.min(bossBarSegments - 1, Math.max(0, Math.floor(((boss.hp - 1) / boss.maxHp) * bossBarSegments)))
        : undefined;

    this.bridge.onSnapshot({
      playerBaseHp: Math.round(this.playerBaseHp),
      playerBaseMaxHp: this.playerBaseMaxHp,
      enemyBaseHp: Math.round(this.enemyBaseHp),
      enemyBaseMaxHp: this.enemyBaseMaxHp,
      energy: Math.floor(this.energy),
      maxEnergy: getInitialBattleMaxEnergy(metaCapLv, this.energyLevel),
      energyLevel: this.energyLevel,
      energyUpgradeCost: getInBattleEnergyUpgradeCost(this.energyLevel),
      elapsedSec: Math.floor(this.elapsedSec),
      cooldowns: { ...this.cooldowns },
      activeSkillCooldown: Number(this.activeSkillCooldown.toFixed(1)),
      activeSkillMaxCooldown: this.activeSkillMaxCooldown,
      allyCount: this.units.filter((u) => u.side === 'ally' && u.koTimer === 0).length,
      enemyCount: this.units.filter((u) => u.side === 'enemy' && u.koTimer === 0).length,
      bossActive: Boolean(boss),
      bossName: bossLabel,
      bossHp: boss ? Math.round(boss.hp) : undefined,
      bossMaxHp: boss?.maxHp,
      bossPhase: boss?.bossPhase,
      bossShieldActive: Boolean(boss?.darkShieldState === 'defending' || boss?.crossShieldTriggered || (boss?.shieldAmount ?? 0) > 0),
      bossInvincibleActive: boss?.britishInvincibleState === 'active',
      bossFlyingActive: Boolean(boss?.isFlying),
      bossAbsorbShieldActive: Boolean(boss?.leinaAbsorbActiveTimer && boss.leinaAbsorbActiveTimer > 0),
      bossWindupLabel,
      bossWindupProgress,
      bossBarSegments,
      bossBarLayerIndex,
      bossDialogue: this.bossDialogue,
      bossDeathCountdownSec: boss?.deathCountdownStarted
        ? Number((boss.deathCountdownTimer ?? 0).toFixed(1))
        : boss?.godCoreStarted
          ? Number((boss.godCoreTimer ?? 0).toFixed(1))
          : undefined,
      deployCostMultiplier: this.deployCostMultiplier,
      shuffledSlotOrder: this.shuffledSlotOrder ? [...this.shuffledSlotOrder] : undefined,
      lockedSlotIndices: this.lockedSlotIndices.length > 0 ? [...this.lockedSlotIndices] : undefined,
      p3ResonanceActive: this.p3ResonanceActive,
      sporeStormActive: this.sporeStormTimer > 0,
      infiniteWave: this.bridge.stage.isInfiniteMode ? this.infiniteWave : undefined,
      angelPopupTriggerId: this.angelPopupTriggerId,
      enemiesDefeated: this.enemiesDefeated,
      unitsDeployed: Array.from(new Set(this.unitsDeployed)),
      activePotions: this.activePotions,
      undyingTotemAvailable: this.undyingTotemAvailable,
      undyingTotemTriggered: this.undyingTotemTriggered,
      outcome: this.outcome,
    });
  }
}

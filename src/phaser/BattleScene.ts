import Phaser from 'phaser';
import { BattleSnapshot, EnemyDef, HeroDef, PotionId, SaveData, StageDef, StageTheme } from '../types/game';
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
}

export interface BattleBridge {
  stage: StageDef;
  save: SaveData;
  activePotions?: PotionId[];
  onSnapshot: (snap: BattleSnapshot) => void;
  onBattleEnd: (result: BattleResultPayload) => void;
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
};

export class BattleScene extends Phaser.Scene {
  private bridge: BattleBridge;
  private activePotions: PotionId[] = [];
  private undyingTotemAvailable = false;
  private undyingTotemTriggered = false;
  private speedMultiplier: 1 | 2 = 1;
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

  private unitsDeployed: string[] = [];
  private enemiesDefeated = 0;
  private outcome: 'playing' | 'victory' | 'defeat' = 'playing';
  private snapshotTimer = 0;
  private entityCounter = 0;

  constructor(bridge: BattleBridge) {
    super('BattleScene');
    this.bridge = bridge;
    this.activePotions = bridge.activePotions ?? [];
    this.speedMultiplier = bridge.save.settings.defaultSpeed;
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

  public setSpeed(speed: 1 | 2): void {
    this.speedMultiplier = speed;
  }

  public setPaused(paused: boolean): void {
    this.isPaused = paused;
  }

  public deployHero(heroId: string): boolean {
    if (this.outcome !== 'playing' || this.isPaused) return false;
    const heroDef: HeroDef | undefined = HERO_MAP[heroId];
    const prog = getEffectiveHeroProgress(this.bridge.save, heroId);
    if (!heroDef || !prog.unlocked) return false;

    const stats = getHeroEffectiveStats(heroDef, prog);
    if ((this.cooldowns[heroId] ?? 0) > 0) return false;
    if (this.energy < stats.cost) return false;

    this.energy -= stats.cost;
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
          : heroId === 'azhuang'
            ? 120
            : heroId === 'chenchen'
              ? 88
              : heroId === 'forever_tomorrow'
                ? 86
                : heroId === 'leina'
                  ? 85
                  : heroDef.heroClass === 'mage'
                    ? 78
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
        heroId === 'azhuang'
          ? 0.65
          : heroId === 'forever_tomorrow'
            ? 0.55
            : isGiant
              ? 0.45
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
      liuuuuBerserkTriggered: false,
      omgReviveUsed: false,
      shieldAmount:
        heroId === 'wujim'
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

  private spawnEnemy(enemyId: string): void {
    const def: EnemyDef | undefined = ENEMY_MAP[enemyId];
    if (!def) return;
    // Applies Verdo x2/1.5, Nanping x4/3, Yuannan x5/4, Jiuhu x6/5 automatically
    const { hp: maxHp, atk } = getEnemyEffectiveCombatStats(def, this.bridge.stage);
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
    const isLargeUnit =
      def.isBoss || isSlenderman || isSkyJellyfish || isButterfly || isStorm || isGiant || is5gWalker;
    const scale = def.isBoss
      ? enemyId === 'boss_yuannan_dragon' || enemyId === 'boss_attacking_british_guy'
        ? 1.15
        : 1.06
      : isGiant
        ? 1.48
        : isStorm
          ? 1.36
          : is5gWalker
            ? 1.34
            : isButterfly
              ? 1.32
              : isSkyJellyfish
                ? 1.28
                : isSlenderman
                  ? 1.24
                  : isScarecrow
                    ? 1.15
                    : isBigUfo
                      ? 1.12
                      : isCommunistTrio
                        ? 1.05
                        : isAlton
                          ? 1.04
                          : isBlueSlime
                            ? 0.86
                            : isLizardIntern
                              ? 0.84
                              : 0.92;

    const laneY = def.isFlying ? GROUND_Y - 56 + (Math.random() * 14 - 7) : GROUND_Y + (Math.random() * 24 - 12);
    const sprite = this.add
      .image(ENEMY_BASE_X - 48, laneY - (def.isBoss ? 58 : isLargeUnit ? 38 : 24), `enemy_${enemyId}`)
      .setDepth(10 + Math.round(laneY))
      .setScale(scale);

    const barW = def.isBoss ? 92 : isLargeUnit ? 58 : 44;
    const hpBarBg = this.add
      .rectangle(sprite.x, sprite.y - (def.isBoss ? 86 : isLargeUnit ? 62 : 44), barW, 6, 0x0f172a, 0.85)
      .setDepth(900);
    const hpBarFill = this.add
      .rectangle(sprite.x - (barW - 2) / 2, sprite.y - (def.isBoss ? 86 : isLargeUnit ? 62 : 44), barW - 2, 4, 0xef4444)
      .setOrigin(0, 0.5)
      .setDepth(901);
    const statusText = this.createStatusText(sprite.x, sprite.y - (def.isBoss ? 100 : isLargeUnit ? 76 : 56));

    const isDarkWujim = enemyId === 'boss_dark_wujim';
    const isShieldGuo = enemyId === 'enemy_guo_qiye';
    const isMutatedThomas = enemyId === 'boss_mutated_thomas';
    const isBritishGuy = enemyId === 'boss_british_guy';
    const isAttackingBritish = enemyId === 'boss_attacking_british_guy';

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
      isBoss: def.isBoss,
      isLargeUnit,
      bossPhase: 1,
      bossSkillTimer: isBritishGuy ? 3.0 : isMutatedThomas ? 10 : def.isBoss ? 20 : 0,
      darkShieldState: isDarkWujim ? 'idle' : undefined,
      darkShieldTimer: isDarkWujim ? 10 : undefined,
      britishInvincibleState: isBritishGuy || isAttackingBritish ? 'cooldown' : undefined,
      britishInvincibleTimer: isAttackingBritish ? 5.0 : isBritishGuy ? 7.0 : undefined,
      earthquakeTimer: isAttackingBritish ? 7.0 : undefined,
      altonSpawnTimer: isAlton ? 3.5 : undefined,
      butterflyChargeTimer: isButterfly ? 4.5 : undefined,
      reflectRatio: isScarecrow ? 0.32 : undefined,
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

    if (def.isBoss) {
      this.cameras.main.shake(260, 0.01);
      this.spawnFloatingText(WORLD_WIDTH / 2, 170, `BOSS 降臨：${def.name} (HP ${maxHp})`, '#f87171');
    }
  }

  public update(_time: number, rawDeltaMs: number): void {
    for (const c of this.clouds) {
      c.x += 0.12;
      if (c.x > WORLD_WIDTH + 90) c.x = -90;
    }

    if (this.outcome !== 'playing' || this.isPaused) return;

    const dt = Math.min(rawDeltaMs / 1000, 0.05);
    const simDt = dt * this.speedMultiplier;
    this.elapsedSec += simDt;

    const metaCapLv = this.bridge.save.resources.energyCapLevel;
    const maxEnergy = getInitialBattleMaxEnergy(metaCapLv, this.energyLevel);
    const regen = getBattleEnergyRegenPerSec(metaCapLv, this.energyLevel);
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
      this.baseHitFlashP -= dt;
      this.playerBaseSprite.setTint(this.baseHitFlashP > 0 ? 0xff7777 : 0xffffff);
    }
    if (this.baseHitFlashE > 0) {
      this.baseHitFlashE -= dt;
      this.enemyBaseSprite.setTint(this.baseHitFlashE > 0 ? 0xff7777 : 0xffffff);
    }

    this.updateUnits(simDt, dt);
    this.updatePoisonPuddles(simDt);
    this.updateProjectiles(simDt);
    this.updateFloatingTexts(dt);

    if (this.enemyBaseHp <= 0 && this.outcome === 'playing') {
      this.finishBattle('victory');
    } else if (this.playerBaseHp <= 0 && this.outcome === 'playing') {
      if (this.undyingTotemAvailable && !this.undyingTotemTriggered) {
        this.triggerUndyingTotem();
      } else {
        this.finishBattle('defeat');
      }
    }

    this.snapshotTimer += dt;
    if (this.snapshotTimer >= 0.09) {
      this.snapshotTimer = 0;
      this.pushSnapshot();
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

  private updatePoisonPuddles(simDt: number): void {
    const allies = this.units.filter((u) => u.side === 'ally' && u.koTimer === 0 && !u.isRocket && !u.isFlying);
    for (let i = this.poisonPuddles.length - 1; i >= 0; i--) {
      const puddle = this.poisonPuddles[i];
      puddle.life -= simDt;
      puddle.sprite.alpha = Math.min(0.65, (puddle.life / 8.5) * 0.65);
      for (const ally of allies) {
        if (Math.abs(ally.x - puddle.x) <= puddle.radius) {
          ally.slowTimer = Math.max(ally.slowTimer ?? 0, 1.3);
          ally.slowFactor = 0.55;
        }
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
          this.spawnEnemy(w.enemyId);
        }
      }
    });

    // Endless backup wave after 65s
    if (this.elapsedSec > 65) {
      const cycle = Math.floor((this.elapsedSec - 65) / 14);
      const key = `endless_${cycle}`;
      if (!this.firedWaveEvents.has(key)) {
        this.firedWaveEvents.add(key);
        // 西鵴村: 只有 Velo 而且很多
        if (this.bridge.stage.id === 'jiuhu-2') {
          this.spawnEnemy('enemy_velo');
          this.spawnEnemy('enemy_velo');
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

    for (const foe of enemies) {
      if (foe.koTimer > 0) continue;
      this.damageUnit(foe, 500, 12, false);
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
    if (u.stunTimer && u.stunTimer > 0) tags.push('💫麻痺');
    if (u.slowTimer && u.slowTimer > 0) tags.push('🐌緩速');
    if (u.atkDownTimer && u.atkDownTimer > 0) tags.push('⬇減攻');
    if (u.poisonTimer && u.poisonTimer > 0) tags.push('☠中毒');
    if (u.reflectRatio && u.reflectRatio > 0) tags.push('🛡反傷');
    if (u.britishInvincibleState === 'active') tags.push('✨無敵');
    else if (u.darkShieldState === 'defending') tags.push('🛡減傷');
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
      if (u.atkDownTimer && u.atkDownTimer > 0) {
        u.atkDownTimer = Math.max(0, u.atkDownTimer - simDt);
        if (u.atkDownTimer <= 0) u.atkDownMult = 1;
      }

      if (u.hitFlashTimer > 0) {
        u.sprite.setTint(0xffaaaa);
      } else if (u.damageReduction >= 1) {
        u.sprite.setTint(0x38bdf8);
      } else if (u.stunTimer && u.stunTimer > 0) {
        u.sprite.setTint(0x67e8f9);
      } else if (u.poisonTimer && u.poisonTimer > 0) {
        u.sprite.setTint(0xa3e635);
      } else if (u.slowTimer && u.slowTimer > 0) {
        u.sprite.setTint(0x86efac);
      } else if (u.darkShieldState === 'defending') {
        u.sprite.setTint(0xa855f7);
      } else if (u.liuuuuBerserkTriggered) {
        u.sprite.setTint(0xfca5a5);
      } else {
        u.sprite.setTint(0xffffff);
      }

      // Poison DoT from 虎頭蜥蜴人 or 大砲藥水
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
            u.hp = 0;
            u.koTimer = 0.35;
            this.handleEnemyKilled(u);
            continue;
          }
        }
      }

      if (u.atkBuffTimer > 0) {
        u.atkBuffTimer -= simDt;
        if (u.atkBuffTimer <= 0) u.atkBuffMult = 1;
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
        }
      }

      const foes = u.side === 'ally' ? enemies : allies;
      const targetBaseX = u.side === 'ally' ? ENEMY_BASE_X - 45 : PLAYER_BASE_X + 45;
      const isBreadEarthquake = u.heroId === 'bread';
      const isStunned = Boolean(u.stunTimer && u.stunTimer > 0);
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

      if (!isStunned) {
        if (inRangeOfFoe || inRangeOfBase) {
          u.attackTimer -= simDt;
          if (u.attackTimer <= 0) {
            u.attackTimer = 1 / u.attackSpeed;
            u.attackAnimTimer = 0.16;
            this.performAttack(u, inRangeOfFoe ? nearestFoe : null, !inRangeOfFoe && inRangeOfBase);
          }
        } else {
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

    if (isRanged && target) {
      let projKey = 'proj_star';
      if (attacker.side === 'enemy') {
        projKey =
          attacker.enemyId === 'enemy_ufo'
            ? 'proj_arrow'
            : attacker.enemyId === 'enemy_big_ufo'
              ? 'proj_big_arrow'
              : attacker.enemyId === 'enemy_donation_box'
                ? 'proj_white_ball'
                : attacker.enemyId === 'enemy_tiger_lizard'
                  ? 'proj_poison_wave'
                  : attacker.enemyId === 'enemy_alton'
                    ? 'proj_cannon'
                    : attacker.enemyId === 'enemy_sky_jellyfish'
                      ? 'proj_jelly_wave'
                      : attacker.enemyId === 'enemy_freemason_storm'
                        ? 'proj_storm_bolt'
                        : attacker.enemyId === 'enemy_5g_walker'
                          ? 'proj_5g_wave'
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
      }

      const isPoisonWave = attacker.enemyId === 'enemy_tiger_lizard';
      const is5gWave = attacker.enemyId === 'enemy_5g_walker';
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
        life: 1.5,
      });
      return;
    }

    if (target) {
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
        const kb = attacker.heroId === 'chenchen' ? 24 : attacker.side === 'ally' ? 14 : -14;
        foes.forEach((f) => {
          const dmg = computeDamage(effectiveAtk, f.def, mult);
          this.damageUnit(f, dmg, kb, isCrit, attacker);
        });
      } else {
        const dmg = computeDamage(effectiveAtk, target.def, mult);
        const kb = attacker.heroId === 'wujim' ? 18 : attacker.side === 'ally' ? 8 : -8;
        this.damageUnit(target, dmg, kb, isCrit, attacker);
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

  private checkHalfHpPassives(target: UnitEntity): void {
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
      this.spawnFloatingText(target.x, target.y - (target.isBoss ? 86 : 48), '無敵！', '#38bdf8');
      return;
    }

    // Dark Wujim 50% damage reduction while shield defense state is active
    let remaining = target.damageReduction > 0 ? Math.max(1, Math.round(dmg * (1 - target.damageReduction))) : dmg;

    if (target.shieldAmount > 0) {
      const absorbed = Math.min(target.shieldAmount, remaining);
      target.shieldAmount -= absorbed;
      remaining -= absorbed;
    }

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
                  areaFoe.poisonTimer = 4.0;
                  areaFoe.poisonTickTimer = 1.0;
                  areaFoe.poisonDps = p.poisonDps;
                }
                if (p.is5gWave && areaFoe.koTimer === 0) {
                  areaFoe.stunTimer = Math.max(areaFoe.stunTimer ?? 0, 1.35);
                  areaFoe.atkDownTimer = Math.max(areaFoe.atkDownTimer ?? 0, 4.5);
                  areaFoe.atkDownMult = 0.65;
                }
              }
            }
          } else {
            this.damageUnit(foe, p.damage, p.side === 'ally' ? 6 : -6, p.isCrit, p.sourceUnit);
            if (p.isPoisonWave && p.poisonDps && foe.koTimer === 0) {
              foe.poisonTimer = 4.0;
              foe.poisonTickTimer = 1.0;
              foe.poisonDps = p.poisonDps;
            }
            if (p.is5gWave && foe.koTimer === 0) {
              foe.stunTimer = Math.max(foe.stunTimer ?? 0, 1.35);
              foe.atkDownTimer = Math.max(foe.atkDownTimer ?? 0, 4.5);
              foe.atkDownMult = 0.65;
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
    });
  }

  private pushSnapshot(): void {
    const metaCapLv = this.bridge.save.resources.energyCapLevel;
    const boss = this.units.find((u) => u.isBoss && u.koTimer === 0);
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
      bossName: boss?.name,
      bossHp: boss ? Math.round(boss.hp) : undefined,
      bossMaxHp: boss?.maxHp,
      bossPhase: boss?.bossPhase,
      bossShieldActive: boss?.darkShieldState === 'defending',
      bossInvincibleActive: boss?.britishInvincibleState === 'active',
      enemiesDefeated: this.enemiesDefeated,
      unitsDeployed: Array.from(new Set(this.unitsDeployed)),
      activePotions: this.activePotions,
      undyingTotemAvailable: this.undyingTotemAvailable,
      undyingTotemTriggered: this.undyingTotemTriggered,
      outcome: this.outcome,
    });
  }
}

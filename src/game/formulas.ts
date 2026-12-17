import {
  BattleSpeed,
  ContinentId,
  EnemyDef,
  HeroBaseStats,
  HeroDef,
  HeroProgress,
  PotionDef,
  PotionId,
  QuestDef,
  RegionControlStatus,
  RegionDef,
  SaveData,
  StageDef,
  StageReward,
  VaultDifficulty,
} from '../types/game';
import { HEROES, HERO_MAP } from '../data/heroes';
import { getStageById, REGION_MAP, REGIONS, SPECIAL_STAGES, STAGE_MAP, STAGES, VAULT_STAGES } from '../data/world';

export const SAVE_VERSION = 10;
export const BASE_MAX_HERO_LEVEL = 20;
export const EXPANDED_MAX_HERO_LEVEL = 30;
export const EXPANDED_MAX_HERO_LEVEL_40 = 40;
export const EXPANDED_MAX_HERO_LEVEL_50 = 50;
export const EXPANDED_MAX_TEAM_SIZE_10 = 10;
export const MAX_HERO_LEVEL = BASE_MAX_HERO_LEVEL;
export const BASE_ENERGY_CAP_LEVEL = 10;
export const EXPANDED_ENERGY_CAP_LEVEL = 20;
export const DAILY_FARM_LIMIT = 3;
export const DAILY_FARM_STAGE_ID = 'vault-easy';
export const MAX_HERO_STARS = 5;
export const MAX_HERO_SKILL_LEVEL = 10;

export const SPEED_UNLOCK_COSTS: Record<
  2 | 3 | 4,
  { gold: number; exp: number; materials: number }
> = {
  2: { gold: 1000, exp: 1000, materials: 0 },
  3: { gold: 100000, exp: 100000, materials: 0 },
  4: { gold: 500000, exp: 400000, materials: 6000 },
};

export function getLocalDateKey(now = Date.now()): string {
  const d = new Date(now);
  const yyyy = d.getFullYear();
  const mm = String(d.getMonth() + 1).padStart(2, '0');
  const dd = String(d.getDate()).padStart(2, '0');
  return `${yyyy}-${mm}-${dd}`;
}

export function canHeroUpgrade(heroOrId: HeroDef | string | undefined): boolean {
  const def = typeof heroOrId === 'string' ? HERO_MAP[heroOrId] : heroOrId;
  if (!def) return true;
  return def.canUpgrade !== false;
}

export const POTION_DEFS: PotionDef[] = [
  {
    id: 'lucky',
    name: '幸運藥水',
    costGold: 300,
    shortEffect: '關卡獎勵 ×2',
    description: '通關勝利後，該關卡獲得的金幣、經驗池與技能結晶全部變為 2 倍。',
    accentColor: '#f59e0b',
  },
  {
    id: 'power',
    name: '力量藥水',
    costGold: 1000,
    shortEffect: '我方攻擊 ×2',
    description: '戰場中我方所有部署英雄的攻擊力變為 2 倍（+100%）。',
    accentColor: '#ef4444',
  },
  {
    id: 'defense',
    name: '防禦藥水',
    costGold: 5000,
    shortEffect: '主堡血量 170%',
    description: '進場時我方城堡主塔最大血量與初始血量提升為 170%。',
    accentColor: '#3b82f6',
  },
  {
    id: 'cannon',
    name: '大砲藥水',
    costGold: 4500,
    shortEffect: '主砲劇毒緩速',
    description: '發動君主／隊長主動技「王國大砲」時，賦予全場敵人劇毒持續扣血與明顯緩速。',
    accentColor: '#10b981',
  },
  {
    id: 'undying_totem',
    name: '不死圖騰',
    costGold: 9999,
    shortEffect: '主堡滿血復活',
    description: '若我方主堡血量歸零，自動消耗觸發奇蹟復活，立刻恢復 100% 滿血並震退敵軍！',
    accentColor: '#eab308',
  },
];

export const POTION_MAP: Record<PotionId, PotionDef> = Object.fromEntries(
  POTION_DEFS.map((p) => [p.id, p]),
) as Record<PotionId, PotionDef>;

export function createEmptyPotions(): Record<PotionId, number> {
  return {
    lucky: 0,
    power: 0,
    defense: 0,
    cannon: 0,
    undying_totem: 0,
  };
}

export function getHeroMaxStars(heroOrId: HeroDef | string | undefined): number {
  const def = typeof heroOrId === 'string' ? HERO_MAP[heroOrId] : heroOrId;
  return Math.max(MAX_HERO_STARS, def?.initialStars ?? MAX_HERO_STARS);
}

const SHIHE_REGION_IDS = REGIONS.filter((r) => r.continent === 'shihe').map((r) => r.id);
const FISHER_REGION_IDS = REGIONS.filter((r) => r.continent === 'fisher').map((r) => r.id);
const GLUKA_REGION_IDS = REGIONS.filter((r) => r.continent === 'gluka').map((r) => r.id);
const VERDO_REGION_IDS = REGIONS.filter((r) => r.continent === 'verdo').map((r) => r.id);
const NANPING_REGION_IDS = REGIONS.filter((r) => r.continent === 'nanping').map((r) => r.id);
const YUANNAN_REGION_IDS = REGIONS.filter((r) => r.continent === 'yuannan').map((r) => r.id);
const JIUHU_REGION_IDS = REGIONS.filter((r) => r.continent === 'jiuhu').map((r) => r.id);
const YUTIAN_REGION_IDS = REGIONS.filter((r) => r.continent === 'yutian').map((r) => r.id);
const SUIYUE_REGION_IDS = REGIONS.filter((r) => r.continent === 'suiyue').map((r) => r.id);
const SAKURAGAOKA_REGION_IDS = REGIONS.filter((r) => r.continent === 'sakuragaoka').map((r) => r.id);
const TANBETSU_REGION_IDS = REGIONS.filter((r) => r.continent === 'tanbetsu').map((r) => r.id);
const YAKA_REGION_IDS = REGIONS.filter((r) => r.continent === 'yaka').map((r) => r.id);

export function isLevel30UnlockedForProgress(
  clearedStages: SaveData['clearedStages'],
  liberatedRegions: string[],
): boolean {
  return (
    liberatedRegions.includes('reg_yuannan_6') ||
    Boolean(clearedStages['yuannan-6']) ||
    isLevel40UnlockedForProgress(clearedStages, liberatedRegions)
  );
}

export function isLevel40UnlockedForProgress(
  clearedStages: SaveData['clearedStages'],
  liberatedRegions: string[],
): boolean {
  return (
    liberatedRegions.includes('reg_yutian_3') ||
    Boolean(clearedStages['yutian-3']) ||
    isLevel50UnlockedForProgress(clearedStages, liberatedRegions)
  );
}

export function isLevel50UnlockedForProgress(
  clearedStages: SaveData['clearedStages'],
  liberatedRegions: string[],
): boolean {
  return liberatedRegions.includes('reg_suiyue_6') || Boolean(clearedStages['suiyue-6']);
}

export function isEnergyCap20UnlockedForProgress(
  clearedStages: SaveData['clearedStages'],
  liberatedRegions: string[],
): boolean {
  return liberatedRegions.includes('reg_yutian_3') || Boolean(clearedStages['yutian-3']);
}

export function getMaxHeroLevel(save: SaveData): number {
  if (
    save.settings.debugMode ||
    isLevel50UnlockedForProgress(save.clearedStages, save.liberatedRegions)
  ) {
    return EXPANDED_MAX_HERO_LEVEL_50;
  }
  if (isLevel40UnlockedForProgress(save.clearedStages, save.liberatedRegions)) {
    return EXPANDED_MAX_HERO_LEVEL_40;
  }
  if (isLevel30UnlockedForProgress(save.clearedStages, save.liberatedRegions)) {
    return EXPANDED_MAX_HERO_LEVEL;
  }
  return BASE_MAX_HERO_LEVEL;
}

export function getMaxEnergyCapLevel(save: SaveData): number {
  if (
    save.settings.debugMode ||
    isEnergyCap20UnlockedForProgress(save.clearedStages, save.liberatedRegions)
  ) {
    return EXPANDED_ENERGY_CAP_LEVEL;
  }
  return BASE_ENERGY_CAP_LEVEL;
}

export function isSpecialStagesUnlocked(save: SaveData): boolean {
  return (
    save.settings.debugMode ||
    save.liberatedRegions.includes('reg_shihe_9') ||
    Boolean(save.clearedStages['shihe-9'])
  );
}

export function isChapter3Unlocked(save: SaveData): boolean {
  return (
    save.settings.debugMode ||
    save.suiyueUnlocked ||
    save.liberatedRegions.includes('reg_yutian_6') ||
    Boolean(save.clearedStages['yutian-6'])
  );
}

export function isEvilRoomUnlocked(save: SaveData): boolean {
  return (
    save.settings.debugMode ||
    Boolean(save.evilRoomUnlocked) ||
    save.liberatedRegions.includes('reg_sakuragaoka_15') ||
    Boolean(save.clearedStages['sakuragaoka-15'])
  );
}

export function isTrueInfiniteUnlocked(save: SaveData): boolean {
  return (
    save.settings.debugMode ||
    Boolean(save.trueInfiniteUnlocked) ||
    Boolean(save.gameCompleted) ||
    save.liberatedRegions.includes('reg_yaka_9') ||
    Boolean(save.clearedStages['yaka-9'])
  );
}

export function isGoldenFramesUnlocked(save: SaveData): boolean {
  return (
    save.settings.debugMode ||
    Boolean(save.goldenFramesUnlocked) ||
    Boolean(save.gameCompleted) ||
    save.liberatedRegions.includes('reg_yaka_9') ||
    Boolean(save.clearedStages['yaka-9'])
  );
}

export function isVaultDifficultyClearedToday(
  save: SaveData,
  diff: VaultDifficulty,
  now = Date.now(),
): boolean {
  const today = getLocalDateKey(now);
  if (save.dailyVault?.date !== today) return false;
  return Boolean(save.dailyVault[diff]);
}

export function getDailyVaultRemaining(save: SaveData, now = Date.now()): number {
  const diffs: VaultDifficulty[] = ['easy', 'normal', 'hard'];
  return diffs.filter((d) => !isVaultDifficultyClearedToday(save, d, now)).length;
}

export function getDailyFarmRemaining(save: SaveData, now = Date.now()): number {
  return getDailyVaultRemaining(save, now);
}

export function isSpeedUnlocked(save: SaveData, speed: BattleSpeed): boolean {
  if (speed === 1) return true;
  if (save.settings.debugMode) return true;
  if (speed === 2) return Boolean(save.unlockedSpeeds?.x2);
  if (speed === 3) return Boolean(save.unlockedSpeeds?.x3);
  return Boolean(save.unlockedSpeeds?.x4);
}

export function getUnlockedSpeeds(save: SaveData): BattleSpeed[] {
  const list: BattleSpeed[] = [1];
  if (isSpeedUnlocked(save, 2)) list.push(2);
  if (isSpeedUnlocked(save, 3)) list.push(3);
  if (isSpeedUnlocked(save, 4)) list.push(4);
  return list;
}

export function getUnlockedBattleSpeed(save: SaveData, preferred?: BattleSpeed): BattleSpeed {
  const target = preferred ?? save.settings.defaultSpeed;
  if (isSpeedUnlocked(save, target)) return target;
  return 1;
}

export function getEffectiveHeroProgress(save: SaveData, heroId: string): HeroProgress {
  const raw = save.heroes[heroId];
  const def = HERO_MAP[heroId];
  const upgradeable = canHeroUpgrade(def);
  if (save.settings.debugMode) {
    return {
      heroId,
      unlocked: true,
      level: upgradeable ? EXPANDED_MAX_HERO_LEVEL_50 : 1,
      exp: 0,
      stars: upgradeable ? getHeroMaxStars(def) : (def?.initialStars ?? 1),
      skillLevel: upgradeable ? MAX_HERO_SKILL_LEVEL : 1,
      shards: 0,
    };
  }
  if (raw) {
    if (!upgradeable) {
      return {
        ...raw,
        level: 1,
        exp: 0,
        stars: def?.initialStars ?? raw.stars,
        skillLevel: 1,
        shards: 0,
      };
    }
    return raw;
  }
  return {
    heroId,
    unlocked: Boolean(def?.initialUnlocked),
    level: 1,
    exp: 0,
    stars: def?.initialStars ?? 1,
    skillLevel: 1,
    shards: 0,
  };
}

export function getHeroEffectiveStats(hero: HeroDef, progress: HeroProgress): HeroBaseStats {
  const levelFactor = 1 + (progress.level - 1) * 0.11;
  const starFactor = 1 + (progress.stars - 1) * 0.18;
  const scale = levelFactor * starFactor;

  return {
    hp: Math.round(hero.baseStats.hp * scale),
    atk: Math.round(hero.baseStats.atk * scale),
    def: Math.round(hero.baseStats.def * (1 + (progress.level - 1) * 0.08 + (progress.stars - 1) * 0.12)),
    range: hero.baseStats.range,
    speed: hero.baseStats.speed,
    attackSpeed: Number((hero.baseStats.attackSpeed * (1 + (progress.stars - 1) * 0.04)).toFixed(2)),
    cost: hero.baseStats.cost,
    cooldown: Number(Math.max(1.8, hero.baseStats.cooldown - (progress.stars - 1) * 0.15).toFixed(2)),
  };
}

export function getHeroCombatPower(hero: HeroDef, progress: HeroProgress): number {
  const stats = getHeroEffectiveStats(hero, progress);
  const skillBonus = 1 + (progress.skillLevel - 1) * 0.06;
  const raw =
    stats.hp * 0.45 +
    stats.atk * stats.attackSpeed * 3.4 +
    stats.def * 2.2 +
    stats.range * 0.25;
  return Math.round(raw * skillBonus);
}

export function getTeamCombatPower(save: SaveData): number {
  return save.team.reduce((sum, heroId) => {
    const def = HERO_MAP[heroId];
    const prog = getEffectiveHeroProgress(save, heroId);
    if (!def || !prog.unlocked) return sum;
    return sum + getHeroCombatPower(def, prog);
  }, 0);
}

export function getHeroLevelUpCost(level: number): { gold: number; exp: number } {
  return {
    gold: Math.round(55 + level * 35 + Math.pow(level, 1.35) * 12),
    exp: Math.round(45 + level * 28 + Math.pow(level, 1.3) * 10),
  };
}

export function getHeroStarUpCost(stars: number): { materials: number; gold: number } {
  return {
    materials: stars * 4,
    gold: stars * 240,
  };
}

export function getHeroSkillUpCost(skillLevel: number): { materials: number; gold: number } {
  return {
    materials: 2 + skillLevel * 2,
    gold: 80 + skillLevel * 75,
  };
}

export function getPlayerBaseMaxHp(save: SaveData, stage: StageDef): number {
  const base = 900 + (save.playerLevel - 1) * 110 + stage.playerBaseHpBonus;
  const leinaProg = getEffectiveHeroProgress(save, 'leina');
  const hasLeinaPassive = save.team.includes('leina') && leinaProg.unlocked;
  return Math.round(hasLeinaPassive ? base * 1.12 : base);
}

export function getInitialBattleMaxEnergy(energyCapLevel: number, inBattleLevel: number): number {
  return 260 + (energyCapLevel - 1) * 55 + (inBattleLevel - 1) * 80;
}

export function getBattleEnergyRegenPerSec(energyCapLevel: number, inBattleLevel: number): number {
  return 20 + (energyCapLevel - 1) * 2.5 + (inBattleLevel - 1) * 5.2;
}

export function getInBattleEnergyUpgradeCost(inBattleLevel: number): number {
  if (inBattleLevel >= 5) return 9999;
  return 65 + (inBattleLevel - 1) * 55;
}

export function computeDamage(atk: number, def: number, multiplier = 1): number {
  const mitigated = atk * multiplier * (100 / (100 + Math.max(0, def) * 1.35));
  return Math.max(4, Math.round(mitigated));
}

export function computeBattleRating(
  playerHpRatio: number,
  elapsedSec: number,
): 'S' | 'A' | 'B' {
  if (playerHpRatio >= 0.7 && elapsedSec <= 95) return 'S';
  if (playerHpRatio >= 0.35 && elapsedSec <= 150) return 'A';
  return 'B';
}

export function areAllShiheRegionsLiberated(liberatedRegions: string[]): boolean {
  return SHIHE_REGION_IDS.every((id) => liberatedRegions.includes(id));
}

export function areAllFisherRegionsLiberated(liberatedRegions: string[]): boolean {
  return FISHER_REGION_IDS.every((id) => liberatedRegions.includes(id));
}

export function areAllGlukaRegionsLiberated(liberatedRegions: string[]): boolean {
  return GLUKA_REGION_IDS.every((id) => liberatedRegions.includes(id));
}

export function areAllVerdoRegionsLiberated(liberatedRegions: string[]): boolean {
  return VERDO_REGION_IDS.every((id) => liberatedRegions.includes(id));
}

export function areAllNanpingRegionsLiberated(liberatedRegions: string[]): boolean {
  return NANPING_REGION_IDS.every((id) => liberatedRegions.includes(id));
}

export function areAllYuannanRegionsLiberated(liberatedRegions: string[]): boolean {
  return YUANNAN_REGION_IDS.every((id) => liberatedRegions.includes(id));
}

export function areAllJiuhuRegionsLiberated(liberatedRegions: string[]): boolean {
  return JIUHU_REGION_IDS.every((id) => liberatedRegions.includes(id));
}

export function areAllYutianRegionsLiberated(liberatedRegions: string[]): boolean {
  return YUTIAN_REGION_IDS.every((id) => liberatedRegions.includes(id));
}

export function areAllSuiyueRegionsLiberated(liberatedRegions: string[]): boolean {
  return SUIYUE_REGION_IDS.every((id) => liberatedRegions.includes(id));
}

export function areAllSakuragaokaRegionsLiberated(liberatedRegions: string[]): boolean {
  return SAKURAGAOKA_REGION_IDS.every((id) => liberatedRegions.includes(id));
}

export function areAllTanbetsuRegionsLiberated(liberatedRegions: string[]): boolean {
  return TANBETSU_REGION_IDS.every((id) => liberatedRegions.includes(id));
}

export function areAllYakaRegionsLiberated(liberatedRegions: string[]): boolean {
  return YAKA_REGION_IDS.every((id) => liberatedRegions.includes(id));
}

export function computeRepeatReward(firstClearReward: StageReward): StageReward {
  const scale70 = (val: number, minPositive = 0) =>
    val > 0 ? Math.max(minPositive, Math.round(val * 0.7)) : 0;
  return {
    gold: scale70(firstClearReward.gold, 1),
    exp: scale70(firstClearReward.exp, 1),
    shards: 0,
    shardHeroId: firstClearReward.shardHeroId,
    materials: scale70(firstClearReward.materials, 1),
  };
}

export function applyLuckyPotionToReward(
  reward: StageReward,
  activePotions: PotionId[] = [],
): StageReward {
  const multiplier = activePotions.includes('lucky') ? 2 : 1;
  return {
    gold: reward.gold * multiplier,
    exp: reward.exp * multiplier,
    shards: 0,
    shardHeroId: reward.shardHeroId,
    materials: reward.materials * multiplier,
  };
}

export function shouldHideNextStageButton(params: {
  stage: StageDef;
  recruitedHeroIds?: string[];
}): boolean {
  if (params.stage.stageType === 'boss' || params.stage.isRegionBossStage) {
    return true;
  }
  return Boolean(params.recruitedHeroIds && params.recruitedHeroIds.length > 0);
}

export function isTeam10UnlockedForProgress(
  clearedStages: SaveData['clearedStages'],
  liberatedRegions: string[],
): boolean {
  return liberatedRegions.includes('reg_tanbetsu_4') || Boolean(clearedStages['tanbetsu-4']);
}

export function getMaxTeamSizeForProgress(
  clearedStages: SaveData['clearedStages'],
  liberatedRegions: string[],
): number {
  if (isTeam10UnlockedForProgress(clearedStages, liberatedRegions)) return EXPANDED_MAX_TEAM_SIZE_10;
  return liberatedRegions.includes('reg_verdo_1') || Boolean(clearedStages['verdo-1']) ? 7 : 5;
}

export function getMaxTeamSize(save: SaveData): number {
  if (save.settings.debugMode) return EXPANDED_MAX_TEAM_SIZE_10;
  return getMaxTeamSizeForProgress(save.clearedStages, save.liberatedRegions);
}

export function validateTeamForStage(
  team: string[],
  heroesProg: Record<string, HeroProgress>,
  stage: StageDef,
  debugMode = false,
): {
  valid: boolean;
  bannedInTeam: string[];
  missingRequired: string[];
} {
  const activeTeam = team.filter((id) => Boolean(HERO_MAP[id]) && (debugMode || Boolean(heroesProg[id]?.unlocked)));
  const bannedSet = new Set(stage.bannedHeroIds ?? []);
  const bannedInTeam = activeTeam.filter((id) => bannedSet.has(id));
  const missingRequired = (stage.requiredHeroIds ?? []).filter((reqId) => !activeTeam.includes(reqId));
  return {
    valid: activeTeam.length > 0 && bannedInTeam.length === 0 && missingRequired.length === 0,
    bannedInTeam,
    missingRequired,
  };
}

const FIXED_HP_CH3_BOSS_IDS = new Set([
  'boss_blood_moon',
  'boss_dark_leina',
  'boss_forest_deer',
  'boss_freemason_god',
  'boss_black_hole',
]);

const CH3_CONTINENT_SET = new Set<ContinentId>(['suiyue', 'sakuragaoka', 'tanbetsu', 'yaka']);

export function getEnemyEffectiveCombatStats(
  enemy: EnemyDef,
  stage: StageDef,
  isBossOverride = false,
): { hp: number; atk: number } {
  const isBoss = enemy.isBoss || isBossOverride;
  const isSpecialCrossBoss =
    stage.continent === 'special' && isBossOverride && enemy.id === 'enemy_cross_thomas';
  const baseHp = isSpecialCrossBoss ? 9000 : enemy.hp;
  const baseAtk = isSpecialCrossBoss ? 140 : enemy.atk;

  if (FIXED_HP_CH3_BOSS_IDS.has(enemy.id)) {
    const ch3DiffScale =
      stage.continent !== 'special' && stage.difficulty >= 51
        ? 1 + (stage.difficulty - 51) * 0.015
        : 1;
    return {
      hp: enemy.hp,
      atk: Math.round(baseAtk * ch3DiffScale),
    };
  }

  const isCh3Stage = CH3_CONTINENT_SET.has(stage.continent as ContinentId);
  if (isCh3Stage) {
    const ch3DiffScale = 1 + Math.max(0, stage.difficulty - 51) * 0.025;
    const sakuragaokaHpBoost = stage.order >= 57 ? 1.3 : 1;
    const isCh3NativeEnemy = CH3_CONTINENT_SET.has(enemy.continent as ContinentId);

    if (isBoss && !isCh3NativeEnemy) {
      // Old Chapter 1/2 Bosses appearing in Ch.3 multi-boss waves (榊山村/八鹿市/夜風村/極北)
      const oldBossHpMul =
        enemy.hp >= 300000
          ? 1
          : enemy.hp >= 80000
            ? 1.5
            : Math.min(8, Math.max(2, Math.round(80000 / Math.max(1, enemy.hp))));
      const oldBossAtkMul = enemy.atk >= 600 ? 1.6 : 3.2;
      return {
        hp: Math.round(baseHp * oldBossHpMul * sakuragaokaHpBoost),
        atk: Math.round(baseAtk * oldBossAtkMul * (1 + (stage.difficulty - 51) * 0.012)),
      };
    }

    const ch3HpMul = isCh3NativeEnemy ? 1 : 8;
    const ch3AtkMul = isCh3NativeEnemy ? 1 : 7;
    return {
      hp: Math.round(baseHp * ch3DiffScale * ch3HpMul * sakuragaokaHpBoost),
      atk: Math.round(baseAtk * ch3DiffScale * ch3AtkMul),
    };
  }

  const diffScale = 1 + (stage.difficulty - 1) * 0.045;
  const isPreYutianInYutian = stage.continent === 'yutian' && enemy.continent !== 'yutian';
  const isPreJiuhuInJiuhu = stage.continent === 'jiuhu' && enemy.continent !== 'jiuhu';
  const isPreYuannanInYuannan = stage.continent === 'yuannan' && enemy.continent !== 'yuannan';
  const isPreNanpingInNanping = stage.continent === 'nanping' && enemy.continent !== 'nanping';
  const isPreVerdoInVerdo = stage.continent === 'verdo' && enemy.continent !== 'verdo';
  const hpMul = isPreYutianInYutian
    ? 7
    : isPreJiuhuInJiuhu
      ? 6
      : isPreYuannanInYuannan
        ? 5
        : isPreNanpingInNanping
          ? 4
          : isPreVerdoInVerdo
            ? 2
            : 1;
  const atkMul = isPreYutianInYutian
    ? 6
    : isPreJiuhuInJiuhu
      ? 5
      : isPreYuannanInYuannan
        ? 4
        : isPreNanpingInNanping
          ? 3
          : isPreVerdoInVerdo
            ? 1.5
            : 1;

  return {
    hp: isBoss ? Math.round(baseHp * hpMul) : Math.round(baseHp * diffScale * hpMul),
    atk: isBoss ? Math.round(baseAtk * atkMul) : Math.round(baseAtk * diffScale * atkMul),
  };
}

export function isContinentUnlocked(continent: ContinentId, save: SaveData): boolean {
  if (save.settings.debugMode) return true;
  if (continent === 'shihe') return true;
  if (continent === 'fisher') return save.fisherUnlocked;
  if (continent === 'gluka') return save.fisherUnlocked && save.glukaUnlocked;
  if (continent === 'verdo') return save.fisherUnlocked && save.glukaUnlocked && save.verdoUnlocked;
  if (continent === 'nanping') {
    return save.fisherUnlocked && save.glukaUnlocked && save.verdoUnlocked && save.nanpingUnlocked;
  }
  if (continent === 'yuannan') {
    return (
      save.fisherUnlocked &&
      save.glukaUnlocked &&
      save.verdoUnlocked &&
      save.nanpingUnlocked &&
      save.yuannanUnlocked
    );
  }
  if (continent === 'jiuhu') {
    return (
      save.fisherUnlocked &&
      save.glukaUnlocked &&
      save.verdoUnlocked &&
      save.nanpingUnlocked &&
      save.yuannanUnlocked &&
      save.jiuhuUnlocked
    );
  }
  if (continent === 'yutian') {
    return (
      save.fisherUnlocked &&
      save.glukaUnlocked &&
      save.verdoUnlocked &&
      save.nanpingUnlocked &&
      save.yuannanUnlocked &&
      save.jiuhuUnlocked &&
      save.yutianUnlocked
    );
  }
  if (continent === 'suiyue') {
    return isContinentUnlocked('yutian', save) && save.suiyueUnlocked;
  }
  if (continent === 'sakuragaoka') {
    return isContinentUnlocked('suiyue', save) && save.sakuragaokaUnlocked;
  }
  if (continent === 'tanbetsu') {
    return isContinentUnlocked('sakuragaoka', save) && save.tanbetsuUnlocked;
  }
  return isContinentUnlocked('tanbetsu', save) && save.yakaUnlocked;
}

export function isRegionReadyToLiberate(
  regionId: string,
  clearedStages: SaveData['clearedStages'],
): boolean {
  const stages = STAGES.filter((s) => s.regionId === regionId);
  if (stages.length === 0) return false;
  return stages.every((s) => Boolean(clearedStages[s.id]));
}

export function isRegionUnlocked(region: RegionDef, save: SaveData): boolean {
  if (save.settings.debugMode) return true;
  if (region.order === 1) return true;
  if (!isContinentUnlocked(region.continent, save)) {
    return false;
  }
  const ordered = [...REGIONS].sort((a, b) => a.order - b.order);
  const idx = ordered.findIndex((r) => r.id === region.id);
  if (idx <= 0) return true;
  const prevRegion = ordered[idx - 1];
  return save.liberatedRegions.includes(prevRegion.id);
}

export function getRegionStatus(region: RegionDef, save: SaveData): RegionControlStatus {
  if (save.liberatedRegions.includes(region.id)) {
    return 'liberated';
  }
  if (isRegionUnlocked(region, save)) {
    return 'in_battle';
  }
  return 'freemason_controlled';
}

export function isStageUnlocked(stage: StageDef, save: SaveData): boolean {
  if (stage.id === 'special-evil-room') {
    return isEvilRoomUnlocked(save);
  }
  if (stage.id === 'special-true-infinite') {
    return isTrueInfiniteUnlocked(save);
  }
  if (
    stage.continent === 'special' ||
    VAULT_STAGES.some((s) => s.id === stage.id) ||
    SPECIAL_STAGES.some((s) => s.id === stage.id)
  ) {
    return isSpecialStagesUnlocked(save);
  }
  if (save.settings.debugMode) return true;
  const region = REGION_MAP[stage.regionId];
  if (!region) return false;
  if (!isRegionUnlocked(region, save)) return false;

  const regionStages = STAGES.filter((s) => s.regionId === stage.regionId).sort(
    (a, b) => a.order - b.order,
  );
  const idx = regionStages.findIndex((s) => s.id === stage.id);
  if (idx <= 0) return true;
  const prevStage = regionStages[idx - 1];
  return Boolean(save.clearedStages[prevStage.id]);
}

export function getQuestProgress(
  quest: QuestDef,
  save: SaveData,
): { current: number; target: number; completed: boolean; claimed: boolean } {
  const claimed = save.claimedQuests.includes(quest.id);
  let current = 0;
  switch (quest.requirementType) {
    case 'clear_stage':
      current = quest.targetId && save.clearedStages[quest.targetId] ? 1 : 0;
      break;
    case 'liberate_region':
      current = quest.targetId && save.liberatedRegions.includes(quest.targetId) ? 1 : 0;
      break;
    case 'clear_count':
      current = Object.keys(save.clearedStages).length;
      break;
    case 'battle_wins':
      current = save.totalWins;
      break;
    case 'unlock_heroes':
      current = HEROES.filter((h) => getEffectiveHeroProgress(save, h.id).unlocked).length;
      break;
    case 'hero_level':
      current = Math.max(
        ...HEROES.map((h) => {
          const p = getEffectiveHeroProgress(save, h.id);
          return p.unlocked ? p.level : 0;
        }),
      );
      break;
  }
  return {
    current: Math.min(current, quest.targetValue),
    target: quest.targetValue,
    completed: current >= quest.targetValue,
    claimed,
  };
}

export function createNewSave(params: {
  slotId: string;
  commanderName: string;
  continent?: ContinentId;
  leaderId: string;
}): SaveData {
  const now = Date.now();
  const starterDefs = HEROES.filter((h) => h.initialUnlocked);
  const validLeader =
    HERO_MAP[params.leaderId]?.initialUnlocked ? params.leaderId : 'game';

  const starterUnlockedIds = new Set<string>([validLeader, ...starterDefs.map((h) => h.id)]);

  const heroes: Record<string, HeroProgress> = {};
  for (const h of HEROES) {
    const unlocked = starterUnlockedIds.has(h.id);
    heroes[h.id] = {
      heroId: h.id,
      unlocked,
      level: unlocked ? (h.id === validLeader ? 2 : 1) : 1,
      exp: 0,
      stars: h.initialStars,
      skillLevel: 1,
      shards: 0,
    };
  }

  const team = Array.from(starterUnlockedIds).slice(0, 5);

  return {
    version: SAVE_VERSION,
    slotId: params.slotId,
    commanderName: params.commanderName.trim() || '正義軍團遠征隊',
    continent: 'shihe',
    leaderId: validLeader,
    playerLevel: 1,
    playerExp: 0,
    resources: {
      gold: 260,
      expPool: 180,
      materials: 6,
      energyCapLevel: 1,
    },
    heroes,
    team,
    clearedStages: {},
    liberatedRegions: [],
    defeatedBosses: [],
    claimedRegionRewards: [],
    fisherUnlocked: false,
    glukaUnlocked: false,
    verdoUnlocked: false,
    nanpingUnlocked: false,
    yuannanUnlocked: false,
    jiuhuUnlocked: false,
    yutianUnlocked: false,
    suiyueUnlocked: false,
    sakuragaokaUnlocked: false,
    tanbetsuUnlocked: false,
    yakaUnlocked: false,
    evilRoomUnlocked: false,
    gameCompleted: false,
    trueInfiniteUnlocked: false,
    goldenFramesUnlocked: false,
    titles: [],
    activeTitle: undefined,
    trueInfiniteBestWave: 0,
    trueInfiniteBestTimeSec: 0,
    seenEnemies: [],
    dailyFarm: {
      date: getLocalDateKey(now),
      count: 0,
    },
    dailyVault: {
      date: getLocalDateKey(now),
      easy: false,
      normal: false,
      hard: false,
    },
    unlockedSpeeds: {
      x2: false,
      x3: false,
      x4: false,
    },
    potions: createEmptyPotions(),
    chapter1EpilogueSeen: false,
    storyProgress: 0,
    claimedQuests: [],
    totalWins: 0,
    totalEnemiesDefeated: 0,
    settings: {
      bgmEnabled: true,
      sfxEnabled: true,
      defaultSpeed: 1,
      debugMode: false,
    },
    createdAt: now,
    updatedAt: now,
  };
}

export function validateSaveData(raw: unknown): SaveData | null {
  if (!raw || typeof raw !== 'object') return null;
  const obj = raw as Record<string, unknown>;
  if (
    typeof obj.slotId !== 'string' ||
    typeof obj.commanderName !== 'string' ||
    (obj.continent !== 'shihe' &&
      obj.continent !== 'fisher' &&
      obj.continent !== 'gluka' &&
      obj.continent !== 'verdo' &&
      obj.continent !== 'nanping' &&
      obj.continent !== 'yuannan' &&
      obj.continent !== 'jiuhu' &&
      obj.continent !== 'yutian' &&
      obj.continent !== 'suiyue' &&
      obj.continent !== 'sakuragaoka' &&
      obj.continent !== 'tanbetsu' &&
      obj.continent !== 'yaka') ||
    typeof obj.leaderId !== 'string' ||
    !HERO_MAP[obj.leaderId] ||
    typeof obj.resources !== 'object' ||
    typeof obj.heroes !== 'object' ||
    !Array.isArray(obj.team)
  ) {
    return null;
  }

  const base = createNewSave({
    slotId: obj.slotId,
    commanderName: obj.commanderName,
    continent: 'shihe',
    leaderId: obj.leaderId,
  });

  const debugMode = Boolean((obj.settings as Partial<SaveData['settings']>)?.debugMode ?? false);

  const rawCleared =
    typeof obj.clearedStages === 'object' && obj.clearedStages
      ? (obj.clearedStages as SaveData['clearedStages'])
      : {};
  const validClearedStages: SaveData['clearedStages'] = {};
  for (const [sid, rec] of Object.entries(rawCleared)) {
    if (getStageById(sid) && rec && typeof rec === 'object') {
      validClearedStages[sid] = rec;
    }
  }

  const rawLiberated = Array.isArray(obj.liberatedRegions)
    ? obj.liberatedRegions.filter((rid): rid is string => typeof rid === 'string' && Boolean(REGION_MAP[rid]))
    : [];
  const liberatedSet = new Set(rawLiberated);
  for (const r of REGIONS) {
    if (isRegionReadyToLiberate(r.id, validClearedStages)) {
      liberatedSet.add(r.id);
    }
  }
  const liberatedRegions = Array.from(liberatedSet);

  const maxHeroLevelForSave =
    debugMode || isLevel50UnlockedForProgress(validClearedStages, liberatedRegions)
      ? EXPANDED_MAX_HERO_LEVEL_50
      : isLevel40UnlockedForProgress(validClearedStages, liberatedRegions)
        ? EXPANDED_MAX_HERO_LEVEL_40
        : isLevel30UnlockedForProgress(validClearedStages, liberatedRegions)
          ? EXPANDED_MAX_HERO_LEVEL
          : BASE_MAX_HERO_LEVEL;

  const maxEnergyCapForSave =
    debugMode || isEnergyCap20UnlockedForProgress(validClearedStages, liberatedRegions)
      ? EXPANDED_ENERGY_CAP_LEVEL
      : BASE_ENERGY_CAP_LEVEL;

  const mergedHeroes: Record<string, HeroProgress> = { ...base.heroes };
  const rawHeroes = obj.heroes as Record<string, Partial<HeroProgress>>;
  for (const h of HEROES) {
    if (rawHeroes[h.id]) {
      const upgradeable = canHeroUpgrade(h);
      const maxStars = getHeroMaxStars(h);
      mergedHeroes[h.id] = {
        heroId: h.id,
        unlocked: Boolean(rawHeroes[h.id].unlocked || h.initialUnlocked),
        level: upgradeable
          ? Math.min(maxHeroLevelForSave, Math.max(1, Number(rawHeroes[h.id].level ?? 1)))
          : 1,
        exp: upgradeable ? Math.max(0, Number(rawHeroes[h.id].exp ?? 0)) : 0,
        stars: upgradeable
          ? Math.min(maxStars, Math.max(h.initialStars, Number(rawHeroes[h.id].stars ?? h.initialStars)))
          : h.initialStars,
        skillLevel: upgradeable
          ? Math.min(MAX_HERO_SKILL_LEVEL, Math.max(1, Number(rawHeroes[h.id].skillLevel ?? 1)))
          : 1,
        shards: 0,
      };
    }
  }

  const maxTeamSize = debugMode
    ? EXPANDED_MAX_TEAM_SIZE_10
    : getMaxTeamSizeForProgress(validClearedStages, liberatedRegions);
  const validTeam = (obj.team as unknown[])
    .filter((id): id is string => typeof id === 'string' && Boolean(HERO_MAP[id]) && (debugMode || Boolean(mergedHeroes[id]?.unlocked)))
    .slice(0, maxTeamSize);

  const fisherUnlocked = areAllShiheRegionsLiberated(liberatedRegions);
  const glukaUnlocked = fisherUnlocked && areAllFisherRegionsLiberated(liberatedRegions);
  const verdoUnlocked = glukaUnlocked && areAllGlukaRegionsLiberated(liberatedRegions);
  const nanpingUnlocked = verdoUnlocked && areAllVerdoRegionsLiberated(liberatedRegions);
  const yuannanUnlocked = nanpingUnlocked && areAllNanpingRegionsLiberated(liberatedRegions);
  const jiuhuUnlocked = yuannanUnlocked && areAllYuannanRegionsLiberated(liberatedRegions);
  const yutianUnlocked = jiuhuUnlocked && areAllJiuhuRegionsLiberated(liberatedRegions);
  const suiyueUnlocked = yutianUnlocked && areAllYutianRegionsLiberated(liberatedRegions);
  const sakuragaokaUnlocked = suiyueUnlocked && areAllSuiyueRegionsLiberated(liberatedRegions);
  const tanbetsuUnlocked = sakuragaokaUnlocked && areAllSakuragaokaRegionsLiberated(liberatedRegions);
  const yakaUnlocked = tanbetsuUnlocked && areAllTanbetsuRegionsLiberated(liberatedRegions);

  const safeContinent: ContinentId =
    obj.continent === 'yaka' && yakaUnlocked
      ? 'yaka'
      : obj.continent === 'tanbetsu' && tanbetsuUnlocked
        ? 'tanbetsu'
        : obj.continent === 'sakuragaoka' && sakuragaokaUnlocked
          ? 'sakuragaoka'
          : obj.continent === 'suiyue' && suiyueUnlocked
            ? 'suiyue'
            : obj.continent === 'yutian' && yutianUnlocked
              ? 'yutian'
              : obj.continent === 'jiuhu' && jiuhuUnlocked
                ? 'jiuhu'
                : obj.continent === 'yuannan' && yuannanUnlocked
                  ? 'yuannan'
                  : obj.continent === 'nanping' && nanpingUnlocked
                    ? 'nanping'
                    : obj.continent === 'verdo' && verdoUnlocked
                      ? 'verdo'
                      : obj.continent === 'gluka' && glukaUnlocked
                        ? 'gluka'
                        : obj.continent === 'fisher' && fisherUnlocked
                          ? 'fisher'
                          : 'shihe';

  const safeLeaderId =
    debugMode || mergedHeroes[obj.leaderId]?.unlocked ? obj.leaderId : base.leaderId;

  const rawPotions =
    typeof obj.potions === 'object' && obj.potions
      ? (obj.potions as Partial<Record<PotionId, unknown>>)
      : {};
  const potions = createEmptyPotions();
  for (const def of POTION_DEFS) {
    potions[def.id] = Math.max(0, Math.floor(Number(rawPotions[def.id] ?? 0)) || 0);
  }

  const rawDailyFarm =
    typeof obj.dailyFarm === 'object' && obj.dailyFarm
      ? (obj.dailyFarm as Partial<SaveData['dailyFarm']>)
      : {};
  const todayKey = getLocalDateKey();
  const safeDailyFarm = {
    date: typeof rawDailyFarm.date === 'string' && rawDailyFarm.date ? rawDailyFarm.date : todayKey,
    count: Math.max(0, Math.min(DAILY_FARM_LIMIT, Math.floor(Number(rawDailyFarm.count ?? 0)) || 0)),
  };

  const rawDailyVault =
    typeof obj.dailyVault === 'object' && obj.dailyVault
      ? (obj.dailyVault as Partial<SaveData['dailyVault']>)
      : {};
  const vaultDate =
    typeof rawDailyVault.date === 'string' && rawDailyVault.date ? rawDailyVault.date : todayKey;
  const safeDailyVault =
    vaultDate === todayKey
      ? {
          date: todayKey,
          easy: Boolean(rawDailyVault.easy),
          normal: Boolean(rawDailyVault.normal),
          hard: Boolean(rawDailyVault.hard),
        }
      : {
          date: todayKey,
          easy: false,
          normal: false,
          hard: false,
        };

  const rawUnlockedSpeeds =
    typeof obj.unlockedSpeeds === 'object' && obj.unlockedSpeeds
      ? (obj.unlockedSpeeds as Partial<SaveData['unlockedSpeeds']>)
      : {};
  const safeUnlockedSpeeds = {
    x2: Boolean(rawUnlockedSpeeds.x2),
    x3: Boolean(rawUnlockedSpeeds.x3),
    x4: Boolean(rawUnlockedSpeeds.x4),
  };

  const rawSpeed = (obj.settings as Partial<SaveData['settings']>)?.defaultSpeed;
  const candidateSpeed: BattleSpeed =
    rawSpeed === 4 || rawSpeed === 3 || rawSpeed === 2 ? rawSpeed : 1;
  const safeDefaultSpeed: BattleSpeed =
    debugMode ||
    candidateSpeed === 1 ||
    (candidateSpeed === 2 && safeUnlockedSpeeds.x2) ||
    (candidateSpeed === 3 && safeUnlockedSpeeds.x3) ||
    (candidateSpeed === 4 && safeUnlockedSpeeds.x4)
      ? candidateSpeed
      : 1;

  const seenEnemiesSet = new Set<string>(
    Array.isArray(obj.seenEnemies)
      ? obj.seenEnemies.filter((e): e is string => typeof e === 'string' && e.length > 0)
      : [],
  );

  return {
    ...base,
    continent: safeContinent,
    leaderId: safeLeaderId,
    playerLevel: Math.max(1, Number(obj.playerLevel ?? 1)),
    playerExp: Math.max(0, Number(obj.playerExp ?? 0)),
    resources: {
      gold: Math.max(0, Number((obj.resources as Partial<PlayerResourcesLike>).gold ?? base.resources.gold)),
      expPool: Math.max(0, Number((obj.resources as Partial<PlayerResourcesLike>).expPool ?? base.resources.expPool)),
      materials: Math.max(0, Number((obj.resources as Partial<PlayerResourcesLike>).materials ?? base.resources.materials)),
      energyCapLevel: Math.min(
        maxEnergyCapForSave,
        Math.max(1, Number((obj.resources as Partial<PlayerResourcesLike>).energyCapLevel ?? 1)),
      ),
    },
    heroes: mergedHeroes,
    team: validTeam.length > 0 ? validTeam : base.team,
    clearedStages: validClearedStages,
    liberatedRegions,
    defeatedBosses: Array.isArray(obj.defeatedBosses)
      ? obj.defeatedBosses.filter((b): b is string => typeof b === 'string')
      : [],
    claimedRegionRewards: Array.isArray(obj.claimedRegionRewards)
      ? obj.claimedRegionRewards.filter((r): r is string => typeof r === 'string')
      : liberatedRegions,
    fisherUnlocked,
    glukaUnlocked,
    verdoUnlocked,
    nanpingUnlocked,
    yuannanUnlocked,
    jiuhuUnlocked,
    yutianUnlocked,
    suiyueUnlocked,
    sakuragaokaUnlocked,
    tanbetsuUnlocked,
    yakaUnlocked,
    evilRoomUnlocked: Boolean(
      obj.evilRoomUnlocked ||
        liberatedRegions.includes('reg_sakuragaoka_15') ||
        validClearedStages['sakuragaoka-15'],
    ),
    gameCompleted: Boolean(
      obj.gameCompleted ||
        liberatedRegions.includes('reg_yaka_9') ||
        validClearedStages['yaka-9'],
    ),
    trueInfiniteUnlocked: Boolean(
      obj.trueInfiniteUnlocked ||
        obj.gameCompleted ||
        liberatedRegions.includes('reg_yaka_9') ||
        validClearedStages['yaka-9'],
    ),
    goldenFramesUnlocked: Boolean(
      obj.goldenFramesUnlocked ||
        obj.gameCompleted ||
        liberatedRegions.includes('reg_yaka_9') ||
        validClearedStages['yaka-9'],
    ),
    titles: (() => {
      const list = new Set<string>(
        Array.isArray(obj.titles) ? obj.titles.filter((t): t is string => typeof t === 'string') : [],
      );
      if (
        Boolean(
          obj.gameCompleted ||
            liberatedRegions.includes('reg_yaka_9') ||
            validClearedStages['yaka-9'],
        )
      ) {
        list.add('破曉終結者');
      }
      return Array.from(list);
    })(),
    activeTitle:
      typeof obj.activeTitle === 'string'
        ? obj.activeTitle
        : obj.gameCompleted ||
            liberatedRegions.includes('reg_yaka_9') ||
            validClearedStages['yaka-9']
          ? '破曉終結者'
          : undefined,
    trueInfiniteBestWave: Math.max(0, Number(obj.trueInfiniteBestWave ?? 0)),
    trueInfiniteBestTimeSec: Math.max(0, Number(obj.trueInfiniteBestTimeSec ?? 0)),
    seenEnemies: Array.from(seenEnemiesSet),
    dailyFarm: safeDailyFarm,
    dailyVault: safeDailyVault,
    unlockedSpeeds: safeUnlockedSpeeds,
    potions,
    chapter1EpilogueSeen: Boolean(obj.chapter1EpilogueSeen ?? false),
    storyProgress: Math.max(liberatedRegions.length, Number(obj.storyProgress ?? 0)),
    claimedQuests: Array.isArray(obj.claimedQuests)
      ? obj.claimedQuests.filter((q): q is string => typeof q === 'string')
      : [],
    totalWins: Math.max(0, Number(obj.totalWins ?? 0)),
    totalEnemiesDefeated: Math.max(0, Number(obj.totalEnemiesDefeated ?? 0)),
    settings: {
      bgmEnabled: Boolean((obj.settings as Partial<SaveData['settings']>)?.bgmEnabled ?? true),
      sfxEnabled: Boolean((obj.settings as Partial<SaveData['settings']>)?.sfxEnabled ?? true),
      defaultSpeed: safeDefaultSpeed,
      debugMode,
    },
    createdAt: Number(obj.createdAt ?? Date.now()),
    updatedAt: Number(obj.updatedAt ?? Date.now()),
  };
}

interface PlayerResourcesLike {
  gold: number;
  expPool: number;
  materials: number;
  energyCapLevel: number;
}

export function getPlayerExpForNextLevel(level: number): number {
  return 120 + (level - 1) * 90;
}

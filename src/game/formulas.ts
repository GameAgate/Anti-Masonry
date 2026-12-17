import {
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
} from '../types/game';
import { HEROES, HERO_MAP } from '../data/heroes';
import { REGION_MAP, REGIONS, STAGE_MAP, STAGES } from '../data/world';

export const SAVE_VERSION = 7;
export const BASE_MAX_HERO_LEVEL = 20;
export const EXPANDED_MAX_HERO_LEVEL = 30;
export const MAX_HERO_LEVEL = BASE_MAX_HERO_LEVEL;
export const MAX_HERO_STARS = 5;
export const MAX_HERO_SKILL_LEVEL = 10;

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

export function isLevel30UnlockedForProgress(
  clearedStages: SaveData['clearedStages'],
  liberatedRegions: string[],
): boolean {
  return liberatedRegions.includes('reg_yuannan_6') || Boolean(clearedStages['yuannan-6']);
}

export function getMaxHeroLevel(save: SaveData): number {
  if (
    save.settings.debugMode ||
    isLevel30UnlockedForProgress(save.clearedStages, save.liberatedRegions)
  ) {
    return EXPANDED_MAX_HERO_LEVEL;
  }
  return BASE_MAX_HERO_LEVEL;
}

export function getEffectiveHeroProgress(save: SaveData, heroId: string): HeroProgress {
  const raw = save.heroes[heroId];
  const def = HERO_MAP[heroId];
  if (save.settings.debugMode) {
    return {
      heroId,
      unlocked: true,
      level: EXPANDED_MAX_HERO_LEVEL,
      exp: 0,
      stars: getHeroMaxStars(def),
      skillLevel: MAX_HERO_SKILL_LEVEL,
      shards: 0,
    };
  }
  if (raw) return raw;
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

export function getMaxTeamSizeForProgress(
  clearedStages: SaveData['clearedStages'],
  liberatedRegions: string[],
): number {
  return liberatedRegions.includes('reg_verdo_1') || Boolean(clearedStages['verdo-1']) ? 7 : 5;
}

export function getMaxTeamSize(save: SaveData): number {
  return getMaxTeamSizeForProgress(save.clearedStages, save.liberatedRegions);
}

export function getEnemyEffectiveCombatStats(
  enemy: EnemyDef,
  stage: StageDef,
): { hp: number; atk: number } {
  const diffScale = 1 + (stage.difficulty - 1) * 0.045;
  const isPreJiuhuInJiuhu = stage.continent === 'jiuhu' && enemy.continent !== 'jiuhu';
  const isPreYuannanInYuannan = stage.continent === 'yuannan' && enemy.continent !== 'yuannan';
  const isPreNanpingInNanping = stage.continent === 'nanping' && enemy.continent !== 'nanping';
  const isPreVerdoInVerdo = stage.continent === 'verdo' && enemy.continent !== 'verdo';
  const hpMul = isPreJiuhuInJiuhu
    ? 6
    : isPreYuannanInYuannan
      ? 5
      : isPreNanpingInNanping
        ? 4
        : isPreVerdoInVerdo
          ? 2
          : 1;
  const atkMul = isPreJiuhuInJiuhu
    ? 5
    : isPreYuannanInYuannan
      ? 4
      : isPreNanpingInNanping
        ? 3
        : isPreVerdoInVerdo
          ? 1.5
          : 1;

  return {
    hp: enemy.isBoss ? Math.round(enemy.hp * hpMul) : Math.round(enemy.hp * diffScale * hpMul),
    atk: enemy.isBoss ? Math.round(enemy.atk * atkMul) : Math.round(enemy.atk * diffScale * atkMul),
  };
}

export function isContinentUnlocked(continent: ContinentId, save: SaveData): boolean {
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
  return (
    save.fisherUnlocked &&
    save.glukaUnlocked &&
    save.verdoUnlocked &&
    save.nanpingUnlocked &&
    save.yuannanUnlocked &&
    save.jiuhuUnlocked
  );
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
      obj.continent !== 'jiuhu') ||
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
    if (STAGE_MAP[sid] && rec && typeof rec === 'object') {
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
    debugMode || isLevel30UnlockedForProgress(validClearedStages, liberatedRegions)
      ? EXPANDED_MAX_HERO_LEVEL
      : BASE_MAX_HERO_LEVEL;

  const mergedHeroes: Record<string, HeroProgress> = { ...base.heroes };
  const rawHeroes = obj.heroes as Record<string, Partial<HeroProgress>>;
  for (const h of HEROES) {
    if (rawHeroes[h.id]) {
      const maxStars = getHeroMaxStars(h);
      mergedHeroes[h.id] = {
        heroId: h.id,
        unlocked: Boolean(rawHeroes[h.id].unlocked || h.initialUnlocked),
        level: Math.min(maxHeroLevelForSave, Math.max(1, Number(rawHeroes[h.id].level ?? 1))),
        exp: Math.max(0, Number(rawHeroes[h.id].exp ?? 0)),
        stars: Math.min(maxStars, Math.max(h.initialStars, Number(rawHeroes[h.id].stars ?? h.initialStars))),
        skillLevel: Math.min(MAX_HERO_SKILL_LEVEL, Math.max(1, Number(rawHeroes[h.id].skillLevel ?? 1))),
        shards: 0,
      };
    }
  }

  const maxTeamSize = getMaxTeamSizeForProgress(validClearedStages, liberatedRegions);
  const validTeam = (obj.team as unknown[])
    .filter((id): id is string => typeof id === 'string' && Boolean(HERO_MAP[id]) && (debugMode || Boolean(mergedHeroes[id]?.unlocked)))
    .slice(0, maxTeamSize);

  const fisherUnlocked = areAllShiheRegionsLiberated(liberatedRegions);
  const glukaUnlocked = fisherUnlocked && areAllFisherRegionsLiberated(liberatedRegions);
  const verdoUnlocked = glukaUnlocked && areAllGlukaRegionsLiberated(liberatedRegions);
  const nanpingUnlocked = verdoUnlocked && areAllVerdoRegionsLiberated(liberatedRegions);
  const yuannanUnlocked = nanpingUnlocked && areAllNanpingRegionsLiberated(liberatedRegions);
  const jiuhuUnlocked = yuannanUnlocked && areAllYuannanRegionsLiberated(liberatedRegions);
  const safeContinent: ContinentId =
    obj.continent === 'jiuhu' && jiuhuUnlocked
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
      energyCapLevel: Math.max(
        1,
        Number((obj.resources as Partial<PlayerResourcesLike>).energyCapLevel ?? 1),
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
      defaultSpeed: (obj.settings as Partial<SaveData['settings']>)?.defaultSpeed === 2 ? 2 : 1,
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

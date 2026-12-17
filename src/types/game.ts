export type ContinentId =
  | 'shihe'
  | 'fisher'
  | 'gluka'
  | 'verdo'
  | 'nanping'
  | 'yuannan'
  | 'jiuhu'
  | 'yutian'
  | 'suiyue'
  | 'sakuragaoka'
  | 'tanbetsu'
  | 'yaka';

export type ChapterMode = 'chapter1' | 'chapter2' | 'chapter3' | 'special';

export type VaultDifficulty = 'easy' | 'normal' | 'hard';

export type BattleSpeed = 1 | 2 | 3 | 4;

export type HeroClass =
  | 'warrior'
  | 'guardian'
  | 'archer'
  | 'mage'
  | 'assassin'
  | 'support'
  | 'summoner';

export type ElementType = '光輝' | '烈焰' | '疾風' | '大地' | '星靈' | '暗影';

export type Rarity = 'SR' | 'SSR' | 'UR';

export type StageType = 'normal' | 'elite' | 'event' | 'boss';

export type StageTheme =
  | 'city'
  | 'village'
  | 'ruins'
  | 'road'
  | 'forest'
  | 'skyport'
  | 'castle'
  | 'rift'
  | 'mystic_forest'
  | 'abandoned_town'
  | 'labyrinth'
  | 'volcano'
  | 'arena'
  | 'iron_tower'
  | 'yutian_village'
  | 'slime_marsh'
  | 'vault'
  | 'moonlight'
  | 'sakura'
  | 'core'
  | 'void';

export type SkillEffectType =
  | 'aoe_blast'
  | 'heal_aura'
  | 'atk_buff'
  | 'knockback'
  | 'summon_ally'
  | 'shield_wall'
  | 'pierce_volley'
  | 'shadow_dash'
  | 'rapid_flurry'
  | 'heavy_bomb'
  | 'guaranteed_crit'
  | 'half_hp_berserk'
  | 'half_hp_revive'
  | 'global_curse_500'
  | 'rocket_strike'
  | 'wave_blast'
  | 'starlight_cleave'
  | 'earthquake'
  | 'instant_kill_non_boss'
  | 'fast_tank'
  | 'psychic_wave'
  | 'roast_chicken_burn'
  | 'smoke_poison_slow'
  | 'patrick_power';

export interface HeroSkill {
  id: string;
  name: string;
  slot: 'normal' | 'passive' | 'active' | 'awakened';
  description: string;
  effectType: SkillEffectType;
  powerMultiplier: number;
  cooldownSec: number;
  unlockLevel: number;
  unlockStars: number;
}

export interface HeroBaseStats {
  hp: number;
  atk: number;
  def: number;
  range: number;
  speed: number;
  attackSpeed: number; // attacks per second
  cost: number;
  cooldown: number; // deploy cooldown in seconds
}

export interface HeroVisualConfig {
  primaryColor: string;
  secondaryColor: string;
  accentColor: string;
  skinColor: string;
  hairColor: string;
  weaponType:
    | 'sword'
    | 'shield'
    | 'bow'
    | 'staff'
    | 'daggers'
    | 'tome'
    | 'orb'
    | 'halberd'
    | 'twin_blades'
    | 'bomb_pack'
    | 'rifle'
    | 'cane'
    | 'rocket'
    | 'wave_gauntlet'
    | 'sword_shield'
    | 'earth_staff'
    | 'magic_orb'
    | 'gloves'
    | 'fox_orb'
    | 'roast_chicken'
    | 'smoke_gun'
    | 'star_hammer';
  headgear:
    | 'visor'
    | 'hood'
    | 'crown'
    | 'helm'
    | 'mask'
    | 'circlet'
    | 'beret'
    | 'horns'
    | 'headband'
    | 'goggles'
    | 'launcher_hat'
    | 'rocket_cone'
    | 'crest'
    | 'glasses_pink_blue'
    | 'deity_crown'
    | 'wizard_hat'
    | 'suiyue_band'
    | 'fox_ears'
    | 'chef_hat'
    | 'gas_mask'
    | 'none';
  cloak: boolean;
}

export interface HeroDef {
  id: string;
  name: string;
  title: string;
  continent: ContinentId;
  heroClass: HeroClass;
  classLabel: string;
  rarity: Rarity;
  initialStars: number;
  element: ElementType;
  description: string;
  lore: string;
  obtainText: string;
  initialUnlocked: boolean;
  unlockCostGold: number;
  unlockShards: number;
  tacticalTags: string[];
  canUpgrade?: boolean;
  baseStats: HeroBaseStats;
  skills: HeroSkill[];
  visual: HeroVisualConfig;
}

export interface HeroProgress {
  heroId: string;
  unlocked: boolean;
  level: number;
  exp: number;
  stars: number; // 1 to 6
  skillLevel: number; // 1 to 10
  shards: number;
}

export type EnemyRank = 'soldier' | 'elite' | 'commander' | 'general' | 'supreme';

export type EnemyArchetype =
  | 'slime'
  | 'shield_guo'
  | 'ufo'
  | 'donation_box'
  | 'velo'
  | 'alien'
  | 'chimney_god'
  | 'boss_flying_beast'
  | 'boss_freemason_eye'
  | 'boss_dark_wujim'
  | 'tiger_lizard'
  | 'big_ufo'
  | 'shopping_bag'
  | 'slenderman'
  | 'boss_mutated_thomas'
  | 'alton'
  | 'sky_jellyfish'
  | 'boss_british_guy'
  | 'freemason_butterfly'
  | 'communist_trio'
  | 'blue_slime'
  | 'freemason_storm'
  | 'boss_yuannan_dragon'
  | 'freemason_giant'
  | 'lizard_intern'
  | 'signal_walker_5g'
  | 'freemason_scarecrow'
  | 'boss_attacking_british_guy'
  | 'freemason_turtle'
  | 'freemason_filth'
  | 'cross_thomas'
  | 'boss_angel_eye'
  | 'yeti'
  | 'freemason_villager'
  | 'freemason_pigman'
  | 'nanliang_lew'
  | 'monkey'
  | 'boss_blood_moon'
  | 'freemason_snake'
  | 'freemason_otter'
  | 'volcanic_ash'
  | 'freemason_bell'
  | 'boss_dark_leina'
  | 'freemason_eraser'
  | 'frank_watermelon'
  | 'boss_forest_deer'
  | 'boss_freemason_god'
  | 'boss_black_hole'
  | 'sacred_deer_tree';

export interface EnemyDef {
  id: string;
  name: string;
  rank: EnemyRank;
  rankLabel: string;
  archetype: EnemyArchetype;
  roleLabel: string;
  firstAppearance: string;
  continent: ContinentId | 'all' | 'special';
  hp: number;
  atk: number;
  def: number;
  range: number;
  speed: number;
  attackSpeed: number;
  isFlying: boolean;
  isBoss: boolean;
  aoeRadius: number;
  knockbackResist: number;
  goldDrop: number;
  description: string;
  primaryColor: string;
  accentColor: string;
  scale: number;
}

export interface WaveEntry {
  timeSec: number;
  enemyId: string;
  count: number;
  intervalSec: number;
  isBossWave?: boolean;
}

export interface StageReward {
  gold: number;
  exp: number;
  shards: number;
  shardHeroId: string;
  materials: number;
}

export type RegionControlStatus = 'freemason_controlled' | 'in_battle' | 'liberated';

export interface RegionDef {
  id: string;
  order: number;
  continent: ContinentId;
  subRegionName: string;
  placeName: string;
  title: string;
  description: string;
  freemasonCommander: string;
  freemasonGarrison: string;
  bossEnemyId: string;
  isContinentFinale?: boolean;
  liberationReward: StageReward & {
    recruitHeroId?: string;
    recruitHeroIds?: string[];
    teamSizeUpgradeTo?: number;
  };
  liberationStory: string;
}

export interface StageDef {
  id: string;
  regionId: string;
  order: number;
  continent: ContinentId | 'special';
  regionName: string;
  placeName: string;
  name: string;
  subtitle: string;
  stageType: StageType;
  theme: StageTheme;
  difficulty: number; // 1-50+
  difficultyLabel?: '簡單' | '普通' | '困難' | '中' | '中上' | '上';
  vaultDifficulty?: VaultDifficulty;
  recommendedPower: number;
  enemyBaseHp: number;
  playerBaseHpBonus: number;
  storyIntro: string;
  clearConditionText: string;
  isRegionBossStage: boolean;
  isContinentBossStage?: boolean;
  bossRewardMultiplier?: number;
  bannedHeroIds?: string[];
  requiredHeroIds?: string[];
  isInfiniteMode?: boolean;
  waves: WaveEntry[];
  firstClearReward: StageReward;
  repeatReward: StageReward;
}

export interface ContinentDef {
  id: ContinentId;
  chapter: 1 | 2 | 3;
  name: string;
  campaignLabel: string;
  subtitle: string;
  mapImage: string;
  description: string;
  features: string[];
  regions: {
    name: string;
    places: string[];
  }[];
  accentColor: string;
}

export interface QuestDef {
  id: string;
  category: 'main' | 'side' | 'achievement';
  title: string;
  regionTag: string;
  description: string;
  requirementType:
    | 'clear_stage'
    | 'liberate_region'
    | 'clear_count'
    | 'hero_level'
    | 'unlock_heroes'
    | 'battle_wins';
  targetId?: string;
  targetValue: number;
  rewardGold: number;
  rewardExp: number;
  rewardMaterials: number;
  rewardShards: number;
  rewardShardHeroId?: string;
}

export type PotionId = 'lucky' | 'power' | 'defense' | 'cannon' | 'undying_totem';

export interface PotionDef {
  id: PotionId;
  name: string;
  costGold: number;
  shortEffect: string;
  description: string;
  accentColor: string;
}

export interface PlayerResources {
  gold: number;
  expPool: number;
  materials: number;
  energyCapLevel: number;
}

export interface GameSettings {
  bgmEnabled: boolean;
  sfxEnabled: boolean;
  defaultSpeed: BattleSpeed;
  debugMode: boolean;
}

export interface SaveData {
  version: number;
  slotId: string;
  commanderName: string;
  continent: ContinentId;
  leaderId: string;
  playerLevel: number;
  playerExp: number;
  resources: PlayerResources;
  heroes: Record<string, HeroProgress>;
  team: string[];
  clearedStages: Record<string, { bestRating: 'S' | 'A' | 'B'; bestTimeSec: number; clears: number }>;
  liberatedRegions: string[];
  defeatedBosses: string[];
  claimedRegionRewards: string[];
  fisherUnlocked: boolean;
  glukaUnlocked: boolean;
  verdoUnlocked: boolean;
  nanpingUnlocked: boolean;
  yuannanUnlocked: boolean;
  jiuhuUnlocked: boolean;
  yutianUnlocked: boolean;
  suiyueUnlocked: boolean;
  sakuragaokaUnlocked: boolean;
  tanbetsuUnlocked: boolean;
  yakaUnlocked: boolean;
  evilRoomUnlocked?: boolean;
  gameCompleted?: boolean;
  trueInfiniteUnlocked?: boolean;
  goldenFramesUnlocked?: boolean;
  titles?: string[];
  activeTitle?: string;
  trueInfiniteBestWave?: number;
  trueInfiniteBestTimeSec?: number;
  seenEnemies: string[];
  dailyFarm: {
    date: string;
    count: number;
  };
  dailyVault: {
    date: string;
    easy: boolean;
    normal: boolean;
    hard: boolean;
  };
  unlockedSpeeds: {
    x2: boolean;
    x3: boolean;
    x4: boolean;
  };
  potions: Record<PotionId, number>;
  chapter1EpilogueSeen?: boolean;
  storyProgress: number;
  claimedQuests: string[];
  totalWins: number;
  totalEnemiesDefeated: number;
  settings: GameSettings;
  createdAt: number;
  updatedAt: number;
}

export interface SaveSlotSummary {
  slotId: string;
  commanderName: string;
  continent: ContinentId;
  leaderId: string;
  playerLevel: number;
  clearedCount: number;
  liberatedCount: number;
  fisherUnlocked: boolean;
  glukaUnlocked: boolean;
  verdoUnlocked?: boolean;
  nanpingUnlocked?: boolean;
  yuannanUnlocked?: boolean;
  jiuhuUnlocked?: boolean;
  yutianUnlocked?: boolean;
  suiyueUnlocked?: boolean;
  sakuragaokaUnlocked?: boolean;
  tanbetsuUnlocked?: boolean;
  yakaUnlocked?: boolean;
  gameCompleted?: boolean;
  updatedAt: number;
}

export type AppPhase = 'title' | 'onboarding' | 'chapter_select' | 'hub' | 'battle';

export type HubTab =
  | 'home'
  | 'map'
  | 'heroes'
  | 'team'
  | 'quests'
  | 'shop'
  | 'compendium'
  | 'settings';

export interface BattleSnapshot {
  playerBaseHp: number;
  playerBaseMaxHp: number;
  enemyBaseHp: number;
  enemyBaseMaxHp: number;
  energy: number;
  maxEnergy: number;
  energyLevel: number;
  energyUpgradeCost: number;
  elapsedSec: number;
  cooldowns: Record<string, number>;
  activeSkillCooldown: number;
  activeSkillMaxCooldown: number;
  allyCount: number;
  enemyCount: number;
  bossActive: boolean;
  bossName?: string;
  bossHp?: number;
  bossMaxHp?: number;
  bossPhase?: number;
  bossShieldActive?: boolean;
  bossInvincibleActive?: boolean;
  bossFlyingActive?: boolean;
  bossAbsorbShieldActive?: boolean;
  bossWindupLabel?: string;
  bossWindupProgress?: number;
  bossBarSegments?: number;
  bossBarLayerIndex?: number;
  bossDialogue?: { speaker: string; text: string; key: number };
  bossDeathCountdownSec?: number;
  deployCostMultiplier?: number;
  shuffledSlotOrder?: number[];
  lockedSlotIndices?: number[];
  p3ResonanceActive?: boolean;
  sporeStormActive?: boolean;
  infiniteWave?: number;
  angelPopupTriggerId?: number;
  enemiesDefeated: number;
  unitsDeployed: string[];
  activePotions?: PotionId[];
  undyingTotemAvailable?: boolean;
  undyingTotemTriggered?: boolean;
  outcome: 'playing' | 'victory' | 'defeat';
}

export interface LiberationEventPayload {
  region: RegionDef;
  unlockedNextRegion?: RegionDef;
  fisherJustUnlocked: boolean;
  glukaJustUnlocked: boolean;
  verdoJustUnlocked: boolean;
  nanpingJustUnlocked: boolean;
  yuannanJustUnlocked: boolean;
  jiuhuJustUnlocked: boolean;
  yutianJustUnlocked?: boolean;
  suiyueJustUnlocked?: boolean;
  sakuragaokaJustUnlocked?: boolean;
  tanbetsuJustUnlocked?: boolean;
  yakaJustUnlocked?: boolean;
  chapter1Completed?: boolean;
  evilRoomJustUnlocked?: boolean;
  gameCompletedJustNow?: boolean;
  goldenFramesJustUnlocked?: boolean;
  trueInfiniteJustUnlocked?: boolean;
  titleAwarded?: string;
  teamCapacityExpandedTo?: number;
  levelCapExpandedTo?: number;
  energyCapExpandedTo?: number;
  potionsGrantedEach?: number;
  recruitedHeroId?: string;
  recruitedHeroIds?: string[];
}

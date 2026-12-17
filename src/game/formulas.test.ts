import test from 'node:test';
import assert from 'node:assert/strict';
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
  BASE_ENERGY_CAP_LEVEL,
  BASE_MAX_HERO_LEVEL,
  canHeroUpgrade,
  computeBattleRating,
  computeDamage,
  computeRepeatReward,
  createNewSave,
  DAILY_FARM_LIMIT,
  DAILY_FARM_STAGE_ID,
  EXPANDED_ENERGY_CAP_LEVEL,
  EXPANDED_MAX_HERO_LEVEL,
  EXPANDED_MAX_HERO_LEVEL_40,
  EXPANDED_MAX_HERO_LEVEL_50,
  EXPANDED_MAX_TEAM_SIZE_10,
  getBattleEnergyRegenPerSec,
  getDailyFarmRemaining,
  getDailyVaultRemaining,
  getEffectiveHeroProgress,
  getEnemyEffectiveCombatStats,
  getHeroCombatPower,
  getHeroEffectiveStats,
  getHeroMaxStars,
  getHeroStarUpCost,
  getInitialBattleMaxEnergy,
  getLocalDateKey,
  getMaxEnergyCapLevel,
  getMaxHeroLevel,
  getMaxTeamSize,
  getQuestProgress,
  getRegionStatus,
  getUnlockedBattleSpeed,
  getUnlockedSpeeds,
  isChapter3Unlocked,
  isContinentUnlocked,
  isEvilRoomUnlocked,
  isGoldenFramesUnlocked,
  isRegionReadyToLiberate,
  isRegionUnlocked,
  isSpecialStagesUnlocked,
  isSpeedUnlocked,
  isStageUnlocked,
  isTrueInfiniteUnlocked,
  isVaultDifficultyClearedToday,
  MAX_HERO_SKILL_LEVEL,
  POTION_DEFS,
  POTION_MAP,
  shouldHideNextStageButton,
  SPEED_UNLOCK_COSTS,
  validateSaveData,
  validateTeamForStage,
} from './formulas';
import { HEROES, HERO_MAP } from '../data/heroes';
import { ENEMIES, ENEMY_MAP } from '../data/enemies';
import { QUESTS } from '../data/quests';
import {
  BOSS_REWARD_MULTIPLIER,
  CHAPTER1_EPILOGUE,
  CHAPTER3_FINALE_CREDITS,
  CHAPTER_META,
  CONTINENTS,
  DAILY_FARM_STAGE,
  getStageById,
  REGION_MAP,
  REGIONS,
  SPECIAL_STAGES,
  STAGE_MAP,
  STAGES,
  VAULT_STAGES,
} from '../data/world';

test('hero stat scaling increases monotonically with level and stars', () => {
  const gameHero = HERO_MAP['game'];
  const lv1 = getHeroEffectiveStats(gameHero, {
    heroId: 'game',
    unlocked: true,
    level: 1,
    exp: 0,
    stars: 1,
    skillLevel: 1,
    shards: 0,
  });
  const lv5 = getHeroEffectiveStats(gameHero, {
    heroId: 'game',
    unlocked: true,
    level: 5,
    exp: 0,
    stars: 2,
    skillLevel: 2,
    shards: 0,
  });

  assert.ok(lv5.hp > lv1.hp);
  assert.ok(lv5.atk > lv1.atk);
  assert.ok(lv5.def > lv1.def);
  assert.ok(lv5.cooldown <= lv1.cooldown);

  const p1 = getHeroCombatPower(gameHero, {
    heroId: 'game',
    unlocked: true,
    level: 1,
    exp: 0,
    stars: 1,
    skillLevel: 1,
    shards: 0,
  });
  const p5 = getHeroCombatPower(gameHero, {
    heroId: 'game',
    unlocked: true,
    level: 5,
    exp: 0,
    stars: 2,
    skillLevel: 2,
    shards: 0,
  });
  assert.ok(p5 > p1);
});

test('all 23 righteous heroes match exact specs, costs, stars, and unlock rules', () => {
  assert.equal(HEROES.length, 23);

  const starters = HEROES.filter((h) => h.initialUnlocked).map((h) => h.id).sort();
  assert.deepEqual(starters, ['game', 'sub', 'wujim']);

  assert.equal(HERO_MAP['game'].baseStats.cost, 50);
  assert.equal(HERO_MAP['wujim'].baseStats.cost, 75);
  assert.equal(HERO_MAP['sub'].baseStats.cost, 75);
  assert.equal(HERO_MAP['leina'].baseStats.cost, 125);
  assert.equal(HERO_MAP['leina'].initialStars, 2);
  assert.equal(HERO_MAP['derek'].baseStats.cost, 150);
  assert.equal(HERO_MAP['zzz'].baseStats.cost, 175);
  assert.equal(HERO_MAP['nanaya'].baseStats.cost, 250);
  assert.equal(HERO_MAP['nanaya'].initialStars, 3);
  assert.ok(HERO_MAP['nanaya'].skills.some((s) => s.effectType === 'guaranteed_crit'));
  assert.equal(HERO_MAP['lby'].baseStats.cost, 150);
  assert.equal(HERO_MAP['wf'].baseStats.cost, 250);
  assert.ok(HERO_MAP['wf'].skills.some((s) => s.effectType === 'heavy_bomb' && s.cooldownSec === 3));
  assert.equal(HERO_MAP['chenchen'].baseStats.cost, 300);
  assert.equal(HERO_MAP['chenchen'].initialStars, 3);
  assert.equal(HERO_MAP['chenchen'].visual.weaponType, 'cane');
  assert.equal(HERO_MAP['liuuuu'].baseStats.cost, 300);
  assert.ok(HERO_MAP['liuuuu'].skills.some((s) => s.effectType === 'half_hp_berserk'));
  assert.equal(HERO_MAP['omg'].baseStats.cost, 100);
  assert.ok(HERO_MAP['omg'].skills.some((s) => s.effectType === 'half_hp_revive'));
  assert.equal(HERO_MAP['nanchen'].baseStats.cost, 500);
  assert.equal(HERO_MAP['nanchen'].initialStars, 5);
  assert.ok(HERO_MAP['nanchen'].skills.some((s) => s.effectType === 'global_curse_500' && s.cooldownSec === 15));
  assert.equal(HERO_MAP['ntu_rocket'].name, '台大火箭');
  assert.equal(HERO_MAP['ntu_rocket'].initialStars, 5);
  assert.equal(HERO_MAP['ntu_rocket'].baseStats.cost, 300);
  assert.ok(HERO_MAP['ntu_rocket'].skills.some((s) => s.effectType === 'rocket_strike'));
  assert.equal(HERO_MAP['azhuang'].name, '阿莊');
  assert.equal(HERO_MAP['azhuang'].initialStars, 6);
  assert.equal(getHeroMaxStars('azhuang'), 6);
  assert.equal(HERO_MAP['azhuang'].baseStats.cost, 550);
  assert.equal(HERO_MAP['azhuang'].obtainText, '完成關卡「新平村」');
  assert.ok(HERO_MAP['azhuang'].skills.some((s) => s.effectType === 'wave_blast'));

  assert.equal(HERO_MAP['forever_tomorrow'].name, '明天見Forever');
  assert.equal(HERO_MAP['forever_tomorrow'].initialStars, 4);
  assert.equal(HERO_MAP['forever_tomorrow'].baseStats.cost, 350);
  assert.equal(HERO_MAP['forever_tomorrow'].obtainText, '完成關卡「南和市」');
  assert.equal(HERO_MAP['forever_tomorrow'].visual.headgear, 'glasses_pink_blue');
  assert.equal(HERO_MAP['forever_tomorrow'].visual.weaponType, 'sword_shield');
  assert.ok(HERO_MAP['forever_tomorrow'].skills.some((s) => s.effectType === 'starlight_cleave'));

  assert.equal(HERO_MAP['bread'].name, '麵包');
  assert.equal(HERO_MAP['bread'].initialStars, 4);
  assert.equal(HERO_MAP['bread'].baseStats.cost, 250);
  assert.equal(HERO_MAP['bread'].obtainText, '完成關卡「原南市」');
  assert.ok(HERO_MAP['bread'].skills.some((s) => s.effectType === 'earthquake'));

  assert.equal(HERO_MAP['mostly_none'].name, '大部分都沒有');
  assert.equal(HERO_MAP['mostly_none'].initialStars, 5);
  assert.equal(HERO_MAP['mostly_none'].baseStats.cost, 300);
  assert.equal(HERO_MAP['mostly_none'].obtainText, '完成關卡「萊留町」');
  assert.equal(HERO_MAP['mostly_none'].continent, 'jiuhu');
  assert.ok(HERO_MAP['mostly_none'].skills.some((s) => s.effectType === 'instant_kill_non_boss' && s.cooldownSec === 5));

  // Chapter 3 Heroes
  assert.equal(HERO_MAP['lew'].name, 'Lew');
  assert.equal(HERO_MAP['fox'].name, '狐狸');
  assert.equal(HERO_MAP['hero_0807kcb'].name, '0807kcb');
  assert.equal(HERO_MAP['tempest'].name, '坦派斯特');
  assert.equal(HERO_MAP['patrick'].name, '派大星');

  assert.equal(canHeroUpgrade('ntu_rocket'), false);
  for (const h of HEROES) {
    assert.ok(Array.isArray(h.tacticalTags) && h.tacticalTags.length >= 1, `${h.id} must have tacticalTags`);
  }
});

test('all 48 enemies (including 雪怪 and Chapter 3 bosses) match exact HP specs', () => {
  assert.equal(ENEMIES.length, 48);
  assert.equal(ENEMY_MAP['enemy_yeti'].name, '雪怪');
  assert.equal(ENEMY_MAP['enemy_yeti'].continent, 'special');
  assert.equal(ENEMY_MAP['enemy_yeti'].firstAppearance, '都留');
  assert.equal(ENEMY_MAP['boss_shihe_beast'].hp, 4000);
  assert.equal(ENEMY_MAP['boss_shihe_beast'].firstAppearance, '三河市');
  assert.equal(ENEMY_MAP['boss_freemason_eye'].hp, 6500);
  assert.equal(ENEMY_MAP['boss_freemason_eye'].firstAppearance, '天童町');
  assert.equal(ENEMY_MAP['boss_dark_wujim'].hp, 9999);
  assert.equal(ENEMY_MAP['boss_dark_wujim'].firstAppearance, '平松町');
  assert.equal(ENEMY_MAP['boss_mutated_thomas'].name, '異化的湯瑪斯');
  assert.equal(ENEMY_MAP['boss_mutated_thomas'].firstAppearance, '北維爾多市');
  assert.equal(ENEMY_MAP['boss_mutated_thomas'].hp, 14000);
  assert.equal(ENEMY_MAP['boss_british_guy'].name, '英國佬');
  assert.equal(ENEMY_MAP['boss_british_guy'].firstAppearance, '大屯火山');
  assert.equal(ENEMY_MAP['boss_british_guy'].hp, 19999);
  assert.equal(ENEMY_MAP['boss_yuannan_dragon'].name, '原南之龍');
  assert.equal(ENEMY_MAP['boss_yuannan_dragon'].firstAppearance, '原南競技場');
  assert.equal(ENEMY_MAP['boss_yuannan_dragon'].hp, 49999);
  assert.equal(ENEMY_MAP['boss_attacking_british_guy'].name, '進擊的英國佬');
  assert.equal(ENEMY_MAP['boss_attacking_british_guy'].firstAppearance, '馬森市');
  assert.equal(ENEMY_MAP['boss_attacking_british_guy'].hp, 99999);
  assert.equal(ENEMY_MAP['boss_angel_eye'].name, '天使之眼');
  assert.equal(ENEMY_MAP['boss_angel_eye'].firstAppearance, '玉田市');
  assert.equal(ENEMY_MAP['boss_angel_eye'].hp, 499999);

  assert.equal(ENEMY_MAP['boss_blood_moon'].hp, 599999);
  assert.equal(ENEMY_MAP['boss_dark_leina'].hp, 1200000);
  assert.equal(ENEMY_MAP['boss_forest_deer'].hp, 180000);
  assert.equal(ENEMY_MAP['boss_freemason_god'].hp, 2000000);
  assert.equal(ENEMY_MAP['boss_black_hole'].hp, 5000000);

  assert.equal(ENEMY_MAP['enemy_slime'].firstAppearance, '斯和市');
  assert.equal(ENEMY_MAP['enemy_guo_qiye'].firstAppearance, '斯和市');
  assert.equal(ENEMY_MAP['enemy_ufo'].firstAppearance, '八千代市');
  assert.equal(ENEMY_MAP['enemy_donation_box'].firstAppearance, '坂本市');
  assert.equal(ENEMY_MAP['enemy_velo'].firstAppearance, '費雪市');
  assert.equal(ENEMY_MAP['enemy_alien'].firstAppearance, '森田村');
  assert.equal(ENEMY_MAP['enemy_chimney_god'].firstAppearance, '安住市');
  assert.equal(ENEMY_MAP['enemy_tiger_lizard'].firstAppearance, '維爾多市');
  assert.equal(ENEMY_MAP['enemy_big_ufo'].firstAppearance, '丸鈴市');
  assert.equal(ENEMY_MAP['enemy_shopping_bag'].firstAppearance, '羽青市');
  assert.equal(ENEMY_MAP['enemy_slenderman'].firstAppearance, '益明村');
  assert.equal(ENEMY_MAP['enemy_alton'].firstAppearance, '新平村');
  assert.equal(ENEMY_MAP['enemy_sky_jellyfish'].firstAppearance, '西南平市');
  assert.equal(ENEMY_MAP['enemy_sky_jellyfish'].isFlying, true);

  assert.equal(ENEMY_MAP['enemy_freemason_butterfly'].hp, 3000);
  assert.equal(ENEMY_MAP['enemy_freemason_butterfly'].firstAppearance, '南和市');
  assert.equal(ENEMY_MAP['enemy_communist_trio'].firstAppearance, '南和市');
  assert.equal(ENEMY_MAP['enemy_blue_slime'].firstAppearance, '南和市');
  assert.equal(ENEMY_MAP['enemy_freemason_storm'].hp, 4500);
  assert.equal(ENEMY_MAP['enemy_freemason_storm'].firstAppearance, '上田町');

  assert.equal(ENEMY_MAP['enemy_freemason_giant'].hp, 3000);
  assert.equal(ENEMY_MAP['enemy_freemason_giant'].firstAppearance, '維那瀨村');
  assert.equal(ENEMY_MAP['enemy_lizard_intern'].firstAppearance, '萊留町');
  assert.equal(ENEMY_MAP['enemy_5g_walker'].firstAppearance, '塔谷村');
  assert.equal(ENEMY_MAP['enemy_scarecrow'].firstAppearance, '天凡村');

  assert.equal(ENEMY_MAP['enemy_freemason_turtle'].firstAppearance, '浮島村');
  assert.equal(ENEMY_MAP['enemy_freemason_filth'].firstAppearance, '星降町');
  assert.equal(ENEMY_MAP['enemy_cross_thomas'].hp, 1000);
  assert.equal(ENEMY_MAP['enemy_cross_thomas'].firstAppearance, '新緑村');
});

test('Debug mode unlocks all upgradeable heroes at Lv.50 while pinning ntu_rocket at Lv.1 / 5★ / Skill Lv.1', () => {
  const save = createNewSave({
    slotId: 'slot-dbg',
    commanderName: '除錯測試',
    leaderId: 'game',
  });
  assert.equal(save.settings.debugMode, false);
  assert.equal(getMaxHeroLevel(save), BASE_MAX_HERO_LEVEL);
  assert.equal(getMaxEnergyCapLevel(save), BASE_ENERGY_CAP_LEVEL);
  assert.equal(getEffectiveHeroProgress(save, 'nanchen').unlocked, false);
  assert.equal(getEffectiveHeroProgress(save, 'azhuang').unlocked, false);
  assert.equal(getEffectiveHeroProgress(save, 'mostly_none').unlocked, false);

  const debugSave = { ...save, settings: { ...save.settings, debugMode: true } };
  assert.equal(getMaxHeroLevel(debugSave), EXPANDED_MAX_HERO_LEVEL_50);
  assert.equal(getMaxEnergyCapLevel(debugSave), EXPANDED_ENERGY_CAP_LEVEL);
  assert.equal(getMaxTeamSize(debugSave), EXPANDED_MAX_TEAM_SIZE_10);
  for (const hero of HEROES) {
    const eff = getEffectiveHeroProgress(debugSave, hero.id);
    assert.equal(eff.unlocked, true);
    if (canHeroUpgrade(hero)) {
      assert.equal(eff.level, EXPANDED_MAX_HERO_LEVEL_50);
      assert.equal(eff.stars, getHeroMaxStars(hero));
      assert.equal(eff.skillLevel, MAX_HERO_SKILL_LEVEL);
    } else {
      assert.equal(eff.level, 1);
      assert.equal(eff.stars, hero.initialStars);
      assert.equal(eff.skillLevel, 1);
    }
  }
  assert.equal(getEffectiveHeroProgress(debugSave, 'azhuang').stars, 6);
  assert.equal(getEffectiveHeroProgress(debugSave, 'ntu_rocket').level, 1);
});

test('damage formula mitigates defense without returning zero or negative', () => {
  const highDefDmg = computeDamage(50, 1000, 1);
  const lowDefDmg = computeDamage(50, 10, 1);
  assert.ok(highDefDmg >= 4);
  assert.ok(lowDefDmg > highDefDmg);
});

test('energy economy scales and supports deploying 500-cost 南辰 and 550-cost 阿莊 in battle', () => {
  const cap1 = getInitialBattleMaxEnergy(1, 1);
  const cap4 = getInitialBattleMaxEnergy(1, 4);
  const cap5 = getInitialBattleMaxEnergy(1, 5);
  const regen1 = getBattleEnergyRegenPerSec(1, 1);
  const regen2 = getBattleEnergyRegenPerSec(2, 3);
  assert.ok(cap4 >= 500, `Lv.4 battle energy cap (${cap4}) must allow deploying 500-cost 南辰`);
  assert.ok(cap5 >= 550, `Lv.5 battle energy cap (${cap5}) must allow deploying 550-cost 阿莊`);
  assert.ok(regen2 > regen1);
  assert.ok(cap4 > cap1);
});

test('battle rating returns S, A, B appropriately', () => {
  assert.equal(computeBattleRating(0.95, 45), 'S');
  assert.equal(computeBattleRating(0.5, 110), 'A');
  assert.equal(computeBattleRating(0.2, 170), 'B');
});

test('every region requires only 1 fight and chapters progress all 12 continents (84 stages)', () => {
  assert.equal(REGIONS.length, 84);
  assert.equal(STAGES.length, 84);

  assert.equal(CONTINENTS.shihe.chapter, 1);
  assert.equal(CONTINENTS.fisher.chapter, 1);
  assert.equal(CONTINENTS.gluka.chapter, 1);
  assert.equal(CONTINENTS.verdo.chapter, 1);
  assert.equal(CONTINENTS.nanping.chapter, 1);
  assert.equal(CONTINENTS.yuannan.chapter, 2);
  assert.equal(CONTINENTS.jiuhu.chapter, 2);
  assert.equal(CONTINENTS.yutian.chapter, 2);
  assert.equal(CONTINENTS.suiyue.chapter, 3);
  assert.equal(CONTINENTS.sakuragaoka.chapter, 3);
  assert.equal(CONTINENTS.tanbetsu.chapter, 3);
  assert.equal(CONTINENTS.yaka.chapter, 3);
  assert.equal(CHAPTER_META.chapter1.fullTitle, '第一章：斯和起源');
  assert.equal(CHAPTER_META.chapter2.fullTitle, '第二章：原南之役');
  assert.equal(CHAPTER_META.chapter3.fullTitle, '第三章：北伐之戰');
  for (const c of Object.values(CONTINENTS)) {
    assert.ok(!c.name.includes('府') && !c.name.includes('縣'), `${c.name} must end with 大陸`);
  }
  assert.ok(CHAPTER1_EPILOGUE.paragraphs.length >= 2);
  assert.ok(CHAPTER3_FINALE_CREDITS.paragraphs.length >= 2);

  for (const reg of REGIONS) {
    const stagesInRegion = STAGES.filter((s) => s.regionId === reg.id);
    assert.equal(stagesInRegion.length, 1, `Region ${reg.placeName} must have exactly 1 stage`);
  }

  // 西鵴村 (jiuhu-2) spawns only Velo in large waves
  const jiuhu2Waves = STAGE_MAP['jiuhu-2'].waves;
  assert.ok(jiuhu2Waves.length > 0);
  assert.ok(jiuhu2Waves.every((w) => w.enemyId === 'enemy_velo'));
  const totalVelos = jiuhu2Waves.reduce((sum, w) => sum + w.count, 0);
  assert.ok(totalVelos >= 40);

  // 黑鉄村 (yutian-5) spawns slimes only
  const yutian5Waves = STAGE_MAP['yutian-5'].waves;
  assert.ok(yutian5Waves.length > 0);
  assert.ok(yutian5Waves.every((w) => w.enemyId === 'enemy_slime' || w.enemyId === 'enemy_blue_slime'));

  assert.deepEqual(REGION_MAP['reg_gluka_2'].liberationReward.recruitHeroIds, ['liuuuu', 'omg', 'nanchen']);
  assert.deepEqual(REGION_MAP['reg_verdo_4'].liberationReward.recruitHeroIds, ['ntu_rocket']);
  assert.equal(REGION_MAP['reg_verdo_1'].liberationReward.teamSizeUpgradeTo, 7);
  assert.deepEqual(REGION_MAP['reg_nanping_1'].liberationReward.recruitHeroIds, ['azhuang']);
  assert.deepEqual(REGION_MAP['reg_yuannan_1'].liberationReward.recruitHeroIds, ['forever_tomorrow']);
  assert.deepEqual(REGION_MAP['reg_yuannan_5'].liberationReward.recruitHeroIds, ['bread']);
  assert.deepEqual(REGION_MAP['reg_jiuhu_3'].liberationReward.recruitHeroIds, ['mostly_none']);

  assert.equal(ENEMY_MAP[REGION_MAP['reg_shihe_9'].bossEnemyId].name, '斯和不明飛獸');
  assert.equal(ENEMY_MAP[REGION_MAP['reg_fisher_5'].bossEnemyId].name, '共濟會之眼');
  const darkWujim = ENEMY_MAP[REGION_MAP['reg_gluka_3'].bossEnemyId];
  assert.equal(darkWujim.name, '黑化版Wujim');
  assert.ok(darkWujim.description.includes('共濟會面試失敗'));
  assert.equal(ENEMY_MAP[REGION_MAP['reg_verdo_7'].bossEnemyId].name, '異化的湯瑪斯');
  assert.equal(ENEMY_MAP[REGION_MAP['reg_nanping_7'].bossEnemyId].name, '英國佬');
  assert.equal(ENEMY_MAP[REGION_MAP['reg_yuannan_6'].bossEnemyId].name, '原南之龍');
  assert.equal(ENEMY_MAP[REGION_MAP['reg_jiuhu_7'].bossEnemyId].name, '進擊的英國佬');
  assert.equal(ENEMY_MAP[REGION_MAP['reg_yutian_6'].bossEnemyId].name, '天使之眼');

  const save = createNewSave({
    slotId: 'slot-1',
    commanderName: '測試勇者',
    continent: 'gluka',
    leaderId: 'game',
  });
  assert.equal(save.continent, 'shihe');
  assert.equal(save.fisherUnlocked, false);
  assert.equal(save.glukaUnlocked, false);
  assert.equal(save.verdoUnlocked, false);
  assert.equal(save.nanpingUnlocked, false);
  assert.equal(save.yuannanUnlocked, false);
  assert.equal(save.jiuhuUnlocked, false);
  assert.equal(save.yutianUnlocked, false);
  assert.equal(getMaxTeamSize(save), 5);
  assert.equal(isContinentUnlocked('shihe', save), true);
  assert.equal(isContinentUnlocked('fisher', save), false);
  assert.equal(isContinentUnlocked('gluka', save), false);
  assert.equal(isContinentUnlocked('verdo', save), false);
  assert.equal(isContinentUnlocked('nanping', save), false);
  assert.equal(isContinentUnlocked('yuannan', save), false);
  assert.equal(isContinentUnlocked('jiuhu', save), false);
  assert.equal(isContinentUnlocked('yutian', save), false);

  const reg1 = REGION_MAP['reg_shihe_1'];
  const reg2 = REGION_MAP['reg_shihe_2'];
  const regFisher1 = REGION_MAP['reg_fisher_1'];
  const regGluka1 = REGION_MAP['reg_gluka_1'];
  const regVerdo1 = REGION_MAP['reg_verdo_1'];
  const regNanping1 = REGION_MAP['reg_nanping_1'];
  const regYuannan1 = REGION_MAP['reg_yuannan_1'];
  const regJiuhu1 = REGION_MAP['reg_jiuhu_1'];
  const regYutian1 = REGION_MAP['reg_yutian_1'];

  assert.equal(getRegionStatus(reg1, save), 'in_battle');
  assert.equal(getRegionStatus(reg2, save), 'freemason_controlled');
  assert.equal(isRegionUnlocked(regFisher1, save), false);
  assert.equal(isRegionUnlocked(regGluka1, save), false);
  assert.equal(isRegionUnlocked(regVerdo1, save), false);
  assert.equal(isRegionUnlocked(regNanping1, save), false);
  assert.equal(isRegionUnlocked(regYuannan1, save), false);
  assert.equal(isRegionUnlocked(regJiuhu1, save), false);
  assert.equal(isRegionUnlocked(regYutian1, save), false);

  const s1 = STAGE_MAP['shihe-1'];
  const s2 = STAGE_MAP['shihe-2'];
  const f1 = STAGE_MAP['fisher-1'];
  const g1 = STAGE_MAP['gluka-1'];
  const v1 = STAGE_MAP['verdo-1'];
  const n1 = STAGE_MAP['nanping-1'];
  const y1 = STAGE_MAP['yuannan-1'];
  const j1 = STAGE_MAP['jiuhu-1'];
  const yt1 = STAGE_MAP['yutian-1'];

  assert.equal(isStageUnlocked(s1, save), true);
  assert.equal(isStageUnlocked(s2, save), false);
  assert.equal(isStageUnlocked(f1, save), false);
  assert.equal(isStageUnlocked(g1, save), false);
  assert.equal(isStageUnlocked(v1, save), false);
  assert.equal(isStageUnlocked(n1, save), false);
  assert.equal(isStageUnlocked(y1, save), false);
  assert.equal(isStageUnlocked(j1, save), false);
  assert.equal(isStageUnlocked(yt1, save), false);

  save.clearedStages['shihe-1'] = { bestRating: 'S', bestTimeSec: 40, clears: 1 };
  assert.equal(isRegionReadyToLiberate('reg_shihe_1', save.clearedStages), true);
  save.liberatedRegions.push('reg_shihe_1');

  assert.equal(getRegionStatus(reg1, save), 'liberated');
  assert.equal(getRegionStatus(reg2, save), 'in_battle');
  assert.equal(isStageUnlocked(s2, save), true);

  const shiheRegions = REGIONS.filter((r) => r.continent === 'shihe').map((r) => r.id);
  save.liberatedRegions = [...shiheRegions];
  assert.equal(areAllShiheRegionsLiberated(save.liberatedRegions), true);
  save.fisherUnlocked = true;
  assert.equal(isContinentUnlocked('fisher', save), true);
  assert.equal(isRegionUnlocked(regFisher1, save), true);
  assert.equal(isStageUnlocked(f1, save), true);
  assert.equal(isContinentUnlocked('gluka', save), false);
  assert.equal(isRegionUnlocked(regGluka1, save), false);

  const fisherRegions = REGIONS.filter((r) => r.continent === 'fisher').map((r) => r.id);
  save.liberatedRegions = [...shiheRegions, ...fisherRegions];
  assert.equal(areAllFisherRegionsLiberated(save.liberatedRegions), true);
  save.glukaUnlocked = true;
  assert.equal(isContinentUnlocked('gluka', save), true);
  assert.equal(isRegionUnlocked(regGluka1, save), true);
  assert.equal(isStageUnlocked(g1, save), true);
  assert.equal(isContinentUnlocked('verdo', save), false);

  const glukaRegions = REGIONS.filter((r) => r.continent === 'gluka').map((r) => r.id);
  save.liberatedRegions = [...shiheRegions, ...fisherRegions, ...glukaRegions];
  assert.equal(areAllGlukaRegionsLiberated(save.liberatedRegions), true);
  save.verdoUnlocked = true;
  assert.equal(isContinentUnlocked('verdo', save), true);
  assert.equal(isRegionUnlocked(regVerdo1, save), true);
  assert.equal(isStageUnlocked(v1, save), true);
  assert.equal(isContinentUnlocked('nanping', save), false);

  const verdoRegions = REGIONS.filter((r) => r.continent === 'verdo').map((r) => r.id);
  save.liberatedRegions = [...shiheRegions, ...fisherRegions, ...glukaRegions, 'reg_verdo_1'];
  assert.equal(getMaxTeamSize(save), 7);

  save.liberatedRegions = [...shiheRegions, ...fisherRegions, ...glukaRegions, ...verdoRegions];
  assert.equal(areAllVerdoRegionsLiberated(save.liberatedRegions), true);
  save.nanpingUnlocked = true;
  assert.equal(isContinentUnlocked('nanping', save), true);
  assert.equal(isRegionUnlocked(regNanping1, save), true);
  assert.equal(isStageUnlocked(n1, save), true);
  assert.equal(isContinentUnlocked('yuannan', save), false);

  const nanpingRegions = REGIONS.filter((r) => r.continent === 'nanping').map((r) => r.id);
  save.liberatedRegions = [...shiheRegions, ...fisherRegions, ...glukaRegions, ...verdoRegions, ...nanpingRegions];
  assert.equal(areAllNanpingRegionsLiberated(save.liberatedRegions), true);
  save.yuannanUnlocked = true;
  assert.equal(isContinentUnlocked('yuannan', save), true);
  assert.equal(isRegionUnlocked(regYuannan1, save), true);
  assert.equal(isStageUnlocked(y1, save), true);
  assert.equal(isContinentUnlocked('jiuhu', save), false);

  // Clearing reg_yuannan_6 unlocks hero level cap Lv.30 and Jiuhu campaign
  const yuannanRegions = REGIONS.filter((r) => r.continent === 'yuannan').map((r) => r.id);
  save.liberatedRegions = [
    ...shiheRegions,
    ...fisherRegions,
    ...glukaRegions,
    ...verdoRegions,
    ...nanpingRegions,
    ...yuannanRegions,
  ];
  assert.equal(getMaxHeroLevel(save), EXPANDED_MAX_HERO_LEVEL);
  assert.equal(areAllYuannanRegionsLiberated(save.liberatedRegions), true);
  save.jiuhuUnlocked = true;
  assert.equal(isContinentUnlocked('jiuhu', save), true);
  assert.equal(isRegionUnlocked(regJiuhu1, save), true);
  assert.equal(isStageUnlocked(j1, save), true);
  assert.equal(isContinentUnlocked('yutian', save), false);

  // Clearing Jiuhu unlocks Yutian campaign; reg_yutian_3 unlocks Hero Lv.40 and Energy Cap Lv.20
  const jiuhuRegions = REGIONS.filter((r) => r.continent === 'jiuhu').map((r) => r.id);
  save.liberatedRegions = [...save.liberatedRegions, ...jiuhuRegions];
  assert.equal(areAllJiuhuRegionsLiberated(save.liberatedRegions), true);
  save.yutianUnlocked = true;
  assert.equal(isContinentUnlocked('yutian', save), true);
  assert.equal(isRegionUnlocked(regYutian1, save), true);
  assert.equal(isStageUnlocked(yt1, save), true);

  save.liberatedRegions.push('reg_yutian_3');
  assert.equal(getMaxHeroLevel(save), EXPANDED_MAX_HERO_LEVEL_40);
  assert.equal(getMaxEnergyCapLevel(save), EXPANDED_ENERGY_CAP_LEVEL);
});

test('Verdo stages apply HP x2 and ATK x1.5 to previous enemies while keeping Verdo natives unmultiplied', () => {
  const verdoStage1 = STAGE_MAP['verdo-1'];
  const diffScale = 1 + (verdoStage1.difficulty - 1) * 0.045;

  const guoQiye = ENEMY_MAP['enemy_guo_qiye'];
  const scaledGuo = getEnemyEffectiveCombatStats(guoQiye, verdoStage1);
  assert.equal(scaledGuo.hp, Math.round(guoQiye.hp * diffScale * 2));
  assert.equal(scaledGuo.atk, Math.round(guoQiye.atk * diffScale * 1.5));

  const tigerLizard = ENEMY_MAP['enemy_tiger_lizard'];
  const scaledLizard = getEnemyEffectiveCombatStats(tigerLizard, verdoStage1);
  assert.equal(scaledLizard.hp, Math.round(tigerLizard.hp * diffScale));
  assert.equal(scaledLizard.atk, Math.round(tigerLizard.atk * diffScale));

  const thomas = ENEMY_MAP['boss_mutated_thomas'];
  const scaledThomas = getEnemyEffectiveCombatStats(thomas, STAGE_MAP['verdo-7']);
  assert.equal(scaledThomas.hp, 14000);
  assert.equal(scaledThomas.atk, thomas.atk);
});

test('Nanping stages apply HP x4 and ATK x3 to all pre-Nanping enemies while keeping Nanping natives unmultiplied', () => {
  const nanpingStage1 = STAGE_MAP['nanping-1'];
  const diffScale = 1 + (nanpingStage1.difficulty - 1) * 0.045;

  const guoQiye = ENEMY_MAP['enemy_guo_qiye'];
  const scaledGuo = getEnemyEffectiveCombatStats(guoQiye, nanpingStage1);
  assert.equal(scaledGuo.hp, Math.round(guoQiye.hp * diffScale * 4));
  assert.equal(scaledGuo.atk, Math.round(guoQiye.atk * diffScale * 3));

  const tigerLizard = ENEMY_MAP['enemy_tiger_lizard'];
  const scaledLizard = getEnemyEffectiveCombatStats(tigerLizard, nanpingStage1);
  assert.equal(scaledLizard.hp, Math.round(tigerLizard.hp * diffScale * 4));
  assert.equal(scaledLizard.atk, Math.round(tigerLizard.atk * diffScale * 3));

  const alton = ENEMY_MAP['enemy_alton'];
  const scaledAlton = getEnemyEffectiveCombatStats(alton, nanpingStage1);
  assert.equal(scaledAlton.hp, Math.round(alton.hp * diffScale));
  assert.equal(scaledAlton.atk, Math.round(alton.atk * diffScale));

  const britishGuy = ENEMY_MAP['boss_british_guy'];
  const scaledBoss = getEnemyEffectiveCombatStats(britishGuy, STAGE_MAP['nanping-7']);
  assert.equal(scaledBoss.hp, 19999);
  assert.equal(scaledBoss.atk, britishGuy.atk);
});

test('Yuannan stages apply HP x5 and ATK x4 to all pre-Yuannan enemies while keeping Yuannan natives unmultiplied', () => {
  const yuannanStage1 = STAGE_MAP['yuannan-1'];
  const diffScale = 1 + (yuannanStage1.difficulty - 1) * 0.045;

  const guoQiye = ENEMY_MAP['enemy_guo_qiye'];
  const scaledGuo = getEnemyEffectiveCombatStats(guoQiye, yuannanStage1);
  assert.equal(scaledGuo.hp, Math.round(guoQiye.hp * diffScale * 5));
  assert.equal(scaledGuo.atk, Math.round(guoQiye.atk * diffScale * 4));

  const alton = ENEMY_MAP['enemy_alton'];
  const scaledAlton = getEnemyEffectiveCombatStats(alton, yuannanStage1);
  assert.equal(scaledAlton.hp, Math.round(alton.hp * diffScale * 5));
  assert.equal(scaledAlton.atk, Math.round(alton.atk * diffScale * 4));

  const butterfly = ENEMY_MAP['enemy_freemason_butterfly'];
  const scaledButterfly = getEnemyEffectiveCombatStats(butterfly, yuannanStage1);
  assert.equal(scaledButterfly.hp, Math.round(butterfly.hp * diffScale));
  assert.equal(scaledButterfly.atk, Math.round(butterfly.atk * diffScale));

  const dragon = ENEMY_MAP['boss_yuannan_dragon'];
  const scaledDragon = getEnemyEffectiveCombatStats(dragon, STAGE_MAP['yuannan-6']);
  assert.equal(scaledDragon.hp, 49999);
  assert.equal(scaledDragon.atk, dragon.atk);
});

test('Jiuhu stages apply HP x6 and ATK x5 to all pre-Jiuhu enemies while keeping Jiuhu natives unmultiplied', () => {
  const jiuhuStage1 = STAGE_MAP['jiuhu-1'];
  const diffScale = 1 + (jiuhuStage1.difficulty - 1) * 0.045;

  const guoQiye = ENEMY_MAP['enemy_guo_qiye'];
  const scaledGuo = getEnemyEffectiveCombatStats(guoQiye, jiuhuStage1);
  assert.equal(scaledGuo.hp, Math.round(guoQiye.hp * diffScale * 6));
  assert.equal(scaledGuo.atk, Math.round(guoQiye.atk * diffScale * 5));

  const butterfly = ENEMY_MAP['enemy_freemason_butterfly'];
  const scaledButterfly = getEnemyEffectiveCombatStats(butterfly, jiuhuStage1);
  assert.equal(scaledButterfly.hp, Math.round(butterfly.hp * diffScale * 6));
  assert.equal(scaledButterfly.atk, Math.round(butterfly.atk * diffScale * 5));

  const giant = ENEMY_MAP['enemy_freemason_giant'];
  const scaledGiant = getEnemyEffectiveCombatStats(giant, jiuhuStage1);
  assert.equal(scaledGiant.hp, Math.round(giant.hp * diffScale));
  assert.equal(scaledGiant.atk, Math.round(giant.atk * diffScale));

  const boss = ENEMY_MAP['boss_attacking_british_guy'];
  const scaledBoss = getEnemyEffectiveCombatStats(boss, STAGE_MAP['jiuhu-7']);
  assert.equal(scaledBoss.hp, 99999);
  assert.equal(scaledBoss.atk, boss.atk);
});

test('Yutian stages apply HP x7 and ATK x6 to all pre-Yutian enemies while keeping Yutian natives unmultiplied', () => {
  const yutianStage1 = STAGE_MAP['yutian-1'];
  const diffScale = 1 + (yutianStage1.difficulty - 1) * 0.045;

  const guoQiye = ENEMY_MAP['enemy_guo_qiye'];
  const scaledGuo = getEnemyEffectiveCombatStats(guoQiye, yutianStage1);
  assert.equal(scaledGuo.hp, Math.round(guoQiye.hp * diffScale * 7));
  assert.equal(scaledGuo.atk, Math.round(guoQiye.atk * diffScale * 6));

  const giant = ENEMY_MAP['enemy_freemason_giant'];
  const scaledGiant = getEnemyEffectiveCombatStats(giant, yutianStage1);
  assert.equal(scaledGiant.hp, Math.round(giant.hp * diffScale * 7));
  assert.equal(scaledGiant.atk, Math.round(giant.atk * diffScale * 6));

  const turtle = ENEMY_MAP['enemy_freemason_turtle'];
  const scaledTurtle = getEnemyEffectiveCombatStats(turtle, yutianStage1);
  assert.equal(scaledTurtle.hp, Math.round(turtle.hp * diffScale));
  assert.equal(scaledTurtle.atk, Math.round(turtle.atk * diffScale));

  const angelEye = ENEMY_MAP['boss_angel_eye'];
  const scaledBoss = getEnemyEffectiveCombatStats(angelEye, STAGE_MAP['yutian-6']);
  assert.equal(scaledBoss.hp, 499999);
  assert.equal(scaledBoss.atk, angelEye.atk);
});

test('Freemason Vault 3-tier difficulties grant +300/+1000/+9999 gold, exclude Yeti, and enforce 1/day per tier', () => {
  assert.equal(VAULT_STAGES.length, 3);
  const easy = getStageById('vault-easy')!;
  const normal = getStageById('vault-normal')!;
  const hard = getStageById('vault-hard')!;
  assert.equal(easy.id, DAILY_FARM_STAGE.id);
  assert.equal(easy.firstClearReward.gold, 300);
  assert.equal(normal.firstClearReward.gold, 1000);
  assert.equal(hard.firstClearReward.gold, 9999);

  for (const vs of VAULT_STAGES) {
    assert.deepEqual(vs.firstClearReward, vs.repeatReward);
    assert.ok(vs.waves.every((w) => w.enemyId !== 'enemy_yeti'));
    assert.ok(vs.waves.every((w) => Boolean(ENEMY_MAP[w.enemyId])));
  }

  const save = createNewSave({
    slotId: 'slot-daily',
    commanderName: '金庫測試',
    leaderId: 'game',
  });
  assert.equal(getDailyVaultRemaining(save), 3);
  assert.equal(getDailyFarmRemaining(save), 3);
  assert.equal(isVaultDifficultyClearedToday(save, 'easy'), false);

  save.dailyVault = { date: getLocalDateKey(), easy: true, normal: false, hard: true };
  assert.equal(isVaultDifficultyClearedToday(save, 'easy'), true);
  assert.equal(isVaultDifficultyClearedToday(save, 'normal'), false);
  assert.equal(isVaultDifficultyClearedToday(save, 'hard'), true);
  assert.equal(getDailyVaultRemaining(save), 1);

  // Previous day resets all 3 difficulties
  save.dailyVault = { date: '2020-01-01', easy: true, normal: true, hard: true };
  assert.equal(getDailyVaultRemaining(save), 3);
});

test('Special stages unlock after 三河市, match exact bosses/difficulties, and keep 雪怪 exclusive to 都留', () => {
  assert.equal(SPECIAL_STAGES.length, 7);

  const save = createNewSave({
    slotId: 'slot-sp',
    commanderName: '特殊測試',
    leaderId: 'game',
  });
  assert.equal(isSpecialStagesUnlocked(save), false);
  save.liberatedRegions.push('reg_shihe_9');
  assert.equal(isSpecialStagesUnlocked(save), true);

  const tsuru = getStageById('special-tsuru')!;
  const aono = getStageById('special-aono')!;
  const takanashi = getStageById('special-takanashi')!;
  const harusuna = getStageById('special-harusuna')!;
  const neiwa = getStageById('special-neiwa')!;

  assert.equal(tsuru.difficultyLabel, '中上');
  assert.ok(tsuru.waves.some((w) => w.enemyId === 'enemy_yeti'));
  // Yeti must NOT appear in any non-tsuru stage
  for (const st of [...STAGES, ...VAULT_STAGES, ...SPECIAL_STAGES]) {
    if (st.id === 'special-tsuru') continue;
    assert.ok(st.waves.every((w) => w.enemyId !== 'enemy_yeti'), `Yeti must not appear in ${st.id}`);
  }

  assert.equal(aono.difficultyLabel, '中上');
  const aonoCrossBosses = aono.waves
    .filter((w) => w.isBossWave && w.enemyId === 'enemy_cross_thomas')
    .reduce((sum, w) => sum + w.count, 0);
  assert.equal(aonoCrossBosses, 3);

  assert.equal(takanashi.difficultyLabel, '上');
  assert.equal(
    takanashi.waves.filter((w) => w.enemyId === 'boss_angel_eye').reduce((s, w) => s + w.count, 0),
    2,
  );
  assert.equal(
    takanashi.waves.filter((w) => w.enemyId === 'boss_attacking_british_guy').reduce((s, w) => s + w.count, 0),
    1,
  );
  assert.equal(
    takanashi.waves.filter((w) => w.enemyId === 'boss_shihe_beast').reduce((s, w) => s + w.count, 0),
    5,
  );

  assert.equal(harusuna.difficultyLabel, '中');
  assert.equal(
    harusuna.waves.filter((w) => w.enemyId === 'boss_mutated_thomas').reduce((s, w) => s + w.count, 0),
    2,
  );

  assert.equal(neiwa.difficultyLabel, '中上');
  assert.equal(
    neiwa.waves.filter((w) => w.enemyId === 'boss_mutated_thomas').reduce((s, w) => s + w.count, 0),
    2,
  );
  assert.equal(
    neiwa.waves.filter((w) => w.enemyId === 'boss_freemason_eye').reduce((s, w) => s + w.count, 0),
    3,
  );
  assert.equal(
    neiwa.waves.filter((w) => w.enemyId === 'boss_shihe_beast').reduce((s, w) => s + w.count, 0),
    5,
  );
});

test('Battle speed permanent unlock costs and progression rules are enforced', () => {
  assert.deepEqual(SPEED_UNLOCK_COSTS[2], { gold: 1000, exp: 1000, materials: 0 });
  assert.deepEqual(SPEED_UNLOCK_COSTS[3], { gold: 100000, exp: 100000, materials: 0 });
  assert.deepEqual(SPEED_UNLOCK_COSTS[4], { gold: 500000, exp: 400000, materials: 6000 });

  const save = createNewSave({
    slotId: 'slot-spd',
    commanderName: '倍速測試',
    leaderId: 'game',
  });
  assert.deepEqual(getUnlockedSpeeds(save), [1]);
  assert.equal(isSpeedUnlocked(save, 2), false);
  assert.equal(getUnlockedBattleSpeed(save, 3), 1);

  save.unlockedSpeeds.x2 = true;
  assert.deepEqual(getUnlockedSpeeds(save), [1, 2]);
  save.unlockedSpeeds.x4 = true;
  assert.deepEqual(getUnlockedSpeeds(save), [1, 2, 4]);
  assert.equal(getUnlockedBattleSpeed(save, 4), 4);
});

test('boss stages grant 10x normal stage clear rewards, shards are zero, and repeat rewards are -30%', () => {
  assert.equal(BOSS_REWARD_MULTIPLIER, 10);

  const pairs: [string, string][] = [
    ['shihe-8', 'shihe-9'],
    ['fisher-4', 'fisher-5'],
    ['gluka-2', 'gluka-3'],
    ['verdo-6', 'verdo-7'],
    ['nanping-6', 'nanping-7'],
    ['yuannan-5', 'yuannan-6'],
    ['jiuhu-6', 'jiuhu-7'],
    ['yutian-5', 'yutian-6'],
  ];

  for (const [normalId, bossId] of pairs) {
    const normal = STAGE_MAP[normalId];
    const boss = STAGE_MAP[bossId];
    assert.equal(boss.stageType, 'boss');
    assert.equal(boss.firstClearReward.gold, normal.firstClearReward.gold * 10);
    assert.equal(boss.firstClearReward.exp, normal.firstClearReward.exp * 10);
    assert.equal(boss.firstClearReward.materials, normal.firstClearReward.materials * 10);
    assert.equal(boss.firstClearReward.shards, 0);
    assert.equal(boss.repeatReward.gold, normal.repeatReward.gold * 10);
    assert.equal(boss.repeatReward.exp, normal.repeatReward.exp * 10);
    assert.equal(boss.repeatReward.materials, normal.repeatReward.materials * 10);
    assert.equal(boss.repeatReward.shards, 0);
  }

  for (const stage of STAGES) {
    assert.equal(stage.firstClearReward.shards, 0);
    assert.equal(stage.repeatReward.shards, 0);
    if (stage.stageType === 'boss') continue;
    const expected = computeRepeatReward(stage.firstClearReward);
    assert.deepEqual(stage.repeatReward, expected, `Repeat reward on ${stage.id} must be -30%`);
  }

  const starCost1 = getHeroStarUpCost(1);
  assert.equal(starCost1.materials, 4);
  assert.equal(starCost1.gold, 240);
});

test('all 5 potions have exact costs and lucky potion doubles clear rewards without shards', () => {
  assert.equal(POTION_DEFS.length, 5);
  assert.equal(POTION_MAP.lucky.costGold, 300);
  assert.equal(POTION_MAP.power.costGold, 1000);
  assert.equal(POTION_MAP.defense.costGold, 5000);
  assert.equal(POTION_MAP.cannon.costGold, 4500);
  assert.equal(POTION_MAP.undying_totem.costGold, 9999);

  const baseRw = STAGE_MAP['shihe-1'].firstClearReward;
  const doubled = applyLuckyPotionToReward(baseRw, ['lucky']);
  assert.equal(doubled.gold, baseRw.gold * 2);
  assert.equal(doubled.exp, baseRw.exp * 2);
  assert.equal(doubled.materials, baseRw.materials * 2);
  assert.equal(doubled.shards, 0);
});

test('shouldHideNextStageButton hides next-stage button on Boss victories or when recruiting new heroes', () => {
  assert.equal(
    shouldHideNextStageButton({ stage: STAGE_MAP['shihe-1'], recruitedHeroIds: [] }),
    false,
  );
  assert.equal(
    shouldHideNextStageButton({ stage: STAGE_MAP['shihe-3'], recruitedHeroIds: ['leina'] }),
    true,
  );
  assert.equal(
    shouldHideNextStageButton({ stage: STAGE_MAP['shihe-9'], recruitedHeroIds: [] }),
    true,
  );
  assert.equal(
    shouldHideNextStageButton({ stage: STAGE_MAP['nanping-7'], recruitedHeroIds: [] }),
    true,
  );
  assert.equal(
    shouldHideNextStageButton({ stage: STAGE_MAP['yuannan-6'], recruitedHeroIds: [] }),
    true,
  );
  assert.equal(
    shouldHideNextStageButton({ stage: STAGE_MAP['jiuhu-7'], recruitedHeroIds: [] }),
    true,
  );
});

test('liberate_region quest progress tracks liberated regions accurately', () => {
  const save = createNewSave({
    slotId: 'slot-q',
    commanderName: '任務測試',
    leaderId: 'game',
  });
  const q1 = QUESTS.find((q) => q.id === 'q_lib_shihe_1')!;
  assert.equal(getQuestProgress(q1, save).completed, false);
  save.liberatedRegions.push('reg_shihe_1');
  assert.equal(getQuestProgress(q1, save).completed, true);
});

test('save serialization and validation round-trips campaign progress, potions, 6-star cap, and backward compatibility safely', () => {
  const save = createNewSave({
    slotId: 'slot-2',
    commanderName: 'Wujim親衛',
    leaderId: 'wujim',
  });
  save.liberatedRegions = ['reg_shihe_1', 'reg_shihe_2'];
  save.defeatedBosses = ['boss_shihe_beast'];
  save.storyProgress = 2;
  save.settings.debugMode = true;
  save.heroes['azhuang'].unlocked = true;
  save.heroes['azhuang'].stars = 6;
  save.potions.lucky = 3;
  save.potions.undying_totem = 1;

  const json = JSON.stringify(save);
  const parsed = validateSaveData(JSON.parse(json));
  assert.ok(parsed);
  assert.equal(parsed.commanderName, 'Wujim親衛');
  assert.equal(parsed.continent, 'shihe');
  assert.equal(parsed.leaderId, 'wujim');
  assert.equal(parsed.settings.debugMode, true);
  assert.equal(parsed.heroes['azhuang'].stars, 6);
  assert.equal(parsed.heroes['azhuang'].shards, 0);
  assert.equal(parsed.potions.lucky, 3);
  assert.equal(parsed.potions.undying_totem, 1);
  assert.deepEqual(parsed.liberatedRegions, ['reg_shihe_1', 'reg_shihe_2']);
  assert.deepEqual(parsed.defeatedBosses, ['boss_shihe_beast']);
  assert.equal(parsed.fisherUnlocked, false);
  assert.equal(parsed.glukaUnlocked, false);
  assert.equal(parsed.verdoUnlocked, false);
  assert.equal(parsed.nanpingUnlocked, false);
  assert.equal(parsed.yuannanUnlocked, false);
  assert.equal(parsed.jiuhuUnlocked, false);

  // Legacy save without potions, jiuhuUnlocked, yutianUnlocked, seenEnemies, dailyFarm, dailyVault or unlockedSpeeds still validates cleanly;
  // also pins ntu_rocket to Lv.1 / initialStars / Skill Lv.1 even if tampered
  const legacyObj = JSON.parse(json) as Record<string, unknown>;
  delete legacyObj.potions;
  delete legacyObj.jiuhuUnlocked;
  delete legacyObj.yutianUnlocked;
  delete legacyObj.seenEnemies;
  delete legacyObj.dailyFarm;
  delete legacyObj.dailyVault;
  delete legacyObj.unlockedSpeeds;
  (legacyObj.heroes as Record<string, Record<string, unknown>>)['ntu_rocket'] = {
    heroId: 'ntu_rocket',
    unlocked: true,
    level: 25,
    stars: 6,
    skillLevel: 9,
  };
  const legacyParsed = validateSaveData(legacyObj);
  assert.ok(legacyParsed);
  assert.equal(legacyParsed.potions.lucky, 0);
  assert.equal(legacyParsed.jiuhuUnlocked, false);
  assert.equal(legacyParsed.yutianUnlocked, false);
  assert.deepEqual(legacyParsed.seenEnemies, []);
  assert.equal(legacyParsed.dailyFarm.count, 0);
  assert.equal(legacyParsed.dailyVault.easy, false);
  assert.equal(legacyParsed.unlockedSpeeds.x2, false);
  assert.equal(legacyParsed.heroes['ntu_rocket'].level, 1);
  assert.equal(legacyParsed.heroes['ntu_rocket'].stars, HERO_MAP['ntu_rocket'].initialStars);
  assert.equal(legacyParsed.heroes['ntu_rocket'].skillLevel, 1);

  assert.equal(validateSaveData({ invalid: true }), null);
});

test('Chapter 3 unlocks, Lv.50, 10-slot team, team restrictions, Evil Room, True Infinite & Golden Frames behave accurately', () => {
  const save = createNewSave({
    slotId: 'slot-ch3',
    commanderName: '北伐指揮官',
    leaderId: 'game',
  });

  assert.equal(isChapter3Unlocked(save), false);
  assert.equal(isEvilRoomUnlocked(save), false);
  assert.equal(isTrueInfiniteUnlocked(save), false);
  assert.equal(isGoldenFramesUnlocked(save), false);

  save.suiyueUnlocked = true;
  assert.equal(isChapter3Unlocked(save), true);

  // Unlock Lv.50 at reg_suiyue_6
  save.liberatedRegions.push('reg_suiyue_6');
  assert.equal(getMaxHeroLevel(save), EXPANDED_MAX_HERO_LEVEL_50);
  assert.equal(areAllSuiyueRegionsLiberated(REGIONS.filter((r) => r.continent === 'suiyue').map((r) => r.id)), true);

  // Sakuragaoka stage restrictions
  save.heroes['azhuang'].unlocked = true;
  save.heroes['leina'].unlocked = true;
  const sakura5 = STAGE_MAP['sakuragaoka-5'];
  assert.equal(validateTeamForStage(['game', 'azhuang'], save.heroes, sakura5).valid, false);
  assert.equal(validateTeamForStage(['game', 'wujim'], save.heroes, sakura5).valid, true);

  const sakura15 = STAGE_MAP['sakuragaoka-15'];
  assert.equal(validateTeamForStage(['game', 'wujim'], save.heroes, sakura15).valid, false);
  assert.equal(validateTeamForStage(['game', 'leina'], save.heroes, sakura15).valid, true);

  // Unlock Evil Room at reg_sakuragaoka_15
  save.liberatedRegions.push('reg_sakuragaoka_15');
  assert.equal(isEvilRoomUnlocked(save), true);
  assert.equal(isStageUnlocked(getStageById('special-evil-room')!, save), true);
  assert.equal(isStageUnlocked(getStageById('special-true-infinite')!, save), false);

  // Unlock 10-slot team at reg_tanbetsu_4
  save.liberatedRegions.push('reg_tanbetsu_4');
  assert.equal(getMaxTeamSize(save), EXPANDED_MAX_TEAM_SIZE_10);

  // Unlock True Infinite and Golden Frames at reg_yaka_9
  save.liberatedRegions.push('reg_yaka_9');
  assert.equal(isTrueInfiniteUnlocked(save), true);
  assert.equal(isGoldenFramesUnlocked(save), true);
  assert.equal(isStageUnlocked(getStageById('special-true-infinite')!, save), true);

  assert.equal(areAllSakuragaokaRegionsLiberated(REGIONS.filter((r) => r.continent === 'sakuragaoka').map((r) => r.id)), true);
  assert.equal(areAllTanbetsuRegionsLiberated(REGIONS.filter((r) => r.continent === 'tanbetsu').map((r) => r.id)), true);
});


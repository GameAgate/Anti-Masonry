import Phaser from 'phaser';
import { HEROES } from '../data/heroes';
import { ENEMIES } from '../data/enemies';
import { HeroDef, EnemyDef } from '../types/game';

function createCanvasTex(
  scene: Phaser.Scene,
  key: string,
  w: number,
  h: number,
  draw: (ctx: CanvasRenderingContext2D, w: number, h: number) => void,
): void {
  if (scene.textures.exists(key)) return;
  const tex = scene.textures.createCanvas(key, w, h);
  if (!tex) return;
  const ctx = tex.getContext();
  ctx.clearRect(0, 0, w, h);
  draw(ctx, w, h);
  tex.refresh();
}

function drawRoundedRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number,
): void {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function drawHeroSprite(ctx: CanvasRenderingContext2D, hero: HeroDef): void {
  const { primaryColor, secondaryColor, accentColor, skinColor, hairColor, weaponType, headgear, cloak } =
    hero.visual;

  ctx.lineJoin = 'round';
  ctx.lineCap = 'round';

  if (weaponType === 'rocket') {
    // Sleek ballistic rocket pointing right
    ctx.fillStyle = '#f97316';
    ctx.beginPath();
    ctx.moveTo(22, 48);
    ctx.lineTo(4, 38);
    ctx.lineTo(12, 48);
    ctx.lineTo(4, 58);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#fde047';
    ctx.beginPath();
    ctx.arc(17, 48, 5.5, 0, Math.PI * 2);
    ctx.fill();

    // Fins
    ctx.fillStyle = primaryColor;
    ctx.strokeStyle = '#0f172a';
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.moveTo(22, 34);
    ctx.lineTo(12, 20);
    ctx.lineTo(34, 34);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(22, 62);
    ctx.lineTo(12, 76);
    ctx.lineTo(34, 62);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Body fuselage
    ctx.fillStyle = '#f8fafc';
    drawRoundedRect(ctx, 20, 32, 48, 32, 12);
    ctx.fill();
    ctx.stroke();

    // Blue NTU band & gold window
    ctx.fillStyle = secondaryColor;
    ctx.fillRect(36, 33, 12, 30);
    ctx.fillStyle = accentColor;
    ctx.beginPath();
    ctx.arc(48, 48, 7, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Red pointed nosecone
    ctx.fillStyle = primaryColor;
    ctx.beginPath();
    ctx.moveTo(64, 32);
    ctx.lineTo(90, 48);
    ctx.lineTo(64, 64);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    return;
  }

  // Ground shadow
  ctx.fillStyle = 'rgba(15, 23, 42, 0.25)';
  ctx.beginPath();
  ctx.ellipse(46, 88, 22, 6, 0, 0, Math.PI * 2);
  ctx.fill();

  if (cloak) {
    ctx.fillStyle = secondaryColor;
    ctx.strokeStyle = '#0f172a';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.moveTo(34, 44);
    ctx.lineTo(14, 78);
    ctx.lineTo(36, 75);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  }

  // Legs
  ctx.fillStyle = '#1e293b';
  ctx.strokeStyle = '#0f172a';
  ctx.lineWidth = 2.4;
  drawRoundedRect(ctx, 35, 68, 9, 17, 4);
  ctx.fill();
  ctx.stroke();
  drawRoundedRect(ctx, 48, 68, 9, 17, 4);
  ctx.fill();
  ctx.stroke();

  // Torso / armor
  ctx.fillStyle = primaryColor;
  drawRoundedRect(ctx, 31, 44, 30, 27, 8);
  ctx.fill();
  ctx.stroke();

  // Armor trim
  ctx.fillStyle = accentColor;
  ctx.fillRect(34, 53, 24, 5);

  // Head
  ctx.fillStyle = skinColor;
  ctx.beginPath();
  ctx.arc(46, 30, 16, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  // Hair back/top
  ctx.fillStyle = hairColor;
  ctx.beginPath();
  ctx.arc(45, 25, 16.5, Math.PI * 0.95, Math.PI * 2.05);
  ctx.fill();
  ctx.stroke();

  // Eyes (facing right)
  ctx.fillStyle = '#0f172a';
  ctx.beginPath();
  ctx.ellipse(51, 31, 2.2, 3.2, 0, 0, Math.PI * 2);
  ctx.ellipse(58, 31, 1.8, 2.8, 0, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.arc(51.5, 29.8, 0.9, 0, Math.PI * 2);
  ctx.fill();

  // Headgear
  ctx.strokeStyle = '#0f172a';
  ctx.lineWidth = 2.2;
  if (headgear === 'crown') {
    ctx.fillStyle = '#facc15';
    ctx.beginPath();
    ctx.moveTo(34, 17);
    ctx.lineTo(38, 6);
    ctx.lineTo(46, 13);
    ctx.lineTo(54, 5);
    ctx.lineTo(58, 17);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  } else if (headgear === 'hood') {
    ctx.fillStyle = secondaryColor;
    ctx.beginPath();
    ctx.arc(43, 27, 17, Math.PI * 0.65, Math.PI * 1.85);
    ctx.fill();
    ctx.stroke();
  } else if (headgear === 'helm') {
    ctx.fillStyle = '#94a3b8';
    ctx.beginPath();
    ctx.arc(46, 24, 17, Math.PI, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = accentColor;
    ctx.fillRect(42, 6, 8, 9);
    ctx.strokeRect(42, 6, 8, 9);
  } else if (headgear === 'visor') {
    ctx.fillStyle = accentColor;
    drawRoundedRect(ctx, 38, 12, 18, 6, 3);
    ctx.fill();
    ctx.stroke();
  } else if (headgear === 'mask') {
    ctx.fillStyle = '#1e1b4b';
    drawRoundedRect(ctx, 40, 32, 18, 10, 4);
    ctx.fill();
    ctx.stroke();
  } else if (headgear === 'circlet') {
    ctx.fillStyle = accentColor;
    ctx.beginPath();
    ctx.arc(52, 16, 4.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  } else if (headgear === 'beret') {
    ctx.fillStyle = primaryColor;
    ctx.beginPath();
    ctx.ellipse(44, 14, 15, 6.5, -0.18, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  } else if (headgear === 'horns') {
    ctx.fillStyle = accentColor;
    ctx.beginPath();
    ctx.moveTo(35, 19);
    ctx.lineTo(27, 5);
    ctx.lineTo(41, 14);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(54, 19);
    ctx.lineTo(63, 5);
    ctx.lineTo(58, 15);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  } else if (headgear === 'headband') {
    ctx.fillStyle = accentColor;
    drawRoundedRect(ctx, 30, 15, 32, 5.5, 2.5);
    ctx.fill();
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(30, 18);
    ctx.lineTo(18, 13);
    ctx.lineTo(22, 23);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  } else if (headgear === 'goggles') {
    ctx.fillStyle = '#334155';
    drawRoundedRect(ctx, 34, 12, 26, 8, 3);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#fde047';
    ctx.beginPath();
    ctx.arc(43, 16, 3.4, 0, Math.PI * 2);
    ctx.arc(54, 16, 3.4, 0, Math.PI * 2);
    ctx.fill();
  } else if (headgear === 'launcher_hat') {
    ctx.fillStyle = secondaryColor;
    ctx.beginPath();
    ctx.arc(46, 23, 16.5, Math.PI, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#facc15';
    ctx.beginPath();
    ctx.arc(51, 15, 3.5, 0, Math.PI * 2);
    ctx.fill();
  } else if (headgear === 'crest') {
    ctx.fillStyle = accentColor;
    ctx.beginPath();
    ctx.moveTo(32, 19);
    ctx.lineTo(46, 4);
    ctx.lineTo(60, 19);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#2dd4bf';
    ctx.beginPath();
    ctx.arc(46, 15, 3.8, 0, Math.PI * 2);
    ctx.fill();
  } else if (headgear === 'glasses_pink_blue') {
    // Pink & Blue cute glasses over eyes
    ctx.fillStyle = 'rgba(244, 114, 182, 0.72)';
    ctx.beginPath();
    ctx.arc(50, 31, 4.4, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = 'rgba(56, 189, 248, 0.72)';
    ctx.beginPath();
    ctx.arc(59, 31, 4.1, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  } else if (headgear === 'deity_crown') {
    // 原南土地公帽
    ctx.fillStyle = '#d97706';
    drawRoundedRect(ctx, 32, 6, 28, 12, 4);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#fbbf24';
    ctx.beginPath();
    ctx.ellipse(26, 15, 7, 3.5, 0, 0, Math.PI * 2);
    ctx.ellipse(66, 15, 7, 3.5, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  } else if (headgear === 'wizard_hat') {
    ctx.fillStyle = '#4c1d95';
    ctx.beginPath();
    ctx.ellipse(46, 17, 23, 5, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#6d28d9';
    ctx.beginPath();
    ctx.moveTo(31, 17);
    ctx.lineTo(46, 1);
    ctx.lineTo(61, 17);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#38bdf8';
    ctx.beginPath();
    ctx.arc(46, 10, 3, 0, Math.PI * 2);
    ctx.fill();
  } else if (headgear === 'suiyue_band') {
    ctx.fillStyle = '#0284c7';
    drawRoundedRect(ctx, 29, 14, 34, 6, 3);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#bae6fd';
    ctx.beginPath();
    ctx.arc(46, 17, 3.6, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  } else if (headgear === 'fox_ears') {
    ctx.fillStyle = '#fb923c';
    ctx.beginPath();
    ctx.moveTo(31, 20);
    ctx.lineTo(25, 3);
    ctx.lineTo(42, 13);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(50, 13);
    ctx.lineTo(65, 3);
    ctx.lineTo(61, 20);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  } else if (headgear === 'chef_hat') {
    ctx.fillStyle = '#ffffff';
    drawRoundedRect(ctx, 32, 12, 28, 8, 2);
    ctx.fill();
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(40, 10, 7, 0, Math.PI * 2);
    ctx.arc(52, 10, 7, 0, Math.PI * 2);
    ctx.arc(46, 7, 8, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  } else if (headgear === 'gas_mask') {
    ctx.fillStyle = '#1e293b';
    drawRoundedRect(ctx, 39, 31, 21, 12, 5);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#a3e635';
    ctx.beginPath();
    ctx.arc(50, 31, 3.4, 0, Math.PI * 2);
    ctx.arc(58, 31, 3.4, 0, Math.PI * 2);
    ctx.fill();
  }

  // Weapon on right side
  ctx.lineWidth = 2.4;
  if (weaponType === 'sword') {
    ctx.fillStyle = '#e2e8f0';
    ctx.beginPath();
    ctx.moveTo(64, 54);
    ctx.lineTo(84, 24);
    ctx.lineTo(88, 28);
    ctx.lineTo(69, 57);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#f59e0b';
    ctx.fillRect(60, 52, 12, 5);
    ctx.strokeRect(60, 52, 12, 5);
  } else if (weaponType === 'shield') {
    ctx.fillStyle = '#60a5fa';
    drawRoundedRect(ctx, 56, 38, 20, 32, 6);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#facc15';
    ctx.beginPath();
    ctx.arc(66, 54, 5, 0, Math.PI * 2);
    ctx.fill();
  } else if (weaponType === 'bow') {
    ctx.strokeStyle = '#92400e';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.arc(62, 50, 18, -Math.PI * 0.42, Math.PI * 0.42);
    ctx.stroke();
    ctx.strokeStyle = '#e2e8f0';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(65, 33);
    ctx.lineTo(65, 67);
    ctx.stroke();
  } else if (weaponType === 'staff') {
    ctx.strokeStyle = '#78350f';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(67, 78);
    ctx.lineTo(74, 24);
    ctx.stroke();
    ctx.fillStyle = accentColor;
    ctx.strokeStyle = '#0f172a';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(74, 20, 7, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  } else if (weaponType === 'daggers') {
    ctx.fillStyle = '#a5b4fc';
    ctx.beginPath();
    ctx.moveTo(62, 56);
    ctx.lineTo(84, 46);
    ctx.lineTo(74, 60);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  } else if (weaponType === 'tome') {
    ctx.fillStyle = '#38bdf8';
    drawRoundedRect(ctx, 58, 46, 16, 18, 3);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#fef08a';
    ctx.fillRect(62, 51, 8, 3);
  } else if (weaponType === 'orb') {
    ctx.fillStyle = '#f9a8d4';
    ctx.beginPath();
    ctx.arc(69, 48, 8, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  } else if (weaponType === 'halberd') {
    ctx.strokeStyle = '#475569';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(66, 82);
    ctx.lineTo(74, 18);
    ctx.stroke();
    ctx.fillStyle = '#c4b5fd';
    ctx.strokeStyle = '#0f172a';
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.moveTo(74, 16);
    ctx.lineTo(90, 26);
    ctx.lineTo(74, 38);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  } else if (weaponType === 'twin_blades') {
    ctx.fillStyle = '#67e8f9';
    ctx.beginPath();
    ctx.moveTo(60, 56);
    ctx.lineTo(85, 29);
    ctx.lineTo(88, 34);
    ctx.lineTo(64, 60);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#cffafe';
    ctx.beginPath();
    ctx.moveTo(64, 62);
    ctx.lineTo(88, 46);
    ctx.lineTo(89, 51);
    ctx.lineTo(66, 66);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  } else if (weaponType === 'bomb_pack') {
    ctx.fillStyle = '#1e293b';
    ctx.beginPath();
    ctx.arc(72, 54, 10, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.strokeStyle = '#f97316';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.moveTo(72, 44);
    ctx.lineTo(79, 37);
    ctx.stroke();
    ctx.fillStyle = '#fde047';
    ctx.beginPath();
    ctx.arc(80, 36, 3.5, 0, Math.PI * 2);
    ctx.fill();
  } else if (weaponType === 'rifle') {
    ctx.fillStyle = '#334155';
    drawRoundedRect(ctx, 50, 46, 38, 7, 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#78350f';
    drawRoundedRect(ctx, 44, 48, 14, 10, 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#d9f99d';
    ctx.fillRect(60, 41, 14, 4);
    ctx.strokeRect(60, 41, 14, 4);
  } else if (weaponType === 'cane') {
    ctx.strokeStyle = '#b45309';
    ctx.lineWidth = 5.5;
    ctx.beginPath();
    ctx.moveTo(72, 84);
    ctx.lineTo(76, 26);
    ctx.arc(82, 26, 6, Math.PI, Math.PI * 2);
    ctx.stroke();
    ctx.fillStyle = '#fde047';
    ctx.strokeStyle = '#0f172a';
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.arc(76, 30, 4, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  } else if (weaponType === 'wave_gauntlet') {
    ctx.fillStyle = '#14b8a6';
    drawRoundedRect(ctx, 56, 44, 22, 24, 6);
    ctx.fill();
    ctx.stroke();
    ctx.strokeStyle = '#fde047';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(76, 56, 12, -Math.PI * 0.4, Math.PI * 0.4);
    ctx.stroke();
    ctx.strokeStyle = '#5eead4';
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.arc(80, 56, 16, -Math.PI * 0.35, Math.PI * 0.35);
    ctx.stroke();
  } else if (weaponType === 'sword_shield') {
    ctx.fillStyle = '#f8fafc';
    ctx.beginPath();
    ctx.moveTo(64, 52);
    ctx.lineTo(86, 20);
    ctx.lineTo(90, 24);
    ctx.lineTo(69, 55);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#38bdf8';
    ctx.strokeStyle = '#f472b6';
    drawRoundedRect(ctx, 54, 42, 18, 28, 6);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#fef08a';
    ctx.beginPath();
    ctx.arc(63, 56, 4, 0, Math.PI * 2);
    ctx.fill();
  } else if (weaponType === 'earth_staff') {
    ctx.strokeStyle = '#92400e';
    ctx.lineWidth = 4.5;
    ctx.beginPath();
    ctx.moveTo(68, 82);
    ctx.lineTo(75, 22);
    ctx.stroke();
    ctx.fillStyle = '#fbbf24';
    ctx.strokeStyle = '#0f172a';
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.arc(75, 19, 7, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  } else if (weaponType === 'magic_orb') {
    ctx.strokeStyle = '#c084fc';
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.arc(72, 48, 12, 0, Math.PI * 2);
    ctx.stroke();
    ctx.fillStyle = '#38bdf8';
    ctx.strokeStyle = '#0f172a';
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.arc(72, 48, 8, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#e0f2fe';
    ctx.beginPath();
    ctx.arc(70, 45, 3, 0, Math.PI * 2);
    ctx.fill();
  } else if (weaponType === 'gloves') {
    ctx.fillStyle = '#38bdf8';
    drawRoundedRect(ctx, 57, 46, 22, 18, 7);
    ctx.fill();
    ctx.stroke();
    ctx.strokeStyle = '#bae6fd';
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.moveTo(64, 52);
    ctx.lineTo(74, 52);
    ctx.moveTo(64, 58);
    ctx.lineTo(74, 58);
    ctx.stroke();
  } else if (weaponType === 'fox_orb') {
    ctx.strokeStyle = '#fb923c';
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.arc(72, 48, 13, 0, Math.PI * 2);
    ctx.stroke();
    ctx.fillStyle = '#fde047';
    ctx.strokeStyle = '#0f172a';
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.arc(72, 48, 8, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  } else if (weaponType === 'roast_chicken') {
    ctx.fillStyle = '#d97706';
    ctx.strokeStyle = '#0f172a';
    ctx.beginPath();
    ctx.ellipse(71, 52, 12, 8.5, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#fef3c7';
    drawRoundedRect(ctx, 79, 44, 8, 4.5, 2);
    ctx.fill();
    ctx.stroke();
  } else if (weaponType === 'smoke_gun') {
    ctx.fillStyle = '#0f766e';
    drawRoundedRect(ctx, 54, 48, 28, 9, 3);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = 'rgba(163, 230, 53, 0.78)';
    ctx.beginPath();
    ctx.arc(85, 51, 6, 0, Math.PI * 2);
    ctx.fill();
  } else if (weaponType === 'star_hammer') {
    ctx.strokeStyle = '#92400e';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(67, 78);
    ctx.lineTo(74, 34);
    ctx.stroke();
    ctx.fillStyle = '#fb7185';
    ctx.strokeStyle = '#0f172a';
    ctx.lineWidth = 2.2;
    drawRoundedRect(ctx, 61, 24, 26, 15, 4);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#fde047';
    ctx.beginPath();
    ctx.arc(74, 31.5, 4, 0, Math.PI * 2);
    ctx.fill();
  }
}

function drawFreemasonEmblem(ctx: CanvasRenderingContext2D, cx: number, cy: number, r: number, color: string): void {
  ctx.save();
  ctx.fillStyle = color;
  ctx.strokeStyle = '#0f172a';
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.moveTo(cx, cy - r);
  ctx.lineTo(cx + r * 0.9, cy + r * 0.7);
  ctx.lineTo(cx - r * 0.9, cy + r * 0.7);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = '#0f172a';
  ctx.beginPath();
  ctx.arc(cx, cy + r * 0.15, r * 0.25, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function drawEnemySprite(ctx: CanvasRenderingContext2D, enemy: EnemyDef): void {
  ctx.lineJoin = 'round';
  ctx.lineCap = 'round';
  const c1 = enemy.primaryColor;
  const c2 = enemy.accentColor;

  if (enemy.archetype === 'boss_flying_beast') {
    ctx.fillStyle = 'rgba(15,23,42,0.28)';
    ctx.beginPath();
    ctx.ellipse(90, 162, 54, 10, 0, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = '#4c1d95';
    ctx.strokeStyle = '#0f172a';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(88, 66);
    ctx.lineTo(156, 20);
    ctx.lineTo(148, 68);
    ctx.lineTo(168, 92);
    ctx.lineTo(118, 92);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    ctx.beginPath();
    ctx.moveTo(76, 66);
    ctx.lineTo(24, 18);
    ctx.lineTo(36, 56);
    ctx.lineTo(16, 76);
    ctx.lineTo(60, 86);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = c1;
    ctx.beginPath();
    ctx.ellipse(92, 86, 36, 26, -0.15, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = '#5b21b6';
    ctx.beginPath();
    ctx.arc(54, 72, 22, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = c2;
    ctx.beginPath();
    ctx.moveTo(58, 52);
    ctx.lineTo(74, 24);
    ctx.lineTo(70, 56);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = '#fde047';
    ctx.beginPath();
    ctx.arc(43, 68, 4.5, 0, Math.PI * 2);
    ctx.arc(54, 65, 3.8, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#f8fafc';
    ctx.beginPath();
    ctx.moveTo(35, 80);
    ctx.lineTo(41, 88);
    ctx.lineTo(46, 80);
    ctx.lineTo(52, 88);
    ctx.lineTo(56, 80);
    ctx.closePath();
    ctx.fill();
    return;
  }

  if (enemy.archetype === 'boss_freemason_eye') {
    ctx.fillStyle = 'rgba(15,23,42,0.32)';
    ctx.beginPath();
    ctx.ellipse(90, 162, 56, 10, 0, 0, Math.PI * 2);
    ctx.fill();

    ctx.strokeStyle = c2;
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.arc(90, 74, 58, 0, Math.PI * 2);
    ctx.stroke();

    ctx.fillStyle = c1;
    ctx.strokeStyle = '#0f172a';
    ctx.lineWidth = 3.2;
    ctx.beginPath();
    ctx.moveTo(90, 16);
    ctx.lineTo(154, 128);
    ctx.lineTo(26, 128);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    ctx.strokeStyle = c2;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(90, 32);
    ctx.lineTo(138, 118);
    ctx.lineTo(42, 118);
    ctx.closePath();
    ctx.stroke();

    ctx.fillStyle = '#fef9c3';
    ctx.strokeStyle = '#0f172a';
    ctx.lineWidth = 2.8;
    ctx.beginPath();
    ctx.ellipse(90, 82, 34, 20, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = '#ef4444';
    ctx.beginPath();
    ctx.arc(90, 82, 13, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = '#0f172a';
    ctx.beginPath();
    ctx.arc(87, 82, 5.5, 0, Math.PI * 2);
    ctx.fill();
    return;
  }

  if (enemy.archetype === 'boss_dark_wujim') {
    ctx.fillStyle = 'rgba(15,23,42,0.38)';
    ctx.beginPath();
    ctx.ellipse(90, 160, 62, 12, 0, 0, Math.PI * 2);
    ctx.fill();

    ctx.strokeStyle = c2;
    ctx.lineWidth = 3.5;
    ctx.beginPath();
    ctx.arc(90, 78, 56, 0, Math.PI * 2);
    ctx.stroke();

    ctx.fillStyle = '#0f172a';
    ctx.strokeStyle = c2;
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.moveTo(94, 52);
    ctx.lineTo(160, 138);
    ctx.lineTo(94, 140);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = c1;
    ctx.strokeStyle = '#0f172a';
    ctx.lineWidth = 3;
    drawRoundedRect(ctx, 54, 54, 70, 74, 14);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = '#312e81';
    ctx.beginPath();
    ctx.arc(86, 38, 20, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = c2;
    ctx.beginPath();
    ctx.moveTo(72, 24);
    ctx.lineTo(52, 4);
    ctx.lineTo(80, 20);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(98, 24);
    ctx.lineTo(118, 4);
    ctx.lineTo(92, 20);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = '#f43f5e';
    ctx.beginPath();
    ctx.arc(78, 38, 4, 0, Math.PI * 2);
    ctx.arc(90, 38, 4, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = '#1e293b';
    ctx.strokeStyle = c2;
    ctx.lineWidth = 3;
    drawRoundedRect(ctx, 18, 46, 36, 76, 10);
    ctx.fill();
    ctx.stroke();
    ctx.strokeStyle = '#f43f5e';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(26, 66);
    ctx.lineTo(46, 102);
    ctx.moveTo(46, 66);
    ctx.lineTo(26, 102);
    ctx.stroke();
    return;
  }

  if (enemy.archetype === 'boss_mutated_thomas') {
    // 180x180 Mutated Thomas Locomotive Boss facing left
    ctx.fillStyle = 'rgba(15,23,42,0.42)';
    ctx.beginPath();
    ctx.ellipse(90, 162, 68, 12, 0, 0, Math.PI * 2);
    ctx.fill();

    // Crimson aura
    ctx.strokeStyle = c2;
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.arc(90, 86, 66, 0, Math.PI * 2);
    ctx.stroke();

    // Smokestack + toxic steam
    ctx.fillStyle = '#991b1b';
    ctx.beginPath();
    ctx.arc(54, 18, 12, 0, Math.PI * 2);
    ctx.arc(72, 12, 9, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = '#334155';
    ctx.strokeStyle = '#0f172a';
    ctx.lineWidth = 3;
    drawRoundedRect(ctx, 44, 24, 20, 28, 4);
    ctx.fill();
    ctx.stroke();

    // Locomotive boiler & cab
    ctx.fillStyle = c1;
    drawRoundedRect(ctx, 32, 48, 118, 84, 14);
    ctx.fill();
    ctx.stroke();

    // Red stripe & Freemason emblem
    ctx.fillStyle = c2;
    ctx.fillRect(36, 98, 110, 10);
    drawFreemasonEmblem(ctx, 116, 76, 12, '#facc15');

    // Wheels
    ctx.fillStyle = '#0f172a';
    for (const wx of [54, 92, 130]) {
      ctx.beginPath();
      ctx.arc(wx, 140, 16, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = c2;
      ctx.lineWidth = 2.5;
      ctx.stroke();
    }

    // Mutated grey face plate on front-left
    ctx.fillStyle = '#cbd5e1';
    ctx.strokeStyle = '#0f172a';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(58, 84, 26, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Glowing red eyes & jagged teeth
    ctx.fillStyle = '#dc2626';
    ctx.beginPath();
    ctx.arc(47, 78, 5, 0, Math.PI * 2);
    ctx.arc(65, 78, 5, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#0f172a';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.moveTo(42, 95);
    ctx.lineTo(49, 102);
    ctx.lineTo(56, 94);
    ctx.lineTo(63, 102);
    ctx.lineTo(72, 95);
    ctx.stroke();
    return;
  }

  // Standard 92x92 enemy shadow
  ctx.fillStyle = 'rgba(15,23,42,0.24)';
  ctx.beginPath();
  ctx.ellipse(46, 84, 20, 5.5, 0, 0, Math.PI * 2);
  ctx.fill();

  ctx.strokeStyle = '#0f172a';
  ctx.lineWidth = 2.4;

  if (enemy.archetype === 'slime') {
    ctx.fillStyle = c1;
    ctx.beginPath();
    ctx.moveTo(16, 74);
    ctx.quadraticCurveTo(16, 32, 46, 30);
    ctx.quadraticCurveTo(76, 32, 76, 74);
    ctx.quadraticCurveTo(46, 82, 16, 74);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    drawFreemasonEmblem(ctx, 46, 44, 7, c2);
    ctx.fillStyle = '#0f172a';
    ctx.beginPath();
    ctx.arc(33, 60, 3.2, 0, Math.PI * 2);
    ctx.arc(54, 60, 3.2, 0, Math.PI * 2);
    ctx.fill();
  } else if (enemy.archetype === 'shield_guo') {
    // 郭七夜 with large shield facing left
    ctx.fillStyle = '#1e293b';
    drawRoundedRect(ctx, 38, 66, 9, 15, 3);
    ctx.fill();
    ctx.stroke();
    drawRoundedRect(ctx, 51, 66, 9, 15, 3);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = c1;
    drawRoundedRect(ctx, 34, 38, 30, 30, 7);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#e2e8f0';
    ctx.beginPath();
    ctx.arc(48, 25, 13, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#f59e0b';
    ctx.beginPath();
    ctx.arc(42, 25, 2.8, 0, Math.PI * 2);
    ctx.fill();
    // Large Freemason Shield on left
    ctx.fillStyle = '#334155';
    drawRoundedRect(ctx, 14, 34, 20, 42, 6);
    ctx.fill();
    ctx.stroke();
    drawFreemasonEmblem(ctx, 24, 55, 6.5, c2);
  } else if (enemy.archetype === 'ufo') {
    // 共濟UFO with alien holding bow on top
    ctx.fillStyle = '#86efac';
    ctx.beginPath();
    ctx.arc(46, 26, 12, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#0f172a';
    ctx.beginPath();
    ctx.arc(40, 26, 2.5, 0, Math.PI * 2);
    ctx.fill();
    // Bow pointing left
    ctx.strokeStyle = '#fde047';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(32, 26, 12, Math.PI * 0.6, Math.PI * 1.4);
    ctx.stroke();
    // Saucer body
    ctx.fillStyle = c1;
    ctx.strokeStyle = '#0f172a';
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.ellipse(46, 48, 32, 12, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = c2;
    ctx.beginPath();
    ctx.arc(28, 48, 3, 0, Math.PI * 2);
    ctx.arc(46, 48, 3, 0, Math.PI * 2);
    ctx.arc(64, 48, 3, 0, Math.PI * 2);
    ctx.fill();
  } else if (enemy.archetype === 'donation_box') {
    // 共濟捐款箱
    ctx.fillStyle = c1;
    drawRoundedRect(ctx, 22, 30, 48, 44, 7);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#0f172a';
    ctx.fillRect(32, 36, 28, 5);
    drawFreemasonEmblem(ctx, 48, 56, 8, c2);
    // White ball muzzle facing left
    ctx.fillStyle = '#f8fafc';
    ctx.beginPath();
    ctx.arc(17, 52, 7, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  } else if (enemy.archetype === 'velo') {
    // Velo high-speed striker
    ctx.fillStyle = c1;
    ctx.beginPath();
    ctx.moveTo(22, 68);
    ctx.lineTo(40, 32);
    ctx.lineTo(70, 46);
    ctx.lineTo(54, 74);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#0f172a';
    ctx.beginPath();
    ctx.arc(44, 24, 12, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = c2;
    ctx.beginPath();
    ctx.arc(39, 24, 3, 0, Math.PI * 2);
    ctx.fill();
    // Dual speed claws facing left
    ctx.strokeStyle = c2;
    ctx.lineWidth = 3.5;
    ctx.beginPath();
    ctx.moveTo(32, 46);
    ctx.lineTo(12, 40);
    ctx.moveTo(30, 56);
    ctx.lineTo(12, 56);
    ctx.stroke();
  } else if (enemy.archetype === 'alien') {
    // 外星人 (Ultrasonic)
    ctx.fillStyle = '#1e293b';
    drawRoundedRect(ctx, 35, 64, 9, 16, 3);
    ctx.fill();
    ctx.stroke();
    drawRoundedRect(ctx, 49, 64, 9, 16, 3);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = c1;
    drawRoundedRect(ctx, 32, 42, 28, 24, 8);
    ctx.fill();
    ctx.stroke();
    ctx.beginPath();
    ctx.ellipse(46, 26, 15, 18, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#0f172a';
    ctx.beginPath();
    ctx.ellipse(39, 25, 4, 6, -0.2, 0, Math.PI * 2);
    ctx.ellipse(51, 25, 4, 6, 0.2, 0, Math.PI * 2);
    ctx.fill();
    // Ultrasonic waves
    ctx.strokeStyle = c2;
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.arc(20, 32, 8, Math.PI * 0.7, Math.PI * 1.3);
    ctx.stroke();
  } else if (enemy.archetype === 'chimney_god') {
    // chimney_god (煙囪之神)
    ctx.fillStyle = c2;
    ctx.beginPath();
    ctx.arc(38, 16, 7, 0, Math.PI * 2);
    ctx.arc(50, 12, 6, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = c1;
    drawRoundedRect(ctx, 28, 22, 36, 56, 6);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = c2;
    ctx.beginPath();
    ctx.arc(39, 42, 3.5, 0, Math.PI * 2);
    ctx.arc(51, 42, 3.5, 0, Math.PI * 2);
    ctx.fill();
    drawFreemasonEmblem(ctx, 45, 58, 7, c2);
  } else if (enemy.archetype === 'tiger_lizard') {
    // 虎頭蜥蜴人
    // Lizard tail & body
    ctx.fillStyle = '#16a34a';
    ctx.beginPath();
    ctx.moveTo(32, 64);
    ctx.quadraticCurveTo(64, 72, 78, 56);
    ctx.quadraticCurveTo(66, 46, 36, 46);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    drawRoundedRect(ctx, 30, 42, 28, 32, 8);
    ctx.fill();
    ctx.stroke();
    // Tiger head
    ctx.fillStyle = c1;
    ctx.beginPath();
    ctx.arc(40, 28, 16, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    // Stripes
    ctx.strokeStyle = '#0f172a';
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.moveTo(32, 17);
    ctx.lineTo(36, 24);
    ctx.moveTo(46, 17);
    ctx.lineTo(43, 24);
    ctx.stroke();
    ctx.fillStyle = c2;
    ctx.beginPath();
    ctx.arc(33, 28, 3, 0, Math.PI * 2);
    ctx.fill();
  } else if (enemy.archetype === 'big_ufo') {
    // 大UFO (Large saucer with high-damage alien archer on top)
    ctx.fillStyle = '#4ade80';
    ctx.beginPath();
    ctx.arc(46, 25, 13, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#0f172a';
    ctx.beginPath();
    ctx.arc(39, 25, 2.8, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = c2;
    ctx.lineWidth = 3.5;
    ctx.beginPath();
    ctx.arc(28, 25, 13, Math.PI * 0.55, Math.PI * 1.45);
    ctx.stroke();
    ctx.fillStyle = c1;
    ctx.strokeStyle = '#0f172a';
    ctx.lineWidth = 2.6;
    ctx.beginPath();
    ctx.ellipse(46, 49, 38, 14, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#fde047';
    ctx.beginPath();
    ctx.arc(24, 49, 3.5, 0, Math.PI * 2);
    ctx.arc(46, 49, 3.5, 0, Math.PI * 2);
    ctx.arc(68, 49, 3.5, 0, Math.PI * 2);
    ctx.fill();
  } else if (enemy.archetype === 'shopping_bag') {
    // 共濟會購物袋
    ctx.strokeStyle = '#f59e0b';
    ctx.lineWidth = 3.5;
    ctx.beginPath();
    ctx.arc(46, 29, 12, Math.PI, Math.PI * 2);
    ctx.stroke();
    ctx.fillStyle = c1;
    ctx.strokeStyle = '#0f172a';
    ctx.lineWidth = 2.5;
    drawRoundedRect(ctx, 22, 29, 48, 48, 6);
    ctx.fill();
    ctx.stroke();
    drawFreemasonEmblem(ctx, 46, 54, 10, c2);
  } else if (enemy.archetype === 'slenderman') {
    // 瘦長人 (Tall, long-arm white-faced suited entity)
    ctx.fillStyle = '#09090b';
    drawRoundedRect(ctx, 36, 32, 20, 48, 4);
    ctx.fill();
    ctx.stroke();
    // White shirt + red tie
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.moveTo(41, 34);
    ctx.lineTo(51, 34);
    ctx.lineTo(46, 52);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = c2;
    ctx.fillRect(45, 36, 2.5, 16);
    // Long reaching arms pointing left
    ctx.strokeStyle = '#09090b';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(38, 40);
    ctx.lineTo(10, 44);
    ctx.moveTo(38, 46);
    ctx.lineTo(12, 56);
    ctx.stroke();
    // Faceless white oval head
    ctx.fillStyle = c1;
    ctx.strokeStyle = '#0f172a';
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.ellipse(46, 18, 10, 13, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  } else if (enemy.archetype === 'alton') {
    // 共濟會秘書長 Alton holding rapid-fire cannon facing left
    ctx.fillStyle = '#1e293b';
    drawRoundedRect(ctx, 36, 65, 9, 15, 3);
    ctx.fill();
    ctx.stroke();
    drawRoundedRect(ctx, 49, 65, 9, 15, 3);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = c1;
    drawRoundedRect(ctx, 32, 38, 30, 30, 7);
    ctx.fill();
    ctx.stroke();
    drawFreemasonEmblem(ctx, 50, 53, 6.5, c2);
    // Head & shades
    ctx.fillStyle = '#fde8d7';
    ctx.beginPath();
    ctx.arc(47, 24, 13, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#0f172a';
    ctx.fillRect(36, 20, 20, 5);
    // Rapid-fire shoulder cannon pointing left
    ctx.fillStyle = '#475569';
    drawRoundedRect(ctx, 6, 40, 34, 14, 4);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = c2;
    ctx.beginPath();
    ctx.arc(7, 47, 5, 0, Math.PI * 2);
    ctx.fill();
  } else if (enemy.archetype === 'sky_jellyfish') {
    // 大型天上水母
    ctx.strokeStyle = c2;
    ctx.lineWidth = 3.2;
    for (const tx of [24, 36, 50, 62]) {
      ctx.beginPath();
      ctx.moveTo(tx, 46);
      ctx.quadraticCurveTo(tx - 6, 62, tx + 3, 76);
      ctx.stroke();
    }
    ctx.fillStyle = c1;
    ctx.strokeStyle = '#0f172a';
    ctx.lineWidth = 2.6;
    ctx.beginPath();
    ctx.arc(45, 44, 30, Math.PI, Math.PI * 2);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = c2;
    ctx.beginPath();
    ctx.arc(33, 30, 4, 0, Math.PI * 2);
    ctx.arc(49, 30, 4, 0, Math.PI * 2);
    ctx.fill();
  } else if (enemy.archetype === 'boss_british_guy') {
    // 180x180 英國佬 Boss facing left (Top hat + monocle + crimson cape + shockwave scepter)
    ctx.fillStyle = 'rgba(15,23,42,0.42)';
    ctx.beginPath();
    ctx.ellipse(90, 162, 62, 11, 0, 0, Math.PI * 2);
    ctx.fill();

    // Royal crimson aura
    ctx.strokeStyle = c2;
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.arc(90, 86, 62, 0, Math.PI * 2);
    ctx.stroke();

    // Cape
    ctx.fillStyle = c2;
    ctx.strokeStyle = '#0f172a';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(92, 62);
    ctx.lineTo(154, 146);
    ctx.lineTo(94, 146);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Aristocrat suit
    ctx.fillStyle = c1;
    drawRoundedRect(ctx, 56, 66, 58, 74, 12);
    ctx.fill();
    ctx.stroke();
    drawFreemasonEmblem(ctx, 88, 102, 11, '#facc15');

    // Head
    ctx.fillStyle = '#fde8d7';
    ctx.beginPath();
    ctx.arc(82, 48, 22, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Tall Top Hat
    ctx.fillStyle = '#0f172a';
    ctx.strokeStyle = '#facc15';
    ctx.lineWidth = 2.6;
    drawRoundedRect(ctx, 64, 6, 36, 26, 4);
    ctx.fill();
    ctx.stroke();
    drawRoundedRect(ctx, 52, 28, 60, 7, 3);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = c2;
    ctx.fillRect(66, 22, 32, 6);

    // Monocle & menacing eyes
    ctx.strokeStyle = '#facc15';
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.arc(72, 46, 7.5, 0, Math.PI * 2);
    ctx.stroke();
    ctx.fillStyle = '#dc2626';
    ctx.beginPath();
    ctx.arc(72, 46, 3, 0, Math.PI * 2);
    ctx.arc(87, 46, 3, 0, Math.PI * 2);
    ctx.fill();

    // Scepter pointing left
    ctx.strokeStyle = '#78350f';
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.moveTo(60, 134);
    ctx.lineTo(26, 64);
    ctx.stroke();
    ctx.fillStyle = '#facc15';
    ctx.strokeStyle = '#0f172a';
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.arc(24, 60, 10, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  } else if (enemy.archetype === 'freemason_butterfly') {
    // 共濟會蝴蝶 (Large crimson & gold butterfly with charging wings)
    ctx.fillStyle = c1;
    ctx.beginPath();
    ctx.moveTo(46, 42);
    ctx.bezierCurveTo(16, 8, 8, 30, 22, 48);
    ctx.bezierCurveTo(28, 56, 38, 52, 46, 46);
    ctx.bezierCurveTo(54, 52, 66, 56, 72, 48);
    ctx.bezierCurveTo(84, 30, 76, 8, 46, 42);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#fb7185';
    ctx.beginPath();
    ctx.moveTo(44, 48);
    ctx.bezierCurveTo(22, 54, 24, 74, 40, 66);
    ctx.bezierCurveTo(44, 64, 45, 54, 46, 48);
    ctx.bezierCurveTo(47, 54, 48, 64, 52, 66);
    ctx.bezierCurveTo(68, 74, 70, 54, 48, 48);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#0f172a';
    ctx.beginPath();
    ctx.ellipse(46, 47, 5.5, 18, 0, 0, Math.PI * 2);
    ctx.fill();
    drawFreemasonEmblem(ctx, 27, 34, 5.5, c2);
    drawFreemasonEmblem(ctx, 65, 34, 5.5, c2);
  } else if (enemy.archetype === 'communist_trio') {
    // 共產三人幫 (Three synchronized strikers)
    for (const [ox, oy] of [
      [22, 6],
      [46, 0],
      [70, 6],
    ]) {
      ctx.fillStyle = c1;
      drawRoundedRect(ctx, ox - 9, 44 + oy, 18, 28, 5);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#fde68a';
      ctx.beginPath();
      ctx.arc(ox, 33 + oy, 10, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#dc2626';
      ctx.beginPath();
      ctx.arc(ox, 28 + oy, 10, Math.PI, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = c2;
      ctx.beginPath();
      ctx.arc(ox, 24 + oy, 2.6, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (enemy.archetype === 'blue_slime') {
    // 共濟會藍色史萊姆 (Aerodynamic high-speed slime)
    ctx.fillStyle = c1;
    ctx.beginPath();
    ctx.moveTo(14, 74);
    ctx.quadraticCurveTo(18, 28, 50, 28);
    ctx.quadraticCurveTo(78, 30, 76, 74);
    ctx.quadraticCurveTo(46, 82, 14, 74);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.strokeStyle = c2;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(74, 42);
    ctx.lineTo(88, 42);
    ctx.moveTo(76, 54);
    ctx.lineTo(89, 54);
    ctx.stroke();
    drawFreemasonEmblem(ctx, 48, 44, 7, c2);
    ctx.fillStyle = '#0f172a';
    ctx.beginPath();
    ctx.arc(33, 58, 3.2, 0, Math.PI * 2);
    ctx.arc(52, 58, 3.2, 0, Math.PI * 2);
    ctx.fill();
  } else if (enemy.archetype === 'freemason_storm') {
    // 共濟會風暴 (Large high-frequency swirling cyclone)
    ctx.fillStyle = c1;
    ctx.beginPath();
    ctx.ellipse(46, 24, 34, 10, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#6d28d9';
    ctx.beginPath();
    ctx.ellipse(46, 40, 26, 9, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#5b21b6';
    ctx.beginPath();
    ctx.ellipse(46, 56, 18, 8, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    drawFreemasonEmblem(ctx, 46, 40, 8, c2);
    ctx.fillStyle = '#fde047';
    ctx.beginPath();
    ctx.arc(34, 24, 3.5, 0, Math.PI * 2);
    ctx.arc(52, 24, 3.5, 0, Math.PI * 2);
    ctx.fill();
  } else if (enemy.archetype === 'boss_yuannan_dragon') {
    // 180x180 原南之龍 Boss facing left
    ctx.fillStyle = 'rgba(15,23,42,0.44)';
    ctx.beginPath();
    ctx.ellipse(90, 162, 66, 12, 0, 0, Math.PI * 2);
    ctx.fill();

    // Dragon wings
    ctx.fillStyle = '#831843';
    ctx.strokeStyle = '#0f172a';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(96, 68);
    ctx.lineTo(164, 16);
    ctx.lineTo(154, 72);
    ctx.lineTo(170, 96);
    ctx.lineTo(114, 96);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Tail & serpentine body
    ctx.fillStyle = c1;
    ctx.beginPath();
    ctx.ellipse(96, 102, 46, 28, -0.1, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = c2;
    ctx.beginPath();
    ctx.ellipse(92, 114, 34, 14, 0, 0, Math.PI * 2);
    ctx.fill();

    // Armored head facing left
    ctx.fillStyle = '#9d174d';
    ctx.beginPath();
    ctx.arc(48, 72, 25, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Golden dragon horns
    ctx.fillStyle = c2;
    ctx.beginPath();
    ctx.moveTo(52, 50);
    ctx.lineTo(74, 16);
    ctx.lineTo(66, 54);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(40, 52);
    ctx.lineTo(54, 24);
    ctx.lineTo(52, 54);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Glowing eyes & fangs
    ctx.fillStyle = '#fde047';
    ctx.beginPath();
    ctx.arc(36, 66, 4.5, 0, Math.PI * 2);
    ctx.arc(48, 64, 4, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.moveTo(26, 80);
    ctx.lineTo(32, 90);
    ctx.lineTo(38, 80);
    ctx.lineTo(44, 90);
    ctx.lineTo(50, 80);
    ctx.closePath();
    ctx.fill();
  } else if (enemy.archetype === 'boss_attacking_british_guy') {
    // 180x180 進擊的英國佬 Boss facing left (Crimson battle armor + dual seismic cannons)
    ctx.fillStyle = 'rgba(15,23,42,0.46)';
    ctx.beginPath();
    ctx.ellipse(90, 162, 66, 12, 0, 0, Math.PI * 2);
    ctx.fill();

    ctx.strokeStyle = '#fbbf24';
    ctx.lineWidth = 4.5;
    ctx.beginPath();
    ctx.arc(90, 86, 66, 0, Math.PI * 2);
    ctx.stroke();

    // Battle cape
    ctx.fillStyle = '#991b1b';
    ctx.strokeStyle = '#0f172a';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(96, 58);
    ctx.lineTo(164, 146);
    ctx.lineTo(96, 146);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Heavy armored aristocrat coat
    ctx.fillStyle = c1;
    drawRoundedRect(ctx, 52, 62, 64, 78, 14);
    ctx.fill();
    ctx.stroke();
    drawFreemasonEmblem(ctx, 88, 100, 12, '#fbbf24');

    // Twin left-facing assault cannons
    ctx.fillStyle = '#334155';
    drawRoundedRect(ctx, 16, 74, 40, 15, 5);
    ctx.fill();
    ctx.stroke();
    drawRoundedRect(ctx, 20, 96, 36, 13, 5);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#fbbf24';
    ctx.beginPath();
    ctx.arc(16, 81.5, 5.5, 0, Math.PI * 2);
    ctx.arc(20, 102.5, 5, 0, Math.PI * 2);
    ctx.fill();

    // Face & Top Hat
    ctx.fillStyle = '#fde8d7';
    ctx.beginPath();
    ctx.arc(82, 46, 22, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#0f172a';
    ctx.strokeStyle = '#fbbf24';
    ctx.lineWidth = 2.6;
    drawRoundedRect(ctx, 64, 4, 36, 26, 4);
    ctx.fill();
    ctx.stroke();
    drawRoundedRect(ctx, 50, 26, 62, 7, 3);
    ctx.fill();
    ctx.stroke();

    // Glowing monocle & rage eye
    ctx.strokeStyle = '#fbbf24';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.arc(71, 45, 7.5, 0, Math.PI * 2);
    ctx.stroke();
    ctx.fillStyle = '#ef4444';
    ctx.beginPath();
    ctx.arc(71, 45, 3.2, 0, Math.PI * 2);
    ctx.arc(87, 45, 3.2, 0, Math.PI * 2);
    ctx.fill();
  } else if (enemy.archetype === 'freemason_giant') {
    // 共濟會巨人 (Broad muscular giant facing left)
    ctx.fillStyle = '#1e1b4b';
    drawRoundedRect(ctx, 30, 62, 13, 20, 4);
    ctx.fill();
    ctx.stroke();
    drawRoundedRect(ctx, 51, 62, 13, 20, 4);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = c1;
    drawRoundedRect(ctx, 20, 28, 52, 40, 10);
    ctx.fill();
    ctx.stroke();
    drawFreemasonEmblem(ctx, 46, 48, 9, c2);
    ctx.fillStyle = '#6366f1';
    ctx.beginPath();
    ctx.arc(46, 18, 14, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = c2;
    ctx.beginPath();
    ctx.arc(39, 17, 2.8, 0, Math.PI * 2);
    ctx.arc(50, 17, 2.8, 0, Math.PI * 2);
    ctx.fill();
    // Giant crushing fist on left
    ctx.fillStyle = '#312e81';
    ctx.beginPath();
    ctx.arc(16, 48, 11, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  } else if (enemy.archetype === 'lizard_intern') {
    // 蜥蜴人實習生（穿西裝打領帶）
    ctx.fillStyle = '#0f172a';
    drawRoundedRect(ctx, 35, 62, 8, 17, 3);
    ctx.fill();
    ctx.stroke();
    drawRoundedRect(ctx, 49, 62, 8, 17, 3);
    ctx.fill();
    ctx.stroke();
    // Suit jacket
    ctx.fillStyle = '#1e293b';
    drawRoundedRect(ctx, 30, 36, 32, 30, 6);
    ctx.fill();
    ctx.stroke();
    // White shirt + red tie
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.moveTo(39, 37);
    ctx.lineTo(50, 37);
    ctx.lineTo(44, 54);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = c2;
    ctx.fillRect(42.5, 39, 3, 18);
    // Lizard tail & green head
    ctx.fillStyle = c1;
    ctx.beginPath();
    ctx.moveTo(60, 56);
    ctx.quadraticCurveTo(78, 60, 82, 46);
    ctx.quadraticCurveTo(74, 42, 60, 48);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(43, 24, 13, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#fde047';
    ctx.beginPath();
    ctx.arc(36, 23, 2.8, 0, Math.PI * 2);
    ctx.fill();
  } else if (enemy.archetype === 'signal_walker_5g') {
    // 5G 訊號塔步行者
    ctx.strokeStyle = '#64748b';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(36, 54);
    ctx.lineTo(28, 78);
    ctx.moveTo(56, 54);
    ctx.lineTo(64, 78);
    // Long signal arms pointing left
    ctx.moveTo(34, 34);
    ctx.lineTo(10, 40);
    ctx.stroke();
    ctx.fillStyle = c1;
    ctx.strokeStyle = '#0f172a';
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.moveTo(46, 14);
    ctx.lineTo(62, 58);
    ctx.lineTo(30, 58);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    // 5G glowing transmitter dish
    ctx.fillStyle = c2;
    ctx.beginPath();
    ctx.arc(46, 13, 6, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.strokeStyle = c2;
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.arc(46, 13, 12, Math.PI * 0.9, Math.PI * 1.9);
    ctx.stroke();
  } else if (enemy.archetype === 'freemason_scarecrow') {
    // 共濟會稻草人
    ctx.strokeStyle = '#78350f';
    ctx.lineWidth = 5.5;
    ctx.beginPath();
    ctx.moveTo(46, 24);
    ctx.lineTo(46, 80);
    ctx.moveTo(18, 44);
    ctx.lineTo(74, 44);
    ctx.stroke();
    ctx.fillStyle = c1;
    ctx.strokeStyle = '#0f172a';
    ctx.lineWidth = 2.4;
    drawRoundedRect(ctx, 32, 36, 28, 28, 6);
    ctx.fill();
    ctx.stroke();
    drawFreemasonEmblem(ctx, 46, 50, 7, c2);
    // Straw sack head & brimmed hat
    ctx.fillStyle = '#fde68a';
    ctx.beginPath();
    ctx.arc(46, 24, 12, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#92400e';
    ctx.beginPath();
    ctx.ellipse(46, 13, 20, 4.5, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#0f172a';
    ctx.beginPath();
    ctx.arc(41, 24, 2.2, 0, Math.PI * 2);
    ctx.arc(50, 24, 2.2, 0, Math.PI * 2);
    ctx.fill();
  } else if (enemy.archetype === 'freemason_turtle') {
    // 共濟會烏龜 facing left
    ctx.fillStyle = '#4ade80';
    ctx.strokeStyle = '#0f172a';
    ctx.lineWidth = 2.4;
    // Legs
    drawRoundedRect(ctx, 28, 60, 12, 16, 4);
    ctx.fill();
    ctx.stroke();
    drawRoundedRect(ctx, 56, 60, 12, 16, 4);
    ctx.fill();
    ctx.stroke();
    // Turtle Head pointing left
    ctx.beginPath();
    ctx.arc(18, 48, 12, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#0f172a';
    ctx.beginPath();
    ctx.arc(14, 45, 2.4, 0, Math.PI * 2);
    ctx.fill();
    // Armored Shell
    ctx.fillStyle = c1;
    ctx.beginPath();
    ctx.ellipse(49, 46, 26, 21, 0, Math.PI, Math.PI * 2);
    ctx.lineTo(75, 62);
    ctx.lineTo(23, 62);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    drawFreemasonEmblem(ctx, 49, 45, 9, c2);
  } else if (enemy.archetype === 'freemason_filth') {
    // 共濟會穢物(大便) facing left
    ctx.fillStyle = c1;
    ctx.strokeStyle = '#0f172a';
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.ellipse(46, 64, 26, 12, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#854d0e';
    ctx.beginPath();
    ctx.ellipse(46, 48, 19, 10, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#a16207';
    ctx.beginPath();
    ctx.moveTo(35, 42);
    ctx.quadraticCurveTo(46, 16, 57, 42);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    // Poison bubbles & glowing green eyes
    ctx.fillStyle = c2;
    ctx.beginPath();
    ctx.arc(38, 48, 2.8, 0, Math.PI * 2);
    ctx.arc(49, 48, 2.8, 0, Math.PI * 2);
    ctx.arc(24, 26, 4, 0, Math.PI * 2);
    ctx.arc(68, 30, 5, 0, Math.PI * 2);
    ctx.fill();
  } else if (enemy.archetype === 'cross_thomas') {
    // 扛者十字架的湯瑪斯(紫色人) facing left
    ctx.fillStyle = '#4c1d95';
    ctx.strokeStyle = '#0f172a';
    ctx.lineWidth = 2.4;
    drawRoundedRect(ctx, 40, 62, 12, 18, 4);
    ctx.fill();
    ctx.stroke();
    drawRoundedRect(ctx, 58, 62, 12, 18, 4);
    ctx.fill();
    ctx.stroke();
    // Giant purple cross carried on left shoulder
    ctx.fillStyle = '#c084fc';
    drawRoundedRect(ctx, 16, 12, 11, 62, 3);
    ctx.fill();
    ctx.stroke();
    drawRoundedRect(ctx, 4, 25, 35, 11, 3);
    ctx.fill();
    ctx.stroke();
    // Purple body & face
    ctx.fillStyle = c1;
    drawRoundedRect(ctx, 34, 34, 42, 34, 10);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#9333ea';
    ctx.beginPath();
    ctx.arc(54, 24, 15, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = c2;
    ctx.beginPath();
    ctx.arc(47, 23, 3, 0, Math.PI * 2);
    ctx.arc(59, 23, 3, 0, Math.PI * 2);
    ctx.fill();
  } else if (enemy.archetype === 'boss_angel_eye') {
    // 180x180 天使之眼 Boss facing left (Wings, Halo, Hypnotic Eye, Cash-printer Aura)
    ctx.strokeStyle = '#fde047';
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.ellipse(90, 22, 42, 10, 0, 0, Math.PI * 2);
    ctx.stroke();

    // Left & Right Angel Wings
    ctx.fillStyle = '#f8fafc';
    ctx.strokeStyle = '#0f172a';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(64, 86);
    ctx.quadraticCurveTo(14, 32, 18, 92);
    ctx.quadraticCurveTo(34, 126, 68, 106);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    ctx.beginPath();
    ctx.moveTo(116, 86);
    ctx.quadraticCurveTo(166, 32, 162, 92);
    ctx.quadraticCurveTo(146, 126, 112, 106);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Pyramid Body
    ctx.fillStyle = c1;
    ctx.strokeStyle = c2;
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(90, 34);
    ctx.lineTo(138, 140);
    ctx.lineTo(42, 140);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Giant Central Angel Eye
    ctx.fillStyle = '#fef9c3';
    ctx.strokeStyle = '#0f172a';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.ellipse(90, 96, 30, 18, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = '#ec4899';
    ctx.beginPath();
    ctx.arc(90, 96, 12, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = '#0f172a';
    ctx.beginPath();
    ctx.arc(90, 96, 5.5, 0, Math.PI * 2);
    ctx.fill();
  } else if (enemy.archetype === 'yeti') {
    // 180x180 雪怪 Yeti Boss facing left
    ctx.strokeStyle = '#0f172a';
    ctx.lineWidth = 3.2;

    // Ground icy aura
    ctx.fillStyle = 'rgba(56, 189, 248, 0.25)';
    ctx.beginPath();
    ctx.ellipse(90, 152, 58, 14, 0, 0, Math.PI * 2);
    ctx.fill();

    // Heavy fur legs
    ctx.fillStyle = c1;
    drawRoundedRect(ctx, 50, 118, 28, 36, 10);
    ctx.fill();
    ctx.stroke();
    drawRoundedRect(ctx, 102, 118, 28, 36, 10);
    ctx.fill();
    ctx.stroke();

    // Shaggy torso
    ctx.fillStyle = '#f8fafc';
    ctx.beginPath();
    ctx.ellipse(90, 96, 52, 46, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Massive frost arms raised for stomp
    ctx.fillStyle = c1;
    drawRoundedRect(ctx, 22, 74, 26, 48, 11);
    ctx.fill();
    ctx.stroke();
    drawRoundedRect(ctx, 132, 74, 26, 48, 11);
    ctx.fill();
    ctx.stroke();

    // Yeti head
    ctx.fillStyle = '#e0f2fe';
    ctx.beginPath();
    ctx.arc(90, 52, 30, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Curved ice horns
    ctx.fillStyle = '#38bdf8';
    ctx.beginPath();
    ctx.moveTo(64, 38);
    ctx.quadraticCurveTo(42, 18, 52, 8);
    ctx.quadraticCurveTo(60, 20, 74, 28);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(116, 38);
    ctx.quadraticCurveTo(138, 18, 128, 8);
    ctx.quadraticCurveTo(120, 20, 106, 28);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Fierce face plate & glowing cyan eyes
    ctx.fillStyle = '#334155';
    drawRoundedRect(ctx, 68, 40, 40, 24, 9);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#22d3ee';
    ctx.beginPath();
    ctx.arc(78, 50, 4.2, 0, Math.PI * 2);
    ctx.arc(96, 50, 4.2, 0, Math.PI * 2);
    ctx.fill();

    // Fangs
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.moveTo(76, 62);
    ctx.lineTo(80, 68);
    ctx.lineTo(84, 62);
    ctx.moveTo(92, 62);
    ctx.lineTo(96, 68);
    ctx.lineTo(100, 62);
    ctx.fill();
  } else if (enemy.archetype === 'freemason_villager') {
    ctx.fillStyle = c1;
    ctx.strokeStyle = '#0f172a';
    ctx.lineWidth = 2.4;
    drawRoundedRect(ctx, 34, 42, 26, 32, 6);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#fde8d7';
    ctx.beginPath();
    ctx.arc(47, 27, 13, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    drawFreemasonEmblem(ctx, 47, 56, 6, c2);
    ctx.strokeStyle = '#78350f';
    ctx.lineWidth = 3.5;
    ctx.beginPath();
    ctx.moveTo(22, 18);
    ctx.lineTo(22, 74);
    ctx.stroke();
    ctx.strokeStyle = '#e2e8f0';
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.arc(27, 24, 14, Math.PI * 0.9, Math.PI * 1.65);
    ctx.stroke();
  } else if (enemy.archetype === 'freemason_pigman') {
    ctx.fillStyle = c1;
    ctx.strokeStyle = '#0f172a';
    ctx.lineWidth = 2.6;
    ctx.beginPath();
    ctx.ellipse(47, 50, 27, 23, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = c2;
    ctx.beginPath();
    ctx.ellipse(38, 48, 12, 9, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#0f172a';
    ctx.beginPath();
    ctx.arc(34, 48, 2.2, 0, Math.PI * 2);
    ctx.arc(41, 48, 2.2, 0, Math.PI * 2);
    ctx.fill();
  } else if (enemy.archetype === 'nanliang_lew') {
    ctx.fillStyle = c1;
    ctx.strokeStyle = '#0f172a';
    ctx.lineWidth = 2.5;
    drawRoundedRect(ctx, 32, 38, 32, 36, 8);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#fde8d7';
    ctx.beginPath();
    ctx.arc(48, 24, 13, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = c2;
    ctx.beginPath();
    ctx.arc(19, 32, 7, 0, Math.PI * 2);
    ctx.arc(24, 52, 6, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  } else if (enemy.archetype === 'monkey') {
    ctx.fillStyle = c1;
    ctx.strokeStyle = '#0f172a';
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.ellipse(49, 54, 20, 16, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(36, 34, 15, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = c2;
    ctx.beginPath();
    ctx.arc(30, 33, 3.2, 0, Math.PI * 2);
    ctx.arc(39, 33, 3.2, 0, Math.PI * 2);
    ctx.fill();
  } else if (enemy.archetype === 'boss_blood_moon') {
    // 180x180 血月
    ctx.fillStyle = 'rgba(220, 38, 38, 0.28)';
    ctx.beginPath();
    ctx.arc(90, 90, 74, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = c1;
    ctx.strokeStyle = '#0f172a';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.arc(90, 90, 56, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#450a0a';
    ctx.beginPath();
    ctx.arc(105, 78, 34, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#fef08a';
    ctx.beginPath();
    ctx.ellipse(76, 94, 22, 12, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#dc2626';
    ctx.beginPath();
    ctx.arc(76, 94, 7.5, 0, Math.PI * 2);
    ctx.fill();
  } else if (enemy.archetype === 'freemason_snake') {
    ctx.strokeStyle = c1;
    ctx.lineWidth = 13;
    ctx.beginPath();
    ctx.moveTo(74, 68);
    ctx.quadraticCurveTo(46, 72, 48, 50);
    ctx.quadraticCurveTo(50, 30, 26, 30);
    ctx.stroke();
    ctx.fillStyle = '#15803d';
    ctx.strokeStyle = '#0f172a';
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.arc(24, 30, 12, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = c2;
    ctx.beginPath();
    ctx.arc(20, 28, 2.8, 0, Math.PI * 2);
    ctx.fill();
  } else if (enemy.archetype === 'freemason_otter') {
    ctx.fillStyle = c1;
    ctx.strokeStyle = '#0f172a';
    ctx.lineWidth = 2.6;
    ctx.beginPath();
    ctx.ellipse(49, 54, 26, 22, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#0284c7';
    ctx.beginPath();
    ctx.arc(41, 30, 16, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = c2;
    ctx.beginPath();
    ctx.ellipse(37, 34, 8, 5, 0, 0, Math.PI * 2);
    ctx.fill();
  } else if (enemy.archetype === 'volcanic_ash') {
    ctx.fillStyle = c1;
    ctx.strokeStyle = '#0f172a';
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.arc(34, 48, 18, 0, Math.PI * 2);
    ctx.arc(54, 46, 18, 0, Math.PI * 2);
    ctx.arc(44, 34, 17, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = c2;
    ctx.beginPath();
    ctx.arc(37, 36, 3.2, 0, Math.PI * 2);
    ctx.arc(49, 36, 3.2, 0, Math.PI * 2);
    ctx.fill();
  } else if (enemy.archetype === 'freemason_bell') {
    ctx.fillStyle = c1;
    ctx.strokeStyle = c2;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(28, 62);
    ctx.quadraticCurveTo(28, 20, 46, 16);
    ctx.quadraticCurveTo(64, 20, 64, 62);
    ctx.lineTo(74, 70);
    ctx.lineTo(18, 70);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = c2;
    ctx.beginPath();
    ctx.arc(46, 74, 6, 0, Math.PI * 2);
    ctx.fill();
    drawFreemasonEmblem(ctx, 46, 42, 8, c2);
  } else if (enemy.archetype === 'boss_dark_leina') {
    // 180x180 黑化的蕾娜
    ctx.fillStyle = 'rgba(168, 85, 247, 0.25)';
    ctx.beginPath();
    ctx.arc(90, 95, 70, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = c1;
    ctx.strokeStyle = '#0f172a';
    ctx.lineWidth = 3.5;
    ctx.beginPath();
    ctx.moveTo(46, 162);
    ctx.lineTo(66, 92);
    ctx.lineTo(114, 92);
    ctx.lineTo(134, 162);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#e9d5ff';
    ctx.beginPath();
    ctx.arc(90, 64, 28, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = c2;
    ctx.beginPath();
    ctx.moveTo(64, 48);
    ctx.lineTo(44, 18);
    ctx.lineTo(76, 38);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(116, 48);
    ctx.lineTo(136, 18);
    ctx.lineTo(104, 38);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#dc2626';
    ctx.beginPath();
    ctx.arc(80, 64, 5, 0, Math.PI * 2);
    ctx.arc(100, 64, 5, 0, Math.PI * 2);
    ctx.fill();
  } else if (enemy.archetype === 'freemason_eraser') {
    ctx.fillStyle = c1;
    ctx.strokeStyle = '#0f172a';
    ctx.lineWidth = 2.6;
    drawRoundedRect(ctx, 18, 26, 56, 26, 5);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = c2;
    drawRoundedRect(ctx, 18, 52, 56, 18, 5);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#0f172a';
    ctx.beginPath();
    ctx.arc(36, 39, 3, 0, Math.PI * 2);
    ctx.arc(54, 39, 3, 0, Math.PI * 2);
    ctx.fill();
  } else if (enemy.archetype === 'frank_watermelon') {
    ctx.fillStyle = c1;
    ctx.strokeStyle = '#0f172a';
    ctx.lineWidth = 2.6;
    ctx.beginPath();
    ctx.arc(46, 52, 26, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.strokeStyle = '#052e16';
    ctx.lineWidth = 3.5;
    ctx.beginPath();
    ctx.moveTo(32, 30);
    ctx.quadraticCurveTo(38, 52, 32, 74);
    ctx.moveTo(46, 26);
    ctx.quadraticCurveTo(50, 52, 46, 78);
    ctx.moveTo(60, 30);
    ctx.quadraticCurveTo(56, 52, 60, 74);
    ctx.stroke();
    ctx.fillStyle = '#fef08a';
    ctx.beginPath();
    ctx.arc(37, 46, 3.2, 0, Math.PI * 2);
    ctx.arc(53, 46, 3.2, 0, Math.PI * 2);
    ctx.fill();
  } else if (enemy.archetype === 'boss_forest_deer') {
    // 180x180 森林之鹿
    ctx.strokeStyle = c2;
    ctx.lineWidth = 6;
    ctx.beginPath();
    ctx.moveTo(64, 54);
    ctx.lineTo(42, 18);
    ctx.moveTo(49, 32);
    ctx.lineTo(58, 16);
    ctx.moveTo(116, 54);
    ctx.lineTo(138, 18);
    ctx.moveTo(131, 32);
    ctx.lineTo(122, 16);
    ctx.stroke();
    ctx.fillStyle = c1;
    ctx.strokeStyle = '#0f172a';
    ctx.lineWidth = 3.2;
    drawRoundedRect(ctx, 56, 92, 68, 60, 14);
    ctx.fill();
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(88, 68, 28, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#fde047';
    ctx.beginPath();
    ctx.arc(76, 66, 5, 0, Math.PI * 2);
    ctx.arc(98, 66, 5, 0, Math.PI * 2);
    ctx.fill();
  } else if (enemy.archetype === 'boss_freemason_god') {
    // 180x180 共濟之神
    ctx.strokeStyle = '#fde047';
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.arc(90, 90, 74, 0, Math.PI * 2);
    ctx.stroke();
    ctx.fillStyle = c1;
    ctx.strokeStyle = '#0f172a';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(90, 18);
    ctx.lineTo(154, 146);
    ctx.lineTo(26, 146);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.ellipse(90, 98, 32, 18, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = c2;
    ctx.beginPath();
    ctx.arc(90, 98, 12, 0, Math.PI * 2);
    ctx.fill();
  } else if (enemy.archetype === 'boss_black_hole') {
    // 180x180 黑洞
    ctx.strokeStyle = c2;
    ctx.lineWidth = 7;
    ctx.beginPath();
    ctx.ellipse(90, 90, 76, 26, -0.35, 0, Math.PI * 2);
    ctx.stroke();
    ctx.fillStyle = '#000000';
    ctx.strokeStyle = '#e879f9';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.arc(90, 90, 44, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#f43f5e';
    ctx.beginPath();
    ctx.arc(76, 86, 5, 0, Math.PI * 2);
    ctx.arc(104, 86, 5, 0, Math.PI * 2);
    ctx.fill();
  }
}

export function ensureBattleTextures(scene: Phaser.Scene): void {
  HEROES.forEach((hero) => {
    createCanvasTex(scene, `hero_${hero.id}`, 96, 96, (ctx) => drawHeroSprite(ctx, hero));
  });

  createCanvasTex(scene, 'ally_spirit_wolf', 84, 72, (ctx) => {
    ctx.strokeStyle = '#0f172a';
    ctx.lineWidth = 2.4;
    ctx.fillStyle = '#38bdf8';
    ctx.beginPath();
    ctx.ellipse(34, 46, 19, 11, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(54, 34, 12, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#fef08a';
    ctx.beginPath();
    ctx.arc(58, 32, 2.5, 0, Math.PI * 2);
    ctx.fill();
  });

  ENEMIES.forEach((enemy) => {
    const size = enemy.isBoss ? 180 : 92;
    createCanvasTex(scene, `enemy_${enemy.id}`, size, size, (ctx) => drawEnemySprite(ctx, enemy));
  });

  // 金鹿聖樹 (summoned by 森林之鹿)
  createCanvasTex(scene, 'enemy_sacred_deer_tree', 96, 110, (ctx) => {
    ctx.fillStyle = 'rgba(250, 204, 21, 0.25)';
    ctx.beginPath();
    ctx.ellipse(48, 98, 30, 8, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#78350f';
    ctx.strokeStyle = '#0f172a';
    ctx.lineWidth = 2.6;
    drawRoundedRect(ctx, 38, 52, 20, 46, 4);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#16a34a';
    ctx.beginPath();
    ctx.arc(48, 38, 28, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#facc15';
    ctx.beginPath();
    ctx.arc(38, 32, 5, 0, Math.PI * 2);
    ctx.arc(58, 36, 5, 0, Math.PI * 2);
    ctx.arc(48, 22, 5.5, 0, Math.PI * 2);
    ctx.fill();
  });

  // Player & Enemy Castles
  createCanvasTex(scene, 'base_player', 150, 190, (ctx) => {
    ctx.strokeStyle = '#0f172a';
    ctx.lineWidth = 3;
    ctx.fillStyle = '#e2e8f0';
    drawRoundedRect(ctx, 22, 68, 106, 112, 8);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#cbd5e1';
    drawRoundedRect(ctx, 14, 44, 32, 136, 4);
    ctx.fill();
    ctx.stroke();
    drawRoundedRect(ctx, 104, 44, 32, 136, 4);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#2563eb';
    ctx.beginPath();
    ctx.moveTo(10, 44);
    ctx.lineTo(30, 14);
    ctx.lineTo(50, 44);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(100, 44);
    ctx.lineTo(120, 14);
    ctx.lineTo(140, 44);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#dc2626';
    ctx.beginPath();
    ctx.moveTo(46, 68);
    ctx.lineTo(75, 22);
    ctx.lineTo(104, 68);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#78350f';
    drawRoundedRect(ctx, 56, 126, 38, 54, 14);
    ctx.fill();
    ctx.stroke();
  });

  createCanvasTex(scene, 'base_enemy', 150, 190, (ctx) => {
    ctx.strokeStyle = '#0f172a';
    ctx.lineWidth = 3;
    ctx.fillStyle = '#334155';
    drawRoundedRect(ctx, 22, 64, 106, 116, 6);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#1e293b';
    ctx.beginPath();
    ctx.moveTo(18, 64);
    ctx.lineTo(36, 16);
    ctx.lineTo(54, 64);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(96, 64);
    ctx.lineTo(114, 16);
    ctx.lineTo(132, 64);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#991b1b';
    drawRoundedRect(ctx, 54, 120, 42, 60, 14);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#facc15';
    ctx.beginPath();
    ctx.arc(75, 92, 12, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  });

  // Alton's spawned 小人兵 (mini Freemason soldier)
  createCanvasTex(scene, 'enemy_mini_minion', 64, 64, (ctx) => {
    ctx.fillStyle = 'rgba(15,23,42,0.22)';
    ctx.beginPath();
    ctx.ellipse(32, 57, 14, 4, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#0f172a';
    ctx.lineWidth = 2.2;
    ctx.fillStyle = '#4338ca';
    drawRoundedRect(ctx, 22, 28, 20, 24, 5);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#fde8d7';
    ctx.beginPath();
    ctx.arc(32, 18, 10, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    drawFreemasonEmblem(ctx, 32, 40, 5, '#f59e0b');
    ctx.fillStyle = '#dc2626';
    ctx.beginPath();
    ctx.arc(28, 18, 2.2, 0, Math.PI * 2);
    ctx.fill();
  });

  // Projectiles
  const projColors: Record<string, string> = {
    proj_arrow: '#22c55e',
    proj_star: '#facc15',
    proj_bolt: '#f97316',
    proj_orb: '#f472b6',
    proj_magic_orb: '#c084fc',
    proj_bullet: '#d9f99d',
    proj_white_ball: '#f8fafc',
    proj_void: '#a855f7',
    proj_poison_wave: '#a3e635',
    proj_big_arrow: '#fb7185',
    proj_cannon: '#f59e0b',
    proj_storm_bolt: '#6ee7b7',
    proj_5g_wave: '#22d3ee',
    proj_mostly_none: '#c084fc',
    proj_chicken: '#ea580c',
    proj_coin: '#facc15',
    proj_smoke: '#84cc16',
  };
  Object.entries(projColors).forEach(([key, col]) => {
    createCanvasTex(scene, key, 22, 22, (ctx) => {
      ctx.fillStyle = col;
      ctx.strokeStyle = '#0f172a';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(11, 11, key === 'proj_magic_orb' || key === 'proj_cannon' || key === 'proj_chicken' ? 8.5 : key === 'proj_white_ball' ? 6 : 7, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    });
  });

  // Azhuang & Sky Jellyfish Wave Projectiles
  createCanvasTex(scene, 'proj_azhuang_wave', 28, 36, (ctx) => {
    ctx.strokeStyle = '#fde047';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.arc(10, 18, 13, -Math.PI * 0.42, Math.PI * 0.42);
    ctx.stroke();
    ctx.strokeStyle = '#2dd4bf';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(5, 18, 10, -Math.PI * 0.4, Math.PI * 0.4);
    ctx.stroke();
  });

  createCanvasTex(scene, 'proj_jelly_wave', 28, 36, (ctx) => {
    ctx.strokeStyle = '#e879f9';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.arc(18, 18, 13, Math.PI * 0.58, Math.PI * 1.42);
    ctx.stroke();
    ctx.strokeStyle = '#38bdf8';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(22, 18, 10, Math.PI * 0.6, Math.PI * 1.4);
    ctx.stroke();
  });

  // WF Giant Bomb Projectile
  createCanvasTex(scene, 'proj_bomb', 30, 30, (ctx) => {
    ctx.fillStyle = '#1e293b';
    ctx.strokeStyle = '#0f172a';
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.arc(15, 17, 10, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#f97316';
    ctx.beginPath();
    ctx.arc(22, 6, 4.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#fef08a';
    ctx.beginPath();
    ctx.arc(22, 6, 2, 0, Math.PI * 2);
    ctx.fill();
  });
}

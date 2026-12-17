import React, { useState } from 'react';
import { ContinentId } from '../types/game';
import { CONTINENTS } from '../data/world';
import { HEROES, HERO_MAP } from '../data/heroes';
import { HeroAvatar } from './HeroAvatar';
import { ArrowLeft, ArrowRight, Check, Lock, MapPin, Shield, Sword, Save, Flag } from 'lucide-react';

interface OnboardingFlowProps {
  onBackToTitle: () => void;
  onComplete: (params: {
    continent: ContinentId;
    leaderId: string;
    commanderName: string;
    slotId: string;
  }) => void;
}

export const OnboardingFlow: React.FC<OnboardingFlowProps> = ({ onBackToTitle, onComplete }) => {
  const [step, setStep] = useState<1 | 2 | 3>(1);
  const [leaderId, setLeaderId] = useState<string>('game');
  const [commanderName, setCommanderName] = useState<string>('正義軍團遠征隊');
  const [slotId, setSlotId] = useState<string>('slot-1');
  const [lockHint, setLockHint] = useState<string | null>(null);

  const continentHeroes = HEROES.filter((h) => h.initialUnlocked);
  const selectedLeader = HERO_MAP[leaderId] ?? continentHeroes[0];

  return (
    <div className="h-[100dvh] w-full overflow-hidden bg-slate-900 text-slate-100 flex flex-col">
      {/* Top Progress Header */}
      <header className="shrink-0 border-b border-slate-800 bg-slate-950/80 px-4 sm:px-6 py-3 flex items-center justify-between gap-4">
        <button
          type="button"
          onClick={step === 1 ? onBackToTitle : () => setStep((s) => (s === 3 ? 2 : 1))}
          className="flex items-center gap-2 px-3 py-2 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 text-sm font-medium cursor-pointer whitespace-nowrap shrink-0"
        >
          <ArrowLeft className="w-4 h-4" />
          {step === 1 ? '返回標題' : '上一步'}
        </button>

        <div className="flex items-center gap-3 text-sm font-bold">
          <span className={step === 1 ? 'text-amber-400' : 'text-slate-400'}>1. 選擇冒險章節</span>
          <span className="text-slate-600">/</span>
          <span className={step === 2 ? 'text-amber-400' : 'text-slate-400'}>2. 選擇領隊英雄</span>
          <span className="text-slate-600">/</span>
          <span className={step === 3 ? 'text-amber-400' : 'text-slate-400'}>3. 建立軍團存檔</span>
        </div>

        <div className="text-xs text-slate-400 hidden sm:block whitespace-nowrap">
          斯和物語：王國遠征
        </div>
      </header>

      <main className="min-h-0 flex-1 overflow-y-auto overscroll-contain">
        <div className="mx-auto w-full max-w-6xl px-4 sm:px-6 py-6">
        {/* STEP 1: Chapter Selection (Chapter 1: Maps 1-5 vs Chapter 2: Yuannan) */}
        {step === 1 && (
          <section className="space-y-6">
            <div className="text-center max-w-3xl mx-auto space-y-2">
              <h1 className="text-3xl font-black text-white text-balance">選擇冒險章節：第一章・第二章</h1>
              <p className="text-slate-300 text-sm md:text-base text-balance">
                每個地區只需激戰 1 場即可解放並進軍下一站！先由「第一章：斯和起源」五大戰役展開反攻，於大屯火山擊敗最終 Boss「英國佬」後，方可解鎖「第二章：原南之役」。
              </p>
            </div>

            {lockHint && (
              <div className="max-w-2xl mx-auto rounded-xl bg-rose-950/80 border border-rose-500/70 px-4 py-3 text-center text-xs sm:text-sm font-bold text-rose-200">
                {lockHint}
              </div>
            )}

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6 max-w-5xl mx-auto">
              {/* Chapter 1 Card */}
              <button
                type="button"
                onClick={() => setLockHint(null)}
                className="text-left rounded-2xl overflow-hidden border-2 bg-slate-800/90 border-amber-400 shadow-[0_0_0_3px_rgba(251,191,36,0.25)] transition-all flex flex-col cursor-pointer"
              >
                <div className="relative h-56 w-full overflow-hidden bg-slate-950">
                  <img
                    src={CONTINENTS.shihe.mapImage}
                    alt="第一章：五大反攻戰役"
                    referrerPolicy="no-referrer"
                    className="h-full w-full object-cover"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-slate-900 via-slate-900/20 to-transparent" />
                  <div className="absolute top-3 left-3">
                    <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-lg text-xs font-black bg-sky-950/90 border border-sky-400/60 text-sky-200">
                      <Flag className="w-3.5 h-3.5" />
                      第一章 · 正義軍團反攻起點
                    </span>
                  </div>
                  <div className="absolute bottom-3 left-4 right-4 flex items-end justify-between gap-2">
                    <div>
                      <div className="text-xs font-bold text-amber-300">
                        第一至第五戰役 · 共 31 座據點
                      </div>
                      <h2 className="text-2xl font-black text-white">第一章：斯和起源</h2>
                    </div>
                    <span className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-amber-400 text-slate-950 text-xs font-black shrink-0">
                      <Check className="w-3.5 h-3.5" />
                      從第一章啟程
                    </span>
                  </div>
                </div>

                <div className="p-5 space-y-4 flex-1 flex flex-col justify-between">
                  <p className="text-xs sm:text-sm text-slate-300 leading-relaxed">
                    自斯和市高舉反共濟會戰旗，依序跨海光復費雪大陸、格魯卡大陸、維爾多大陸與南平大陸，最終於大屯火山與第一章最終 Boss「英國佬」決戰！
                  </p>

                  <div className="space-y-1.5">
                    {(['shihe', 'fisher', 'gluka', 'verdo', 'nanping'] as ContinentId[]).map((cid) => {
                      const c = CONTINENTS[cid];
                      return (
                        <div key={cid} className="text-xs text-slate-200 flex items-center gap-2">
                          <MapPin className="w-3.5 h-3.5 text-amber-400 shrink-0" />
                          <span className="font-bold text-white">{c.campaignLabel}：</span>
                          <span>{c.name}（{c.subtitle}）</span>
                        </div>
                      );
                    })}
                  </div>

                  <div className="pt-3 border-t border-slate-700/70 space-y-1.5 text-xs text-slate-300">
                    <div className="flex items-center gap-2">
                      <Shield className="w-3.5 h-3.5 text-amber-400 shrink-0" />
                      <span>初期從斯和市出發，推進至維爾多市可擴編至 7 人同時出戰</span>
                    </div>
                    <div className="flex items-center gap-2">
                      <Shield className="w-3.5 h-3.5 text-amber-400 shrink-0" />
                      <span>第一章結局 Boss：大屯火山「英國佬」（19,999 HP）</span>
                    </div>
                  </div>
                </div>
              </button>

              {/* Chapter 2 Card */}
              <button
                type="button"
                onClick={() =>
                  setLockHint(
                    '第二章「原南之役」尚未解鎖！必須先完成第一章（斯和大陸、費雪大陸、格魯卡大陸、維爾多大陸、南平大陸）並於大屯火山擊敗第一章最終 Boss「英國佬」。',
                  )
                }
                className="text-left rounded-2xl overflow-hidden border-2 bg-slate-900/80 border-slate-700/70 opacity-85 hover:opacity-95 transition-all flex flex-col cursor-not-allowed"
              >
                <div className="relative h-56 w-full overflow-hidden bg-slate-950">
                  <img
                    src={CONTINENTS.yuannan.mapImage}
                    alt="第二章：原南之役"
                    referrerPolicy="no-referrer"
                    className="h-full w-full object-cover grayscale brightness-50"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-slate-900 via-slate-900/25 to-transparent" />
                  <div className="absolute top-3 left-3">
                    <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-lg text-xs font-black bg-rose-950/90 border border-rose-500/60 text-rose-200">
                      <Lock className="w-3.5 h-3.5" />
                      第二章 · 須先通關第一章
                    </span>
                  </div>
                  <div className="absolute bottom-3 left-4 right-4 flex items-end justify-between gap-2">
                    <div>
                      <div className="text-xs font-bold text-amber-300">
                        {CONTINENTS.yuannan.campaignLabel} · {CONTINENTS.yuannan.subtitle}
                      </div>
                      <h2 className="text-2xl font-black text-white">第二章：原南之役</h2>
                    </div>
                    <span className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-slate-800 border border-slate-600 text-slate-300 text-xs font-bold shrink-0">
                      <Lock className="w-3.5 h-3.5" />
                      待解鎖
                    </span>
                  </div>
                </div>

                <div className="p-5 space-y-4 flex-1 flex flex-col justify-between">
                  <p className="text-xs sm:text-sm text-slate-300 leading-relaxed">
                    {CONTINENTS.yuannan.description}
                  </p>

                  <div className="space-y-1.5">
                    {CONTINENTS.yuannan.regions.map((reg) => (
                      <div key={reg.name} className="text-xs text-slate-300 flex items-start gap-2">
                        <MapPin className="w-3.5 h-3.5 text-amber-400 shrink-0 mt-0.5" />
                        <div>
                          <span className="font-bold text-white">{reg.name}：</span>
                          <span>{reg.places.join(' → ')}</span>
                        </div>
                      </div>
                    ))}
                  </div>

                  <div className="pt-3 border-t border-slate-700/70 space-y-1.5 text-xs text-slate-300">
                    {CONTINENTS.yuannan.features.map((feat) => (
                      <div key={feat} className="flex items-center gap-2">
                        <Shield className="w-3.5 h-3.5 text-amber-400 shrink-0" />
                        <span>{feat}</span>
                      </div>
                    ))}
                  </div>
                </div>
              </button>
            </div>

            <div className="flex justify-center pt-2">
              <button
                type="button"
                onClick={() => setStep(2)}
                className="flex items-center gap-2 px-8 py-3.5 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 font-black text-base shadow-[0_4px_0_#92400e] cursor-pointer"
              >
                前往選擇正義軍團領隊
                <ArrowRight className="w-5 h-5" />
              </button>
            </div>
          </section>
        )}

        {/* STEP 2: Choose Main Hero */}
        {step === 2 && (
          <section className="space-y-6">
            <div className="text-center max-w-3xl mx-auto space-y-2">
              <h1 className="text-3xl font-black text-white text-balance">
                選擇「{CONTINENTS.shihe.name}」開局正義軍團領隊
              </h1>
              <p className="text-slate-300 text-sm text-balance">
                開局即獲得 Game、Wujim 與 Sub 三位主力！其餘蕾娜、Derek、ZZZ、七夜、LBY、WF、陳陳、Liuuuu、Omg、南辰、台大火箭、阿莊、明天見Forever、麵包與大部分都沒有將於攻克各地區時陸續歸隊！
              </p>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
              <div className="lg:col-span-5 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-1 gap-3">
                {continentHeroes.map((h) => {
                  const active = selectedLeader.id === h.id;
                  return (
                    <button
                      key={h.id}
                      type="button"
                      onClick={() => setLeaderId(h.id)}
                      className={`p-3.5 rounded-xl border-2 text-left flex items-center gap-4 transition-all cursor-pointer ${
                        active
                          ? 'bg-slate-800 border-amber-400 shadow-lg'
                          : 'bg-slate-800/50 border-slate-700 hover:border-slate-500'
                      }`}
                    >
                      <HeroAvatar heroId={h.id} size={64} className="shrink-0" />
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center justify-between gap-2">
                          <span className="font-black text-base text-white truncate">{h.name}</span>
                          <span className="text-xs font-bold text-amber-300 shrink-0">
                            {h.initialStars}★ · {h.baseStats.cost} 能量
                          </span>
                        </div>
                        <div className="text-xs text-slate-300 mt-0.5">
                          {h.classLabel} · {h.element}屬性 · {h.obtainText}
                        </div>
                        <div className="text-xs text-slate-400 mt-1 line-clamp-1">{h.description}</div>
                      </div>
                    </button>
                  );
                })}
              </div>

              <div className="lg:col-span-7 rounded-2xl bg-slate-800/90 border border-slate-700 p-6 space-y-5">
                <div className="flex flex-col sm:flex-row items-start sm:items-center gap-5 border-b border-slate-700 pb-5">
                  <HeroAvatar heroId={selectedLeader.id} size={96} className="shrink-0" />
                  <div className="space-y-1.5">
                    <div className="text-xs font-bold text-amber-400">
                      正義軍團 · {selectedLeader.rarity} · {selectedLeader.classLabel} · {selectedLeader.element}
                    </div>
                    <h2 className="text-2xl font-black text-white">
                      {selectedLeader.name} — {selectedLeader.title}
                    </h2>
                    <p className="text-sm text-slate-300 leading-relaxed">{selectedLeader.lore}</p>
                  </div>
                </div>

                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                  <div className="bg-slate-900/80 rounded-xl p-3 border border-slate-700/70">
                    <div className="text-xs text-slate-400">生命 HP</div>
                    <div className="text-lg font-bold font-mono-num text-emerald-400">
                      {selectedLeader.baseStats.hp}
                    </div>
                  </div>
                  <div className="bg-slate-900/80 rounded-xl p-3 border border-slate-700/70">
                    <div className="text-xs text-slate-400">攻擊 ATK</div>
                    <div className="text-lg font-bold font-mono-num text-rose-400">
                      {selectedLeader.baseStats.atk}
                    </div>
                  </div>
                  <div className="bg-slate-900/80 rounded-xl p-3 border border-slate-700/70">
                    <div className="text-xs text-slate-400">防禦 DEF</div>
                    <div className="text-lg font-bold font-mono-num text-sky-400">
                      {selectedLeader.baseStats.def}
                    </div>
                  </div>
                  <div className="bg-slate-900/80 rounded-xl p-3 border border-slate-700/70">
                    <div className="text-xs text-slate-400">射程 / 能量</div>
                    <div className="text-lg font-bold font-mono-num text-amber-300">
                      {selectedLeader.baseStats.range} / {selectedLeader.baseStats.cost}
                    </div>
                  </div>
                </div>

                <div className="space-y-2.5">
                  <h3 className="text-sm font-bold text-slate-200 flex items-center gap-2">
                    <Sword className="w-4 h-4 text-amber-400" />
                    英雄專屬技能組
                  </h3>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    {selectedLeader.skills.map((sk) => (
                      <div key={sk.id} className="rounded-xl bg-slate-900/70 border border-slate-700/70 p-3">
                        <div className="flex items-center justify-between text-xs font-bold">
                          <span className="text-amber-300">{sk.name}</span>
                          <span className="text-slate-400">
                            {sk.slot === 'normal'
                              ? '普攻'
                              : sk.slot === 'passive'
                                ? '被動'
                                : sk.slot === 'active'
                                  ? '主動奧義'
                                  : `Lv.${sk.unlockLevel} 解鎖`}
                          </span>
                        </div>
                        <p className="text-xs text-slate-300 mt-1.5 leading-relaxed">{sk.description}</p>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            </div>

            <div className="flex justify-center pt-2">
              <button
                type="button"
                onClick={() => setStep(3)}
                className="flex items-center gap-2 px-8 py-3.5 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 font-black text-base shadow-[0_4px_0_#92400e] cursor-pointer"
              >
                確認領隊並建立存檔
                <ArrowRight className="w-5 h-5" />
              </button>
            </div>
          </section>
        )}

        {/* STEP 3: Create Save */}
        {step === 3 && (
          <section className="max-w-xl mx-auto bg-slate-800/90 border border-slate-700 rounded-2xl p-6 sm:p-8 space-y-6">
            <div className="flex items-center gap-4">
              <HeroAvatar heroId={selectedLeader.id} size={76} className="shrink-0" />
              <div>
                <div className="text-xs font-bold text-amber-400">
                  第一戰役啟程 · {CONTINENTS.shihe.name}（斯和市）
                </div>
                <h1 className="text-2xl font-black text-white">建立正義軍團遠征檔案</h1>
                <p className="text-xs text-slate-300 mt-1">
                  領隊：{selectedLeader.name}（{selectedLeader.classLabel}）
                </p>
              </div>
            </div>

            <div className="space-y-4">
              <div>
                <label htmlFor="commander-name" className="block text-sm font-bold text-slate-200 mb-1.5">
                  軍團指揮官名稱
                </label>
                <input
                  id="commander-name"
                  type="text"
                  maxLength={16}
                  value={commanderName}
                  onChange={(e) => setCommanderName(e.target.value)}
                  placeholder="請輸入指揮官名稱"
                  className="w-full px-4 py-3 rounded-xl bg-slate-950 border border-slate-600 text-white focus:outline-none focus:border-amber-400"
                />
              </div>

              <div>
                <div className="block text-sm font-bold text-slate-200 mb-1.5">選擇存檔欄位</div>
                <div className="grid grid-cols-3 gap-3">
                  {['slot-1', 'slot-2', 'slot-3'].map((s, idx) => (
                    <button
                      key={s}
                      type="button"
                      onClick={() => setSlotId(s)}
                      className={`py-3 px-4 rounded-xl border-2 text-sm font-bold cursor-pointer ${
                        slotId === s
                          ? 'bg-amber-500/20 border-amber-400 text-amber-300'
                          : 'bg-slate-900 border-slate-700 text-slate-300 hover:border-slate-500'
                      }`}
                    >
                      存檔槽 {idx + 1}
                    </button>
                  ))}
                </div>
              </div>

              <div className="rounded-xl bg-slate-900/80 border border-slate-700 p-4 text-xs text-slate-300 space-y-1.5">
                <div className="font-bold text-slate-100 flex items-center gap-1.5">
                  <Shield className="w-4 h-4 text-emerald-400" />
                  初始正義軍團補給與戰役進度
                </div>
                <p>金幣：260 · 經驗藥水：180 · 技能結晶：6 · 初始解鎖斯和市反攻戰區</p>
              </div>
            </div>

            <button
              type="button"
              data-start="true"
              onClick={() =>
                onComplete({
                  continent: 'shihe',
                  leaderId: selectedLeader.id,
                  commanderName: commanderName.trim() || '正義軍團遠征隊',
                  slotId,
                })
              }
              className="w-full flex items-center justify-center gap-2 py-4 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 font-black text-lg shadow-[0_5px_0_#92400e] cursor-pointer"
            >
              <Save className="w-5 h-5" />
              建立檔案並反攻斯和市
            </button>
          </section>
        )}
        </div>
      </main>
    </div>
  );
};

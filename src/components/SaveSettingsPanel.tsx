import React, { useState } from 'react';
import { BattleSpeed, SaveData, SaveSlotSummary } from '../types/game';
import { exportSaveJson, importSaveJson } from '../storage/saveManager';
import { CONTINENTS, REGIONS, STAGES } from '../data/world';
import { HERO_MAP } from '../data/heroes';
import { getUnlockedSpeeds } from '../game/formulas';
import { Save, Download, Upload, Trash2, Volume2, FastForward, Check, Bug, Unlock } from 'lucide-react';

interface SaveSettingsPanelProps {
  save: SaveData;
  slots: SaveSlotSummary[];
  onManualSave: (targetSlotId: string) => Promise<void>;
  onLoadSlot: (slotId: string) => Promise<void>;
  onDeleteSlot: (slotId: string) => Promise<void>;
  onImportSave: (imported: SaveData) => Promise<void>;
  onUpdateSettings: (patch: Partial<SaveData['settings']>) => void;
  onDebugUnlockAllStages?: () => void;
  onReturnToTitle: () => void;
}

export const SaveSettingsPanel: React.FC<SaveSettingsPanelProps> = ({
  save,
  slots,
  onManualSave,
  onLoadSlot,
  onDeleteSlot,
  onImportSave,
  onUpdateSettings,
  onDebugUnlockAllStages,
  onReturnToTitle,
}) => {
  const [importText, setImportText] = useState('');
  const [feedback, setFeedback] = useState<string | null>(null);

  const showMessage = (msg: string) => {
    setFeedback(msg);
    setTimeout(() => setFeedback(null), 3200);
  };

  const handleDownloadJson = () => {
    const json = exportSaveJson(save);
    const blob = new Blob([json], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `shihe-chronicles-${save.slotId}.json`;
    a.click();
    URL.revokeObjectURL(url);
    showMessage('已匯出 JSON 存檔檔案');
  };

  const handleImportSubmit = async () => {
    const parsed = importSaveJson(importText, save.slotId);
    if (!parsed) {
      showMessage('JSON 格式不正確，請確認存檔內容');
      return;
    }
    await onImportSave(parsed);
    setImportText('');
    showMessage('已成功匯入並載入存檔！');
  };

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        setImportText(reader.result);
      }
    };
    reader.readAsText(file);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-2xl font-black text-white">系統設定與存檔管理</h2>
          <p className="text-xs text-slate-300 mt-0.5">支援自動存檔、三欄位手動存取與 JSON 備份匯出／匯入</p>
        </div>
        {feedback && (
          <div className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-emerald-500/20 border border-emerald-400 text-emerald-300 text-xs font-bold">
            <Check className="w-4 h-4" />
            {feedback}
          </div>
        )}
      </div>

      {/* Audio & Gameplay Settings */}
      <div className="rounded-2xl bg-slate-800/90 border border-slate-700 p-5 space-y-4">
        <h3 className="font-bold text-base text-white flex items-center gap-2">
          <Volume2 className="w-4 h-4 text-amber-400" />
          遊戲與音效設定
        </h3>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <button
            type="button"
            onClick={() => onUpdateSettings({ bgmEnabled: !save.settings.bgmEnabled })}
            className={`p-3 rounded-xl border text-sm font-bold cursor-pointer ${
              save.settings.bgmEnabled
                ? 'bg-emerald-950/60 border-emerald-400 text-emerald-200'
                : 'bg-slate-900 border-slate-700 text-slate-400'
            }`}
          >
            背景音樂：{save.settings.bgmEnabled ? '開啟' : '關閉'}
          </button>
          <button
            type="button"
            onClick={() => onUpdateSettings({ sfxEnabled: !save.settings.sfxEnabled })}
            className={`p-3 rounded-xl border text-sm font-bold cursor-pointer ${
              save.settings.sfxEnabled
                ? 'bg-emerald-950/60 border-emerald-400 text-emerald-200'
                : 'bg-slate-900 border-slate-700 text-slate-400'
            }`}
          >
            戰鬥音效：{save.settings.sfxEnabled ? '開啟' : '關閉'}
          </button>
          <button
            type="button"
            onClick={() => {
              const unlocked = getUnlockedSpeeds(save);
              const idx = unlocked.indexOf(save.settings.defaultSpeed);
              const nextSpeed: BattleSpeed = unlocked[(idx + 1) % unlocked.length] ?? 1;
              onUpdateSettings({ defaultSpeed: nextSpeed });
            }}
            className="p-3 rounded-xl border bg-slate-900 border-slate-700 hover:border-amber-400 text-amber-300 text-sm font-bold cursor-pointer flex items-center justify-center gap-2"
          >
            <FastForward className="w-4 h-4" />
            預設戰鬥速度：{save.settings.defaultSpeed}x
          </button>
        </div>
      </div>

      {/* Debug Mode Card */}
      <div
        className={`rounded-2xl border-2 p-5 space-y-3 ${
          save.settings.debugMode
            ? 'bg-amber-950/35 border-amber-400'
            : 'bg-slate-800/90 border-slate-700'
        }`}
      >
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h3 className="font-bold text-base text-white flex items-center gap-2">
              <Bug className="w-4 h-4 text-amber-400" />
              Debug 測試模式
            </h3>
            <p className="text-xs text-slate-300 mt-0.5">
              開啟後所有可升級英雄自動解鎖且維持最高等級（Lv.50 / 滿星含阿莊 6★ / 技能 Lv.10；台大火箭維持固定屬性）、金邊框特效並享有無限金錢（∞）。
            </p>
          </div>
          <button
            type="button"
            onClick={() => {
              const next = !save.settings.debugMode;
              onUpdateSettings({ debugMode: next });
              showMessage(next ? '已開啟 Debug 模式（全英雄 Lv.50・無限金錢）' : '已關閉 Debug 模式');
            }}
            className={`px-4 py-2 rounded-xl border text-xs sm:text-sm font-black cursor-pointer transition-colors ${
              save.settings.debugMode
                ? 'bg-amber-500 text-slate-950 border-amber-300'
                : 'bg-slate-900 text-slate-200 border-slate-600 hover:border-amber-400'
            }`}
          >
            Debug 模式：{save.settings.debugMode ? '開啟中' : '關閉中'}
          </button>
        </div>

        {save.settings.debugMode && onDebugUnlockAllStages && (
          <div className="pt-2 border-t border-amber-500/30 flex flex-wrap items-center justify-between gap-3">
            <span className="text-xs text-amber-200">
              需要快速測試第一至第三章「北伐之戰」（水月、櫻丘、坦別、八鹿）、惡魔密室與真・無限挑戰嗎？可一鍵開放全 {STAGES.length} 關卡、10 人編制、全英雄金邊框並補齊測試藥水：
            </span>
            <button
              type="button"
              onClick={() => {
                onDebugUnlockAllStages();
                showMessage(`已解鎖全三章與特殊關卡共 ${STAGES.length} 關、10 人編制及金邊框！`);
              }}
              className="px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-black cursor-pointer flex items-center gap-1.5"
            >
              <Unlock className="w-3.5 h-3.5" />
              一鍵解鎖全 {STAGES.length} 關卡（含第三章北伐之戰）
            </button>
          </div>
        )}
      </div>

      {/* 3 Save Slots */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        {['slot-1', 'slot-2', 'slot-3'].map((slotId, idx) => {
          const summary = slots.find((s) => s.slotId === slotId);
          const isCurrent = save.slotId === slotId;
          return (
            <div
              key={slotId}
              className={`rounded-2xl p-4 border-2 flex flex-col justify-between gap-4 ${
                isCurrent ? 'bg-slate-800 border-amber-400' : 'bg-slate-800/70 border-slate-700'
              }`}
            >
              <div>
                <div className="flex items-center justify-between text-xs">
                  <span className="font-bold text-amber-300">存檔欄位 {idx + 1}</span>
                  {isCurrent && <span className="text-emerald-400 font-bold">目前使用中</span>}
                </div>
                {summary ? (
                  <div className="mt-2 space-y-1">
                    <div className="font-black text-base text-white">{summary.commanderName}</div>
                    <div className="text-xs text-slate-300">
                      {CONTINENTS[summary.continent].name} · 領隊 {HERO_MAP[summary.leaderId]?.name}
                    </div>
                    <div className="text-xs text-slate-400 font-mono-num">
                      Lv.{summary.playerLevel} · 已解放 {summary.liberatedCount}/{REGIONS.length} 區 · {summary.clearedCount}/{STAGES.length} 關
                    </div>
                    <div className="text-[11px] text-slate-500">
                      {new Date(summary.updatedAt).toLocaleString('zh-TW')}
                    </div>
                  </div>
                ) : (
                  <div className="mt-4 text-xs text-slate-500">尚無存檔資料</div>
                )}
              </div>

              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={async () => {
                    await onManualSave(slotId);
                    showMessage(`已儲存至欄位 ${idx + 1}`);
                  }}
                  className="flex-1 py-2 px-3 rounded-lg bg-amber-500 hover:bg-amber-400 text-slate-950 text-xs font-black cursor-pointer flex items-center justify-center gap-1"
                >
                  <Save className="w-3.5 h-3.5" />
                  儲存
                </button>
                {summary && (
                  <>
                    <button
                      type="button"
                      onClick={async () => {
                        await onLoadSlot(slotId);
                        showMessage(`已讀取欄位 ${idx + 1}`);
                      }}
                      className="flex-1 py-2 px-3 rounded-lg bg-sky-600 hover:bg-sky-500 text-white text-xs font-bold cursor-pointer"
                    >
                      讀取
                    </button>
                    <button
                      type="button"
                      aria-label={`刪除存檔欄位 ${idx + 1}`}
                      onClick={async () => {
                        await onDeleteSlot(slotId);
                        showMessage(`已刪除欄位 ${idx + 1}`);
                      }}
                      className="p-2 rounded-lg bg-rose-900/60 hover:bg-rose-800 text-rose-200 cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </>
                )}
              </div>
            </div>
          );
        })}
      </div>

      {/* JSON Export / Import */}
      <div className="rounded-2xl bg-slate-800/90 border border-slate-700 p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h3 className="font-bold text-base text-white">JSON 存檔匯出與匯入</h3>
          <button
            type="button"
            onClick={handleDownloadJson}
            className="px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-black cursor-pointer flex items-center gap-1.5"
          >
            <Download className="w-4 h-4" />
            匯出目前存檔 (.json)
          </button>
        </div>

        <div className="space-y-2">
          <div className="flex items-center justify-between text-xs text-slate-300">
            <label htmlFor="json-import-box">貼上存檔 JSON 或選擇檔案匯入覆蓋目前欄位：</label>
            <input
              type="file"
              accept=".json,application/json"
              onChange={handleFileUpload}
              className="text-xs text-slate-300"
            />
          </div>
          <textarea
            id="json-import-box"
            rows={4}
            value={importText}
            onChange={(e) => setImportText(e.target.value)}
            placeholder='{"version":1,"slotId":"slot-1",...}'
            className="w-full rounded-xl bg-slate-950 border border-slate-700 p-3 text-xs font-mono text-slate-200 focus:outline-none focus:border-amber-400"
          />
          <div className="flex items-center justify-between">
            <button
              type="button"
              onClick={onReturnToTitle}
              className="px-4 py-2 rounded-xl bg-slate-700 hover:bg-slate-600 text-slate-200 text-xs font-bold cursor-pointer"
            >
              返回標題畫面
            </button>
            <button
              type="button"
              disabled={!importText.trim()}
              onClick={handleImportSubmit}
              className="px-4 py-2 rounded-xl bg-sky-600 hover:bg-sky-500 disabled:bg-slate-900 disabled:text-slate-500 text-white text-xs font-black cursor-pointer flex items-center gap-1.5"
            >
              <Upload className="w-4 h-4" />
              匯入並載入存檔
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

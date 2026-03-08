// src/app/wallet/page.tsx
'use client';

import { useState } from 'react';
import { useCardTracker } from '../../hooks/useCardTracker';
import { Card, RewardRule } from '../../types';
import { fetchCardPage } from '../actions/importCard';

export default function WalletPage() {
  const { allCards, userCardStates, toggleCardHeld, isLoaded, addCard, deleteCard, updateCard } = useCardTracker();

  const [importUrl, setImportUrl] = useState('');
  const [isImporting, setIsImporting] = useState(false);
  const [previewCard, setPreviewCard] = useState<Card | null>(null);
  const [isEditMode, setIsEditMode] = useState(false);
  const [billingDay, setBillingDay] = useState(1);

  // --- 匯入與編輯邏輯 ---
  const handleImport = async () => {
    if (!importUrl) return;
    setIsImporting(true);
    const result = await fetchCardPage(importUrl);
    
    if (result.error) {
      alert(`匯入失敗: ${result.error}`);
      setIsImporting(false);
      return;
    }

    const content = result.html || '';
    const rules: RewardRule[] = [];
    
    if (importUrl.includes('firstbank')) {
      rules.push({ id: `r-${Date.now()}-1`, description: '一般消費 0.5%', reward_percentage: 0.005, max_reward_cap: 999999, reward_type: 'cashback', channel: [] });
      rules.push({ id: `r-${Date.now()}-2`, description: '網購/海外加碼 1.5%', reward_percentage: 0.015, max_reward_cap: 500, reward_type: 'cashback', channel: ['online'], is_stackable: true });
      rules.push({ id: `r-${Date.now()}-3`, description: '行動支付加碼 1%', reward_percentage: 0.01, max_reward_cap: 100, reward_type: 'cashback', channel: ['mobile_pay'], is_stackable: true });
      if (content.includes('台灣Pay') || content.includes('Taiwan Pay')) {
         rules.push({ id: `r-${Date.now()}-4`, description: '台灣 Pay 再加碼 1.5%', reward_percentage: 0.015, max_reward_cap: 100, reward_type: 'cashback', channel: ['tw_pay'], is_stackable: true });
      }
    } else {
      const baseMatch = content.match(/(\d+\.?\d*)\s*%/);
      if (baseMatch) {
        rules.push({ 
          id: `r-${Date.now()}-gen`, 
          description: `偵測到的基礎回饋 (${baseMatch[0]})`, 
          reward_percentage: parseFloat(baseMatch[1]) / 100, 
          max_reward_cap: 999999, 
          reward_type: 'cashback', 
          channel: [] 
        });
      }
    }

    setPreviewCard({
      id: `card-${Date.now()}`,
      bank: result.title?.includes('銀行') ? result.title.split(' ')[0] : '自動解析銀行',
      name: result.title || '新卡片',
      activity_link: importUrl,
      reward_rules: rules.length > 0 ? rules : [
        { id: 'fallback', description: '請手動添加規則', reward_percentage: 0, max_reward_cap: 0, reward_type: 'cashback', channel: [] }
      ]
    });
    setBillingDay(1);
    setIsEditMode(false);
    setIsImporting(false);
  };

  const openEditorForExisting = (card: Card) => {
    setPreviewCard({ ...card });
    const state = userCardStates.find(s => s.card_id === card.id);
    setBillingDay(state?.billing_day || 1);
    setIsEditMode(true);
  };

  const confirmSave = () => {
    if (previewCard) {
      if (billingDay < 1 || billingDay > 31) {
        alert('請輸入有效的結算日 (1-31)');
        return;
      }

      const manualUsages: Record<string, number> = {};
      previewCard.reward_rules.forEach((r: any) => {
        if (r._manual_usage !== undefined) {
          manualUsages[r.id] = r._manual_usage;
        }
      });

      if (isEditMode) {
        updateCard(previewCard, { manualUsages, billingDay });
      } else {
        addCard(previewCard, billingDay);
      }
      setPreviewCard(null);
      setImportUrl('');
    }
  };

  const updatePreviewRule = (ruleId: string, updates: Partial<RewardRule>) => {
    if (!previewCard) return;
    setPreviewCard({
      ...previewCard,
      reward_rules: previewCard.reward_rules.map(r => r.id === ruleId ? { ...r, ...updates } : r)
    });
  };

  const addRuleToPreview = () => {
    if (!previewCard) return;
    const newRule: RewardRule = {
      id: `manual-${Date.now()}`,
      description: '新規則',
      reward_percentage: 0,
      max_reward_cap: 99999,
      reward_type: 'cashback',
      channel: [],
      is_stackable: true
    };
    setPreviewCard({
      ...previewCard,
      reward_rules: [...previewCard.reward_rules, newRule]
    });
  };

  const removeRuleFromPreview = (ruleId: string) => {
    if (!previewCard) return;
    setPreviewCard({
      ...previewCard,
      reward_rules: previewCard.reward_rules.filter(r => r.id !== ruleId)
    });
  };

  if (!isLoaded) {
    return (
      <div className="flex items-center justify-center min-h-[60vh]">
        <div className="w-12 h-12 border-4 border-indigo-100 border-t-indigo-600 rounded-full animate-spin"></div>
      </div>
    );
  }

  return (
    <div className="max-w-5xl mx-auto px-6 animate-slide-up">
      <header className="mb-12 flex flex-col md:flex-row justify-between items-end gap-6">
        <div>
          <h1 className="text-4xl font-extrabold text-slate-900 tracking-tight mb-3">我的卡夾</h1>
          <p className="text-slate-500 font-medium text-lg">管理您的數位信用卡與回饋規則。</p>
        </div>
        
        <div className="glass-card p-4 flex items-center space-x-3 w-full md:w-auto min-w-[400px]">
          <input 
            type="text" 
            placeholder="貼上官網網址..."
            value={importUrl}
            onChange={(e) => setImportUrl(e.target.value)}
            className="input-field py-2 text-sm flex-1"
          />
          <button 
            onClick={handleImport}
            disabled={isImporting || !importUrl}
            className="btn-primary py-2 px-4 text-sm whitespace-nowrap"
          >
            {isImporting ? '分析中...' : '智慧匯入'}
          </button>
        </div>
      </header>

      {/* Unified Editor Modal */}
      {previewCard && (
        <div className="fixed inset-0 z-[100] bg-slate-900/60 backdrop-blur-md flex items-center justify-center p-4">
          <div className="glass-card max-w-2xl w-full p-8 bg-white overflow-y-auto max-h-[90vh] shadow-2xl animate-slide-up">
            <div className="flex justify-between items-start mb-6">
              <div>
                <h2 className="text-3xl font-black text-slate-800">{isEditMode ? '修改卡片權益' : '校對並修正規則'}</h2>
                <p className="text-slate-500 text-sm mt-1">結算日一到，系統會自動歸零累計回饋。</p>
              </div>
              <button onClick={() => setPreviewCard(null)} className="text-slate-400 hover:text-slate-600">
                <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M6 18L18 6M6 6l12 12" /></svg>
              </button>
            </div>
            
            <div className="space-y-6 mb-8">
              <div className="grid grid-cols-3 gap-4 p-4 bg-slate-50 rounded-xl border border-slate-100">
                <div>
                  <label className="block text-[10px] font-black text-slate-400 uppercase tracking-widest mb-1">銀行名稱</label>
                  <input 
                    className="w-full bg-transparent font-bold text-slate-800 border-b border-slate-200 focus:border-indigo-500 focus:outline-none py-1"
                    value={previewCard.bank || ''}
                    onChange={(e) => setPreviewCard({...previewCard, bank: e.target.value})}
                  />
                </div>
                <div>
                  <label className="block text-[10px] font-black text-slate-400 uppercase tracking-widest mb-1">卡片名稱</label>
                  <input 
                    className="w-full bg-transparent font-bold text-slate-800 border-b border-slate-200 focus:border-indigo-500 focus:outline-none py-1"
                    value={previewCard.name || ''}
                    onChange={(e) => setPreviewCard({...previewCard, name: e.target.value})}
                  />
                </div>
                <div>
                  <label className="block text-[10px] font-black text-indigo-500 uppercase tracking-widest mb-1">帳單結算日 (必填)</label>
                  <input 
                    type="number"
                    min="1"
                    max="31"
                    className="w-full bg-transparent font-black text-indigo-600 border-b border-indigo-200 focus:border-indigo-500 focus:outline-none py-1"
                    value={billingDay}
                    onChange={(e) => setBillingDay(parseInt(e.target.value) || 1)}
                  />
                </div>
              </div>
              
              <div className="space-y-4">
                <div className="flex justify-between items-center">
                  <h3 className="text-xs font-black text-slate-400 uppercase tracking-widest">回饋組合設定</h3>
                  <button onClick={addRuleToPreview} className="text-xs font-bold text-indigo-600 hover:underline">+ 新增規則</button>
                </div>

                {previewCard.reward_rules.map(rule => (
                  <div key={rule.id} className="p-5 bg-white border border-slate-200 rounded-2xl shadow-sm space-y-4 relative group">
                    <button 
                      onClick={() => removeRuleFromPreview(rule.id)}
                      className="absolute top-4 right-4 text-slate-300 hover:text-rose-500 opacity-0 group-hover:opacity-100 transition-opacity"
                    >
                      <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" /></svg>
                    </button>

                    <div className="grid grid-cols-12 gap-4">
                      <div className="col-span-7">
                        <label className="block text-[10px] font-bold text-slate-400 mb-1">規則描述</label>
                        <input 
                          className="w-full text-sm font-bold text-slate-700 focus:outline-none border-b border-transparent focus:border-indigo-300 pb-1"
                          value={rule.description || ''}
                          onChange={(e) => updatePreviewRule(rule.id, { description: e.target.value })}
                        />
                      </div>
                      <div className="col-span-3">
                        <label className="block text-[10px] font-bold text-slate-400 mb-1">回饋率 (%)</label>
                        <input 
                          type="number"
                          step="0.1"
                          className="w-full text-sm font-black text-indigo-600 focus:outline-none border-b border-transparent focus:border-indigo-300 pb-1"
                          value={(rule.reward_percentage * 100) || 0}
                          onChange={(e) => updatePreviewRule(rule.id, { reward_percentage: (parseFloat(e.target.value) || 0) / 100 })}
                        />
                      </div>
                      <div className="col-span-2 flex flex-col items-center">
                        <label className="block text-[10px] font-bold text-slate-400 mb-1">加碼?</label>
                        <input 
                          type="checkbox"
                          className="w-4 h-4 mt-1 accent-indigo-600 cursor-pointer"
                          checked={rule.is_stackable}
                          onChange={(e) => updatePreviewRule(rule.id, { is_stackable: e.target.checked })}
                        />
                      </div>
                    </div>

                    <div className="grid grid-cols-2 gap-4 pt-2">
                      <div>
                        <label className="block text-[10px] font-bold text-slate-400 mb-1">適用通路</label>
                        <select 
                          className="w-full text-[11px] font-bold text-slate-500 bg-slate-50 rounded px-2 py-1 focus:outline-none"
                          value={rule.channel[0] || ''}
                          onChange={(e) => updatePreviewRule(rule.id, { channel: e.target.value ? [e.target.value] : [] })}
                        >
                          <option value="">一般消費 (不限)</option>
                          <option value="online">網購平台</option>
                          <option value="line_pay">LINE Pay / 街口支付</option>
                          <option value="tw_pay">台灣 Pay</option>
                          <option value="supermarket">超市/量販店</option>
                          <option value="department_store">百貨公司</option>
                        </select>
                      </div>
                      <div className="grid grid-cols-2 gap-2">
                        <div>
                          <label className="block text-[10px] font-bold text-slate-400 mb-1">回饋上限</label>
                          <input 
                            type="number"
                            className="w-full text-[11px] font-bold text-slate-500 bg-slate-50 rounded px-2 py-1 focus:outline-none"
                            value={rule.max_reward_cap}
                            onChange={(e) => updatePreviewRule(rule.id, { max_reward_cap: parseInt(e.target.value) })}
                          />
                        </div>
                        <div>
                          <label className="block text-[10px] font-bold text-indigo-400 mb-1">本月已領取</label>
                          <input 
                            type="number"
                            className="w-full text-[11px] font-bold text-indigo-600 bg-indigo-50 rounded px-2 py-1 focus:outline-none"
                            placeholder="0"
                            value={
                              userCardStates.find(s => s.card_id === previewCard.id)?.rule_usage.find(u => u.rule_id === rule.id)?.accumulated_reward || 0
                            }
                            onChange={(e) => {
                              const val = parseFloat(e.target.value) || 0;
                              (rule as any)._manual_usage = val; 
                              updatePreviewRule(rule.id, { description: rule.description });
                            }}
                          />
                        </div>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            <div className="flex space-x-4">
              <button onClick={() => setPreviewCard(null)} className="btn-secondary flex-1 py-4">放棄</button>
              <button onClick={confirmSave} className="btn-primary flex-1 py-4 text-lg">保存並同步</button>
            </div>
          </div>
        </div>
      )}

      {/* Card List Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
        {allCards.map((card: Card, index) => {
          const cardState = userCardStates.find(state => state.card_id === card.id);
          const isHeld = cardState?.is_held || false;
          
          const gradients = [
            'from-slate-800 to-slate-900',
            'from-indigo-600 to-indigo-800',
            'from-emerald-600 to-emerald-800',
            'from-rose-600 to-rose-800'
          ];
          const gradient = gradients[index % gradients.length];

          return (
            <div key={card.id} className="group animate-slide-up">
              {/* Virtual Card Visual */}
              <div className={`relative aspect-[1.6/1] rounded-2xl p-6 text-white shadow-2xl transition-all duration-500 overflow-hidden mb-6 ${isHeld ? `bg-gradient-to-br ${gradient} scale-[1.02]` : 'bg-slate-200 grayscale opacity-60'}`}>
                {/* Actions Overlay */}
                <div className="absolute top-4 right-4 flex space-x-2 z-20 opacity-0 group-hover:opacity-100 transition-opacity">
                  <button 
                    onClick={(e) => { e.stopPropagation(); openEditorForExisting(card); }}
                    className="p-2 bg-white/20 backdrop-blur-md rounded-lg hover:bg-white/40 transition"
                    title="編輯規則"
                  >
                    <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z" /></svg>
                  </button>
                  <button 
                    onClick={(e) => { e.stopPropagation(); if(confirm('確定要刪除這張卡片嗎？')) deleteCard(card.id); }}
                    className="p-2 bg-rose-500/80 backdrop-blur-md rounded-lg hover:bg-rose-600 transition"
                    title="刪除卡片"
                  >
                    <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" /></svg>
                  </button>
                </div>

                <div className="absolute inset-0 opacity-10 pointer-events-none bg-[url('https://www.transparenttextures.com/patterns/carbon-fibre.png')]"></div>
                
                <div className="relative h-full flex flex-col justify-between">
                  <div className="flex justify-between items-start">
                    <div>
                      <p className="text-xs font-bold uppercase tracking-widest opacity-70 mb-1">{card.bank}</p>
                      <h3 className="text-xl font-bold tracking-tight leading-tight">{card.name}</h3>
                    </div>
                  </div>
                  
                  <div className="flex justify-between items-end">
                    <div className="space-y-1">
                      <p className="text-[10px] font-mono opacity-60 tracking-widest">**** **** **** 8888</p>
                      <p className="text-[10px] font-bold opacity-80">每月 {cardState?.billing_day || 1} 號結算歸零</p>
                    </div>
                    {isHeld && (
                      <div className="bg-white/20 px-3 py-1 rounded-full backdrop-blur-md text-[10px] font-bold tracking-wider uppercase">
                        已啟用
                      </div>
                    )}
                  </div>
                </div>
              </div>

              {/* Card Details & Controls */}
              <div className="px-2">
                <div className="mb-6">
                  <h4 className="text-sm font-bold text-slate-400 uppercase tracking-widest mb-4">回饋規則與進度</h4>
                  <div className="space-y-4">
                    {card.reward_rules.map(rule => {
                      const usage = cardState?.rule_usage.find(u => u.rule_id === rule.id);
                      const accumulated = usage?.accumulated_reward || 0;
                      const progress = rule.max_reward_cap > 0 && rule.max_reward_cap < 99999 
                        ? Math.min((accumulated / rule.max_reward_cap) * 100, 100) 
                        : 0;

                      return (
                        <div key={rule.id} className="bg-slate-50 rounded-lg p-3 border border-slate-100">
                          <div className="flex justify-between items-start mb-1">
                            <span className="text-sm font-bold text-slate-800 leading-tight">{rule.description}</span>
                            <span className="text-indigo-600 font-black text-sm ml-2">{(rule.reward_percentage * 100).toFixed(1)}%</span>
                          </div>
                          
                          {rule.max_reward_cap < 99999 && (
                            <div className="mt-3 mb-2">
                              <div className="flex justify-between text-[10px] font-bold text-slate-400 mb-1 uppercase">
                                <span>已領取: {accumulated.toFixed(0)} 元</span>
                                <span>上限: {rule.max_reward_cap} 元</span>
                              </div>
                              <div className="w-full h-1.5 bg-slate-200 rounded-full overflow-hidden">
                                <div 
                                  className={`h-full transition-all duration-500 ${progress >= 100 ? 'bg-rose-500' : 'bg-indigo-500'}`}
                                  style={{ width: `${progress}%` }}
                                ></div>
                              </div>
                            </div>
                          )}

                          <div className="flex flex-wrap gap-2 mt-2">
                            <span className="text-[10px] bg-white border border-slate-200 px-2 py-0.5 rounded text-slate-500 font-bold uppercase">
                              通路: {rule.channel.length === 0 ? '一般消費' : rule.channel.join(', ')}
                            </span>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>

                <button
                  onClick={() => toggleCardHeld(card.id)}
                  className={`w-full py-3 px-6 rounded-xl font-bold transition-all duration-300 border-2 ${
                    isHeld
                      ? 'bg-transparent border-rose-100 text-rose-500 hover:bg-rose-50 hover:border-rose-200'
                      : 'bg-slate-900 border-slate-900 text-white hover:bg-indigo-600 hover:border-indigo-600 shadow-xl shadow-slate-200'
                  }`}
                >
                  {isHeld ? '從卡夾停用' : '啟用此卡片'}
                </button>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}

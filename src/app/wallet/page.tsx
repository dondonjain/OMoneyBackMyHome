// src/app/wallet/page.tsx
'use client';

import { useState } from 'react';
import { useCardTracker } from '../../hooks/useCardTracker';
import { Card, Benefit } from '../../types';
import { fetchCardPage } from '../actions/importCard';

export default function WalletPage() {
  const { allCards, userCardStates, toggleCardHeld, isLoaded, addCard, deleteCard, updateCard, clearAllData } = useCardTracker();

  const [importUrl, setImportUrl] = useState('');
  const [isImporting, setIsImporting] = useState(false);
  const [previewCard, setPreviewCard] = useState<Card | null>(null);
  const [isEditMode, setIsEditMode] = useState(false);
  const [billingDay, setBillingDay] = useState(1);

  // --- 智慧解析引擎核心 ---
  const parseBenefitsFromHtml = (html: string, url: string): Benefit[] => {
    const benefits: Benefit[] = [];
    const lowerHtml = html.toLowerCase();
    
    // 1. 基礎權益偵測 (尋找「一般消費」、「國內消費」)
    const baseMatch = html.match(/(?:一般消費|國內消費|基礎回饋)[^<]*?(\d+(?:\.\d+)?)%/);
    if (baseMatch) {
      benefits.push({
        id: `b-auto-base-${Date.now()}`,
        type: 'BASE',
        description: '自動偵測：基礎回饋',
        rate: parseFloat(baseMatch[1]) / 100,
        max_cap: 999999,
        condition: 'all',
        reward_type: 'cashback'
      });
    } else {
      // 沒偵測到就給個預設 1%
      benefits.push({
        id: `b-default-base-${Date.now()}`,
        type: 'BASE',
        description: '預設基礎回饋',
        rate: 0.01,
        max_cap: 999999,
        condition: 'all',
        reward_type: 'cashback'
      });
    }

    // 2. 關鍵通路掃描
    const channelKeywords = [
      { key: 'online', label: '網購', pattern: /(?:網購|網路購物|電商|數位消費)[^<]*?(\d+(?:\.\d+)?)%/ },
      { key: 'line_pay', label: 'LINE Pay', pattern: /(?:LINE Pay|LP)[^<]*?(\d+(?:\.\d+)?)%/ },
      { key: 'jko_pay', label: '街口', pattern: /(?:街口|街口支付)[^<]*?(\d+(?:\.\d+)?)%/ },
      { key: 'supermarket', label: '超市', pattern: /(?:超市|量販|全聯|家樂福)[^<]*?(\d+(?:\.\d+)?)%/ },
    ];

    channelKeywords.forEach(ch => {
      const match = html.match(ch.pattern);
      if (match) {
        const rate = parseFloat(match[1]) / 100;
        // 判斷是否「含原權益」：如果比例很大 (例如 > 2%) 且描述有加碼字眼，通常是含原權益
        const isIncludeBase = rate > 0.02 || html.slice(match.index! - 20, match.index! + 50).includes('含');
        
        benefits.push({
          id: `b-auto-${ch.key}-${Date.now()}`,
          type: 'ADDON',
          description: `自動偵測：${ch.label}回饋`,
          rate: rate,
          max_cap: 500, // 自動偵測預設 500
          condition: ch.key,
          includeBase: isIncludeBase,
          reward_type: 'cashback'
        });
      }
    });

    // 3. 上限解析 (嘗試尋找「上限 500」、「最高 300」)
    const capMatch = html.match(/(?:上限|最高回饋)[^<]*?(\d+(?:,\d+)?)\s*(?:元|點)/);
    if (capMatch && benefits.length > 1) {
      const capValue = parseInt(capMatch[1].replace(/,/g, ''));
      // 把上限套用到最後一個加碼權益上
      benefits[benefits.length - 1].max_cap = capValue;
    }

    return benefits;
  };

  const handleImport = async () => {
    if (!importUrl) return;
    setIsImporting(true);
    const result = await fetchCardPage(importUrl);
    
    if (result.error) {
      alert(`匯入失敗: ${result.error}`);
      setIsImporting(false);
      return;
    }

    const benefits = parseBenefitsFromHtml(result.html || '', importUrl);

    setPreviewCard({
      id: `card-${Date.now()}`,
      bank: result.title?.includes('銀行') ? result.title.split(' ')[0] : '自動解析銀行',
      name: result.title || '新卡片',
      activity_link: importUrl,
      benefits: benefits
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
      previewCard.benefits.forEach((b: any) => {
        if (b._manual_usage !== undefined) {
          manualUsages[b.id] = b._manual_usage;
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

  const updatePreviewBenefit = (benefitId: string, updates: Partial<Benefit>) => {
    if (!previewCard) return;
    setPreviewCard({
      ...previewCard,
      benefits: previewCard.benefits.map(b => b.id === benefitId ? { ...b, ...updates } : b)
    });
  };

  const addBenefitToPreview = () => {
    if (!previewCard) return;
    const newBenefit: Benefit = {
      id: `manual-${Date.now()}`,
      type: 'ADDON',
      description: '新加碼規則',
      rate: 0,
      max_cap: 99999,
      reward_type: 'cashback',
      condition: 'all'
    };
    setPreviewCard({
      ...previewCard,
      benefits: [...previewCard.benefits, newBenefit]
    });
  };

  const removeBenefitFromPreview = (benefitId: string) => {
    if (!previewCard) return;
    setPreviewCard({
      ...previewCard,
      benefits: previewCard.benefits.filter(b => b.id !== benefitId)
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
          <button 
            onClick={clearAllData}
            className="p-2 text-rose-500 hover:bg-rose-50 rounded-lg transition-colors border border-rose-100"
            title="清除所有本地資料"
          >
            <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" /></svg>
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
                  <h3 className="text-xs font-black text-slate-400 uppercase tracking-widest">回饋權益設定</h3>
                  <button onClick={addBenefitToPreview} className="text-xs font-bold text-indigo-600 hover:underline">+ 新增加碼</button>
                </div>

                {previewCard.benefits.map(benefit => (
                  <div key={benefit.id} className="p-5 bg-white border border-slate-200 rounded-2xl shadow-sm space-y-4 relative group">
                    <button 
                      onClick={() => removeBenefitFromPreview(benefit.id)}
                      className="absolute top-4 right-4 text-slate-300 hover:text-rose-500 opacity-0 group-hover:opacity-100 transition-opacity"
                    >
                      <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" /></svg>
                    </button>

                    <div className="grid grid-cols-12 gap-4">
                      <div className="col-span-3">
                        <label className="block text-[10px] font-bold text-slate-400 mb-1">類型</label>
                        <select 
                          className="w-full text-xs font-bold text-slate-700 focus:outline-none border-b border-slate-200 pb-1"
                          value={benefit.type}
                          onChange={(e) => updatePreviewBenefit(benefit.id, { type: e.target.value as any })}
                        >
                          <option value="BASE">基礎 (BASE)</option>
                          <option value="ADDON">加碼 (ADDON)</option>
                        </select>
                      </div>
                      <div className="col-span-6">
                        <label className="block text-[10px] font-bold text-slate-400 mb-1">描述</label>
                        <input 
                          className="w-full text-sm font-bold text-slate-700 focus:outline-none border-b border-transparent focus:border-indigo-300 pb-1"
                          value={benefit.description || ''}
                          onChange={(e) => updatePreviewBenefit(benefit.id, { description: e.target.value })}
                        />
                      </div>
                      <div className="col-span-3">
                        <label className="block text-[10px] font-bold text-slate-400 mb-1">比例 (%)</label>
                        <input 
                          type="number"
                          step="0.1"
                          className="w-full text-sm font-black text-indigo-600 focus:outline-none border-b border-transparent focus:border-indigo-300 pb-1"
                          value={(benefit.rate * 100) || 0}
                          onChange={(e) => updatePreviewBenefit(benefit.id, { rate: (parseFloat(e.target.value) || 0) / 100 })}
                        />
                      </div>
                    </div>

                    <div className="grid grid-cols-3 gap-4 pt-2">
                      <div>
                        <label className="block text-[10px] font-bold text-slate-400 mb-1">適用通路</label>
                        <select 
                          className="w-full text-[11px] font-bold text-slate-500 bg-slate-50 rounded px-2 py-1 focus:outline-none"
                          value={benefit.condition}
                          onChange={(e) => updatePreviewBenefit(benefit.id, { condition: e.target.value })}
                        >
                          <option value="all">所有消費</option>
                          <option value="online">網購平台</option>
                          <option value="line_pay">LINE Pay</option>
                          <option value="jko_pay">街口支付</option>
                          <option value="tw_pay">台灣 Pay</option>
                          <option value="supermarket">超市/量販店</option>
                          <option value="department_store">百貨公司</option>
                        </select>
                      </div>
                      <div>
                        <label className="block text-[10px] font-bold text-slate-400 mb-1">上限</label>
                        <input 
                          type="number"
                          className="w-full text-[11px] font-bold text-slate-500 bg-slate-50 rounded px-2 py-1 focus:outline-none"
                          value={benefit.max_cap}
                          onChange={(e) => updatePreviewBenefit(benefit.id, { max_cap: parseInt(e.target.value) })}
                        />
                      </div>
                      <div className="flex flex-col items-center">
                        <label className="block text-[10px] font-bold text-slate-400 mb-1 text-center leading-tight">含原權益?</label>
                        <input 
                          type="checkbox"
                          className="w-4 h-4 mt-1 accent-indigo-600 cursor-pointer"
                          checked={benefit.includeBase}
                          disabled={benefit.type === 'BASE'}
                          onChange={(e) => updatePreviewBenefit(benefit.id, { includeBase: e.target.checked })}
                        />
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
              <div className={`relative aspect-[1.6/1] rounded-2xl p-6 text-white shadow-2xl transition-all duration-500 overflow-hidden mb-6 ${isHeld ? `bg-gradient-to-br ${gradient} scale-[1.02]` : 'bg-slate-200 grayscale opacity-60'}`}>
                <div className="absolute top-4 right-4 flex space-x-2 z-20 opacity-0 group-hover:opacity-100 transition-opacity">
                  <button 
                    onClick={(e) => { e.stopPropagation(); openEditorForExisting(card); }}
                    className="p-2 bg-white/20 backdrop-blur-md rounded-lg hover:bg-white/40 transition"
                  >
                    <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z" /></svg>
                  </button>
                  <button 
                    onClick={(e) => { e.stopPropagation(); if(confirm('確定要刪除這張卡片嗎？')) deleteCard(card.id); }}
                    className="p-2 bg-rose-500/80 backdrop-blur-md rounded-lg hover:bg-rose-600 transition"
                  >
                    <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" /></svg>
                  </button>
                </div>

                <div className="absolute inset-0 opacity-10 pointer-events-none bg-[url('https://www.transparenttextures.com/patterns/carbon-fibre.png')]"></div>
                
                <div className="relative h-full flex flex-col justify-between">
                  <div>
                    <p className="text-xs font-bold uppercase tracking-widest opacity-70 mb-1">{card.bank}</p>
                    <h3 className="text-xl font-bold tracking-tight leading-tight">{card.name}</h3>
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

              <div className="px-2">
                <div className="mb-6">
                  <h4 className="text-sm font-bold text-slate-400 uppercase tracking-widest mb-4">權益組合</h4>
                  <div className="space-y-4">
                    {card.benefits.map(benefit => {
                      const usage = cardState?.rule_usage.find(u => u.benefit_id === benefit.id);
                      const accumulated = usage?.accumulated_reward || 0;
                      const progress = benefit.max_cap > 0 && benefit.max_cap < 999999 
                        ? Math.min((accumulated / benefit.max_cap) * 100, 100) 
                        : 0;

                      return (
                        <div key={benefit.id} className="bg-slate-50 rounded-lg p-3 border border-slate-100">
                          <div className="flex justify-between items-start mb-1">
                            <span className="text-sm font-bold text-slate-800 leading-tight">
                              <span className={`text-[10px] px-1 mr-1 rounded ${benefit.type === 'BASE' ? 'bg-slate-200' : 'bg-indigo-100 text-indigo-600'}`}>
                                {benefit.type}
                              </span>
                              {benefit.description}
                            </span>
                            <span className="text-indigo-600 font-black text-sm ml-2">{(benefit.rate * 100).toFixed(1)}%</span>
                          </div>
                          
                          {benefit.max_cap < 999999 && (
                            <div className="mt-3 mb-2">
                              <div className="flex justify-between text-[10px] font-bold text-slate-400 mb-1 uppercase">
                                <span>已領取: {accumulated.toFixed(0)} 元</span>
                                <span>上限: {benefit.max_cap}</span>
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
                              通路: {benefit.condition === 'all' ? '一般消費' : benefit.condition}
                            </span>
                            {benefit.includeBase && (
                              <span className="text-[10px] bg-amber-50 border border-amber-100 px-2 py-0.5 rounded text-amber-600 font-bold uppercase">
                                含原權益
                              </span>
                            )}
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

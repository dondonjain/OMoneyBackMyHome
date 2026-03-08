// src/app/page.tsx
'use client';

import { useState } from 'react';
import { useCardTracker } from '../hooks/useCardTracker';
import { getBestRecommendations } from '../utils/calculator';
import { Recommendation, Transaction } from '../types';
import CardList from '../components/CardList';
import Link from 'next/link';

export default function HomePage() {
  const { allCards, userCardStates, isLoaded, recordExpense } = useCardTracker();
  const [amount, setAmount] = useState<number>(0);
  const [channel, setChannel] = useState<string>('');
  const [results, setResults] = useState<Recommendation[] | null>(null);
  const [isRecorded, setIsRecorded] = useState(false);

  const handleCalculate = () => {
    if (amount <= 0) return;
    const transaction: Transaction = {
      amount,
      channel,
      date: new Date().toISOString(),
    };
    const recommendations = getBestRecommendations(transaction, allCards, userCardStates);
    setResults(recommendations);
    setIsRecorded(false);
  };

  const handleRecord = (rec: Recommendation) => {
    recordExpense({
      amount,
      channel,
      card_id: rec.card.id,
      card_name: rec.card.name,
      bank_name: rec.card.bank,
      reward_earned: rec.reward,
      note: `試算推薦：${rec.rule.description}`
    });
    setIsRecorded(true);
    setResults(null);
    setAmount(0);
    alert('已成功紀錄至消費歷史！');
  };

  const handleCashRecord = () => {
    if (amount <= 0) return;
    recordExpense({
      amount,
      channel,
      card_id: null,
      reward_earned: 0,
      note: '現金支付'
    });
    setAmount(0);
    setResults(null);
    alert('已紀錄現金支付');
  };

  const heldCount = userCardStates.filter(s => s.is_held).length;

  if (!isLoaded) {
    return (
      <div className="flex items-center justify-center min-h-[60vh]">
        <div className="w-12 h-12 border-4 border-indigo-100 border-t-indigo-600 rounded-full animate-spin"></div>
      </div>
    );
  }

  return (
    <div className="max-w-4xl mx-auto px-6 animate-slide-up">
      <div className="relative w-full h-40 md:h-52 mb-8 rounded-3xl overflow-hidden shadow-2xl shadow-indigo-100 group">
        {/* 這裡是您放入圖片的地方 */}
        <img 
          src="/banner.png" 
          alt="Banner" 
          className="w-full h-full object-cover transition-transform duration-700 group-hover:scale-105"
          onError={(e) => {
            // 如果圖片還沒放進去，顯示漸層色背景作為預位符
            e.currentTarget.style.display = 'none';
            e.currentTarget.parentElement!.style.background = 'linear-gradient(135deg, #6366f1 0%, #a855f7 100%)';
          }}
        />
        <div className="absolute inset-0 bg-gradient-to-t from-black/40 to-transparent flex items-end p-8">
          <p className="text-white font-bold text-lg backdrop-blur-sm bg-white/10 px-4 py-1 rounded-full">
            ✨ 讓每一筆消費都賺回驚喜
          </p>
        </div>
      </div>

      <header className="mb-10 text-center md:text-left">
        <h1 className="text-4xl font-extrabold text-slate-900 tracking-tight mb-2">回饋試算中心</h1>
        <p className="text-slate-500 font-medium">您的卡夾中有 {heldCount} 張已啟用的卡片。</p>
      </header>

      <div className="grid grid-cols-1 md:grid-cols-12 gap-8">
        {/* Transaction Widget */}
        <div className="md:col-span-5">
          <div className="glass-card p-8">
            <h2 className="text-xl font-bold text-slate-800 mb-6 flex items-center">
              <span className="w-2 h-6 bg-indigo-500 rounded-full mr-3"></span>
              新增消費
            </h2>
            
            <div className="space-y-6">
              <div>
                <label className="block text-sm font-semibold text-slate-600 mb-2 uppercase tracking-wider">
                  消費金額
                </label>
                <div className="relative">
                  <span className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400 font-medium">TWD</span>
                  <input
                    type="number"
                    value={amount || ''}
                    onChange={(e) => setAmount(Number(e.target.value))}
                    className="input-field w-full pl-16 text-xl font-bold"
                    placeholder="輸入金額"
                  />
                </div>
              </div>

              <div>
                <label className="block text-sm font-semibold text-slate-600 mb-2 uppercase tracking-wider">
                  消費通路
                </label>
                <select
                  value={channel}
                  onChange={(e) => setChannel(e.target.value)}
                  className="input-field w-full appearance-none cursor-pointer"
                >
                  <option value="">所有通路 (一般消費)</option>
                  <option value="online">網購平台 (純電商)</option>
                  <option value="line_pay">LINE Pay / 街口支付</option>
                  <option value="tw_pay">台灣 Pay (行動支付專屬加碼)</option>
                  <option value="supermarket">超市/量販店</option>
                  <option value="department_store">百貨公司</option>

                </select>
              </div>

              <button
                onClick={handleCalculate}
                disabled={heldCount === 0 || amount <= 0}
                className="btn-primary w-full text-lg mt-4 disabled:bg-slate-200 disabled:shadow-none"
              >
                {heldCount === 0 ? '請先前往卡夾設置' : '開始計算最優卡片'}
              </button>

              {amount > 0 && (
                <button
                  onClick={handleCashRecord}
                  className="btn-secondary w-full text-sm mt-2 border-dashed"
                >
                  直接以現金支付並紀錄
                </button>
              )}
            </div>
          </div>
        </div>

        {/* Results Widget */}
        <div className="md:col-span-7">
          {results ? (
            <div className="space-y-6">
              <h3 className="text-xl font-bold text-slate-800 flex items-center">
                <span className="w-2 h-6 bg-emerald-500 rounded-full mr-3"></span>
                推薦卡片組合
              </h3>
              <div className="space-y-4">
                {results.map((rec, idx) => (
                  <div key={idx} className="relative group">
                    <CardList recommendations={[rec]} />
                    <button 
                      onClick={() => handleRecord(rec)}
                      className="mt-2 w-full py-2 bg-indigo-50 text-indigo-600 font-bold rounded-xl text-xs hover:bg-indigo-600 hover:text-white transition-all opacity-0 group-hover:opacity-100"
                    >
                      確認使用此卡支付 (紀錄回饋額度)
                    </button>
                  </div>
                ))}
              </div>
            </div>
          ) : (
            <div className="glass-card p-12 flex flex-col items-center justify-center text-center h-full border-dashed border-2 bg-transparent">
              <div className="w-20 h-20 bg-slate-100 rounded-full flex items-center justify-center mb-6">
                <svg className="w-10 h-10 text-slate-300" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 8c-1.657 0-3 .895-3 2s1.343 2 3 2 3 .895 3 2-1.343 2-3 2m0-8c1.11 0 2.08.402 2.599 1M12 8V7m0 1v8m0 0v1m0-1c-1.11 0-2.08-.402-2.599-1M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                </svg>
              </div>
              <h3 className="text-lg font-bold text-slate-600 mb-2 tracking-tight">準備進行試算</h3>
              <p className="text-slate-400 max-w-xs leading-relaxed">
                輸入您的消費金額與通路，我們將根據您的持卡狀況推薦最佳回饋方案。
              </p>
              {heldCount === 0 && (
                <Link href="/wallet" className="mt-6 text-indigo-600 font-bold hover:underline">
                  立即新增卡片 →
                </Link>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

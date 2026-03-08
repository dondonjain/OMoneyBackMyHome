// src/app/history/page.tsx
'use client';

import { useCardTracker } from '../../hooks/useCardTracker';
import Link from 'next/link';

export default function HistoryPage() {
  const { transactions, isLoaded, deleteTransaction } = useCardTracker();

  if (!isLoaded) {
    return (
      <div className="flex items-center justify-center min-h-[60vh]">
        <div className="w-12 h-12 border-4 border-indigo-100 border-t-indigo-600 rounded-full animate-spin"></div>
      </div>
    );
  }

  const totalSpent = transactions.reduce((acc, t) => acc + t.amount, 0);
  const totalRewards = transactions.reduce((acc, t) => acc + t.reward_earned, 0);

  return (
    <div className="max-w-4xl mx-auto px-6 animate-slide-up">
      <header className="mb-10 flex flex-col md:flex-row justify-between items-end gap-6">
        <div>
          <h1 className="text-4xl font-extrabold text-slate-900 tracking-tight mb-2">消費歷史</h1>
          <p className="text-slate-500 font-medium">追蹤您的支出與獲得的回饋總額。</p>
        </div>
        
        <div className="flex gap-4">
          <div className="glass-card px-6 py-3 text-center">
            <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-1">總支出</p>
            <p className="text-xl font-black text-slate-900">{totalSpent.toLocaleString()} <span className="text-xs font-bold text-slate-400">元</span></p>
          </div>
          <div className="glass-card px-6 py-3 text-center border-l-4 border-l-emerald-500">
            <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-1">累計回饋</p>
            <p className="text-xl font-black text-emerald-600">{totalRewards.toLocaleString()} <span className="text-xs font-bold text-slate-400">元</span></p>
          </div>
        </div>
      </header>

      {transactions.length === 0 ? (
        <div className="glass-card p-20 text-center flex flex-col items-center">
          <div className="w-20 h-20 bg-slate-100 rounded-full flex items-center justify-center mb-6">
            <svg className="w-10 h-10 text-slate-300" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2" />
            </svg>
          </div>
          <h3 className="text-xl font-bold text-slate-600 mb-2">尚無消費紀錄</h3>
          <p className="text-slate-400 mb-8">開始在首頁試算並紀錄您的第一筆消費吧！</p>
          <Link href="/" className="btn-primary">前往試算</Link>
        </div>
      ) : (
        <div className="space-y-4">
          {transactions.map((tx) => (
            <div key={tx.id} className="glass-card p-6 flex items-center justify-between group hover:border-indigo-200 transition-all">
              <div className="flex-1">
                <div className="flex items-center space-x-3 mb-1">
                  <span className="text-xs font-bold text-slate-400">
                    {new Date(tx.date).toLocaleDateString('zh-TW', { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' })}
                  </span>
                  <span className={`px-2 py-0.5 rounded-[4px] text-[10px] font-black uppercase ${tx.card_id ? 'bg-indigo-50 text-indigo-600' : 'bg-amber-50 text-amber-600'}`}>
                    {tx.card_id ? '信用卡支付' : '現金支付'}
                  </span>
                </div>
                <div className="flex items-baseline space-x-2">
                  <h3 className="text-xl font-black text-slate-800">{tx.amount.toLocaleString()} <span className="text-xs font-bold text-slate-400 uppercase">TWD</span></h3>
                  <p className="text-sm font-medium text-slate-500">{tx.note || tx.channel}</p>
                </div>
                {tx.card_name && (
                  <p className="text-xs font-bold text-slate-400 mt-1">
                    使用卡片：<span className="text-slate-600">{tx.bank_name} {tx.card_name}</span>
                  </p>
                )}
              </div>

              <div className="flex items-center space-x-6">
                {tx.reward_earned > 0 && (
                  <div className="text-right">
                    <p className="text-[10px] font-black text-emerald-500 uppercase tracking-widest mb-1">預估回饋</p>
                    <p className="text-lg font-black text-emerald-600">+{tx.reward_earned.toFixed(1)} <span className="text-[10px]">元</span></p>
                  </div>
                )}
                <button 
                  onClick={() => deleteTransaction(tx.id)}
                  className="p-2 text-slate-300 hover:text-rose-500 opacity-0 group-hover:opacity-100 transition-opacity"
                >
                  <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" /></svg>
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

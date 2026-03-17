// src/components/CardList.tsx
'use client';

import React from 'react';
import { Recommendation } from '../types';

interface CardListProps {
  recommendations: Recommendation[];
}

const CardList: React.FC<CardListProps> = ({ recommendations }) => {
  if (!recommendations || recommendations.length === 0) {
    return (
      <div className="glass-card p-12 text-center text-slate-400">
        <p className="font-medium">找不到適用的回饋規則。</p>
      </div>
    );
  }

  return (
    <div className="space-y-4 animate-slide-up">
      {recommendations.map((rec, index) => (
        <div 
          key={rec.card.id} 
          className={`glass-card p-6 flex items-center justify-between border-l-4 transition-all duration-300 hover:shadow-2xl hover:scale-[1.01] ${index === 0 ? 'border-l-indigo-500 ring-1 ring-indigo-500/20' : 'border-l-slate-300 opacity-80 scale-95 origin-left'}`}
        >
          <div className="flex-1">
            <div className="flex items-center space-x-2 mb-1">
              <span className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">{rec.card.bank}</span>
              {index === 0 && (
                <span className="bg-indigo-100 text-indigo-600 text-[10px] font-black px-2 py-0.5 rounded uppercase tracking-tighter">最優推薦</span>
              )}
            </div>
            <h3 className="text-xl font-extrabold text-slate-800 tracking-tight leading-none mb-2">{rec.card.name}</h3>
            <div className="space-y-1">
              {rec.appliedBenefits.map((applied, bIdx) => (
                <p key={bIdx} className="text-slate-500 text-sm font-medium leading-relaxed max-w-sm">
                  <span className="text-indigo-500 font-bold">+{(applied.actualRate * 100).toFixed(1)}%</span> {applied.benefit.description}
                </p>
              ))}
            </div>
            <div className="flex items-center space-x-3 mt-4 pt-4 border-t border-slate-100">
              <div className="text-[10px] bg-indigo-50 px-2 py-0.5 rounded text-indigo-500 font-bold uppercase tracking-wider">
                總回饋率 {(rec.totalRate * 100).toFixed(1)}%
              </div>
              <p className="text-[10px] text-slate-400 font-bold uppercase tracking-widest leading-none">
                預估獲得 {rec.totalReward.toFixed(2)} 元
              </p>
            </div>
          </div>

          <div className="text-right flex flex-col items-end">
            <span className="text-[10px] font-bold text-slate-400 uppercase tracking-widest mb-1">總回饋</span>
            <div className="flex items-baseline space-x-1">
              <span className="text-3xl font-black text-slate-900 tracking-tighter">
                {rec.totalReward.toFixed(2)}
              </span>
              <span className="text-xs font-bold text-slate-400 uppercase">元</span>
            </div>
          </div>
        </div>
      ))}
    </div>
  );
};

export default CardList;

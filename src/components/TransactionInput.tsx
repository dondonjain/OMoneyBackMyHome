'use client';

import { useState } from 'react';

interface TransactionInputProps {
  heldCount: number;
  onCalculate: (amount: number, channel: string) => void;
  onRecordCash: (amount: number, channel: string) => void;
}

export default function TransactionInput({ 
  heldCount, 
  onCalculate, 
  onRecordCash 
}: TransactionInputProps) {
  const [amount, setAmount] = useState<number>(0);
  const [channel, setChannel] = useState<string>('');

  const handleCalculateClick = () => {
    if (amount <= 0) return;
    onCalculate(amount, channel);
  };

  const handleCashClick = () => {
    if (amount <= 0) return;
    onRecordCash(amount, channel);
    setAmount(0); // Reset after cash record
  };

  return (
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
          onClick={handleCalculateClick}
          disabled={heldCount === 0 || amount <= 0}
          className="btn-primary w-full text-lg mt-4 disabled:bg-slate-200 disabled:shadow-none"
        >
          {heldCount === 0 ? '請先前往卡夾設置' : '開始計算最優卡片'}
        </button>

        {amount > 0 && (
          <button
            onClick={handleCashClick}
            className="btn-secondary w-full text-sm mt-2 border-dashed"
          >
            直接以現金支付並紀錄
          </button>
        )}
      </div>
    </div>
  );
}

// src/utils/test-calculator.ts
import { calculateCardReward } from './calculator';
import { Card, UserCardState, Transaction } from '../types';

const mockCard: Card = {
  id: 'test-card',
  bank: '測試銀行',
  name: '疊加測試卡',
  benefits: [
    {
      id: 'b-base',
      type: 'BASE',
      description: '一般回饋',
      rate: 0.005, // 0.5%
      max_cap: 999999,
      condition: 'all',
      reward_type: 'cashback'
    },
    {
      id: 'b-linepay',
      type: 'ADDON',
      description: 'LINE Pay 加碼',
      rate: 0.015, // 1.5%
      max_cap: 500,
      condition: 'line_pay',
      includeBase: false, // 宣告就是加碼 1.5%
      reward_type: 'cashback'
    }
  ]
};

const mockState: UserCardState = {
  card_id: 'test-card',
  is_held: true,
  billing_day: 1,
  rule_usage: [
    { benefit_id: 'b-base', accumulated_reward: 0, last_updated: '' },
    { benefit_id: 'b-linepay', accumulated_reward: 0, last_updated: '' }
  ]
};

const mockTransaction: Transaction = {
  amount: 1000,
  channel: 'line_pay',
  date: new Date().toISOString()
};

const result = calculateCardReward(mockCard, mockTransaction, mockState);

console.log('--- 累加引擎測試結果 ---');
if (result) {
  console.log(`卡片名稱: ${result.card.name}`);
  console.log(`消費金額: ${mockTransaction.amount}`);
  console.log(`消費通路: ${mockTransaction.channel}`);
  console.log(`總回饋率: ${(result.totalRate * 100).toFixed(1)}%`);
  console.log(`總回饋金額: ${result.totalReward} 元`);
  console.log('套用明細:');
  result.appliedBenefits.forEach(a => {
    console.log(`- ${a.benefit.description}: +${(a.actualRate * 100).toFixed(1)}% -> ${a.actualReward} 元`);
  });

  const isSuccess = result.totalRate === 0.02 && result.totalReward === 20;
  console.log(`\n測試結果: ${isSuccess ? '✅ 通過 (符合 2% 預期)' : '❌ 失敗'}`);
} else {
  console.log('測試失敗：找不到適用權益');
}

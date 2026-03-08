// src/data/cards.ts

import { Card } from '../types';

export const dummyCards: Card[] = [
  {
    id: 'card-001',
    bank: '兆豐銀行',
    name: '宇宙超能回饋卡',
    activity_link: 'https://www.megabank.com.tw/event/cashback',
    reward_rules: [
      {
        id: 'rule-001-001',
        description: '網路購物享 3% 現金回饋',
        reward_percentage: 0.03,
        max_reward_cap: 300, 
        reward_type: 'cashback',
        channel: ['online'],
        start_date: '2025-01-01T00:00:00Z',
        end_date: '2026-12-31T23:59:59Z',
      },
      {
        id: 'rule-001-002',
        description: '超市消費享 1% 現金回饋',
        reward_percentage: 0.01,
        max_reward_cap: 100,
        reward_type: 'cashback',
        channel: ['supermarket'],
        start_date: '2025-01-01T00:00:00Z',
        end_date: '2026-12-31T23:59:59Z',
      },
    ],
  },
  {
    id: 'card-002',
    bank: '中國信託',
    name: 'LINE Pay 聯名卡',
    activity_link: 'https://www.ctbcbank.com/event/points',
    reward_rules: [
      {
        id: 'rule-002-001',
        description: '一般消費享 0.5% LINE POINTS',
        reward_percentage: 0.005,
        max_reward_cap: 5000,
        reward_type: 'points',
        channel: [], 
        start_date: '2025-01-01T00:00:00Z',
        end_date: '2026-12-31T23:59:59Z',
      },
      {
        id: 'rule-002-002',
        description: '指定百貨消費享 2% LINE POINTS',
        reward_percentage: 0.02,
        max_reward_cap: 2000,
        reward_type: 'points',
        channel: ['department_store'],
        start_date: '2025-01-01T00:00:00Z',
        end_date: '2026-12-31T23:59:59Z',
      },
    ],
  },
  {

    id: 'card-003',
    bank: '第一銀行',
    name: 'iLEO 信用卡',
    activity_link: 'https://card.firstbank.com.tw/sites/Satellite?c=CreditCard&cid=1565690685937',
    reward_rules: [
      {
        id: 'rule-003-001',
        description: '一般消費享 0.5% 現金回饋 (無上限)',
        reward_percentage: 0.005,
        max_reward_cap: 999999, 
        reward_type: 'cashback',
        channel: [], 
        start_date: '2026-01-01T00:00:00Z',
        end_date: '2026-06-30T23:59:59Z',
      },
      {
        id: 'rule-003-002',
        description: '網購/海外消費加碼 1.5% (上限 500 元)',
        reward_percentage: 0.015,
        max_reward_cap: 500,
        reward_type: 'cashback',
        channel: ['online'],
        start_date: '2026-01-01T00:00:00Z',
        end_date: '2026-06-30T23:59:59Z',
      },
      {
        id: 'rule-003-003',
        description: '指定行動支付加碼 1% (上限 100 元)',
        reward_percentage: 0.01,
        max_reward_cap: 100,
        reward_type: 'cashback',
        channel: ['mobile_pay'],
        start_date: '2026-01-01T00:00:00Z',
        end_date: '2026-06-30T23:59:59Z',
      },
    ],
  },
];


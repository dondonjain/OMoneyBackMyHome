// src/types/index.ts

export type BenefitType = 'BASE' | 'ADDON';

export interface Benefit {
  id: string;
  type: BenefitType;
  description: string;
  rate: number;          // 回饋比例 (例如 0.015)
  max_cap: number;       // 回饋上限 (例如 500，999999 代表無上限)
  condition: string;     // 適用通路 (例如 'line_pay', 'online', 'all')
  includeBase?: boolean; // 是否「包含原權益」
  reward_type: 'cashback' | 'points' | 'other';
  start_date?: string;
  end_date?: string;
}

export interface Card {
  id: string;
  bank: string;
  name: string;
  activity_link?: string;
  benefits: Benefit[];  // 改名為 benefits
}

export interface UserCardState {
  card_id: string;
  is_held: boolean;
  hold_date?: string;
  billing_day: number;
  rule_usage: {
    benefit_id: string; // 改名為 benefit_id
    accumulated_reward: number;
    last_updated: string;
  }[];
}

export interface Transaction {
  amount: number;
  channel: string;
  date: string;
}

export interface Recommendation {
  card: Card;
  totalRate: number;
  totalReward: number;
  appliedBenefits: {
    benefit: Benefit;
    actualRate: number;
    actualReward: number;
  }[];
}

export interface TransactionRecord {
  id: string;
  date: string;
  amount: number;
  channel: string;
  card_id: string | null;
  card_name?: string;
  bank_name?: string;
  reward_earned: number;
  note?: string;
}

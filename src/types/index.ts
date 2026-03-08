// src/types/index.ts

export interface RewardRule {
  id: string;
  description: string;
  reward_percentage: number;
  max_reward_cap: number;
  reward_type: 'cashback' | 'points' | 'other';
  channel: string[];
  start_date?: string;
  end_date?: string;
  min_amount?: number;
  is_stackable?: boolean; 
}

export interface Card {
  id: string;
  bank: string;
  name: string;
  activity_link?: string;
  reward_rules: RewardRule[];
}

export interface UserCardState {
  card_id: string;
  is_held: boolean;
  hold_date?: string;
  billing_day: number;
  rule_usage: {
    rule_id: string;
    accumulated_reward: number;
    last_updated: string;
  }[];
}

// 試算時使用的交易介面
export interface Transaction {
  amount: number;
  channel: string;
  date: string;
}

// 儲存至歷史紀錄時的介面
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

export interface Recommendation {
  card: Card;
  rule: RewardRule;
  reward: number;
  stackableRules?: RewardRule[];
}

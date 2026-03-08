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
  is_stackable?: boolean; // If true, this rule can be added on top of others
}

export interface Card {
  id: string;
  bank: string;
  name: string;
  activity_link?: string; // 活動連結
  reward_rules: RewardRule[]; // 該卡片的初始回饋規則
}

export interface UserCardState {
  card_id: string;
  is_held: boolean; // 是否持有
  hold_date?: string; // 持有日期 (ISO 格式)
  billing_day: number; // 結算日 (1-31)
  // Store usage for each rule to track against max_reward_cap
  rule_usage: {
    rule_id: string;
    accumulated_reward: number; // 累積獲得的回饋
    last_updated: string; // 上次更新日期 (ISO 格式)
  }[];
}

export interface TransactionRecord {
  id: string;
  date: string;
  amount: number;
  channel: string;
  card_id: string | null; // null represents cash payment
  card_name?: string;
  bank_name?: string;
  reward_earned: number;
  note?: string;
}

export interface Recommendation {
  card: Card;
  rule: RewardRule;
  reward: number;
  stackableRules?: RewardRule[]; // Store all rules used in a combo
}

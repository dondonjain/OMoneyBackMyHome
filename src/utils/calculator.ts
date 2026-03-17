// src/utils/calculator.ts
import { Card, Benefit, UserCardState, Transaction, Recommendation } from '../types';

/**
 * 判斷單一權益是否適用於交易
 */
export const isBenefitApplicable = (benefit: Benefit, transaction: Transaction): boolean => {
  const { channel, amount, date } = transaction;
  const transactionDate = new Date(date);

  // 1. 通路匹配 (精簡版邏輯)
  if (benefit.condition !== 'all' && benefit.condition !== channel) {
    // 特殊邏輯：LINE Pay / 街口 通常視為網購通路 (online)
    const isMobilePay = ['line_pay', 'jko_pay'].includes(channel);
    if (benefit.condition === 'online' && isMobilePay) {
      // 匹配成功，繼續往下走
    } else {
      return false;
    }
  }

  // 2. 日期範圍檢查
  if (benefit.start_date && new Date(benefit.start_date) > transactionDate) return false;
  if (benefit.end_date && new Date(benefit.end_date) < transactionDate) return false;

  return true;
};

/**
 * 核心累加引擎：計算單張卡片在特定交易下的總回饋
 */
export const calculateCardReward = (
  card: Card,
  transaction: Transaction,
  cardState: UserCardState
): Recommendation | null => {
  const { amount } = transaction;
  const applicableBenefits = card.benefits.filter(b => isBenefitApplicable(b, transaction));
  
  if (applicableBenefits.length === 0) return null;

  // 找到基礎權益 (BASE)
  const baseBenefit = applicableBenefits.find(b => b.type === 'BASE') || 
                      card.benefits.find(b => b.type === 'BASE');
  
  const baseRate = baseBenefit ? baseBenefit.rate : 0;
  
  let totalReward = 0;
  let totalRate = 0;
  const appliedList = [];

  for (const benefit of applicableBenefits) {
    // 取得該權益已使用的額度
    const usage = cardState.rule_usage.find(u => u.benefit_id === benefit.id)?.accumulated_reward || 0;
    const remainingCap = benefit.max_cap - usage;

    if (remainingCap <= 0 && benefit.max_cap < 999999) continue;

    // --- 「包含原權益」邏輯處理 ---
    // 如果宣告為 2% (含原權益 0.5%)，則淨加碼率為 1.5%
    let actualRate = benefit.rate;
    if (benefit.type === 'ADDON' && benefit.includeBase) {
      actualRate = Math.max(0, benefit.rate - baseRate);
    }

    const potentialReward = amount * actualRate;
    const actualReward = benefit.max_cap >= 999999 
      ? potentialReward 
      : Math.min(potentialReward, remainingCap);

    if (actualReward > 0 || benefit.type === 'BASE') {
      totalReward += actualReward;
      totalRate += actualRate;
      appliedList.push({
        benefit,
        actualRate,
        actualReward
      });
    }
  }

  return {
    card,
    totalRate,
    totalReward,
    appliedBenefits: appliedList
  };
};

/**
 * 取得最佳推薦清單
 */
export const getBestRecommendations = (
  transaction: Transaction,
  allCards: Card[],
  userCardStates: UserCardState[]
): Recommendation[] => {
  const results: Recommendation[] = [];

  const heldCardStates = userCardStates.filter(s => s.is_held);

  for (const state of heldCardStates) {
    const card = allCards.find(c => c.id === state.card_id);
    if (!card) continue;

    const recommendation = calculateCardReward(card, transaction, state);
    if (recommendation && recommendation.totalReward > 0) {
      results.push(recommendation);
    }
  }

  return results.sort((a, b) => b.totalReward - a.totalReward);
};

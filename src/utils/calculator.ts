// src/utils/calculator.ts
import { Card, RewardRule, UserCardState, Transaction, Recommendation } from '../types';

/**
 * Checks if a reward rule is applicable to a given transaction.
 * @param rule The reward rule to check.
 * @param transaction The transaction details.
 * @returns boolean True if the rule is applicable, false otherwise.
 */
export const isRuleApplicable = (rule: RewardRule, transaction: Transaction): boolean => {
  const { channel, amount, date } = transaction;
  const transactionDate = new Date(date);

  // 通路匹配優化：支援子通路與交叉匹配
  if (rule.channel.length > 0) {
    const isChannelMatch = rule.channel.some(c => {
      // 1. 完全匹配
      if (c === channel) return true;
      
      // 2. 行動支付通用匹配 (LINE Pay, 街口, 台灣 Pay 均屬於行動支付)
      const isMobilePay = ['line_pay', 'jko_pay', 'tw_pay'].includes(channel);
      if (c === 'mobile_pay' && isMobilePay) return true;
      
      // 3. 網購交叉匹配 (在台灣，LINE Pay/街口 通常被視為網購通路)
      if (c === 'online' && ['line_pay', 'jko_pay', 'tw_pay'].includes(channel)) return true;
      
      return false;
    });
    
    if (!isChannelMatch) return false;
  }


  // 2. Check date range
  if (rule.start_date && new Date(rule.start_date) > transactionDate) {
    return false;
  }
  if (rule.end_date && new Date(rule.end_date) < transactionDate) {
    return false;
  }

  // 3. Check minimum amount threshold
  if (rule.min_amount && amount < rule.min_amount) {
    return false;
  }

  return true;
};

/**
 * Calculates the actual reward for a transaction under a specific rule, considering the usage cap.
 * @param rule The reward rule.
 * @param amount The amount of the transaction.
 * @param currentUsage The current accumulated reward for this rule.
 * @returns An object containing the actual reward and the remaining cap.
 */
export const calculateActualReward = (
  rule: RewardRule,
  amount: number,
  currentUsage: number = 0
): { actualReward: number, remainingCap: number } => {
  const potentialReward = amount * rule.reward_percentage;
  const remainingCap = rule.max_reward_cap - currentUsage;

  if (remainingCap <= 0) {
    return { actualReward: 0, remainingCap: 0 };
  }

  const actualReward = Math.min(potentialReward, remainingCap);
  return { actualReward, remainingCap: remainingCap - actualReward };
};

/**
 * Gets all best recommendations for a given transaction, sorted by the highest reward.
 * @param transaction The transaction details.
 * @param allCards A list of all available cards.
 * @param userCardStates The state of all user cards, including which are held and their usage.
 * @returns A sorted array of Recommendation objects.
 */
export const getBestRecommendations = (
  transaction: Transaction,
  allCards: Card[],
  userCardStates: UserCardState[]
): Recommendation[] => {
  const recommendations: Recommendation[] = [];

  const heldCardStates = userCardStates.filter(state => state.is_held);

  for (const cardState of heldCardStates) {
    const card = allCards.find(c => c.id === cardState.card_id);
    if (!card) continue;

    const applicableRules = card.reward_rules.filter(rule => isRuleApplicable(rule, transaction));
    
    if (applicableRules.length === 0) continue;

    // Split rules into base and stackable
    const baseRule = applicableRules.find(r => !r.is_stackable) || applicableRules[0];
    const stackableRules = applicableRules.filter(r => r.is_stackable && r.id !== baseRule.id);

    // Calculate base reward
    const baseUsage = cardState.rule_usage.find(u => u.rule_id === baseRule.id)?.accumulated_reward || 0;
    let totalReward = calculateActualReward(baseRule, transaction.amount, baseUsage).actualReward;

    // Add stackable rewards
    for (const rule of stackableRules) {
      const usage = cardState.rule_usage.find(u => u.rule_id === rule.id)?.accumulated_reward || 0;
      totalReward += calculateActualReward(rule, transaction.amount, usage).actualReward;
    }

    if (totalReward > 0) {
      // Create a combined rule for display
      const combinedDescription = [baseRule.description, ...stackableRules.map(r => r.description)].join(' + ');
      const totalPercentage = baseRule.reward_percentage + stackableRules.reduce((acc, r) => acc + r.reward_percentage, 0);

      recommendations.push({
        card,
        rule: { ...baseRule, description: combinedDescription, reward_percentage: totalPercentage },
        reward: totalReward,
      });
    }

  }

  // Sort recommendations from highest reward to lowest
  return recommendations.sort((a, b) => b.reward - a.reward);
};

import { useState, useEffect, useCallback } from 'react';
import { Card, UserCardState, TransactionRecord, Benefit } from '../types';
import { dummyCards } from '../data/cards';

const LOCAL_STORAGE_ALL_CARDS_KEY = 'allCards';
const LOCAL_STORAGE_USER_CARD_STATES_KEY = 'userCardStates';
const LOCAL_STORAGE_TRANSACTIONS_KEY = 'transactions';

// 補助函式：確保卡片結構符合最新版本 (Migration)
const migrateCard = (card: any): Card => {
  if (card.reward_rules && !card.benefits) {
    return {
      ...card,
      benefits: card.reward_rules.map((rule: any) => ({
        id: rule.id,
        type: rule.is_stackable ? 'ADDON' : 'BASE',
        description: rule.description,
        rate: rule.reward_percentage,
        max_cap: rule.max_reward_cap,
        condition: rule.channel && rule.channel.length > 0 ? rule.channel[0] : 'all',
        reward_type: rule.reward_type,
        includeBase: false
      }))
    };
  }
  return card as Card;
};

const createInitialUserCardState = (card: Card, billingDay: number = 1): UserCardState => ({
  card_id: card.id,
  is_held: false,
  billing_day: billingDay,
  rule_usage: (card.benefits || []).map((benefit) => ({
    benefit_id: benefit.id,
    accumulated_reward: 0,
    last_updated: new Date().toISOString(),
  })),
});

const getUpdatedStateIfNeeded = (state: UserCardState): UserCardState => {
  const now = new Date();
  const currentYear = now.getFullYear();
  const currentMonth = now.getMonth();
  
  if (!state.rule_usage || state.rule_usage.length === 0) return state;

  const lastResetStr = state.rule_usage[0]?.last_updated;
  if (!lastResetStr) return state;

  const lastReset = new Date(lastResetStr);
  let resetPoint = new Date(currentYear, currentMonth, state.billing_day);
  
  if (now < resetPoint) {
    resetPoint = new Date(currentYear, currentMonth - 1, state.billing_day);
  }

  if (lastReset < resetPoint) {
    return {
      ...state,
      rule_usage: state.rule_usage.map(u => ({
        ...u,
        accumulated_reward: 0,
        last_updated: now.toISOString()
      }))
    };
  }
  return state;
};

export const useCardTracker = () => {
  const [allCards, setAllCards] = useState<Card[]>([]);
  const [userCardStates, setUserCardStates] = useState<UserCardState[]>([]);
  const [transactions, setTransactions] = useState<TransactionRecord[]>([]);
  const [isLoaded, setIsLoaded] = useState(false);

  const syncResetStatus = useCallback(() => {
    setUserCardStates(prev => {
      let hasChanged = false;
      const nextStates = prev.map(state => {
        const updated = getUpdatedStateIfNeeded(state);
        if (updated !== state) hasChanged = true;
        return updated;
      });
      return hasChanged ? nextStates : prev;
    });
  }, []);

  useEffect(() => {
    const storedCardsJson = localStorage.getItem(LOCAL_STORAGE_ALL_CARDS_KEY);
    const storedStatesJson = localStorage.getItem(LOCAL_STORAGE_USER_CARD_STATES_KEY);
    const storedTransactionsJson = localStorage.getItem(LOCAL_STORAGE_TRANSACTIONS_KEY);

    let rawStoredCards = storedCardsJson ? JSON.parse(storedCardsJson) : [];
    let initialStates: UserCardState[] = storedStatesJson ? JSON.parse(storedStatesJson) : [];
    let initialTransactions: TransactionRecord[] = storedTransactionsJson ? JSON.parse(storedTransactionsJson) : [];

    // 執行資料遷移與合併
    const cardMap = new Map<string, Card>();
    rawStoredCards.forEach((c: any) => {
      const migrated = migrateCard(c);
      cardMap.set(migrated.id, migrated);
    });
    
    dummyCards.forEach(c => cardMap.set(c.id, c));
    
    const finalCards = Array.from(cardMap.values());

    finalCards.forEach((card) => {
      let stateIndex = initialStates.findIndex((state) => state.card_id === card.id);
      if (stateIndex === -1) {
        initialStates.push(createInitialUserCardState(card));
      } else {
        const currentState = initialStates[stateIndex];
        // 確保 rule_usage 存在且同步新權益
        if (!currentState.rule_usage) currentState.rule_usage = [];
        
        (card.benefits || []).forEach(benefit => {
          if (!currentState.rule_usage.some(u => u.benefit_id === benefit.id)) {
            currentState.rule_usage.push({
              benefit_id: benefit.id,
              accumulated_reward: 0,
              last_updated: new Date().toISOString()
            });
          }
        });
      }
    });

    const syncedStates = initialStates.map(getUpdatedStateIfNeeded);

    setAllCards(finalCards);
    setUserCardStates(syncedStates);
    setTransactions(initialTransactions);
    setIsLoaded(true);
  }, []);

  useEffect(() => {
    if (!isLoaded) return;
    const handleVisibilityChange = () => {
      if (document.visibilityState === 'visible') syncResetStatus();
    };
    const intervalId = setInterval(syncResetStatus, 60000);
    window.addEventListener('visibilitychange', handleVisibilityChange);
    return () => {
      window.removeEventListener('visibilitychange', handleVisibilityChange);
      clearInterval(intervalId);
    };
  }, [isLoaded, syncResetStatus]);

  useEffect(() => {
    if (isLoaded) {
      localStorage.setItem(LOCAL_STORAGE_ALL_CARDS_KEY, JSON.stringify(allCards));
      localStorage.setItem(LOCAL_STORAGE_USER_CARD_STATES_KEY, JSON.stringify(userCardStates));
      localStorage.setItem(LOCAL_STORAGE_TRANSACTIONS_KEY, JSON.stringify(transactions));
    }
  }, [allCards, userCardStates, transactions, isLoaded]);

  const addCard = useCallback((newCard: Card, billingDay: number = 1) => {
    setAllCards((prev) => [...prev, newCard]);
    setUserCardStates((prev) => [...prev, createInitialUserCardState(newCard, billingDay)]);
  }, []);

  const deleteCard = useCallback((cardId: string) => {
    setAllCards((prev) => prev.filter((c) => c.id !== cardId));
    setUserCardStates((prev) => prev.filter((s) => s.card_id !== cardId));
  }, []);

  const updateCard = useCallback((updatedCard: Card, options?: { manualUsages?: Record<string, number>, billingDay?: number }) => {
    setAllCards((prev) => {
      const index = prev.findIndex((c) => c.id === updatedCard.id);
      if (index === -1) return prev;
      const next = [...prev];
      next[index] = updatedCard;
      return next;
    });

    setUserCardStates(prev => {
      const next = [...prev];
      const idx = next.findIndex(s => s.card_id === updatedCard.id);
      if (idx === -1) return prev;
      
      const newState = { ...next[idx] };
      if (options?.billingDay !== undefined) newState.billing_day = options.billingDay;
      
      if (options?.manualUsages) {
        newState.rule_usage = (newState.rule_usage || []).map(u => ({
          ...u,
          accumulated_reward: options.manualUsages![u.benefit_id] !== undefined ? options.manualUsages![u.benefit_id] : u.accumulated_reward
        }));
      }
      next[idx] = newState;
      return next;
    });
  }, []);

  const toggleCardHeld = useCallback((cardId: string) => {
    setUserCardStates((prev) =>
      prev.map((state) =>
        state.card_id === cardId ? { ...state, is_held: !state.is_held } : state
      )
    );
  }, []);

  const recordExpense = useCallback((record: Omit<TransactionRecord, 'id' | 'date'>) => {
    const newRecord: TransactionRecord = {
      ...record,
      id: `tx-${Date.now()}`,
      date: new Date().toISOString(),
    };

    setTransactions(prev => [newRecord, ...prev]);

    if (record.card_id) {
      setUserCardStates(prevStates => {
        const next = [...prevStates];
        const idx = next.findIndex(s => s.card_id === record.card_id);
        if (idx === -1) return next;

        const card = allCards.find(c => c.id === record.card_id);
        if (!card || !card.benefits) return next;

        const currentState = getUpdatedStateIfNeeded(next[idx]);
        const updatedState = { ...currentState };
        
        updatedState.rule_usage = (updatedState.rule_usage || []).map(usage => {
          const benefit = card.benefits.find(b => b.id === usage.benefit_id);
          if (!benefit) return usage;

          const addedReward = record.reward_earned;
          const newTotal = usage.accumulated_reward + addedReward;
          
          return {
            ...usage,
            accumulated_reward: benefit.max_cap > 0 ? Math.min(newTotal, benefit.max_cap) : newTotal,
            last_updated: new Date().toISOString()
          };
        });
        
        next[idx] = updatedState;
        return next;
      });
    }
  }, [allCards]);

  const deleteTransaction = useCallback((txId: string) => {
    setTransactions(prev => prev.filter(t => t.id !== txId));
  }, []);

  const clearAllData = useCallback(() => {
    if (confirm('確定要清除所有資料嗎？這將移除所有卡片、設定與歷史紀錄。')) {
      localStorage.clear();
      window.location.reload();
    }
  }, []);

  return {
    allCards,
    userCardStates,
    transactions,
    isLoaded,
    addCard,
    deleteCard,
    updateCard,
    toggleCardHeld,
    recordExpense,
    deleteTransaction,
    clearAllData
  };
};

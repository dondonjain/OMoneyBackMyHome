import { useState, useEffect, useCallback } from 'react';
import { Card, UserCardState, TransactionRecord } from '../types';
import { dummyCards } from '../data/cards';

const LOCAL_STORAGE_ALL_CARDS_KEY = 'allCards';
const LOCAL_STORAGE_USER_CARD_STATES_KEY = 'userCardStates';
const LOCAL_STORAGE_TRANSACTIONS_KEY = 'transactions';

const createInitialUserCardState = (card: Card, billingDay: number = 1): UserCardState => ({
  card_id: card.id,
  is_held: false,
  billing_day: billingDay,
  rule_usage: card.reward_rules.map((rule) => ({
    rule_id: rule.id,
    accumulated_reward: 0,
    last_updated: new Date().toISOString(),
  })),
});

export const useCardTracker = () => {
  const [allCards, setAllCards] = useState<Card[]>([]);
  const [userCardStates, setUserCardStates] = useState<UserCardState[]>([]);
  const [transactions, setTransactions] = useState<TransactionRecord[]>([]);
  const [isLoaded, setIsLoaded] = useState(false);

  // 智慧歸零檢查邏輯
  const checkAndResetPeriod = useCallback((states: UserCardState[]) => {
    const now = new Date();
    const currentYear = now.getFullYear();
    const currentMonth = now.getMonth();
    
    return states.map(state => {
      const lastResetStr = state.rule_usage[0]?.last_updated;
      if (!lastResetStr) return state;

      const lastReset = new Date(lastResetStr);
      // 計算該卡片在「當前月份」或「上個月份」應有的最近一次結算點
      let resetPoint = new Date(currentYear, currentMonth, state.billing_day);
      
      // 如果還沒到本月的結算日，則最近一次結算點是在上個月
      if (now < resetPoint) {
        resetPoint = new Date(currentYear, currentMonth - 1, state.billing_day);
      }

      // 如果上次更新日期早於最近一個結算點，說明已經進入新週期，需要歸零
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
    });
  }, []);

  useEffect(() => {
    const storedCardsJson = localStorage.getItem(LOCAL_STORAGE_ALL_CARDS_KEY);
    const storedStatesJson = localStorage.getItem(LOCAL_STORAGE_USER_CARD_STATES_KEY);
    const storedTransactionsJson = localStorage.getItem(LOCAL_STORAGE_TRANSACTIONS_KEY);

    let storedCards: Card[] = storedCardsJson ? JSON.parse(storedCardsJson) : [];
    let initialStates: UserCardState[] = storedStatesJson ? JSON.parse(storedStatesJson) : [];
    let initialTransactions: TransactionRecord[] = storedTransactionsJson ? JSON.parse(storedTransactionsJson) : [];

    const cardMap = new Map<string, Card>();
    storedCards.forEach(c => cardMap.set(c.id, c));
    dummyCards.forEach(c => cardMap.set(c.id, c));
    
    const finalCards = Array.from(cardMap.values());

    finalCards.forEach((card) => {
      let stateIndex = initialStates.findIndex((state) => state.card_id === card.id);
      if (stateIndex === -1) {
        initialStates.push(createInitialUserCardState(card));
      } else {
        const currentState = initialStates[stateIndex];
        card.reward_rules.forEach(rule => {
          if (!currentState.rule_usage.some(u => u.rule_id === rule.id)) {
            currentState.rule_usage.push({
              rule_id: rule.id,
              accumulated_reward: 0,
              last_updated: new Date().toISOString()
            });
          }
        });
      }
    });

    // 執行歸零檢查
    const syncedStates = checkAndResetPeriod(initialStates);

    setAllCards(finalCards);
    setUserCardStates(syncedStates);
    setTransactions(initialTransactions);
    setIsLoaded(true);
  }, [checkAndResetPeriod]);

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
      if (options?.billingDay !== undefined) {
        newState.billing_day = options.billingDay;
      }
      
      if (options?.manualUsages) {
        newState.rule_usage = newState.rule_usage.map(u => ({
          ...u,
          accumulated_reward: options.manualUsages![u.rule_id] !== undefined ? options.manualUsages![u.rule_id] : u.accumulated_reward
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
        if (!card) return next;

        const updatedState = { ...next[idx] };
        updatedState.rule_usage = updatedState.rule_usage.map(usage => {
          const rule = card.reward_rules.find(r => r.id === usage.rule_id);
          if (!rule) return usage;

          const addedReward = record.reward_earned;
          const newTotal = usage.accumulated_reward + addedReward;
          
          return {
            ...usage,
            accumulated_reward: rule.max_reward_cap > 0 ? Math.min(newTotal, rule.max_reward_cap) : newTotal,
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
    deleteTransaction
  };
};

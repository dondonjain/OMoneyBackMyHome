// src/data/cards.ts
import { Card } from '../types';

export const dummyCards: Card[] = [
  {
    id: 'card-taishin-gogo',
    bank: '台新銀行',
    name: '@GoGo 信用卡',
    activity_link: 'https://www.taishinbank.com.tw/TSB/personal/credit/intro-all/card/card-016/',
    benefits: [
      {
        id: 'gogo-base',
        type: 'BASE',
        description: '國內外一般消費 0.3%',
        rate: 0.003,
        max_cap: 999999,
        condition: 'all',
        reward_type: 'cashback'
      },
      {
        id: 'gogo-digital',
        type: 'ADDON',
        description: '網購/行動支付加碼 3.5%',
        rate: 0.035,
        max_cap: 1000,
        condition: 'online', // 包含網購、LINE Pay、街口
        reward_type: 'cashback'
      }
    ]
  },
  {
    id: 'card-cathay-cube',
    bank: '國泰世華',
    name: 'CUBE 卡 (趣旅行/數位)',
    activity_link: 'https://www.cathaybk.com.tw/cathaybk/personal/credit-card/cards/intro/cube/',
    benefits: [
      {
        id: 'cube-base',
        type: 'BASE',
        description: '一般消費 0.3%',
        rate: 0.003,
        max_cap: 999999,
        condition: 'all',
        reward_type: 'points'
      },
      {
        id: 'cube-target',
        type: 'ADDON',
        description: '指定通路回饋 3% (含原權益)',
        rate: 0.03,
        max_cap: 999999,
        condition: 'online', // 簡化處理，CUBE 權益需切換，這裡設為數位/網購
        includeBase: true,
        reward_type: 'points'
      }
    ]
  },
  {
    id: 'card-ubot-jihe',
    bank: '聯邦銀行',
    name: '吉鶴卡',
    activity_link: 'https://card.ubot.com.tw/ECARD/CARDINFO/JIHE-CARD.aspx',
    benefits: [
      {
        id: 'jihe-base',
        type: 'BASE',
        description: '國內一般消費 1%',
        rate: 0.01,
        max_cap: 999999,
        condition: 'all',
        reward_type: 'cashback'
      },
      {
        id: 'jihe-japan',
        type: 'ADDON',
        description: '日幣/指定日系通路加碼 2%',
        rate: 0.02,
        max_cap: 500,
        condition: 'online', // 這裡用 online 模擬指定通路
        reward_type: 'cashback'
      }
    ]
  },
  {
    id: 'card-first-ileo',
    bank: '第一銀行',
    name: 'iLEO 信用卡',
    activity_link: 'https://card.firstbank.com.tw/sites/Satellite?c=CreditCard&cid=1565690685937',
    benefits: [
      {
        id: 'ileo-base',
        type: 'BASE',
        description: '一般消費 0.5%',
        rate: 0.005,
        max_cap: 999999,
        condition: 'all',
        reward_type: 'cashback'
      },
      {
        id: 'ileo-online',
        type: 'ADDON',
        description: '網購/海外加碼 1.5%',
        rate: 0.015,
        max_cap: 500,
        condition: 'online',
        reward_type: 'cashback'
      },
      {
        id: 'ileo-mobile',
        type: 'ADDON',
        description: '指定行動支付加碼 1%',
        rate: 0.01,
        max_cap: 100,
        condition: 'line_pay',
        reward_type: 'cashback'
      }
    ]
  },
  {
    id: 'card-megabank-super',
    bank: '兆豐銀行',
    name: '宇宙超能回饋卡',
    benefits: [
      {
        id: 'b-001-base',
        type: 'BASE',
        description: '一般消費 0.5%',
        rate: 0.005,
        max_cap: 999999,
        condition: 'all',
        reward_type: 'cashback'
      },
      {
        id: 'b-001-online',
        type: 'ADDON',
        description: '網購加碼 2.5% (含原權益)',
        rate: 0.025,
        max_cap: 300,
        condition: 'online',
        includeBase: true,
        reward_type: 'cashback'
      }
    ]
  }
];

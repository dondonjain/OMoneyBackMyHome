## 💡 專案目標 (Project Goal)

本專案旨在開發一個 **Local-First PWA 信用卡回饋追蹤應用**。其核心理念是提供用戶完全掌控的資料儲存方式 (LocalStorage)，即使在離線狀態下也能順暢操作。

*   **PWA (Progressive Web App):** 提供原生應用般的體驗，可安裝、離線可用、快速。
*   **Local-First:** 所有用戶資料（如持有的卡片、回饋使用狀態）優先儲存在用戶端瀏覽器的 LocalStorage 中。
*   **信用卡回饋最佳化:** 協助用戶根據消費情境，快速計算並推薦最優信用卡組合。

## 🛠 技術棧 (Tech Stack)

*   **框架：** Next.js (React)
*   **樣式：** Tailwind CSS
*   **語言：** TypeScript
*   **狀態管理：** React Hooks (useContext, useState, useEffect, useReducer)
*   **資料持久化：** LocalStorage
*   **部署：** Vercel (或其他靜態託管服務)

## 📂 核心檔案結構與資料介面 (Core Structure & Schema)

專案將圍繞以下資料介面和檔案結構展開：

*   `Card`：靜態卡片資訊 (銀行、名稱、活動連結、初始 `RewardRule` 清單)。
*   `RewardRule`：單一優惠規則 (回饋比例、`max_reward_cap`、`reward_type`、適用通路、生效/截止日期)。
*   `UserCardState`：用戶狀態 (卡片是否持有、`rule_usage` 累積獲得回饋、持有/啟用日期)。

| 檔案路徑                       | 功能描述                                   | 備註         |
| :----------------------------- | :----------------------------------------- | :----------- |
| `src/types/index.ts`           | 定義 `Card`, `RewardRule`, `UserCardState` 等介面。 | **已規劃** |
| `src/data/cards.ts`            | 靜態 `Card` 資料的來源。                   | **已規劃** |
| `src/hooks/useCardTracker.ts`  | 處理 LocalStorage 讀寫與用戶狀態管理。     | **待開發** |
| `src/utils/calculator.ts`      | **核心計算引擎**：處理回饋規則篩選、額度計算。 | **待開發** |
| `src/components/CardList.tsx`  | 顯示用戶持有的卡片列表。                   | **已規劃** |
| `src/components/TransactionInput.tsx` | 用於輸入消費金額和通路的組件。         | **已規劃** |
| `src/app/page.tsx`             | Page 1：快速計算與推薦。                 | **已規劃** |
| `src/app/wallet/page.tsx`      | Page 2：卡片管理與設置。                   | **已規劃** |

## 🧠 核心計算邏輯需求 (Calculator Logic Requirement)

目前 `src/utils/calculator.ts` 的架構已規劃，但需要實作細節。核心功能包括：

1.  **規則篩選 (`isRuleApplicable`):** 根據交易通路 (`transaction.channel`)、日期 (`transaction.date`) 和金額 (`transaction.amount`)，精確判斷 `RewardRule` 是否適用。
2.  **額度計算 (`calculateActualReward`):** 根據 `rule.max_reward_cap` 和 `currentUsage` (來自 LocalStorage 的 `UserCardState`)，計算實際可獲得的回饋金額，並更新 `currentUsage`。
3.  **最佳推薦 (`findBestCard`):** 遍歷用戶持有的所有卡片及其適用規則，計算每張卡片在當前交易下的預期回饋，並推薦最佳卡片。

## 🛠 `src/hooks/useCardTracker.ts` 開發需求

**情境：** 我已完成所有規劃，現在需要您協助開發 `useCardTracker.ts` 這個 Custom Hook。

**請求：** 為了確保資料層的健全性，請為我提供一份 **`src/hooks/useCardTracker.ts`** 的程式碼，它應滿足以下要求：

1.  在元件掛載時，使用 `useEffect` 從 LocalStorage 讀取所有卡片數據 (`allCards`) 和用戶狀態 (`userCardStates`)。如果 LocalStorage 中沒有數據，則初始化為預設值。
2.  妥善處理 LocalStorage 數據的寫入，確保 `allCards` 和 `userCardStates` 的變動能同步更新。
3.  返回 `allCards: Card[]`, `userCardStates: UserCardState[]`, `addCard`, `updateUserCardState` 等方法，供其他組件使用。
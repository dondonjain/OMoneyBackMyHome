// src/app/actions/importCard.ts
'use server'

/**
 * 伺服器端抓取網址內容，規避 CORS 限制
 */
export async function fetchCardPage(url: string) {
  try {
    const response = await fetch(url, {
      headers: {
        'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/91.0.4472.124 Safari/537.36'
      },
      next: { revalidate: 3600 } // 快取一小時
    });
    
    if (!response.ok) throw new Error('無法存取該網址');
    
    const html = await response.text();
    
    // 簡單提取標題作為卡片名稱參考
    const titleMatch = html.match(/<title>(.*?)<\/title>/);
    const title = titleMatch ? titleMatch[1].split('|')[0].trim() : '新卡片';
    
    return { title, html: html.substring(0, 20000) }; // 只回傳前 20k 字元供解析
  } catch (error) {
    console.error('Fetch Error:', error);
    return { error: error instanceof Error ? error.message : '抓取失敗' };
  }
}

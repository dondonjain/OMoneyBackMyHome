// src/app/layout.tsx
import './globals.css';
import type { Metadata } from 'next';
import Link from 'next/link';
import RegisterSW from '../components/RegisterSW';

export const metadata: Metadata = {
  title: 'VibeReward | 信用卡回饋追蹤',
  description: '智慧信用卡回饋最佳化工具',
  manifest: '/manifest.json',
  appleWebApp: {
    capable: true,
    statusBarStyle: 'default',
    title: 'VibeReward',
    startupImage: '/icons/icon-512x512.png',
  },
  icons: {
    apple: '/apple-touch-icon.png',
  }
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="zh-TW">
      <body className="min-h-screen bg-slate-50 antialiased">
        <RegisterSW />
        <nav className="fixed top-0 left-0 right-0 z-50 bg-white/80 backdrop-blur-xl border-b border-slate-200">
          <div className="max-w-5xl mx-auto px-4 md:px-6 h-16 flex items-center justify-between">
            {/* Logo Section */}
            <Link href="/" className="flex items-center space-x-2 flex-shrink-0">
              <div className="w-8 h-8 bg-indigo-600 rounded-lg flex items-center justify-center shadow-lg shadow-indigo-200">
                <div className="w-4 h-4 border-2 border-white rounded-full border-t-transparent animate-spin-slow"></div>
              </div>
              <span className="text-lg md:text-xl font-black text-slate-900 tracking-tighter">VibeReward</span>
            </Link>
            
            {/* Nav Links */}
            <div className="flex items-center space-x-3 md:space-x-8">
              <Link href="/" className="group flex flex-col items-center">
                <span className="text-[13px] md:text-sm font-bold text-slate-500 group-hover:text-indigo-600 transition-colors w-[2.2em] md:w-auto text-center leading-[1.2] break-all">
                  回饋試算
                </span>
                <div className="h-1 w-0 group-hover:w-full bg-indigo-500 rounded-full transition-all mt-1 hidden md:block"></div>
              </Link>
              <Link href="/history" className="group flex flex-col items-center">
                <span className="text-[13px] md:text-sm font-bold text-slate-500 group-hover:text-indigo-600 transition-colors w-[2.2em] md:w-auto text-center leading-[1.2] break-all">
                  消費歷史
                </span>
                <div className="h-1 w-0 group-hover:w-full bg-indigo-500 rounded-full transition-all mt-1 hidden md:block"></div>
              </Link>
              <Link href="/wallet" className="group flex flex-col items-center">
                <span className="text-[13px] md:text-sm font-bold text-slate-500 group-hover:text-indigo-600 transition-colors w-[2.2em] md:w-auto text-center leading-[1.2] break-all">
                  我的卡夾
                </span>
                <div className="h-1 w-0 group-hover:w-full bg-indigo-500 rounded-full transition-all mt-1 hidden md:block"></div>
              </Link>
            </div>
          </div>
        </nav>
        
        <main className="pt-20 pb-12 w-full overflow-x-hidden">
          {children}
        </main>
      </body>
    </html>
  );
}

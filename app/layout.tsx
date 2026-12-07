import type { Metadata } from 'next';
import Link from 'next/link';
import { ZCOOL_QingKe_HuangYou } from 'next/font/google';
import { SITE } from '@/lib/site';
import { LikesProvider } from '@/components/LikesProvider';
import { Folder } from '@/components/Icons';
import './globals.css';
import './components.css';

// 展示字体：站名和大标题用。中文字体文件大，不预加载，浏览器按需取用到的字
const display = ZCOOL_QingKe_HuangYou({ weight: '400', subsets: ['latin'], preload: false, display: 'swap', variable: '--font-display' });

export const metadata: Metadata = {
  title: `${SITE.name} · ${SITE.tagline}`,
  description: SITE.intro,
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="zh-CN" className={display.variable}>
      <body>
        <a href="#main" className="skip">跳到正文</a>
        <nav className="nav" aria-label="主导航">
          <div className="wrap">
            <Link href="/" className="brand">
              <span className="brand-mark"><Folder /></span>
              <span className="brand-name">{SITE.name}</span>
            </Link>
            <div className="nav-links">
              <Link href="/#gallery" className="btn">全部图标</Link>
              <Link href="/#how" className="btn btn-primary">怎么换？</Link>
            </div>
          </div>
        </nav>
        <LikesProvider>
          <div id="main">{children}</div>
        </LikesProvider>
        <footer className="footer">
          <div className="wrap">
            <span>{SITE.name} · {SITE.tagline}</span>
            <span>图标仅供个人桌面使用</span>
          </div>
        </footer>
      </body>
    </html>
  );
}

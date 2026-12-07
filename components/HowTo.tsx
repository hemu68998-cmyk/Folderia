// 换图标的 3 步教程，首页和详情页共用。详情页带标题，首页由区块标题代替。
// 首页每一步上面配一张简单的示意图：预览里复制 → 显示简介里点小图标 → 粘贴后文件夹变样。
// 详情页右栏太窄，放不下三张图，只保留文字（plain）
const DEMO_ICON = '/icons/sanrio-3d-02.png';

const STEPS = [
  <>下载 PNG，双击用「预览」打开，按 <kbd>⌘</kbd> <kbd>A</kbd> 全选，再按 <kbd>⌘</kbd> <kbd>C</kbd> 复制</>,
  <>选中要换的文件夹，按 <kbd>⌘</kbd> <kbd>I</kbd> 打开「显示简介」，点一下左上角的小图标</>,
  <>按 <kbd>⌘</kbd> <kbd>V</kbd> 粘贴，完成。<br />想换回来：点小图标后按 <kbd>Delete</kbd></>,
];

// 系统默认的蓝色文件夹
function BlueFolder({ size }: { size: number }) {
  return (
    <svg width={size} height={size * 0.8} viewBox="0 0 100 80" aria-hidden>
      <path d="M4 14a6 6 0 0 1 6-6h24l8 7h48a6 6 0 0 1 6 6v49a6 6 0 0 1-6 6H10a6 6 0 0 1-6-6z" fill="#4a9de6" />
      <rect x="4" y="22" width="92" height="54" rx="6" fill="#7cc4f8" />
      <rect x="4" y="22" width="92" height="3" rx="1.5" fill="#a9dafc" />
    </svg>
  );
}

// 鼠标指针
function Cursor() {
  return (
    <svg className="how-cursor" width="18" height="22" viewBox="0 0 18 22" aria-hidden>
      <path d="M2 1.5v16l4.2-3.9 2.7 6.2 3-1.3-2.7-6.1H15z" fill="#fff" stroke="#14182b" strokeWidth="1.4" strokeLinejoin="round" />
    </svg>
  );
}

function Win({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div className="mini-win">
      <div className="mini-bar"><i /><i /><i /><span>{title}</span></div>
      <div className="mini-body">{children}</div>
    </div>
  );
}

function Art({ step, icon }: { step: number; icon: string }) {
  if (step === 0) return (
    <div className="how-art">
      <Win title="预览"><span className="how-pick"><img src={icon} alt="" width={1024} height={1024} /></span></Win>
      <span className="how-keys"><kbd>⌘</kbd><kbd>A</kbd><em>然后</em><kbd>⌘</kbd><kbd>C</kbd></span>
    </div>
  );
  if (step === 1) return (
    <div className="how-art">
      <Win title="“我的文件夹”简介">
        <div className="how-info">
          <span className="how-target"><BlueFolder size={40} /><Cursor /></span>
          <span className="how-lines"><b>我的文件夹</b><i /></span>
        </div>
        <div className="how-rows"><i /><i /><i /></div>
      </Win>
      <span className="how-keys"><kbd>⌘</kbd><kbd>I</kbd></span>
    </div>
  );
  return (
    <div className="how-art">
      <div className="how-swap">
        <BlueFolder size={76} />
        <span className="how-arrow" aria-hidden><ArrowRight size={20} /></span>
        <img src={icon} alt="" width={1024} height={1024} />
      </div>
      <span className="how-keys"><kbd>⌘</kbd><kbd>V</kbd></span>
    </div>
  );
}

export function HowTo({ id, title, icon = DEMO_ICON, plain }: { id?: string; title?: string; icon?: string; plain?: boolean }) {
  return (
    <div className={plain ? 'card steps' : 'card steps steps-art'} id={id}>
      {title && <h2>{title}</h2>}
      <ol>
        {STEPS.map((text, i) => (
          <li key={i}>
            {!plain && <Art step={i} icon={icon} />}
            <p><b className="n">{i + 1}</b><span>{text}</span></p>
          </li>
        ))}
      </ol>
    </div>
  );
}
import { ArrowRight } from './Icons';

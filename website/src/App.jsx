import { useEffect, useMemo, useState } from "react";
import { Icon } from "@iconify/react";

const RELEASES_URL = "https://github.com/yooface/beatloop/releases";
const GITHUB_URL = "https://github.com/yooface/beatloop";

const lightScreens = [
  {
    id: "library",
    label: "本地素材库",
    caption: "把自己的风格、MIDI DSL 和音色提示词留在本地",
    src: "/assets/local-library-light.png",
  },
  {
    id: "inspiration",
    label: "Beat 灵感",
    caption: "选择风格与参数，一次生成多组 MIDI 灵感",
    src: "/assets/home-beat-inspiration-light.png",
  },
  {
    id: "full-beat",
    label: "完整 Beat",
    caption: "从一个 loop 继续扩展成完整的编曲草图",
    src: "/assets/full-beat-dark.png",
  },
];

const darkScreens = [
  {
    id: "library",
    label: "本地素材库",
    caption: "风格、MIDI DSL 和 One-shot 都可以在本地管理",
    src: "/assets/local-library-dark.png",
  },
  {
    id: "inspiration",
    label: "Beat 灵感",
    caption: "让 AI 帮你找到下一条旋律和和弦走向",
    src: "/assets/full-beat-dark.png",
  },
  {
    id: "full-beat",
    label: "完整 Beat",
    caption: "继续做成完整 Beat，再拖进你的 DAW",
    src: "/assets/style-modal-dark.png",
  },
];

function Logo({ compact = false }) {
  return (
    <a className={`brand ${compact ? "brand--compact" : ""}`} href="#top" aria-label="Beat Loop 首页">
      <img src="/assets/beat-loop-logo.png" alt="" />
      <span>Beat Loop</span>
    </a>
  );
}

function ActionLink({ href, children, icon, variant = "secondary", onClick }) {
  return (
    <a className={`action action--${variant}`} href={href} onClick={onClick} target={href?.startsWith("http") ? "_blank" : undefined} rel={href?.startsWith("http") ? "noreferrer" : undefined}>
      {icon ? <Icon icon={icon} width="18" height="18" aria-hidden="true" /> : null}
      <span>{children}</span>
    </a>
  );
}

export function App() {
  const [theme, setTheme] = useState(() => {
    if (typeof window === "undefined") return "light";
    return window.localStorage.getItem("beat-loop-theme") || "light";
  });
  const [activeScreen, setActiveScreen] = useState("library");
  const [lightbox, setLightbox] = useState(null);

  const screens = useMemo(() => (theme === "dark" ? darkScreens : lightScreens), [theme]);
  const active = screens.find((item) => item.id === activeScreen) || screens[0];

  useEffect(() => {
    document.documentElement.dataset.theme = theme;
    window.localStorage.setItem("beat-loop-theme", theme);
  }, [theme]);

  useEffect(() => {
    const onKey = (event) => {
      if (event.key === "Escape") setLightbox(null);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  return (
    <div className="site-shell" id="top">
      <header className="site-header">
        <Logo />
        <nav className="site-nav" aria-label="主导航">
          <a href="#product">产品</a>
          <a href="#workflow">使用方式</a>
          <a href="#open-source">开源</a>
          <a href="#download">下载</a>
        </nav>
        <div className="header-actions">
          <button className="theme-toggle" type="button" onClick={() => setTheme(theme === "dark" ? "light" : "dark")} aria-label={theme === "dark" ? "切换到明亮主题" : "切换到暗色主题"}>
            <Icon icon={theme === "dark" ? "mdi:weather-sunny" : "mdi:weather-night"} width="18" height="18" aria-hidden="true" />
          </button>
          <a className="header-github" href={GITHUB_URL} target="_blank" rel="noreferrer" aria-label="在 GitHub 查看 Beat Loop">
            <Icon icon="mdi:github" width="19" height="19" aria-hidden="true" />
          </a>
          <a className="header-download" href={RELEASES_URL} target="_blank" rel="noreferrer">下载桌面版</a>
        </div>
      </header>

      <main>
        <section className="hero section-grid" id="product">
          <div className="hero-copy">
            <div className="eyebrow"><span className="status-dot" /> 开源桌面应用 · 本地优先</div>
            <h1>把一句灵感，<br />变成可以直接<br /><span>拖进 DAW 的 Beat</span></h1>
            <p className="hero-lead">描述你想要的风格，选择 BPM 和调式，Beat Loop 会为你生成多组 MIDI 灵感。听一听，挑一条，继续创作。</p>
            <div className="hero-actions" id="download">
              <ActionLink href={RELEASES_URL} icon="mdi:download" variant="primary">下载桌面版</ActionLink>
              <ActionLink href={GITHUB_URL} icon="mdi:github" variant="outline">查看 GitHub</ActionLink>
            </div>
            <p className="release-note"><Icon icon="mdi:github" width="15" height="15" aria-hidden="true" /> GitHub Releases · Windows 10/11 · 免费开源</p>
            <div className="hero-proof">
              <span><Icon icon="mdi:shield-check-outline" width="16" height="16" aria-hidden="true" /> 不需要注册</span>
              <span><Icon icon="mdi:hard-drive-outline" width="16" height="16" aria-hidden="true" /> 数据保存在本地</span>
              <span><Icon icon="mdi:music-note-outline" width="16" height="16" aria-hidden="true" /> MIDI 直接可用</span>
            </div>
          </div>

          <div className="hero-visual" aria-label="Beat Loop 产品界面预览">
            <div className="visual-orbit visual-orbit--one" />
            <div className="visual-orbit visual-orbit--two" />
            <button className="shot shot--hero" type="button" onClick={() => setLightbox(active)} aria-label={`放大查看${active.label}`}>
              <img src={active.src} alt={`${active.label}界面截图`} />
              <span className="shot-label"><Icon icon="mdi:arrow-top-right" width="15" height="15" aria-hidden="true" /> 点击查看</span>
            </button>
            <button className="shot shot--inset shot--inset-one" type="button" onClick={() => { setActiveScreen("inspiration"); setLightbox(screens[1]); }} aria-label="查看 Beat 灵感截图">
              <img src={screens[1].src} alt="Beat 灵感界面截图" />
              <span className="shot-tag">Beat 灵感</span>
            </button>
            <button className="shot shot--inset shot--inset-two" type="button" onClick={() => { setActiveScreen("full-beat"); setLightbox(screens[2]); }} aria-label="查看完整 Beat 截图">
              <img src={screens[2].src} alt="完整 Beat 界面截图" />
              <span className="shot-tag">完整 Beat</span>
            </button>
            <div className="visual-caption visual-caption--left"><span>01</span><strong>本地素材库</strong><small>管理你自己的风格知识</small></div>
            <div className="visual-caption visual-caption--right"><span>02</span><strong>生成 MIDI 灵感</strong><small>试听、下载、拖入 DAW</small></div>
          </div>
        </section>

        <section className="workflow-section" id="workflow">
          <div className="section-kicker">从想法到声音</div>
          <div className="workflow-head">
            <h2>不替你写歌，<br /><span>只帮你找到下一步。</span></h2>
            <p>Beat Loop 把复杂的配置藏在桌面应用里。你只需要选择风格、调整参数，然后从多个方向里挑一个最有感觉的。</p>
          </div>
          <div className="workflow-steps">
            <article className="workflow-step">
              <div className="step-number">01</div>
              <Icon icon="mdi:tune-vertical" width="28" height="28" aria-hidden="true" />
              <h3>描述风格，设置参数</h3>
              <p>选择 Trap、BoomBap、PluggnB 等风格，调整 BPM、调式和小节数。</p>
            </article>
            <article className="workflow-step">
              <div className="step-number">02</div>
              <Icon icon="mdi:lightbulb-on-outline" width="28" height="28" aria-hidden="true" />
              <h3>一次生成多条灵感</h3>
              <p>AI 同时给出不同乐器、不同走向的 melody / chord loop，逐条试听。</p>
            </article>
            <article className="workflow-step">
              <div className="step-number">03</div>
              <Icon icon="mdi:drag-variant" width="28" height="28" aria-hidden="true" />
              <h3>拖进 DAW，继续制作</h3>
              <p>导出 MIDI，拖到 Ableton、FL Studio、Logic 或任何你常用的宿主里。</p>
            </article>
          </div>
        </section>

        <section className="library-section section-grid" id="open-source">
          <div className="library-copy">
            <div className="section-kicker">属于你的素材库</div>
            <h2>把你的声音偏好，<br /><span>留在自己的电脑里。</span></h2>
            <p>风格管理、MIDI DSL、鼓的 MIDI Key、One-shot 音色库和提示词，都可以在本地素材库里维护。你的创作习惯不需要重新解释给任何人。</p>
            <div className="library-points">
              <div><Icon icon="mdi:folder-music-outline" width="20" height="20" aria-hidden="true" /><span>自定义风格知识</span></div>
              <div><Icon icon="mdi:database-lock-outline" width="20" height="20" aria-hidden="true" /><span>数据本地保存</span></div>
              <div><Icon icon="mdi:source-branch" width="20" height="20" aria-hidden="true" /><span>开源，欢迎贡献</span></div>
            </div>
            <a className="text-link" href={GITHUB_URL} target="_blank" rel="noreferrer">了解项目结构 <Icon icon="mdi:arrow-right" width="17" height="17" aria-hidden="true" /></a>
          </div>
          <div className="library-shot-wrap">
            <div className="library-shot-frame">
              <img src={screens[0].src} alt="Beat Loop 本地素材库截图" />
            </div>
            <div className="library-note"><span className="note-line" /><span>风格管理<br /><small>和你的创作经验一起成长</small></span></div>
          </div>
        </section>

        <section className="gallery-section" aria-labelledby="gallery-title">
          <div className="gallery-head">
            <div>
              <div className="section-kicker">真实界面</div>
              <h2 id="gallery-title">打开软件，马上开始。</h2>
            </div>
            <p>所有截图都来自 Beat Loop 当前桌面版。点击卡片可以放大查看。</p>
          </div>
          <div className="gallery-tabs" role="tablist" aria-label="产品截图">
            {screens.map((screen) => (
              <button key={screen.id} className={`gallery-tab ${activeScreen === screen.id ? "is-active" : ""}`} type="button" role="tab" aria-selected={activeScreen === screen.id} onClick={() => setActiveScreen(screen.id)}>
                <span>{screen.label}</span><Icon icon="mdi:arrow-top-right" width="15" height="15" aria-hidden="true" />
              </button>
            ))}
          </div>
          <button className="gallery-main-shot" type="button" onClick={() => setLightbox(active)} aria-label={`放大查看${active.label}`}>
            <img src={active.src} alt={`${active.label}详细截图`} />
            <span className="gallery-overlay"><Icon icon="mdi:magnify-plus-outline" width="18" height="18" aria-hidden="true" /> 放大查看</span>
          </button>
          <div className="gallery-caption"><strong>{active.label}</strong><span>{active.caption}</span></div>
        </section>

        <section className="open-section">
          <div className="open-card">
            <div>
              <div className="section-kicker">开源 · 免费 · 本地优先</div>
              <h2>下一条 Beat，<br /><span>从你的电脑开始。</span></h2>
              <p>下载桌面版，配置你自己的 API Key，马上开始寻找灵感。</p>
            </div>
            <div className="open-actions">
              <ActionLink href={RELEASES_URL} icon="mdi:download" variant="primary">下载桌面版</ActionLink>
              <ActionLink href={GITHUB_URL} icon="mdi:github" variant="ghost">在 GitHub 上查看</ActionLink>
            </div>
          </div>
        </section>
      </main>

      <footer className="site-footer">
        <Logo compact />
        <p>为还没写出来的 Beat，留一点空间。</p>
        <div className="footer-links"><a href={GITHUB_URL} target="_blank" rel="noreferrer">GitHub</a><a href={RELEASES_URL} target="_blank" rel="noreferrer">Releases</a><a href="#top">回到顶部 <Icon icon="mdi:arrow-up" width="14" height="14" aria-hidden="true" /></a></div>
      </footer>

      {lightbox ? (
        <div className="lightbox" role="dialog" aria-modal="true" aria-label={`${lightbox.label}大图`} onClick={() => setLightbox(null)}>
          <button className="lightbox-close" type="button" onClick={() => setLightbox(null)} aria-label="关闭大图"><Icon icon="mdi:close" width="21" height="21" aria-hidden="true" /></button>
          <div className="lightbox-content" onClick={(event) => event.stopPropagation()}>
            <img src={lightbox.src} alt={`${lightbox.label}大图`} />
            <div><strong>{lightbox.label}</strong><span>{lightbox.caption}</span></div>
          </div>
        </div>
      ) : null}
    </div>
  );
}

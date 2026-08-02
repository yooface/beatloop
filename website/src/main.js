import "iconify-icon";

const iconData = {
  "solar:moon-stars-linear": '<g fill="none"><path stroke="currentColor" d="M19.9 2.307a.483.483 0 0 0-.9 0l-.43 1.095a.48.48 0 0 1-.272.274l-1.091.432a.486.486 0 0 0 0 .903l1.091.432a.48.48 0 0 1 .272.273L19 6.81c.162.41.74.41.9 0l.43-1.095a.48.48 0 0 1 .273-.273l1.091-.432a.486.486 0 0 0 0-.903l-1.091-.432a.48.48 0 0 1-.273-.274zM16.033 8.13a.483.483 0 0 0-.9 0l-.157.399a.48.48 0 0 1-.272.273l-.398.158a.486.486 0 0 0 0 .903l.398.157c.125.05.223.148.272.274l.157.399c.161.41.739.41.9 0l.157-.4a.48.48 0 0 1 .272-.273l.398-.157a.486.486 0 0 0 0-.903l-.398-.158a.48.48 0 0 1-.272-.273z"/><path fill="currentColor" d="m21.067 11.857l-.642-.388zM12 21.25A9.25 9.25 0 0 1 2.75 12h-1.5c0 5.937 4.813 10.75 10.75 10.75zM2.75 12A9.25 9.25 0 0 1 12 2.75v-1.5C6.063 1.25 1.25 6.063 1.25 12zm12.75 2.25A5.75 5.75 0 0 1 9.75 8.5h-1.5a7.25 7.25 0 0 0 7.25 7.25z"/></g>',
  "solar:sun-2-linear": '<g fill="none" stroke="currentColor" stroke-width="1.5"><circle cx="12" cy="12" r="5"/><path stroke-linecap="round" d="M12 2v2m0 16v2M4 12H2m20 0h-2m-.222-7.777l-2.222 2.031M4.222 4.223l2.222 2.031m0 11.302l-2.222 2.222m15.556-.001l-2.222-2.222"/></g>',
  "solar:arrow-right-up-linear": '<path fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="1.5" d="M6 18L18 6m0 0H9m9 0v9"/>',
  "solar:magnifer-zoom-in-linear": '<g fill="none" stroke="currentColor" stroke-width="1.5"><circle cx="11.5" cy="11.5" r="9.5"/><path stroke-linecap="round" d="M18.5 18.5L22 22M9 11.5h2.5m0 0H14m-2.5 0V14m0-2.5V9"/></g>',
  "solar:widget-4-linear": '<path fill="none" stroke="currentColor" stroke-width="1.5" d="M2.5 6.5c0-1.886 0-2.828.586-3.414S4.614 2.5 6.5 2.5s2.828 0 3.414.586s.586 1.528.586 3.414v11c0 1.886 0 2.828-.586 3.414S8.386 21.5 6.5 21.5s-2.828 0-3.414-.586S2.5 19.386 2.5 17.5zm11 9c0-1.886 0-2.828.586-3.414s1.528-.586 3.414-.586s2.828 0 3.414.586s.586 1.528.586 3.414v2c0 1.886 0 2.828-.586 3.414s-1.528.586-3.414.586s-2.828 0-3.414-.586s-.586-1.528-.586-3.414zm0-10c0-.932 0-1.398.152-1.765a2 2 0 0 1 1.083-1.083c.367-.152.833-.152 1.765-.152h2c.932 0 1.398 0 1.765.152a2 2 0 0 1 1.083 1.083c.152.367.152.833.152 1.765s0 1.398-.152 1.765a2 2 0 0 1-1.083 1.083c-.367.152-.833.152-1.765.152h-2c-.932 0-1.398 0-1.765-.152a2 2 0 0 1-1.083-1.083C13.5 6.898 13.5 6.432 13.5 5.5Z"/>',
  "solar:tuning-2-linear": '<g fill="none" stroke="currentColor" stroke-width="1.5"><path d="M9.5 14a3 3 0 1 1 0 6a3 3 0 0 1 0-6Zm5-10a3 3 0 1 0 0 6a3 3 0 0 0 0-6Z"/><path stroke-linecap="round" d="M15 16.959h7m-13-10H2m0 10h2m18-10h-2"/></g>',
  "solar:soundwave-linear": '<path fill="none" stroke="currentColor" stroke-linecap="round" stroke-width="1.5" d="M12 4v16m4-13v10M8 7v10m12-6v2M4 11v2"/>',
  "solar:arrow-up-linear": '<path fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="1.5" d="M12 20V4m0 0l6 6m-6-6l-6 6"/>',
  "solar:close-circle-linear": '<g fill="none" stroke="currentColor" stroke-width="1.5"><circle cx="12" cy="12" r="10"/><path stroke-linecap="round" d="m14.5 9.5l-5 5m0-5l5 5"/></g>',
  "solar:key-square-linear": '<g fill="none" stroke="currentColor" stroke-width="1.5"><path stroke-linejoin="round" d="M14.208 13.552A3.784 3.784 0 0 0 18 9.776A3.784 3.784 0 0 0 14.208 6a3.784 3.784 0 0 0-3.791 3.776c0 .966.44 1.669.44 1.669L6.274 16.01c-.206.205-.494.738 0 1.23l.529.526c.205.176.723.422 1.146 0l.617-.614c.617.614 1.323.263 1.587-.088c.441-.615-.088-1.23-.088-1.23l.177-.175c.846.843 1.587.351 1.851 0c.441-.615 0-1.23 0-1.23c-.176-.351-.529-.351-.088-.79l.53-.527c.422.351 1.292.44 1.674.44Z"/><path d="M2 12c0-4.714 0-7.071 1.464-8.536C4.93 2 7.286 2 12 2s7.071 0 8.535 1.464C22 4.93 22 7.286 22 12s0 7.071-1.465 8.535C19.072 22 16.714 22 12 22s-7.071 0-8.536-1.465C2 19.072 2 16.714 2 12Z"/></g>',
  "mdi:github": '<path fill="currentColor" d="M12 2A10 10 0 0 0 2 12c0 4.42 2.87 8.17 6.84 9.5c.5.08.66-.23.66-.5v-1.69c-2.77.6-3.36-1.34-3.36-1.34c-.46-1.16-1.11-1.47-1.11-1.47c-.91-.62.07-.6.07-.6c1 .07 1.53 1.03 1.53 1.03c.87 1.52 2.34 1.07 2.91.83c.09-.65.35-1.09.63-1.34c-2.22-.25-4.55-1.11-4.55-4.92c0-1.11.38-2 1.03-2.71c-.1-.25-.45-1.29.1-2.64c0 0 .84-.27 2.75 1.02c.79-.22 1.65-.33 2.5-.33s1.71.11 2.5.33c1.91-1.29 2.75-1.02 2.75-1.02c.55 1.35.2 2.39.1 2.64c.65.71 1.03 1.6 1.03 2.71c0 3.82-2.34 4.66-4.57 4.91c.36.31.69.92.69 1.85V21c0 .27.16.59.67.5C19.14 20.16 22 16.42 22 12A10 10 0 0 0 12 2"/>',
};

const IconifyIcon = customElements.get("iconify-icon");
Object.entries(iconData).forEach(([name, body]) => IconifyIcon?.addIcon(name, { body, width: 24, height: 24 }));
IconifyIcon?.loadIcons(Object.keys(iconData));
document.querySelectorAll("iconify-icon").forEach((icon) => {
  icon.setAttribute("noobserver", "");
  icon.stopObserver?.();
});

const themeToggle = document.querySelector("[data-theme-toggle]");
const themeIcon = themeToggle.querySelector("iconify-icon");
const themeMeta = document.querySelector('meta[name="theme-color"]');
const themeKey = "beat-loop-theme";

const screenshots = {
  inspiration: {
    titleKey: "lightbox.inspirationTitle",
    captionKey: "lightbox.inspirationCaption",
    light: "/assets/home-beat-inspiration-light.webp",
    dark: "/assets/full-beat-dark.webp",
  },
  library: {
    titleKey: "lightbox.libraryTitle",
    captionKey: "lightbox.libraryCaption",
    light: "/assets/local-library-light.webp",
    dark: "/assets/local-library-dark.webp",
  },
  "library-reference-midi": {
    titleKey: "lightbox.referenceMidiTitle",
    captionKey: "lightbox.referenceMidiCaption",
    light: "/assets/local-library-reference-midi-light.webp",
    dark: "/assets/local-library-reference-midi-light.webp",
  },
  "library-drum-kit": {
    titleKey: "lightbox.drumKitTitle",
    captionKey: "lightbox.drumKitCaption",
    light: "/assets/local-library-drum-kit-light.webp",
    dark: "/assets/local-library-drum-kit-light.webp",
  },
  "library-oneshot": {
    titleKey: "lightbox.oneshotTitle",
    captionKey: "lightbox.oneshotCaption",
    light: "/assets/local-library-oneshot-light.webp",
    dark: "/assets/local-library-oneshot-light.webp",
  },
  history: {
    titleKey: "lightbox.historyTitle",
    captionKey: "lightbox.historyCaption",
    light: "/assets/generation-history-light.webp",
    dark: "/assets/generation-history-light.webp",
  },
  style: {
    titleKey: "lightbox.styleTitle",
    captionKey: "lightbox.styleCaption",
    light: "/assets/style-modal-light.webp",
    dark: "/assets/style-modal-dark.webp",
  },
  "full-beat": {
    titleKey: "lightbox.fullBeatTitle",
    captionKey: "lightbox.fullBeatCaption",
    light: "/assets/full-beat-dark.webp",
    dark: "/assets/full-beat-dark.webp",
  },
};

const translations = {
  zh: {
    "document.title": "Beat Loop — 选择风格，生成 Beat 灵感",
    "brand.home": "Beat Loop 首页",
    "nav.aria": "主导航",
    "nav.product": "产品",
    "nav.workflow": "工作流",
    "nav.library": "素材库",
    "nav.history": "生成历史",
    "nav.download": "下载",
    "actions.download": "免费下载",
    "actions.github": "查看 GitHub",
    "actions.zoom": "放大查看",
    "hero.title": "选择风格，生成 <em>Beat 灵感</em>",
    "hero.lead": "从风格库选择方向，调整 BPM、调式和小节数，生成多组 MIDI 灵感。试听、下载，或直接拖进 DAW 继续制作。",
    "hero.meta.platforms": "Windows / macOS",
    "hero.meta.version": "v0.1.4",
    "hero.meta.signup": "无需注册",
    "hero.productAria": "Beat Loop 主界面截图",
    "workflow.kicker": "使用方式",
    "workflow.title": "从选择开始，<br /><em>到拖进 DAW。</em>",
    "workflow.lead": "把创作决定留在你的手里，Beat Loop 负责把选择整理成可以马上试听的 MIDI 结果。",
    "workflow.step1.title": "选择风格",
    "workflow.step1.body": "从风格库选择 Trap、BoomBap、PluggnB 等方向，先确定这一条 Beat 的气质。",
    "workflow.step2.title": "调整参数",
    "workflow.step2.body": "设置 BPM、调式和小节数，按你的制作习惯调整生成范围。",
    "workflow.step3.title": "试听并继续制作",
    "workflow.step3.body": "一次获得多组 Beat 灵感，试听后下载 MIDI，或直接拖进 DAW 扩展成完整 Beat。",
    "agents.kicker": "模型接入",
    "agents.title": "选择熟悉的方式，<br /><em>开始你的 Beat。</em>",
    "agents.lead": "启动时自动检测本机可用的本地 Agent。已经安装 Codex CLI、Claude Code 或 OpenCode，可以直接在模型列表中选择；也可以配置 API Key，连接常用模型供应商。更多本地 Agent 工具还在适配。",
    "agents.codex": "检测本机安装状态，直接选择使用",
    "agents.claude": "本地 Agent 接入，适合持续创作",
    "agents.opencode": "检测到即可出现在模型列表中",
    "agents.apiKey": "填写密钥，获取可用模型列表",
    "agents.local": "本地",
    "agents.providers": "多供应商",
    "library.kicker": "本地素材库",
    "library.title": "把常用的声音，<br /><em>留在自己的电脑里。</em>",
    "library.lead": "风格管理、MIDI DSL、鼓的 MIDI Key、One-shot 音色库和生成提示词，都可以在本地素材库里维护。",
    "library.referenceTitle": "参考 MIDI",
    "library.referenceBody": "把常用的旋律和和弦参考整理起来",
    "library.drumTitle": "鼓组编排",
    "library.drumBody": "为每种风格配置对应的鼓 MIDI Kit",
    "library.oneshotTitle": "One-shot 音色库",
    "library.oneshotBody": "按用途、乐器和音源维护素材",
    "history.kicker": "生成历史",
    "history.title": "每一次生成，<br /><em>都可以回看。</em>",
    "history.lead": "生成过的风格、调式、BPM 和和弦走向都会留在历史记录里，随时回看、试听或下载。",
    "showcase.kicker": "产品界面",
    "showcase.title": "每一步，<em>都为制作服务。</em>",
    "showcase.lead": "从风格选择，到完整 Beat，制作流程顺着页面自然展开。",
    "showcase.styleTitle": "选择风格",
    "showcase.styleBody": "从风格库快速确定创作方向",
    "showcase.fullBeatTitle": "完整 Beat",
    "showcase.fullBeatBody": "从一条灵感继续扩展编曲草图",
    "download.kicker": "现在就开始",
    "download.title": "下一条 Beat，<br /><em>从你的选择开始。</em>",
    "download.lead": "下载桌面版，配置自己的 API Key，打开 Beat Loop 后即可开始制作。",
    "download.platformsAria": "选择系统下载",
    "download.windows": "Windows",
    "download.macArm": "Mac · Apple 芯片",
    "download.macIntel": "Mac · Intel",
    "footer.tagline": "为每一次制作，留一条可以继续的路。",
    "footer.top": "回到顶部",
    "lightbox.inspirationTitle": "Beat 灵感",
    "lightbox.inspirationCaption": "选择风格与参数，一次生成多组 MIDI 灵感",
    "lightbox.libraryTitle": "本地素材库",
    "lightbox.libraryCaption": "风格、MIDI DSL 和 One-shot 都可以在本地管理",
    "lightbox.referenceMidiTitle": "参考 MIDI",
    "lightbox.referenceMidiCaption": "把常用的旋律和和弦参考整理起来",
    "lightbox.drumKitTitle": "鼓组编排",
    "lightbox.drumKitCaption": "为每种风格配置对应的鼓 MIDI Kit",
    "lightbox.oneshotTitle": "One-shot 音色库",
    "lightbox.oneshotCaption": "按用途、乐器和音源维护素材",
    "lightbox.historyTitle": "生成历史",
    "lightbox.historyCaption": "回看、试听或下载过去的生成记录",
    "lightbox.styleTitle": "选择风格",
    "lightbox.styleCaption": "从风格库快速确定创作方向",
    "lightbox.fullBeatTitle": "完整 Beat",
    "lightbox.fullBeatCaption": "从一条灵感继续扩展编曲草图",
    "lightbox.libraryAria": "放大查看本地素材库总览",
    "lightbox.referenceMidiAria": "放大查看参考 MIDI 管理截图",
    "lightbox.drumKitAria": "放大查看鼓组编排截图",
    "lightbox.oneshotAria": "放大查看 One-shot 音色库截图",
    "lightbox.historyAria": "放大查看生成历史截图",
    "lightbox.styleAria": "放大查看风格选择截图",
    "lightbox.fullBeatAria": "放大查看完整 Beat 截图",
    "lightbox.close": "关闭截图",
    "lightbox.dialog": "产品截图大图",
    "theme.nextDark": "切换到暗色主题",
    "theme.nextLight": "切换到明亮主题",
    "language.switchToEn": "切换到英文",
    "language.switchToZh": "切换到中文",
  },
  en: {
    "document.title": "Beat Loop — Choose a style, make Beat ideas",
    "brand.home": "Beat Loop home",
    "nav.aria": "Primary navigation",
    "nav.product": "Product",
    "nav.workflow": "Workflow",
    "nav.library": "Library",
    "nav.history": "History",
    "nav.download": "Download",
    "actions.download": "Free download",
    "actions.github": "View GitHub",
    "actions.zoom": "View larger",
    "hero.title": "Choose a style, make <em>Beat ideas</em>",
    "hero.lead": "Choose a direction from the style library, adjust BPM, key and bar count, then create MIDI ideas to audition, download or drag into your DAW.",
    "hero.meta.platforms": "Windows / macOS",
    "hero.meta.version": "v0.1.4",
    "hero.meta.signup": "No sign-up",
    "hero.productAria": "Beat Loop main interface screenshot",
    "workflow.kicker": "How it works",
    "workflow.title": "Start with a choice,<br /><em>then drag into your DAW.</em>",
    "workflow.lead": "You make the creative decisions. Beat Loop turns those choices into MIDI you can audition right away.",
    "workflow.step1.title": "Choose a style",
    "workflow.step1.body": "Pick a direction such as Trap, BoomBap or PluggnB from the style library to set the feel of your Beat.",
    "workflow.step2.title": "Adjust parameters",
    "workflow.step2.body": "Set the BPM, key and bar count to match the way you like to work.",
    "workflow.step3.title": "Audition and keep working",
    "workflow.step3.body": "Get several Beat ideas at once, audition them, download the MIDI or drag it into your DAW to build out the arrangement.",
    "agents.kicker": "Model access",
    "agents.title": "Choose the way you work,<br /><em>start your Beat.</em>",
    "agents.lead": "Beat Loop checks for local Agents when it starts. If Codex CLI, Claude Code or OpenCode is installed, it appears in the model list; you can also add an API Key for common model providers. More local Agent tools are being added.",
    "agents.codex": "Detected on this computer and ready to select",
    "agents.claude": "Local Agent access for ongoing work",
    "agents.opencode": "Appears in the model list when detected",
    "agents.apiKey": "Add a key and fetch available models",
    "agents.local": "Local",
    "agents.providers": "Providers",
    "library.kicker": "Local library",
    "library.title": "Keep the sounds you use,<br /><em>on your own computer.</em>",
    "library.lead": "Maintain styles, MIDI DSL, drum MIDI Keys, One-shot samples and generation prompts in the local library.",
    "library.referenceTitle": "Reference MIDI",
    "library.referenceBody": "Keep useful melody and chord references together",
    "library.drumTitle": "Drum patterns",
    "library.drumBody": "Set the matching drum MIDI Kit for each style",
    "library.oneshotTitle": "One-shot library",
    "library.oneshotBody": "Organize sounds by use, instrument and source",
    "history.kicker": "Generation history",
    "history.title": "Every generation,<br /><em>ready to revisit.</em>",
    "history.lead": "Styles, keys, BPM, and chord progressions from past generations stay in your history, ready to revisit, audition or download.",
    "showcase.kicker": "The product",
    "showcase.title": "Every step,<br /><em>serves the work.</em>",
    "showcase.lead": "From choosing a style to a complete Beat, the making process unfolds naturally across the workspace.",
    "showcase.styleTitle": "Choose a style",
    "showcase.styleBody": "Set a direction quickly from the style library",
    "showcase.fullBeatTitle": "Complete Beat",
    "showcase.fullBeatBody": "Extend an idea into an arrangement sketch",
    "download.kicker": "Get started",
    "download.title": "Your next Beat,<br /><em>starts with your choices.</em>",
    "download.lead": "Download the desktop app, add your API Key, and open Beat Loop to start making.",
    "download.platformsAria": "Choose a download for your system",
    "download.windows": "Windows",
    "download.macArm": "Mac · Apple Silicon",
    "download.macIntel": "Mac · Intel",
    "footer.tagline": "A clear next step for every session.",
    "footer.top": "Back to top",
    "lightbox.inspirationTitle": "Beat ideas",
    "lightbox.inspirationCaption": "Choose a style and parameters, then create several MIDI ideas",
    "lightbox.libraryTitle": "Local library",
    "lightbox.libraryCaption": "Manage styles, MIDI DSL and One-shot sounds locally",
    "lightbox.referenceMidiTitle": "Reference MIDI",
    "lightbox.referenceMidiCaption": "Keep useful melody and chord references together",
    "lightbox.drumKitTitle": "Drum patterns",
    "lightbox.drumKitCaption": "Set the matching drum MIDI Kit for each style",
    "lightbox.oneshotTitle": "One-shot library",
    "lightbox.oneshotCaption": "Organize sounds by use, instrument and source",
    "lightbox.historyTitle": "Generation history",
    "lightbox.historyCaption": "Revisit, audition or download past generations",
    "lightbox.styleTitle": "Choose a style",
    "lightbox.styleCaption": "Set a direction quickly from the style library",
    "lightbox.fullBeatTitle": "Complete Beat",
    "lightbox.fullBeatCaption": "Extend an idea into an arrangement sketch",
    "lightbox.libraryAria": "View the local library overview",
    "lightbox.referenceMidiAria": "View the reference MIDI screenshot",
    "lightbox.drumKitAria": "View the drum pattern screenshot",
    "lightbox.oneshotAria": "View the One-shot library screenshot",
    "lightbox.historyAria": "View the generation history screenshot",
    "lightbox.styleAria": "View the style selection screenshot",
    "lightbox.fullBeatAria": "View the complete Beat screenshot",
    "lightbox.close": "Close screenshot",
    "lightbox.dialog": "Product screenshot",
    "theme.nextDark": "Switch to dark theme",
    "theme.nextLight": "Switch to light theme",
    "language.switchToEn": "Switch to English",
    "language.switchToZh": "切换到中文",
  },
};

const languageToggle = document.querySelector("[data-language-toggle]");
const languageKey = "beat-loop-language";
let currentLanguage = "zh";

function translate(key) {
  return translations[currentLanguage][key] ?? translations.zh[key] ?? key;
}

function getInitialLanguage() {
  const saved = window.localStorage.getItem(languageKey);
  return saved === "en" || saved === "zh" ? saved : "zh";
}

function updateThemeLabel() {
  const next = document.documentElement.dataset.theme === "dark" ? "theme.nextLight" : "theme.nextDark";
  themeToggle.setAttribute("aria-label", translate(next));
}

function setLanguage(language) {
  currentLanguage = language === "en" ? "en" : "zh";
  document.documentElement.lang = currentLanguage === "en" ? "en" : "zh-CN";
  window.localStorage.setItem(languageKey, currentLanguage);
  document.title = translate("document.title");
  document.querySelectorAll("[data-i18n]").forEach((element) => {
    element.innerHTML = translate(element.dataset.i18n);
  });
  document.querySelectorAll("[data-i18n-aria-label]").forEach((element) => {
    element.setAttribute("aria-label", translate(element.dataset.i18nAriaLabel));
  });
  document.querySelector("[data-language-zh]")?.classList.toggle("is-active", currentLanguage === "zh");
  document.querySelector("[data-language-en]")?.classList.toggle("is-active", currentLanguage === "en");
  languageToggle.setAttribute("aria-label", translate(currentLanguage === "zh" ? "language.switchToEn" : "language.switchToZh"));
  updateThemeLabel();
}

function getInitialTheme() {
  const saved = window.localStorage.getItem(themeKey);
  if (saved === "light" || saved === "dark") return saved;
  return window.matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light";
}

function setTheme(theme) {
  document.documentElement.dataset.theme = theme;
  window.localStorage.setItem(themeKey, theme);
  updateThemeLabel();
  themeIcon.setAttribute("icon", theme === "dark" ? "solar:sun-2-linear" : "solar:moon-stars-linear");
  themeMeta.setAttribute("content", theme === "dark" ? "#101311" : "#ffffff");
  document.querySelectorAll("img[data-light][data-dark]").forEach((image) => {
    image.src = image.dataset[theme];
  });
}

setLanguage(getInitialLanguage());
setTheme(getInitialTheme());
themeToggle.addEventListener("click", () => {
  setTheme(document.documentElement.dataset.theme === "dark" ? "light" : "dark");
});
languageToggle.addEventListener("click", () => {
  setLanguage(currentLanguage === "zh" ? "en" : "zh");
});

const dialog = document.querySelector("[data-lightbox-dialog]");
const dialogImage = document.querySelector("[data-lightbox-image]");
const dialogTitle = document.querySelector("[data-lightbox-title]");
const dialogCaption = document.querySelector("[data-lightbox-caption]");

function openLightbox(id) {
  const item = screenshots[id];
  if (!item) return;
  const theme = document.documentElement.dataset.theme || "light";
  const title = translate(item.titleKey);
  const caption = translate(item.captionKey);
  dialogImage.src = item[theme];
  dialogImage.alt = `${title} screenshot`;
  dialogTitle.textContent = title;
  dialogCaption.textContent = caption;
  dialog.hidden = false;
  document.body.classList.add("is-lightbox-open");
  requestAnimationFrame(() => dialog.classList.add("is-open"));
}

function closeLightbox() {
  dialog.classList.remove("is-open");
  document.body.classList.remove("is-lightbox-open");
  window.setTimeout(() => {
    dialog.hidden = true;
  }, 180);
}

document.querySelectorAll("[data-lightbox]").forEach((button) => {
  button.addEventListener("click", () => openLightbox(button.dataset.lightbox));
});
document.querySelector("[data-lightbox-close]").addEventListener("click", closeLightbox);
dialog.addEventListener("click", (event) => {
  if (event.target === dialog) closeLightbox();
});
document.addEventListener("keydown", (event) => {
  if (event.key === "Escape" && !dialog.hidden) closeLightbox();
});

document.querySelectorAll('a[href^="#"]').forEach((link) => {
  link.addEventListener("click", (event) => {
    const id = link.getAttribute("href").slice(1);
    const target = document.getElementById(id);
    if (!target) return;
    event.preventDefault();
    target.scrollIntoView({ behavior: "smooth", block: "start" });
    window.history.replaceState(null, "", `#${id}`);
  });
});

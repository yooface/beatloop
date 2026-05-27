import { makeAutoObservable } from 'mobx';

export type ThemeMode = 'dark' | 'light';

const THEME_KEY = 'beat-inspiration-admin-theme';

function readInitialTheme(): ThemeMode {
  const saved = localStorage.getItem(THEME_KEY);
  if (saved === 'dark' || saved === 'light') return saved;
  return 'light';
}

class ThemeStore {
  mode: ThemeMode = readInitialTheme();

  constructor() {
    makeAutoObservable(this);
    this.applyTheme();
  }

  get isLight() {
    return this.mode === 'light';
  }

  setMode(mode: ThemeMode) {
    this.mode = mode;
    localStorage.setItem(THEME_KEY, mode);
    this.applyTheme();
  }

  toggle() {
    this.setMode(this.isLight ? 'dark' : 'light');
  }

  private applyTheme() {
    document.documentElement.dataset.theme = this.mode;
  }
}

export const themeStore = new ThemeStore();

import { makeAutoObservable } from 'mobx';

const TOKEN_KEY = 'beat-inspiration-token';
const USER_KEY = 'beat-inspiration-user';

interface UserInfo { id: number; email: string; nickname: string; }

class UserStore {
  token: string | null = null;
  user: UserInfo | null = null;
  loginOpen = false;

  constructor() {
    this.token = localStorage.getItem(TOKEN_KEY);
    try {
      const saved = localStorage.getItem(USER_KEY);
      if (saved) this.user = JSON.parse(saved);
    } catch { /* */ }
    makeAutoObservable(this);
  }

  get isLoggedIn() { return !!this.token && !!this.user; }

  get authHeaders(): Record<string, string> {
    return this.token ? { Authorization: `Bearer ${this.token}` } : {};
  }

  setLoginOpen(v: boolean) { this.loginOpen = v; }

  setAuth(token: string, user: UserInfo) {
    this.token = token;
    this.user = user;
    this.loginOpen = false;
    localStorage.setItem(TOKEN_KEY, token);
    localStorage.setItem(USER_KEY, JSON.stringify(user));
  }

  logout() {
    this.token = null;
    this.user = null;
    localStorage.removeItem(TOKEN_KEY);
    localStorage.removeItem(USER_KEY);
  }
}

export const userStore = new UserStore();

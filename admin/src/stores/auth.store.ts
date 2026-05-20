import { makeAutoObservable } from 'mobx';

const STORAGE_KEY = 'beat-inspiration-admin-key';

class AuthStore {
  key: string | null = null;
  authorized = false;

  constructor() {
    const saved = localStorage.getItem(STORAGE_KEY);
    if (saved) {
      this.key = saved;
      this.authorized = true;
    }
    makeAutoObservable(this);
  }

  login = (adminKey: string) => {
    this.key = adminKey;
    this.authorized = true;
    localStorage.setItem(STORAGE_KEY, adminKey);
  };

  logout = () => {
    this.key = null;
    this.authorized = false;
    localStorage.removeItem(STORAGE_KEY);
  };

  getKey = () => this.key || '';
}

export const authStore = new AuthStore();

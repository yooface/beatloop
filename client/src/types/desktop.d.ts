interface Window {
  beatLoopDesktop?: {
    theme: {
      set: (theme: 'dark' | 'light') => Promise<boolean>;
    };
    windowControls: {
      minimize: () => Promise<void>;
      toggleMaximize: () => Promise<boolean>;
      close: () => Promise<void>;
      onStateChange: (callback: (state: { maximized: boolean }) => void) => () => void;
    };
  };
}

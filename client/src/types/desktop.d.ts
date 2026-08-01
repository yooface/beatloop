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
    midi: {
      stage: (payload: { id?: string; fileName?: string; compositionPlan?: unknown; midiBytes?: number[] }) => Promise<{ token: string; fileName: string }>;
      startDrag: (token: string) => void;
      release: (token: string) => void;
    };
  };
}

interface Window {
  beatLoopDesktop?: {
    windowControls: {
      minimize: () => Promise<void>;
      toggleMaximize: () => Promise<boolean>;
      close: () => Promise<void>;
      onStateChange: (callback: (state: { maximized: boolean }) => void) => () => void;
    };
  };
}

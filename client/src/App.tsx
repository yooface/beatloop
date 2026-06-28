import { Suspense, lazy, useEffect } from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { ConfigProvider, theme as antTheme, Spin } from 'antd';
import { observer } from 'mobx-react-lite';
import Header from './components/layout/Header';
import LoginModal from './components/auth/LoginModal';
import BottomPlayer from './components/player/BottomPlayer';
import { historyStore, playerStore, themeStore } from './stores';
import './App.scss';

const Generator = lazy(() => import('./pages/Generator'));
const MidiIdeas = lazy(() => import('./pages/MidiIdeas'));
const HistoryPage = lazy(() => import('./pages/History'));
const Settings = lazy(() => import('./pages/Settings'));
const Register = lazy(() => import('./pages/Register'));
const ForgotPassword = lazy(() => import('./pages/ForgotPassword'));

const PageLoader = () => (
  <div style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', height: '70vh' }}>
    <Spin size="large" />
  </div>
);

function isTypingTarget(target: EventTarget | null) {
  if (!(target instanceof HTMLElement)) return false;
  const tagName = target.tagName.toLowerCase();
  return (
    target.isContentEditable ||
    tagName === 'input' ||
    tagName === 'textarea' ||
    tagName === 'select' ||
    target.closest('[contenteditable="true"]') !== null ||
    target.closest('.ant-select') !== null ||
    target.closest('.ant-slider') !== null
  );
}

const App = observer(function App() {
  const isLight = themeStore.isLight;

  useEffect(() => {
    historyStore.fetchPublicSettings().catch(() => {});
  }, []);

  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.code !== 'Space') return;
      if (event.repeat || event.ctrlKey || event.metaKey || event.altKey) return;
      if (isTypingTarget(event.target)) return;
      if (!playerStore.hasPlan || playerStore.isLoading) return;

      event.preventDefault();
      playerStore.toggle();
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, []);

  return (
    <ConfigProvider
      theme={{
        algorithm: isLight ? antTheme.defaultAlgorithm : antTheme.darkAlgorithm,
        token: {
          colorPrimary: isLight ? '#168E43' : '#1DB954',
          borderRadius: 6,
          colorBgContainer: isLight ? '#FFFFFF' : '#1E1E1E',
          colorBgLayout: isLight ? '#FFFFFF' : '#121212',
          colorText: isLight ? '#161915' : '#FFFFFF',
          colorTextSecondary: isLight ? '#51584F' : '#B3B3B3',
          colorBorder: isLight ? '#DADDD4' : '#333333',
        },
      }}
    >
      <BrowserRouter>
        <div className="app-shell">
          <Header />
          <div className="app-shell__main">
            <Suspense fallback={<PageLoader />}>
              <Routes>
                <Route path="/" element={<MidiIdeas />} />
                <Route path="/beat" element={historyStore.hideCompleteBeatMode ? <Navigate to="/" replace /> : <Generator />} />
                <Route path="/ideas" element={<Navigate to="/" replace />} />
                <Route path="/history" element={<HistoryPage />} />
                <Route path="/settings" element={<Settings />} />
                <Route path="/register" element={<Register />} />
                <Route path="/forgot-password" element={<ForgotPassword />} />
                <Route path="*" element={<Navigate to="/" replace />} />
              </Routes>
            </Suspense>
          </div>
          <BottomPlayer />
        </div>
        <LoginModal />
      </BrowserRouter>
    </ConfigProvider>
  );
});

export default App;

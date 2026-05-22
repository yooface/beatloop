import { Suspense, lazy } from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { ConfigProvider, theme as antTheme, Spin } from 'antd';
import Header from './components/layout/Header';
import LoginModal from './components/auth/LoginModal';
import './App.scss';

const Generator = lazy(() => import('./pages/Generator'));
const HistoryPage = lazy(() => import('./pages/History'));
const Settings = lazy(() => import('./pages/Settings'));
const Register = lazy(() => import('./pages/Register'));
const ForgotPassword = lazy(() => import('./pages/ForgotPassword'));

const PageLoader = () => (
  <div style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', height: '70vh' }}>
    <Spin size="large" />
  </div>
);

export default function App() {
  return (
    <ConfigProvider
      theme={{
        algorithm: antTheme.darkAlgorithm,
        token: {
          colorPrimary: '#1DB954',
          borderRadius: 6,
          colorBgContainer: '#1E1E1E',
          colorBgLayout: '#121212',
        },
      }}
    >
      <BrowserRouter>
        <Header />
        <Suspense fallback={<PageLoader />}>
          <Routes>
            <Route path="/" element={<Generator />} />
            <Route path="/history" element={<HistoryPage />} />
            <Route path="/settings" element={<Settings />} />
            <Route path="/register" element={<Register />} />
            <Route path="/forgot-password" element={<ForgotPassword />} />
            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        </Suspense>
        <LoginModal />
      </BrowserRouter>
    </ConfigProvider>
  );
}

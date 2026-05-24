import { useState, useEffect } from 'react';
import { Button, Input, message } from 'antd';
import { useNavigate, Link } from 'react-router-dom';
import { observer } from 'mobx-react-lite';
import { themeStore, userStore } from '../stores';
import logoDarkUrl from '../assets/images/logo_white.png';
import logoLightUrl from '../assets/images/logo.png';
import './ForgotPassword.scss';

const isValidEmail = (v: string) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v);
const isValidPassword = (v: string) => /^(?=.*[a-zA-Z])(?=.*\d)[^\s]{10,}$/.test(v);

const ForgotPassword = observer(function ForgotPassword() {
  const navigate = useNavigate();
  const logoUrl = themeStore.isLight ? logoLightUrl : logoDarkUrl;
  const [step, setStep] = useState<'email' | 'reset'>('email');
  const [email, setEmail] = useState('');
  const [code, setCode] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [codeSent, setCodeSent] = useState(false);
  const [countdown, setCountdown] = useState(0);
  const [sending, setSending] = useState(false);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (userStore.isLoggedIn) navigate('/', { replace: true });
  }, []);

  useEffect(() => {
    if (countdown > 0) {
      const t = setTimeout(() => setCountdown(c => c - 1), 1000);
      return () => clearTimeout(t);
    }
  }, [countdown]);

  const sendCode = async () => {
    if (!isValidEmail(email)) { message.warning('请输入有效邮箱地址'); return; }
    setSending(true);
    try {
      const resp = await fetch('/api/auth/send-code', {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email }),
      });
      const data = await resp.json();
      if (resp.ok) {
        setCodeSent(true);
        setCountdown(60);
        message.success('验证码已发送');
      } else {
        message.error(data.error || '发送失败');
      }
    } catch { message.error('网络错误'); }
    setSending(false);
  };

  const handleNext = () => {
    if (!isValidEmail(email)) { message.warning('请输入有效邮箱地址'); return; }
    if (!code) { message.warning('请输入验证码'); return; }
    setStep('reset');
  };

  const handleReset = async () => {
    if (!isValidPassword(newPassword)) { message.warning('密码至少10位，需包含字母和数字，不能有空格'); return; }
    if (newPassword !== confirmPassword) { message.warning('两次密码不一致'); return; }

    setLoading(true);
    try {
      const resp = await fetch('/api/auth/reset-password', {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, code, newPassword }),
      });
      const data = await resp.json();
      if (data.ok) {
        message.success('密码重置成功，请重新登录');
        navigate('/');
        setTimeout(() => userStore.setLoginOpen(true), 200);
      } else {
        message.error(data.error);
      }
    } catch { message.error('网络错误'); }
    setLoading(false);
  };

  return (
    <div className="forgot-page">
      <div className="forgot-page__card">
        <div className="forgot-page__brand">
          <img src={logoUrl} alt="Beat Loop" />
          <span className="forgot-page__brand-name">Beat Loop</span>
        </div>
        <h2 className="forgot-page__title">找回密码</h2>

        {step === 'email' && (
          <div className="forgot-page__fields">
            <p className="forgot-page__desc">请输入注册时使用的邮箱</p>

            <Input size="large" placeholder="邮箱地址" value={email}
              onChange={e => setEmail(e.target.value)} />

            <div className="forgot-page__code-row">
              <Input size="large" placeholder="验证码" value={code}
                onChange={e => setCode(e.target.value)} />
              <Button size="large" onClick={sendCode} loading={sending} disabled={countdown > 0}>
                {countdown > 0 ? `${countdown}s` : '获取验证码'}
              </Button>
            </div>

            <Button type="primary" block size="large" onClick={handleNext}>
              下一步
            </Button>
          </div>
        )}

        {step === 'reset' && (
          <div className="forgot-page__fields">
            <p className="forgot-page__desc">为 <strong>{email}</strong> 设置新密码</p>

            <Input.Password size="large" placeholder="新密码（至少10位，需包含字母和数字）" value={newPassword}
              onChange={e => setNewPassword(e.target.value)} />

            <Input.Password size="large" placeholder="确认新密码" value={confirmPassword}
              onChange={e => setConfirmPassword(e.target.value)}
              onPressEnter={handleReset} />

            <Button type="primary" block size="large" onClick={handleReset} loading={loading}>
              重置密码
            </Button>
          </div>
        )}

        <div className="forgot-page__footer">
          <Link to="/" onClick={() => setTimeout(() => userStore.setLoginOpen(true), 100)}>返回登录</Link>
        </div>
      </div>
    </div>
  );
});

export default ForgotPassword;

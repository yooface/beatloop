import { useState, useEffect } from 'react';
import { Modal, Input, Button, Space, message } from 'antd';
import { CloseOutlined } from '@ant-design/icons';
import { observer } from 'mobx-react-lite';
import { userStore } from '../../stores';
import logoUrl from '../../assets/images/logo_white.png';
import './LoginModal.scss';

type Step = 'email' | 'register' | 'login-password';

const LoginModal = observer(function LoginModal() {
  const [step, setStep] = useState<Step>('email');
  const [email, setEmail] = useState('');
  const [code, setCode] = useState('');
  const [password, setPassword] = useState('');
  const [nickname, setNickname] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [codeSent, setCodeSent] = useState(false);
  const [countdown, setCountdown] = useState(0);
  const [sending, setSending] = useState(false);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (countdown > 0) {
      const t = setTimeout(() => setCountdown(c => c - 1), 1000);
      return () => clearTimeout(t);
    }
  }, [countdown]);

  const handleClose = () => {
    userStore.setLoginOpen(false);
    setStep('email');
    setEmail(''); setCode(''); setPassword(''); setNickname(''); setConfirmPassword('');
    setCodeSent(false); setCountdown(0);
  };

  const sendCode = async () => {
    if (!email.includes('@')) { message.warning('请输入有效邮箱'); return; }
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
        message.success('验证码已发送，请查收邮件');
      } else {
        message.error(data.error || '发送失败');
      }
    } catch { message.error('网络错误'); }
    setSending(false);
  };

  const handleEmailNext = async () => {
    if (!code) { message.warning('请输入验证码'); return; }
    setLoading(true);
    try {
      const resp = await fetch('/api/auth/login', {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, code }),
      });
      const data = await resp.json();
      if (data.needRegister) {
        setStep('register');
      } else if (data.ok) {
        userStore.setAuth(data.token, data.user);
        message.success(`欢迎回来，${data.user.nickname}`);
        handleClose();
      } else {
        message.error(data.error);
      }
    } catch { message.error('网络错误'); }
    setLoading(false);
  };

  const handleRegister = async () => {
    if (!nickname.trim()) { message.warning('请输入昵称'); return; }
    if (password.length < 6) { message.warning('密码至少 6 位'); return; }
    if (password !== confirmPassword) { message.warning('两次密码不一致'); return; }
    setLoading(true);
    try {
      const resp = await fetch('/api/auth/register', {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, code, nickname: nickname.trim(), password }),
      });
      const data = await resp.json();
      if (data.ok) {
        userStore.setAuth(data.token, data.user);
        message.success('注册成功！');
        handleClose();
      } else {
        message.error(data.error);
      }
    } catch { message.error('网络错误'); }
    setLoading(false);
  };

  const handlePasswordLogin = async () => {
    if (!password) { message.warning('请输入密码'); return; }
    setLoading(true);
    try {
      const resp = await fetch('/api/auth/login', {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, password }),
      });
      const data = await resp.json();
      if (data.ok) {
        userStore.setAuth(data.token, data.user);
        message.success(`欢迎回来，${data.user.nickname}`);
        handleClose();
      } else {
        message.error(data.error);
      }
    } catch { message.error('网络错误'); }
    setLoading(false);
  };

  return (
    <Modal open={userStore.loginOpen} onCancel={handleClose} footer={null} width={400} centered destroyOnClose
      closable={false}>
      <div className="login-modal">
        <div className="login-modal__close" onClick={handleClose}><CloseOutlined /></div>
        <div className="login-modal__logo">
          <img src={logoUrl} alt="Beat Loop" />
        </div>
        <div className="login-modal__title">{step === 'register' ? '注册账号' : '登录 Beat Loop'}</div>
        {step === 'email' && (
          <Space direction="vertical" style={{ width: '100%' }} size="middle">
            <Input size="large" placeholder="邮箱地址" value={email}
              onChange={e => setEmail(e.target.value)} />
            <div style={{ display: 'flex', gap: 8 }}>
              <Input size="large" placeholder="验证码" value={code}
                onChange={e => setCode(e.target.value)} onPressEnter={handleEmailNext} style={{ flex: 1 }} />
              <Button size="large" onClick={sendCode} loading={sending} disabled={countdown > 0}>
                {countdown > 0 ? `${countdown}s` : '发送验证码'}
              </Button>
            </div>
            <Button type="primary" block size="large" onClick={handleEmailNext} loading={loading}>
              登录 / 注册
            </Button>
            <div style={{ textAlign: 'center' }}>
              <Button type="link" onClick={() => setStep('login-password')}>使用密码登录</Button>
            </div>
            <div className="login-modal__hint">
              输入邮箱和验证码，已注册用户自动登录，<br />未注册用户将引导完成注册
            </div>
            {codeSent && (
              <div className="login-modal__hint" style={{ color: '#faad14', marginTop: 4 }}>
                没收到邮件？请检查垃圾邮件箱
              </div>
            )}
          </Space>
        )}

        {step === 'login-password' && (
          <Space direction="vertical" style={{ width: '100%' }} size="middle">
            <Input size="large" placeholder="邮箱地址" value={email}
              onChange={e => setEmail(e.target.value)} />
            <Input.Password size="large" placeholder="密码" value={password}
              onChange={e => setPassword(e.target.value)} onPressEnter={handlePasswordLogin} />
            <Button type="primary" block size="large" onClick={handlePasswordLogin} loading={loading}>登录</Button>
            <div style={{ textAlign: 'center' }}>
              <Button type="link" onClick={() => setStep('email')}>使用验证码登录</Button>
            </div>
          </Space>
        )}

        {step === 'register' && (
          <Space direction="vertical" style={{ width: '100%' }} size="middle">
            <div style={{ color: '#999', fontSize: 13 }}>{email}</div>
            <Input size="large" placeholder="设置昵称" value={nickname}
              onChange={e => setNickname(e.target.value)} />
            <Input.Password size="large" placeholder="设置密码（至少 6 位）" value={password}
              onChange={e => setPassword(e.target.value)} />
            <Input.Password size="large" placeholder="确认密码" value={confirmPassword}
              onChange={e => setConfirmPassword(e.target.value)} onPressEnter={handleRegister} />
            <Button type="primary" block size="large" onClick={handleRegister} loading={loading}>完成注册</Button>
          </Space>
        )}
      </div>
    </Modal>
  );
});

export default LoginModal;

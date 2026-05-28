import { useState, useEffect, useCallback } from 'react';
import { Modal, Input, Button, Checkbox, message } from 'antd';
import { CloseOutlined } from '@ant-design/icons';
import { observer } from 'mobx-react-lite';
import { useNavigate } from 'react-router-dom';
import { userStore } from '../../stores';
import logoUrl from '../../assets/images/logo_white.png';
import './LoginModal.scss';

type LoginMode = 'password' | 'code';

const REMEMBER_KEY = 'beat-inspiration-remembered-email';
const isValidEmail = (v: string) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v);

const LoginModal = observer(function LoginModal() {
  const navigate = useNavigate();
  const [mode, setMode] = useState<LoginMode>('password');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [code, setCode] = useState('');
  const [rememberMe, setRememberMe] = useState(false);
  const [codeSent, setCodeSent] = useState(false);
  const [countdown, setCountdown] = useState(0);
  const [sending, setSending] = useState(false);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    const remembered = localStorage.getItem(REMEMBER_KEY);
    if (remembered) {
      setEmail(remembered);
      setRememberMe(true);
    }
  }, []);

  useEffect(() => {
    if (countdown > 0) {
      const t = setTimeout(() => setCountdown(c => c - 1), 1000);
      return () => clearTimeout(t);
    }
  }, [countdown]);

  const handleClose = () => {
    userStore.setLoginOpen(false);
    setMode('password');
    setEmail(''); setPassword(''); setCode('');
    setCodeSent(false); setCountdown(0);
  };

  const handleRememberChange = useCallback((checked: boolean) => {
    setRememberMe(checked);
    if (checked && email) {
      localStorage.setItem(REMEMBER_KEY, email);
    } else {
      localStorage.removeItem(REMEMBER_KEY);
    }
  }, [email]);

  const saveRememberedEmail = () => {
    if (rememberMe && email) {
      localStorage.setItem(REMEMBER_KEY, email);
    }
  };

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

  const handleCodeLogin = async () => {
    if (!isValidEmail(email)) { message.warning('请输入有效邮箱地址'); return; }
    if (!code) { message.warning('请输入验证码'); return; }
    setLoading(true);
    try {
      const resp = await fetch('/api/auth/login', {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, code }),
      });
      const data = await resp.json();
      if (data.needRegister) {
        handleClose();
        navigate('/register', { state: { email } });
      } else if (data.ok) {
        userStore.setAuth(data.token, data.user);
        saveRememberedEmail();
        message.success(`欢迎回来，${data.user.nickname}`);
        handleClose();
      } else {
        message.error(data.error);
      }
    } catch { message.error('网络错误'); }
    setLoading(false);
  };

  const handlePasswordLogin = async () => {
    if (!isValidEmail(email)) { message.warning('请输入有效邮箱地址'); return; }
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
        saveRememberedEmail();
        message.success(`欢迎回来，${data.user.nickname}`);
        handleClose();
      } else {
        message.error(data.error);
      }
    } catch { message.error('网络错误'); }
    setLoading(false);
  };

  return (
    <Modal open={userStore.loginOpen} onCancel={handleClose} footer={null} width={400} centered destroyOnHidden
      closable={false}>
      <div className="login-modal">
        <div className="login-modal__close" onClick={handleClose}><CloseOutlined /></div>

        {/* <div className="login-modal__brand">
          <img src={logoUrl} alt="Beat Loop" />
          <span className="login-modal__brand-name">Beat Loop</span>
        </div> */}

        <div className="login-modal__header">
          <span className="login-modal__title">登录</span>
          <span className="login-modal__register-hint">
            没有账号？<Button type="link" onClick={() => { handleClose(); navigate('/register'); }}>点此注册</Button>
          </span>
        </div>

        <div className="login-modal__fields">
          <Input size="large" placeholder="邮箱地址" value={email}
            onChange={e => setEmail(e.target.value)} />

          {mode === 'password' ? (
            <Input.Password size="large" placeholder="密码" value={password}
              onChange={e => setPassword(e.target.value)} onPressEnter={handlePasswordLogin} />
          ) : (
            <div className="login-modal__code-row">
              <Input size="large" placeholder="验证码" value={code}
                onChange={e => setCode(e.target.value)} onPressEnter={handleCodeLogin} />
              <Button size="large" onClick={sendCode} loading={sending} disabled={countdown > 0}>
                {countdown > 0 ? `${countdown}s` : '获取验证码'}
              </Button>
            </div>
          )}

          <div className="login-modal__options">
            <Checkbox checked={rememberMe} onChange={e => handleRememberChange(e.target.checked)}>
              <span className="login-modal__options-text">记住我</span>
            </Checkbox>
            <Button type="link" className="login-modal__mode-switch" onClick={() => { setMode(mode === 'password' ? 'code' : 'password'); setCode(''); setCodeSent(false); }}>
              {mode === 'password' ? '邮箱验证码登录' : '密码登录'}
            </Button>
          </div>

          <Button type="primary" block size="large" onClick={mode === 'password' ? handlePasswordLogin : handleCodeLogin} loading={loading}>
            {mode === 'password' ? '登录' : '验证码登录'}
          </Button>
        </div>

        <div className="login-modal__footer">
          <Button type="link" onClick={() => { handleClose(); navigate('/forgot-password'); }}>
            忘记密码？
          </Button>
        </div>

        {mode === 'code' && codeSent && (
          <div className="login-modal__hint">没收到邮件？请检查垃圾邮件箱</div>
        )}
      </div>
    </Modal>
  );
});

export default LoginModal;

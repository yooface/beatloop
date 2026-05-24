import { useState, useEffect } from 'react';
import { Button, Input, message } from 'antd';
import { useNavigate, useLocation, Link } from 'react-router-dom';
import { observer } from 'mobx-react-lite';
import { themeStore, userStore } from '../stores';
import logoDarkUrl from '../assets/images/logo_white.png';
import logoLightUrl from '../assets/images/logo.png';
import './Register.scss';

const isValidEmail = (v: string) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v);
const isValidPassword = (v: string) => /^(?=.*[a-zA-Z])(?=.*\d)[^\s]{10,}$/.test(v);

const Register = observer(function Register() {
  const navigate = useNavigate();
  const location = useLocation();
  const logoUrl = themeStore.isLight ? logoLightUrl : logoDarkUrl;
  const [email, setEmail] = useState((location.state as any)?.email || '');
  const [nickname, setNickname] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [code, setCode] = useState('');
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

  const handleRegister = async () => {
    if (!isValidEmail(email)) { message.warning('请输入有效邮箱地址'); return; }
    if (!nickname.trim()) { message.warning('请输入昵称'); return; }
    if (!isValidPassword(password)) { message.warning('密码至少10位，需包含字母和数字，不能有空格'); return; }
    if (password !== confirmPassword) { message.warning('两次密码不一致'); return; }
    if (!code) { message.warning('请输入验证码'); return; }

    setLoading(true);
    try {
      const resp = await fetch('/api/auth/register', {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, nickname: nickname.trim(), password, code }),
      });
      const data = await resp.json();
      if (data.ok) {
        userStore.setAuth(data.token, data.user);
        message.success('注册成功！');
        navigate('/', { replace: true });
      } else {
        message.error(data.error);
      }
    } catch { message.error('网络错误'); }
    setLoading(false);
  };

  return (
    <div className="register-page">
      <div className="register-page__card">
        <div className="register-page__brand">
          <img src={logoUrl} alt="Beat Loop" />
          <span className="register-page__brand-name">Beat Loop</span>
        </div>
        <h2 className="register-page__title">创建账号</h2>

        <div className="register-page__fields">
          <Input size="large" placeholder="邮箱地址" value={email}
            onChange={e => setEmail(e.target.value)} />

          <Input size="large" placeholder="昵称" value={nickname}
            onChange={e => setNickname(e.target.value)} />

          <Input.Password size="large" placeholder="密码（至少10位，需包含字母和数字）" value={password}
            onChange={e => setPassword(e.target.value)} />

          <Input.Password size="large" placeholder="确认密码" value={confirmPassword}
            onChange={e => setConfirmPassword(e.target.value)}
            onPressEnter={handleRegister} />

          <div className="register-page__code-row">
            <Input size="large" placeholder="验证码" value={code}
              onChange={e => setCode(e.target.value)} onPressEnter={handleRegister} />
            <Button size="large" onClick={sendCode} loading={sending} disabled={countdown > 0}>
              {countdown > 0 ? `${countdown}s` : '获取验证码'}
            </Button>
          </div>

          <Button type="primary" block size="large" onClick={handleRegister} loading={loading}>
            注册
          </Button>
        </div>

        <div className="register-page__footer">
          已有账号？
          <Link to="/" onClick={() => userStore.setLoginOpen(true)}>立即登录</Link>
        </div>
      </div>
    </div>
  );
});

export default Register;

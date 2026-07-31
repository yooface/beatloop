import { Icon } from '@iconify/react';
import { useNavigate } from 'react-router-dom';
import './PageBackButton.scss';

export default function PageBackButton() {
  const navigate = useNavigate();

  const handleBack = () => {
    if (window.history.length > 1) navigate(-1);
    else navigate('/');
  };

  return (
    <button type="button" className="page-back-button" onClick={handleBack} title="返回" aria-label="返回">
      <Icon icon="mdi:arrow-left" />
    </button>
  );
}

import { NavLink } from 'react-router-dom';
import { Icon } from '@iconify/react';
import './AppLayout.scss';

interface Props {
  leftSidebar: React.ReactNode;
  rightSidebar: React.ReactNode;
  children: React.ReactNode;
}

export default function AppLayout({ leftSidebar, rightSidebar, children }: Props) {
  return (
    <div className="app-layout">
      <aside className="app-layout__sidebar app-layout__sidebar--left">
        <div className="app-layout__sidebar-main">{leftSidebar}</div>
        <nav className="app-layout__sidebar-nav" aria-label="本地工作台菜单">
          <NavLink to="/history" className={({ isActive }) => `app-layout__sidebar-link${isActive ? ' app-layout__sidebar-link--active' : ''}`}>
            <Icon icon="mdi:archive-music-outline" /><span>生成历史</span>
          </NavLink>
          <NavLink to="/library" className={({ isActive }) => `app-layout__sidebar-link${isActive ? ' app-layout__sidebar-link--active' : ''}`}>
            <Icon icon="mdi:folder-music-outline" /><span>本地素材库</span>
          </NavLink>
          <NavLink to="/model-settings" className={({ isActive }) => `app-layout__sidebar-link${isActive ? ' app-layout__sidebar-link--active' : ''}`}>
            <Icon icon="mdi:api" /><span>模型设置</span>
          </NavLink>
        </nav>
      </aside>
      <main className="app-layout__content">
        {children}
      </main>
      <aside className="app-layout__sidebar app-layout__sidebar--right">
        {rightSidebar}
      </aside>
    </div>
  );
}

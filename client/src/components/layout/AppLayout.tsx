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
        {leftSidebar}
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

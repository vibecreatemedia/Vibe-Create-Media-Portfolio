import { useEffect, useState } from 'react';
import { AdminPage } from './pages/AdminPage';
import { PortfolioPage } from './pages/PortfolioPage';

function isAdminRoute(): boolean {
  return window.location.pathname.startsWith('/admin');
}

export function App() {
  const [adminView, setAdminView] = useState<boolean>(isAdminRoute);

  useEffect(() => {
    const onPopState = () => setAdminView(isAdminRoute());
    window.addEventListener('popstate', onPopState);
    return () => window.removeEventListener('popstate', onPopState);
  }, []);

  function navigateTo(path: string) {
    if (window.location.pathname !== path) {
      window.history.pushState({}, '', path);
    }
    setAdminView(path.startsWith('/admin'));
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  return adminView ? (
    <AdminPage onNavigateHome={() => navigateTo('/')} />
  ) : (
    <PortfolioPage onNavigateAdmin={() => navigateTo('/admin')} />
  );
}

export default App;

import React, { useState, useEffect } from 'react';
import Sidebar from './components/Sidebar';
import Home from './views/Home';
import Login from './views/Login';
import Portfolio from './views/Portfolio';
import DiaolouModule from './views/DiaolouModule';
import HistoryModule from './views/HistoryModule';
import EduTools from './views/EduTools';
import Assessment from './views/Assessment';
import Scrapbook from './views/Scrapbook';
import VeteranModule from './views/VeteranModule';
import { AppView, TokenContextType, Language, User, SavedItem, ScrapbookEntry } from './types';
import { INITIAL_TOKENS } from './constants';
import { getCurrentUser, logout } from './utils/auth';
import { storage } from './utils/storage';

const App: React.FC = () => {
  const [currentView, setCurrentView] = useState<AppView>(AppView.LOGIN);
  const [tokens, setTokens] = useState(INITIAL_TOKENS);
  const [lang, setLang] = useState<Language>('zh');
  const [user, setUser] = useState<User | undefined>(undefined);
  const [portfolio, setPortfolio] = useState<SavedItem[]>(() => {
    try {
      const saved = localStorage.getItem('heritage_ai_portfolio');
      return saved ? JSON.parse(saved) : [];
    } catch {
      return [];
    }
  });
  const [scrapbook, setScrapbook] = useState<ScrapbookEntry[]>(() => {
    try {
      const saved = localStorage.getItem('heritage_ai_scrapbook');
      return saved ? JSON.parse(saved) : [];
    } catch {
      return [];
    }
  });
  const [isCheckingAuth, setIsCheckingAuth] = useState(true);

  // 检查JWT认证
  useEffect(() => {
    const checkAuth = async () => {
      try {
        const currentUser = await getCurrentUser();
        if (currentUser) {
          setUser(currentUser);
          setTokens(currentUser.tokens || INITIAL_TOKENS);
          setCurrentView(AppView.HOME);
        }
      } catch (error) {
        console.error('Auth check failed:', error);
        logout();
      } finally {
        setIsCheckingAuth(false);
      }
    };
    
    checkAuth();
  }, []);

  // 保存作品集和手帐
  useEffect(() => {
    try {
      localStorage.setItem('heritage_ai_portfolio', JSON.stringify(portfolio));
    } catch (error) {
      console.error('Failed to save portfolio:', error);
    }
  }, [portfolio]);

  useEffect(() => {
    try {
      localStorage.setItem('heritage_ai_scrapbook', JSON.stringify(scrapbook));
    } catch (error) {
      console.error('Failed to save scrapbook:', error);
    }
  }, [scrapbook]);

  const tokenContext: TokenContextType = {
    tokens,
    consumeTokens: (amount: number) => {
      if (tokens >= amount) {
        setTokens(prev => prev - amount);
        return true;
      }
      return false;
    },
    resetTokens: () => setTokens(INITIAL_TOKENS)
  };

  const handleLogin = (u: User) => {
      setUser(u);
      setTokens(u.tokens);
      setCurrentView(AppView.HOME);
      // 加载用户保存的数据
      try {
        const savedPortfolio = localStorage.getItem('heritage_ai_portfolio');
        const savedScrapbook = localStorage.getItem('heritage_ai_scrapbook');
        if (savedPortfolio) setPortfolio(JSON.parse(savedPortfolio));
        if (savedScrapbook) setScrapbook(JSON.parse(savedScrapbook));
      } catch (error) {
        console.error('Failed to load saved data:', error);
      }
  };

  const handleLogout = () => {
      logout();
      setUser(undefined);
      setTokens(INITIAL_TOKENS);
      setCurrentView(AppView.LOGIN);
      // 可以选择是否清除对话记录
      // storage.clearAll();
  };

  const handleSaveToPortfolio = (url: string, type: 'image' | 'video', prompt: string) => {
      const newItem: SavedItem = {
          id: Date.now().toString(),
          type,
          url,
          prompt,
          createdAt: Date.now()
      };
      setPortfolio(prev => [newItem, ...prev]);
  };

  const handleAddToScrapbook = (content: string, imageUrl?: string) => {
      const newEntry: ScrapbookEntry = {
          id: Date.now().toString(),
          title: content.slice(0, 15) + '...',
          content,
          imageUrl,
          timestamp: Date.now()
      };
      setScrapbook(prev => [newEntry, ...prev]);
  };

  const renderView = () => {
    switch (currentView) {
      case AppView.LOGIN:
        return <Login onLogin={handleLogin} lang={lang} />;
      case AppView.HOME:
        return <Home setView={setCurrentView} lang={lang} />;
      case AppView.PORTFOLIO:
        return <Portfolio items={portfolio} lang={lang} />;
      case AppView.SCRAPBOOK:
        return <Scrapbook entries={scrapbook} setEntries={setScrapbook} lang={lang} />;
      case AppView.VETERAN:
        return <VeteranModule lang={lang} />;
      case AppView.DIAOLOU:
        return <DiaolouModule tokenContext={tokenContext} lang={lang} onSave={handleSaveToPortfolio} onJournal={handleAddToScrapbook} />;
      case AppView.HISTORY:
        return <HistoryModule tokenContext={tokenContext} lang={lang} onSave={handleSaveToPortfolio} onJournal={handleAddToScrapbook} />;
      case AppView.EDUCATION:
        return <EduTools tokenContext={tokenContext} lang={lang} onSave={handleSaveToPortfolio} onJournal={handleAddToScrapbook} />;
      case AppView.ASSESSMENT:
        return <Assessment tokenContext={tokenContext} lang={lang} />;
      default:
        return <Home setView={setCurrentView} lang={lang} />;
    }
  };

  if (isCheckingAuth) {
    return (
      <div className="h-screen w-full font-sans bg-obsidian text-slate-100 flex items-center justify-center">
        <div className="text-center">
          <div className="w-16 h-16 border-4 border-bronze border-t-transparent rounded-full animate-spin mx-auto mb-4"></div>
          <p className="text-white/60 text-sm">验证身份中...</p>
        </div>
      </div>
    );
  }

  if (currentView === AppView.LOGIN) {
      return (
         <div className="h-screen w-full font-sans bg-obsidian text-slate-100">
            {renderView()}
         </div>
      );
  }

  return (
    <div className="flex h-screen bg-obsidian text-slate-200 font-sans overflow-hidden relative">
      <Sidebar 
        currentView={currentView} 
        setView={setCurrentView} 
        tokens={tokens}
        lang={lang}
        setLang={setLang}
        user={user}
        onLogout={handleLogout}
      />
      <main className="flex-1 h-full overflow-hidden relative shadow-2xl border-l border-white/5">
        {renderView()}
      </main>
    </div>
  );
};

export default App;
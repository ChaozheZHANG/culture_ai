import React from 'react';
import { AppView, Language, User } from '../types';
import { TRANSLATIONS } from '../constants';
import { LayoutDashboard, Castle, ScrollText, GraduationCap, BrainCircuit, GalleryVerticalEnd, LogOut, Sparkles, Compass, BookOpen, User as UserIcon } from 'lucide-react';

interface SidebarProps {
  currentView: AppView;
  setView: (view: AppView) => void;
  tokens: number;
  lang: Language;
  setLang: (l: Language) => void;
  user?: User;
  onLogout: () => void;
}

const Sidebar: React.FC<SidebarProps> = ({ currentView, setView, tokens, lang, setLang, user, onLogout }) => {
  const t = TRANSLATIONS[lang];

  const menuItems = [
    { id: AppView.HOME, label: t.menu.home, icon: <Compass size={18} /> },
    { id: AppView.DIAOLOU, label: t.menu.diaolou, icon: <Castle size={18} /> },
    { id: AppView.HISTORY, label: t.menu.history, icon: <ScrollText size={18} /> },
    { id: AppView.VETERAN, label: t.menu.veteran, icon: <UserIcon size={18} /> },
    { id: AppView.EDUCATION, label: t.menu.edu, icon: <GraduationCap size={18} /> },
    { id: AppView.ASSESSMENT, label: t.menu.assessment, icon: <BrainCircuit size={18} /> },
  ];

  return (
    <div className="w-64 md:w-80 h-full flex flex-col z-30 p-4 md:p-6">
      <div className="flex-1 glass-card rounded-[2.5rem] border border-white/5 flex flex-col overflow-hidden relative">
        <div className="absolute top-0 left-1/2 -translate-x-1/2 w-32 h-32 bg-bronze/10 blur-[60px] pointer-events-none z-0"></div>

        <div className="p-8 pb-4 text-center">
          <div className="inline-flex flex-col items-center group cursor-pointer" onClick={() => setView(AppView.HOME)}>
            <div className="w-16 h-16 bg-gradient-to-br from-bronze to-ink rounded-2xl flex items-center justify-center shadow-2xl border border-bronze/30 group-hover:rotate-6 transition-all duration-500 mb-4">
              <span className="text-4xl font-serif font-bold text-white/90">五</span>
            </div>
                <h1 className="text-base md:text-xl font-serif font-bold tracking-widest text-white mb-1 uppercase">{t.appTitle}</h1>
                <p className="text-[8px] md:text-[9px] text-bronze font-bold uppercase tracking-[0.4em] opacity-80">Heritage AI</p>
          </div>
        </div>

        <nav className="flex-1 px-2 md:px-4 py-6 md:py-8 space-y-2 overflow-y-auto custom-scrollbar relative z-10">
          {menuItems.map((item) => {
            const isActive = currentView === item.id;
            return (
              <button 
                key={item.id} 
                type="button"
                onClick={(e) => {
                  e.preventDefault();
                  e.stopPropagation();
                  console.log('Sidebar menu item clicked:', item.id, item.label, 'Current view:', currentView);
                  try {
                    setView(item.id);
                    console.log('setView called successfully');
                  } catch (error) {
                    console.error('Error calling setView:', error);
                  }
                }} 
                className={`w-full flex items-center space-x-4 px-5 py-4 rounded-2xl transition-all duration-300 relative group z-20 cursor-pointer ${isActive ? 'bg-white/[0.03] text-white' : 'text-white/40 hover:text-white hover:bg-white/[0.02]'}`}
                style={{ pointerEvents: 'auto', position: 'relative', zIndex: 20 }}
              >
                {isActive && <div className="absolute left-0 w-1.5 h-6 bg-bronze rounded-r-full shadow-[0_0_15px_#A37E2C] pointer-events-none"></div>}
                <span className={`${isActive ? (item.id === AppView.VETERAN ? 'text-cinnabar' : 'text-bronze') : 'group-hover:text-bronze/80'} transition-colors pointer-events-none`}>{item.icon}</span>
                <span className="text-sm tracking-wide font-light pointer-events-none">{item.label}</span>
              </button>
            );
          })}

          <div className="pt-8 px-5"><div className="h-px bg-white/5 w-full mb-6"></div></div>

          <button onClick={() => setView(AppView.SCRAPBOOK)} className={`w-full flex items-center space-x-4 px-5 py-4 rounded-2xl transition-all duration-300 group ${currentView === AppView.SCRAPBOOK ? 'bg-white/[0.03] text-white' : 'text-white/40 hover:text-white'}`}>
            <BookOpen size={18} className={currentView === AppView.SCRAPBOOK ? 'text-bronze' : ''} />
            <span className="text-sm tracking-wide font-light">{t.menu.scrapbook}</span>
          </button>
          
          <button onClick={() => setView(AppView.PORTFOLIO)} className={`w-full flex items-center space-x-4 px-5 py-4 rounded-2xl transition-all duration-300 group ${currentView === AppView.PORTFOLIO ? 'bg-white/[0.03] text-white' : 'text-white/40 hover:text-white'}`}>
            <GalleryVerticalEnd size={18} className={currentView === AppView.PORTFOLIO ? 'text-bronze' : ''} />
            <span className="text-sm tracking-wide font-light">{t.menu.portfolio}</span>
          </button>
        </nav>

        <div className="p-6 mt-auto">
          <div className="bg-white/[0.03] rounded-3xl p-5 border border-white/5 space-y-5">
            <div className="flex justify-between items-center px-1">
              <span className="text-[10px] font-bold text-white/40 uppercase tracking-widest">{t.tokens}</span>
              <span className="text-xs font-mono font-bold text-bronze">{tokens}</span>
            </div>
            <div className="w-full bg-white/5 h-1 rounded-full overflow-hidden">
              <div className="bg-bronze h-full transition-all duration-1000" style={{ width: `${Math.min((tokens / 5000) * 100, 100)}%` }}></div>
            </div>
            <div className="flex items-center justify-between pt-2">
              <div className="flex items-center gap-3">
                <img src={user?.avatar} alt="User" className="w-8 h-8 rounded-full grayscale" />
                <span className="text-xs font-bold text-white leading-none">{user?.username}</span>
              </div>
              <button onClick={onLogout} className="text-white/30 hover:text-cinnabar transition-colors uppercase text-[10px]"><LogOut size={14}/></button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default Sidebar;
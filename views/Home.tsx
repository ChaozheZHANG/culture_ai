import React from 'react';
import { AppView, Language } from '../types';
import { TRANSLATIONS, SHOWCASE_GALLERY } from '../constants';
import { PlayCircle, MessageSquare, Image as ImageIcon, Video, ArrowRight, Landmark, ScrollText, GraduationCap, BrainCircuit, Sparkles, MoveRight } from 'lucide-react';

interface Props {
    setView: (v: AppView) => void;
    lang: Language;
}

const Home: React.FC<Props> = ({ setView, lang }) => {
  const t = TRANSLATIONS[lang];

  const ModuleCard = ({ 
      title, 
      desc, 
      icon: Icon, 
      view, 
      imgSrc,
      delay
  }: { 
      title: string, 
      desc: string, 
      icon: any, 
      view: AppView, 
      imgSrc: string,
      delay: string
  }) => (
    <div 
        onClick={() => setView(view)}
        className="group relative h-[500px] rounded-[2.5rem] overflow-hidden cursor-pointer border border-white/5 transition-all duration-700 animate-fade-in hover-lift bg-ink min-h-[500px]"
        style={{ animationDelay: delay }}
    >
        <div 
            className="absolute inset-0 bg-cover bg-center transition-transform duration-[2s] group-hover:scale-105 filter brightness-[0.6] group-hover:brightness-[0.7] pointer-events-none" 
            style={{ backgroundImage: `url(${imgSrc})` }}
        ></div>
        <div className="absolute inset-0 bg-gradient-to-t from-obsidian via-obsidian/50 to-transparent z-0 pointer-events-none"></div>
        
        <div className="absolute bottom-0 left-0 right-0 p-8 md:p-10 w-full z-10 pointer-events-none">
            <div className="w-12 h-12 rounded-2xl bg-white/5 backdrop-blur-2xl flex items-center justify-center text-white/80 mb-6 border border-white/10 group-hover:bg-bronze group-hover:text-black transition-all duration-500 flex-shrink-0">
                <Icon size={24} />
            </div>
            <h3 className="mb-3 group-hover:translate-x-2 transition-transform duration-500">
              {(() => {
                // 分离中文和英文部分
                const chineseMatch = title.match(/[\u4e00-\u9fa5]+/g);
                const englishMatch = title.match(/[a-zA-Z]+/g);
                const chineseText = chineseMatch ? chineseMatch.join('') : '';
                const englishText = englishMatch ? englishMatch.join(' ') : '';
                
                return (
                  <>
                    <div className="text-3xl md:text-4xl font-serif font-bold text-white leading-tight" style={{ wordBreak: 'keep-all', whiteSpace: 'nowrap' }}>
                      {chineseText}
                    </div>
                    {englishText && (
                      <div className="text-lg md:text-xl mt-2 font-serif font-medium text-white/90 opacity-90">
                        {englishText}
                      </div>
                    )}
                  </>
                );
              })()}
            </h3>
            <p className="text-white/40 text-sm mb-8 md:mb-10 font-light leading-relaxed max-w-[95%] line-clamp-3">{desc}</p>
            <div className="flex items-center gap-3 text-[10px] font-bold tracking-[0.3em] uppercase text-bronze group-hover:gap-6 transition-all">
                Access Space <MoveRight size={14} />
            </div>
        </div>
    </div>
  );

  return (
    <div className="h-full overflow-y-auto custom-scrollbar p-4 md:p-6 lg:p-10">
        <div className="max-w-[1600px] mx-auto w-full">
            {/* Header Section */}
            <div className="flex flex-col lg:flex-row lg:items-end justify-between mb-24 gap-8">
                <div className="animate-fade-in">
                    <div className="flex items-center gap-3 mb-6">
                        <span className="h-px w-12 bg-bronze"></span>
                        <span className="text-[10px] font-bold text-bronze uppercase tracking-[0.5em]">Academy Space / Welcome</span>
                    </div>
                    <h1 className="text-5xl md:text-6xl lg:text-8xl font-serif font-bold text-white tracking-tighter mb-4 leading-none">
                        Greeting, <span className="text-shimmer italic">Scholar.</span>
                    </h1>
                    <p className="text-white/40 text-lg md:text-xl lg:text-2xl font-light tracking-wide max-w-2xl leading-relaxed">
                        Journey through the digitized echoes of cultural heritage and historical resilience.
                    </p>
                </div>
                
                <div className="bg-white/[0.03] backdrop-blur-xl border border-white/5 rounded-full px-4 md:px-8 py-3 md:py-4 flex flex-col sm:flex-row items-start sm:items-center gap-3 md:gap-6 animate-fade-in" style={{ animationDelay: '0.2s' }}>
                    <div className="flex items-center gap-2 text-gold">
                        <Sparkles size={16} className="animate-pulse" />
                        <span className="text-[10px] font-bold uppercase tracking-widest">Core Active</span>
                    </div>
                    <div className="hidden sm:block h-4 w-px bg-white/10"></div>
                    <span className="text-white/40 text-[9px] md:text-[10px] font-bold uppercase tracking-widest">Lat: 22.3708° N • Lon: 112.6728° E</span>
                </div>
            </div>

            {/* Feature Modules */}
            <div className="grid grid-cols-1 lg:grid-cols-2 xl:grid-cols-4 gap-8 mb-32">
                 <ModuleCard 
                    title={t.menu.diaolou}
                    desc="Architectural synthesis of Kaiping Heritage. Create high-fidelity visual constructs."
                    icon={Landmark}
                    view={AppView.DIAOLOU}
                    imgSrc="/pic/diaolou/微信图片_20251218025128_688_42.jpg"
                    delay="0.3s"
                 />
                 <ModuleCard 
                    title={t.menu.history}
                    desc="Immersive historical restoration. Explore gritted echoes of the past with RAG intelligence."
                    icon={ScrollText}
                    view={AppView.HISTORY}
                    imgSrc="/pic/kangzhan/微信图片_20251218035234_725_42.png"
                    delay="0.4s"
                 />
                 <ModuleCard 
                    title={t.menu.edu}
                    desc="Next-generation pedagogical assistant. Simulation and lesson architecture."
                    icon={GraduationCap}
                    view={AppView.EDUCATION}
                    imgSrc="/pic/kangzhan/微信图片_20251218030031_699_42.jpg"
                    delay="0.5s"
                 />
                 <ModuleCard 
                    title={t.menu.assessment}
                    desc="Cognitive analysis through AI-generated contextual evaluation frameworks."
                    icon={BrainCircuit}
                    view={AppView.ASSESSMENT}
                    imgSrc="/pic/diaolou/微信图片_20251218025133_691_42.jpg"
                    delay="0.6s"
                 />
            </div>

            {/* Showcase Strip */}
            <div className="border-t border-white/5 pt-20">
                 <div className="flex items-center justify-between mb-16">
                    <h2 className="text-5xl font-serif text-white italic">Curated Library</h2>
                    <button className="text-[10px] font-bold uppercase tracking-[0.4em] text-bronze border-b border-bronze/30 pb-2 hover:text-white hover:border-white transition-all">Browse Community Archives</button>
                 </div>

                 <div className="grid grid-cols-1 md:grid-cols-3 gap-12">
                    {SHOWCASE_GALLERY.map((item, idx) => (
                        <div key={idx} className="group relative aspect-[4/5] rounded-[2rem] overflow-hidden cursor-pointer shadow-2xl glass-card border-none">
                            <img src={item.src} alt={item.title} className="w-full h-full object-cover transition-all duration-1000 group-hover:scale-110 filter brightness-[0.7] group-hover:brightness-100" />
                            <div className="absolute inset-0 bg-gradient-to-t from-obsidian via-transparent to-transparent opacity-80 group-hover:opacity-40 transition-opacity"></div>
                            
                            <div className="absolute bottom-10 left-10">
                                <span className="text-bronze text-[10px] uppercase tracking-[0.4em] block mb-4 font-bold">{item.type}</span>
                                <h4 className="text-white font-serif text-3xl tracking-tight leading-none">{item.title}</h4>
                            </div>

                            {item.type === 'video' && (
                                <div className="absolute inset-0 flex items-center justify-center">
                                    <div className="w-20 h-20 bg-white/5 backdrop-blur-2xl rounded-full flex items-center justify-center border border-white/10 group-hover:bg-bronze group-hover:text-black transition-all duration-700">
                                        <PlayCircle size={40} className="fill-current" />
                                    </div>
                                </div>
                            )}
                        </div>
                    ))}
                 </div>
            </div>
        </div>
    </div>
  );
};

export default Home;
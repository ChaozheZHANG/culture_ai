import React, { useState } from 'react';
import { SavedItem, Language } from '../types';
import { TRANSLATIONS } from '../constants';
import { Image as ImageIcon, Video, Download, Share2, Trash2, Globe, Archive, Clock } from 'lucide-react';

interface Props {
  items: SavedItem[];
  lang: Language;
}

const Portfolio: React.FC<Props> = ({ items, lang }) => {
  const t = TRANSLATIONS[lang];
  const [showToast, setShowToast] = useState(false);

  const handleShare = () => {
      setShowToast(true);
      setTimeout(() => setShowToast(false), 3000);
  };

  return (
    <div className="h-full overflow-y-auto custom-scrollbar p-12 bg-obsidian">
       <div className="max-w-[1400px] mx-auto">
         <div className="flex items-end justify-between mb-20">
            <div>
                <div className="flex items-center gap-3 mb-4">
                    <span className="h-px w-10 bg-bronze"></span>
                    <span className="text-[10px] font-bold text-bronze uppercase tracking-[0.5em]">Heritage Archive</span>
                </div>
                <h2 className="text-7xl font-serif font-bold text-white tracking-tighter leading-none mb-4">{t.menu.portfolio}</h2>
                <p className="text-white/40 text-xl font-light">
                    {lang === 'zh' ? `馆藏 ${items.length} 件数字化遗产` : `${items.length} digitized relics in your vault`}
                </p>
            </div>
            
            <button 
                onClick={handleShare}
                className="bg-white/[0.05] border border-white/10 text-white/60 px-8 py-4 rounded-2xl flex items-center gap-3 text-[10px] font-bold uppercase tracking-widest hover:text-white hover:border-bronze/50 transition-all"
            >
                <Share2 size={16} /> {t.actions.share}
            </button>
         </div>

         {items.length === 0 ? (
            <div className="h-[500px] glass-card rounded-[3rem] border border-white/5 flex flex-col items-center justify-center text-center p-20 opacity-30">
                <Archive size={64} className="mb-8 text-bronze" />
                <h3 className="text-3xl font-serif italic mb-4">The Vault is Silent</h3>
                <p className="max-w-xs font-light tracking-wide">Enter the creative modules to generate and preserve historical artifacts.</p>
            </div>
         ) : (
             <div className="columns-1 md:columns-2 lg:columns-3 xl:columns-4 gap-8 space-y-8">
                {items.map((item) => (
                    <div key={item.id} className="break-inside-avoid group relative glass-card rounded-[2rem] overflow-hidden border border-white/5 hover-lift transition-all duration-700">
                        {item.type === 'image' ? (
                            <img src={item.url} alt="Artifact" className="w-full h-auto grayscale group-hover:grayscale-0 transition-all duration-[1.5s]" />
                        ) : (
                            <div className="aspect-video bg-black flex items-center justify-center relative">
                                <Video size={32} className="text-bronze/40" />
                                <video src={item.url} muted className="absolute inset-0 w-full h-full object-cover opacity-60" />
                            </div>
                        )}
                        
                        <div className="p-8">
                            <div className="flex items-center gap-2 mb-4">
                                <Clock size={12} className="text-bronze" />
                                <span className="text-[10px] font-bold text-white/20 uppercase tracking-widest">
                                    {new Date(item.createdAt).toLocaleDateString()}
                                </span>
                            </div>
                            <p className="text-white/60 text-sm font-light leading-relaxed italic line-clamp-2">"{item.prompt}"</p>
                        </div>

                        <div className="absolute inset-0 bg-gradient-to-t from-obsidian via-transparent to-transparent opacity-0 group-hover:opacity-100 transition-opacity flex items-end p-6 gap-3">
                             <button className="flex-1 bg-white text-black py-3 rounded-xl font-bold text-[10px] uppercase tracking-widest hover:bg-bronze transition-colors">View Details</button>
                             <button className="p-3 bg-white/10 backdrop-blur-xl rounded-xl text-white hover:bg-cinnabar transition-colors"><Trash2 size={16}/></button>
                        </div>
                    </div>
                ))}
             </div>
         )}
       </div>

       {showToast && (
           <div className="fixed bottom-10 left-1/2 -translate-x-1/2 bg-bronze text-black px-10 py-4 rounded-full font-bold text-xs uppercase tracking-widest animate-fade-in shadow-2xl">
               Vault Access Link Copied to Clipboard
           </div>
       )}
    </div>
  );
};

export default Portfolio;
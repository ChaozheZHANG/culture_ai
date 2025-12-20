import React, { useState } from 'react';
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import { ChatMessage as ChatMessageType, MessageRole, Language } from '../types';
import { Bot, User, Film, Image as ImageIcon, Download, Bookmark, Book, Check, Share2 } from 'lucide-react';
import { TRANSLATIONS } from '../constants';

interface Props {
  message: ChatMessageType;
  onSave?: (url: string, type: 'image' | 'video', prompt: string) => void;
  onJournal?: (content: string, imageUrl?: string) => void;
  lang: Language;
  imageScale?: number; // 图片缩放比例，默认1.0
}

const ChatMessage: React.FC<Props> = ({ message, onSave, onJournal, lang, imageScale = 1.0 }) => {
  const isUser = message.role === MessageRole.USER;
  const t = TRANSLATIONS[lang];
  const [isSaved, setIsSaved] = useState(false);
  const [isJournaled, setIsJournaled] = useState(false);

  const handleSave = (url: string, type: 'image' | 'video') => {
    if (onSave) {
        onSave(url, type, message.text || "Generated Content");
        setIsSaved(true);
    }
  };

  const handleAddToJournal = () => {
    if (onJournal && (message.text || message.image)) {
        onJournal(message.text || "Visual Inspiration", message.image);
        setIsJournaled(true);
        setTimeout(() => setIsJournaled(false), 2000);
    }
  };

  return (
    <div className={`flex w-full mb-10 ${isUser ? 'justify-end' : 'justify-start'} animate-fade-in group`}>
      {!isUser && (
        <div className="w-8 h-8 rounded-lg bg-ink border border-white/10 flex items-center justify-center text-bronze shadow-lg mr-4 flex-shrink-0 mt-1">
          <Bot size={16} />
        </div>
      )}

      <div className={`flex flex-col max-w-[90%] sm:max-w-[85%] md:max-w-[70%] ${isUser ? 'items-end' : 'items-start'}`}>
        {message.text && (
            <div className={`px-6 py-4 text-sm md:text-base leading-relaxed tracking-wide font-light relative group/text ${isUser ? 'bg-white/10 text-white rounded-2xl rounded-tr-sm' : 'bg-transparent text-gray-300 pl-0 pt-0'}`}>
               {isUser ? (
                 <p className="whitespace-pre-wrap">{message.text}</p>
               ) : (
                 <div className="prose prose-invert prose-sm max-w-none prose-headings:text-white prose-p:text-gray-300 prose-strong:text-white prose-code:text-bronze prose-pre:bg-white/5 prose-pre:text-gray-300 prose-a:text-bronze hover:prose-a:text-bronze/80 prose-ul:text-gray-300 prose-ol:text-gray-300">
                   <ReactMarkdown remarkPlugins={[remarkGfm]}>
                     {message.text}
                   </ReactMarkdown>
                 </div>
               )}
               {!isUser && onJournal && (
                   <button onClick={handleAddToJournal} className="absolute -right-10 top-0 p-2 text-white/20 hover:text-bronze transition-all opacity-0 group-hover/text:opacity-100">
                       {isJournaled ? <Check size={14} className="text-emerald-400" /> : <Book size={14} />}
                   </button>
               )}
            </div>
        )}

        <div className="space-y-4 mt-2">
            {message.image && (Array.isArray(message.image) ? (
              // 多张图片显示
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4 max-w-2xl">
                {message.image.map((imgUrl, idx) => (
                  <div key={idx} className="relative rounded-lg shadow-2xl border border-white/10 group/media overflow-hidden">
                    <img
                      src={imgUrl}
                      alt={`AI Gen ${idx + 1}`}
                      className="w-full h-auto cursor-pointer transition-transform duration-300 object-cover"
                      onMouseEnter={(e) => e.currentTarget.style.transform = 'scale(1.05)'}
                      onMouseLeave={(e) => e.currentTarget.style.transform = 'scale(1)'}
                      onClick={() => window.open(imgUrl, '_blank')}
                    />
                    <div className="absolute bottom-0 left-0 right-0 p-4 bg-gradient-to-t from-black/90 to-transparent flex justify-between items-center opacity-0 group-hover/media:opacity-100 transition-all">
                      <div className="text-white/40 text-[9px] uppercase tracking-widest font-bold">Image {idx + 1}</div>
                      <div className="flex gap-2">
                        {onJournal && (
                          <button onClick={() => onJournal('Generated Image', imgUrl)} className="p-2 rounded-full bg-white/10 text-white hover:bg-bronze hover:text-black transition backdrop-blur-md border border-white/10">
                            <Book size={14} />
                          </button>
                        )}
                        {onSave && (
                          <button onClick={() => onSave(imgUrl, 'image', 'Generated Image')} className="p-2 rounded-full bg-white/10 text-white hover:bg-white hover:text-black transition backdrop-blur-md border border-white/10">
                            <Bookmark size={14} />
                          </button>
                        )}
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              // 单张图片显示
            <div className={`relative ${imageScale > 1 ? 'overflow-visible' : 'overflow-hidden'} rounded-lg shadow-2xl border border-white/10 group/media max-w-md`}>
                <div className="relative" style={imageScale > 1 ? { 
                    paddingTop: '0', 
                    overflow: 'visible', 
                    marginTop: '-30%', 
                    marginBottom: '-15%',
                    paddingBottom: '10%'
                } : {}}>
                    <img 
                        src={Array.isArray(message.image) ? message.image[0] : message.image} 
                        alt="AI Gen" 
                        style={{ 
                            transform: `scale(${imageScale})`, 
                            transformOrigin: 'center top',
                            display: 'block',
                            width: '100%',
                            height: 'auto'
                        } as React.CSSProperties}
                        className="w-full h-auto cursor-pointer transition-transform duration-700 object-cover"
                        onMouseEnter={(e) => {
                            if (imageScale === 1) {
                                e.currentTarget.style.transform = 'scale(1.05)';
                            } else {
                                e.currentTarget.style.transform = `scale(${imageScale * 1.02})`;
                            }
                        }}
                        onMouseLeave={(e) => {
                            e.currentTarget.style.transform = `scale(${imageScale})`;
                        }} 
                        onClick={() => {
                            const img = Array.isArray(message.image) ? message.image[0] : message.image;
                            const url = img && (img.startsWith('data:') || img.startsWith('http')) 
                                ? img 
                                : window.location.origin + img;
                            window.open(url, '_blank');
                        }}
                        onError={(e) => {
                            // 如果加载失败，尝试处理URL
                            const target = e.target as HTMLImageElement;
                            const img = Array.isArray(message.image) ? message.image[0] : message.image;
                            if (img && !target.src.startsWith('http') && !target.src.startsWith('data:')) {
                                target.src = window.location.origin + img;
                            }
                        }}
                    />
                </div>
                <div className={`absolute bottom-0 left-0 right-0 p-4 bg-gradient-to-t from-black/90 to-transparent flex justify-between items-center opacity-0 group-hover/media:opacity-100 transition-all ${imageScale > 1 ? 'pointer-events-none group-hover/media:pointer-events-auto' : ''}`} style={imageScale > 1 ? { transform: `scale(${1/imageScale})`, transformOrigin: 'bottom center', bottom: `${(imageScale - 1) * 50}px` } as React.CSSProperties : {}}>
                    <div className="text-white/40 text-[9px] uppercase tracking-widest font-bold">Relic Capture</div>
                    <div className="flex gap-2">
                         <button onClick={handleAddToJournal} className="p-2 rounded-full bg-white/10 text-white hover:bg-bronze hover:text-black transition backdrop-blur-md border border-white/10" title={t.actions.journal}>
                            {isJournaled ? <Check size={14} className="text-emerald-400" /> : <Book size={14} />}
                         </button>
                                 <button onClick={() => {
                                   const img = Array.isArray(message.image) ? message.image[0] : message.image;
                                   if (img) handleSave(img, 'image');
                                 }} className="p-2 rounded-full bg-white/10 text-white hover:bg-white hover:text-black transition backdrop-blur-md border border-white/10">
                            {isSaved ? <Check size={14} className="text-emerald-400" /> : <Bookmark size={14} />}
                         </button>
                    </div>
                </div>
            </div>
            ))}
            {message.videoUri && (
                <div className="relative rounded-lg overflow-hidden shadow-2xl border border-white/10 bg-black max-w-md group/media">
                    <video controls src={message.videoUri} className="w-full h-auto" />
                    <button onClick={() => handleSave(message.videoUri!, 'video')} className="absolute bottom-10 right-3 p-2 rounded-full bg-black/50 text-white hover:bg-white hover:text-black opacity-0 group-hover/media:opacity-100 transition-all border border-white/10">
                        {isSaved ? <Check size={16} className="text-emerald-400" /> : <Bookmark size={16} />}
                    </button>
                </div>
            )}
        </div>
      </div>

      {isUser && (
        <div className="w-8 h-8 rounded-full bg-white/10 border border-white/5 flex items-center justify-center text-gray-400 ml-4 flex-shrink-0 mt-1">
          <User size={16} />
        </div>
      )}
    </div>
  );
};

export default ChatMessage;
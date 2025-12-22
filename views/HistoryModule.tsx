import React, { useState, useRef, useEffect } from 'react';
import { ChatMessage, MessageRole, TokenContextType, Language } from '../types';
import ChatMessageItem from '../components/ChatMessage';
import { generateChatResponse, generateImage } from '../services/aiService';
import { HISTORY_KNOWLEDGE_BASE, TRANSLATIONS, HISTORY_PROMPTS, STYLE_PRESETS } from '../constants';
import { storage } from '../utils/storage';
import { MessageSquare, Image as ImageIcon, Send, Loader2, ScrollText, X, ChevronRight } from 'lucide-react';

interface Props {
  tokenContext: TokenContextType;
  lang: Language;
  onSave: (url: string, type: 'image' | 'video', prompt: string) => void;
  onJournal: (content: string, imageUrl?: string) => void;
}

const HistoryModule: React.FC<Props> = ({ tokenContext, lang, onSave, onJournal }) => {
  const t = TRANSLATIONS[lang];
  const prompts = HISTORY_PROMPTS[lang];
  const styles = STYLE_PRESETS.history;

  const STORAGE_KEY = 'history';
  const [messages, setMessages] = useState<ChatMessage[]>(() => {
    const saved = storage.getConversation(STORAGE_KEY);
    return saved.length > 0 ? saved : [];
  });
  const [input, setInput] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [mode, setMode] = useState<'CHAT' | 'IMAGE'>('CHAT');
  const [selectedStyle, setSelectedStyle] = useState(styles[0]);
  const scrollRef = useRef<HTMLDivElement>(null);
  
  // 预设的测试英文提示词（包含kangzhan关键词）
  const testPrompts = [
    'kangzhan soldier portrait, 1940s China, black and white, historical photograph',
    'kangzhan battlefield scene, war of resistance, sepia tone, vintage style',
    'kangzhan civilian hero, 1940s era, documentary style, film grain',
    'kangzhan military uniform, Chinese soldier, wartime photography, gritty realism',
    'kangzhan old street, 1940s Chinese city, historical photo, nostalgic atmosphere'
  ];

  useEffect(() => {
    if (messages.length > 0) {
      storage.saveConversation(STORAGE_KEY, messages);
    }
  }, [messages]);

  useEffect(() => {
    if (scrollRef.current) scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
  }, [messages, isLoading]);

  const handleSend = async (overrideInput?: string) => {
    let textToSend = overrideInput || input;
    if (!textToSend.trim() || isLoading) return;
    const cost = mode === 'IMAGE' ? 120 : 15;
    if (!tokenContext.consumeTokens(cost)) return;
    if (mode === 'IMAGE' && selectedStyle && !textToSend.includes(selectedStyle.prompt)) {
        textToSend = `${textToSend}, ${selectedStyle.prompt}`;
    }
    const userMsg: ChatMessage = { id: Date.now().toString(), role: MessageRole.USER, text: textToSend };
    setMessages(prev => [...prev, userMsg]);
    setInput('');
    setIsLoading(true);
    try {
      let responseMsg: ChatMessage = { id: (Date.now() + 1).toString(), role: MessageRole.MODEL };
      if (mode === 'CHAT') {
        const historyForApi: any = messages
          .filter(m => m.text)
          .map(m => ({ 
            role: m.role === MessageRole.USER ? 'user' : 'assistant', 
            parts: [{ text: m.text || '' }] 
          }));
        responseMsg.text = await generateChatResponse('mimo-v2-flash', historyForApi, userMsg.text || '', HISTORY_KNOWLEDGE_BASE);
      } else if (mode === 'IMAGE') {
        let imageResult: string | string[] | null = null;
        try {
          // 统一使用ComfyUI LoRA API（自动翻译中文提示词为英文）
          imageResult = await generateImage(userMsg.text || '', true, false);
          
          if (imageResult) {
            responseMsg.image = imageResult;
            if (Array.isArray(imageResult)) {
              responseMsg.text = lang === 'zh' ? `✅ 已生成 ${imageResult.length} 张历史影像` : `✅ Generated ${imageResult.length} historical images`;
            } else {
              responseMsg.text = lang === 'zh' ? `✅ 历史影像复原完毕` : `✅ Historical Image Restored`;
            }
          } else {
            responseMsg.text = lang === 'zh' ? `⚠️ 图像生成失败，请重试` : `⚠️ Image generation failed, please try again`;
          }
        } catch (imageError: any) {
          console.error('Image generation error:', imageError);
          responseMsg.text = lang === 'zh' 
            ? `⚠️ 图像生成失败：${imageError.message || '未知错误'}。请检查网络连接和API配置。` 
            : `⚠️ Image generation failed: ${imageError.message || 'Unknown error'}. Please check network and API configuration.`;
        }
      }
      setMessages(prev => {
        const updated = [...prev, responseMsg];
        storage.saveConversation(STORAGE_KEY, updated);
        return updated;
      });
    } catch (err) {
      setMessages(prev => {
        const updated = [...prev, { id: Date.now().toString(), role: MessageRole.MODEL, text: "Error processing request." }];
        storage.saveConversation(STORAGE_KEY, updated);
        return updated;
      });
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="flex h-full bg-obsidian relative text-gray-200">
      <div className="flex-1 flex flex-col h-full relative z-10 px-6 py-6">
        <div className="flex-1 glass-card rounded-[2.5rem] flex flex-col overflow-hidden border border-white/5 relative">
            <div className="px-6 md:px-10 py-6 border-b border-white/5 flex flex-col md:flex-row justify-between items-start md:items-center gap-4 bg-white/[0.02]">
                <div className="flex items-center gap-4 flex-1">
                    <div className="w-10 h-10 rounded-xl bg-cinnabar/10 flex items-center justify-center text-cinnabar border border-cinnabar/20">
                        <ScrollText size={20} />
                    </div>
                    <div className="flex-1">
                        <h2 className="text-xl font-serif font-bold text-white tracking-wide uppercase">{t.menu.history}</h2>
                        <p className="text-[9px] text-white/30 font-bold uppercase tracking-widest">Historical Echo Chamber</p>
                    </div>
                    {messages.length > 0 && (
                      <button 
                        onClick={() => {
                          setMessages([]);
                          storage.clearConversation(STORAGE_KEY);
                        }}
                        className="text-white/30 hover:text-cinnabar transition-colors p-2"
                        title={lang === 'zh' ? '清除对话' : 'Clear Chat'}
                      >
                        <X size={18} />
                      </button>
                    )}
                </div>
                <div className="flex bg-black/40 p-1.5 rounded-2xl border border-white/5 w-full md:w-auto">
                    <button onClick={() => setMode('CHAT')} className={`flex-1 md:flex-initial px-4 md:px-6 py-2 rounded-xl text-[10px] font-bold uppercase tracking-widest transition-all ${mode === 'CHAT' ? 'bg-white/10 text-white' : 'text-white/30 hover:text-white'}`}>
                        {t.modes.chat}
                    </button>
                    <button onClick={() => setMode('IMAGE')} className={`flex-1 md:flex-initial px-4 md:px-6 py-2 rounded-xl text-[10px] font-bold uppercase tracking-widest transition-all ${mode === 'IMAGE' ? 'bg-white/10 text-white' : 'text-white/30 hover:text-white'}`}>
                        {t.modes.image}
                    </button>
                </div>
            </div>
            <div className="flex-1 overflow-y-auto p-6 md:p-10 custom-scrollbar" ref={scrollRef}>
                {messages.length === 0 ? (
                    <div className="h-full flex flex-col items-center justify-center text-center max-w-4xl mx-auto animate-fade-in">
                        <div className="w-24 h-24 rounded-[2rem] bg-gradient-to-br from-cinnabar to-ink border border-cinnabar/20 flex items-center justify-center mb-10 shadow-2xl">
                            <ScrollText size={40} className="text-white" />
                        </div>
                        <h3 className="text-6xl font-serif font-bold text-white mb-6 tracking-tighter">{t.welcomeHistory}</h3>
                        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 w-full">
                            {prompts.map((p, idx) => (
                                <button key={idx} onClick={() => { if(p.label.includes('肖像') || p.label.includes('Portrait')) setMode('IMAGE'); handleSend(p.prompt); }} className="text-left bg-white/[0.02] border border-white/5 p-8 rounded-[2rem] hover:bg-white/[0.05] hover:border-cinnabar/30 transition-all group">
                                    <div className="flex justify-between items-center mb-4"><span className="text-[10px] font-bold text-cinnabar uppercase tracking-[0.3em]">{p.label}</span><ChevronRight size={14}/></div>
                                    <span className="text-sm text-white/60 italic font-light line-clamp-2">"{p.prompt}"</span>
                                </button>
                            ))}
                        </div>
                    </div>
                ) : (
                    <div className="max-w-4xl mx-auto space-y-12">
                        {messages.map(m => <ChatMessageItem key={m.id} message={m} lang={lang} onSave={onSave} onJournal={onJournal} imageScale={1.35} />)}
                        {isLoading && <div className="flex items-center gap-4 text-cinnabar bg-white/[0.03] px-8 py-5 rounded-full w-fit animate-pulse mx-auto">
                            <Loader2 className="animate-spin" size={18} /> <span className="text-[10px] font-bold tracking-[0.4em] uppercase">{t.loading}</span>
                        </div>}
                    </div>
                )}
            </div>
            <div className="p-8 px-10 bg-white/[0.01] border-t border-white/5">
                <div className="max-w-4xl mx-auto">
                  {(mode === 'IMAGE') && (
                      <div className="flex gap-3 mb-6 overflow-x-auto scrollbar-hide py-1">
                          {styles.map(s => <button key={s.id} onClick={() => setSelectedStyle(s)} className={`px-5 py-2 rounded-full text-[9px] font-bold uppercase tracking-widest border transition-all ${selectedStyle.id === s.id ? 'bg-cinnabar text-white border-cinnabar' : 'bg-white/5 text-white/40 border-white/10'}`}>{s.label}</button>)}
                      </div>
                  )}
                  {mode === 'IMAGE' && (
                      <div className="bg-white/[0.03] rounded-2xl p-6 mb-6 border border-white/5">
                          <div className="mb-4">
                              <label className="block text-xs text-white/60 uppercase tracking-widest mb-3">
                                  {lang === 'zh' ? '测试提示词（英文，包含kangzhan关键词）' : 'Test Prompts (English, with kangzhan keyword)'}
                              </label>
                              <div className="flex flex-wrap gap-2">
                                  {testPrompts.map((testPrompt, idx) => (
                                      <button
                                          key={idx}
                                          onClick={() => handleSend(testPrompt)}
                                          disabled={isLoading}
                                          className="px-4 py-2 bg-white/5 border border-white/10 rounded-lg text-white text-xs hover:bg-cinnabar/20 hover:border-cinnabar/50 transition-all disabled:opacity-50 disabled:cursor-not-allowed"
                                      >
                                          {testPrompt}
                                      </button>
                                  ))}
                              </div>
                          </div>
                          <div className="text-xs text-white/40 mt-4 pt-4 border-t border-white/5">
                              {lang === 'zh' 
                                ? '💡 提示：您也可以直接在下方输入框输入中文提示词，系统会自动翻译为英文并调用ComfyUI LoRA API生成图片' 
                                : '💡 Tip: You can also enter Chinese prompts in the input below, the system will automatically translate to English and call ComfyUI LoRA API'}
                          </div>
                      </div>
                  )}
                  <div className="relative group">
                    <input type="text" value={input} onChange={(e) => setInput(e.target.value)} onKeyDown={(e) => e.key === 'Enter' && handleSend()} placeholder={t.inputPlaceholder} disabled={isLoading} className="w-full bg-white/[0.03] border border-white/10 text-white rounded-3xl pl-8 pr-20 py-6 focus:outline-none focus:border-cinnabar/50 transition-all text-lg font-light"/>
                    <button onClick={() => handleSend()} disabled={isLoading || !input.trim()} className={`absolute right-3 top-3 bottom-3 px-6 rounded-2xl transition-all ${isLoading || !input.trim() ? 'text-white/20' : 'bg-cinnabar text-white hover:scale-105'}`}>
                        <Send size={16} />
                    </button>
                  </div>
                </div>
            </div>
        </div>
      </div>
    </div>
  );
};

export default HistoryModule;
import React, { useState, useRef, useEffect } from 'react';
import { ChatMessage, MessageRole, TokenContextType, Language } from '../types';
import ChatMessageItem from '../components/ChatMessage';
import { generateChatResponse, generateImage, createComfyUITask, pollComfyUITask } from '../services/aiService';
import { HISTORY_KNOWLEDGE_BASE, TRANSLATIONS, HISTORY_PROMPTS } from '../constants';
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

  const STORAGE_KEY = 'history';
  const [messages, setMessages] = useState<ChatMessage[]>(() => {
    const saved = storage.getConversation(STORAGE_KEY);
    return saved.length > 0 ? saved : [];
  });
  const [input, setInput] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [mode, setMode] = useState<'CHAT' | 'IMAGE'>('CHAT');
  const [generationProgress, setGenerationProgress] = useState<{ waited: number; maxWait: number; status?: string; progress?: number } | null>(null);
  const scrollRef = useRef<HTMLDivElement>(null);
  // 用于防止切换页面时中断生成
  const isMountedRef = useRef(true);
  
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

  // 组件卸载时标记组件已卸载
  useEffect(() => {
    isMountedRef.current = true;
    
    // 组件重新挂载时，检查是否有未完成的任务
    const checkPendingTask = async () => {
      const savedTaskId = sessionStorage.getItem(`${STORAGE_KEY}_taskId`);
      const savedPrompt = sessionStorage.getItem(`${STORAGE_KEY}_prompt`);
      
      if (savedTaskId && savedPrompt && messages.length > 0) {
        const lastMessage = messages[messages.length - 1];
        // 如果最后一条是用户消息且没有对应的回复，说明任务可能还在进行
        if (lastMessage.role === MessageRole.USER && lastMessage.text === savedPrompt) {
          console.log('检测到未完成的任务，继续轮询...', savedTaskId);
          setIsLoading(true);
          
          // 重置进度
          setGenerationProgress({ waited: 0, maxWait: 300, status: 'processing', progress: 0 });
          
          try {
            const images = await pollComfyUITask(savedTaskId, 300, 1500, (progress) => {
              if (isMountedRef.current) {
                setGenerationProgress(progress);
              }
            });
            
            // 清除进度
            if (isMountedRef.current) {
              setGenerationProgress(null);
            }
            
            if (isMountedRef.current && images) {
              const responseMsg: ChatMessage = {
                id: (Date.now() + 1).toString(),
                role: MessageRole.MODEL,
                image: images.length === 1 ? images[0] : images,
                text: lang === 'zh' 
                  ? (images.length > 1 ? `✅ 已生成 ${images.length} 张历史影像` : `✅ 历史影像复原完毕`)
                  : (images.length > 1 ? `✅ Generated ${images.length} historical images` : `✅ Historical Image Restored`)
              };
              setMessages(prev => {
                const updated = [...prev, responseMsg];
                storage.saveConversation(STORAGE_KEY, updated);
                return updated;
              });
            }
          } catch (error: any) {
            console.error('恢复任务失败:', error);
            // 清除进度
            if (isMountedRef.current) {
              setGenerationProgress(null);
            }
            if (isMountedRef.current) {
              const errorMsg: ChatMessage = {
                id: (Date.now() + 1).toString(),
                role: MessageRole.MODEL,
                text: lang === 'zh' 
                  ? `⚠️ 任务恢复失败：${error.message || '未知错误'}`
                  : `⚠️ Task recovery failed: ${error.message || 'Unknown error'}`
              };
              setMessages(prev => {
                const updated = [...prev, errorMsg];
                storage.saveConversation(STORAGE_KEY, updated);
                return updated;
              });
            }
          } finally {
            sessionStorage.removeItem(`${STORAGE_KEY}_taskId`);
            sessionStorage.removeItem(`${STORAGE_KEY}_prompt`);
            if (isMountedRef.current) {
              setIsLoading(false);
            }
          }
        }
      }
    };
    
    checkPendingTask();
    
    return () => {
      isMountedRef.current = false;
    };
  }, [messages.length]); // 只在消息数量变化时检查

  const handleSend = async (overrideInput?: string) => {
    let textToSend = overrideInput || input;
    if (!textToSend.trim() || isLoading) return;
    const cost = mode === 'IMAGE' ? 120 : 15;
    if (!tokenContext.consumeTokens(cost)) return;
    const userMsg: ChatMessage = { id: Date.now().toString(), role: MessageRole.USER, text: textToSend };
    setMessages(prev => [...prev, userMsg]);
    setInput('');
    setIsLoading(true);
    try {
      let responseMsg: ChatMessage = { id: (Date.now() + 1).toString(), role: MessageRole.MODEL };
      if (mode === 'CHAT') {
        // 优化：只使用最近10条消息，避免请求过大导致卡顿
        const recentMessages = messages.slice(-10);
        const historyForApi: any = recentMessages
          .filter(m => m.text)
          .map(m => ({ 
            role: m.role === MessageRole.USER ? 'user' : 'assistant', 
            parts: [{ text: m.text || '' }] 
          }));
        responseMsg.text = await generateChatResponse('mimo-v2-flash', historyForApi, userMsg.text || '', HISTORY_KNOWLEDGE_BASE);
      } else if (mode === 'IMAGE') {
        let imageResult: string | string[] | null = null;
        try {
          const promptText = userMsg.text || '';
          
          // 创建任务并获取taskId
          const taskId = await createComfyUITask('kangzhan', promptText, {
            width: 1024,
            height: 1024,
            steps: 20,  // 优化：从30减少到20，速度提升约30-40%，质量几乎相同
            baseModel: 'hunyuan_dit_1.2.safetensors'
          });
          
          // 保存任务信息以便恢复
          sessionStorage.setItem(`${STORAGE_KEY}_taskId`, taskId);
          sessionStorage.setItem(`${STORAGE_KEY}_prompt`, promptText);
          
          // 重置进度
          setGenerationProgress({ waited: 0, maxWait: 300, status: 'processing', progress: 0 });
          
          // 轮询任务状态（即使组件卸载也会继续），带进度回调
          imageResult = await pollComfyUITask(taskId, 300, 1500, (progress) => {
            if (isMountedRef.current) {
              setGenerationProgress(progress);
            }
          });
          
          // 清除进度
          if (isMountedRef.current) {
            setGenerationProgress(null);
          }
          
          // 清除任务信息
          sessionStorage.removeItem(`${STORAGE_KEY}_taskId`);
          sessionStorage.removeItem(`${STORAGE_KEY}_prompt`);
          
          // 检查组件是否仍然挂载
          if (!isMountedRef.current) {
            console.log('组件已卸载，任务已完成但不更新状态');
            return;
          }
          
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
          // 清除任务信息（即使出错也要清除）
          sessionStorage.removeItem(`${STORAGE_KEY}_taskId`);
          sessionStorage.removeItem(`${STORAGE_KEY}_prompt`);
          
          // 清除进度
          if (isMountedRef.current) {
            setGenerationProgress(null);
          }
          
          // 如果是取消错误，不显示错误消息
          if (imageError.name === 'AbortError') {
            console.log('请求已取消');
            return;
          }
          // 如果组件已卸载，不显示错误
          if (!isMountedRef.current) {
            console.log('组件已卸载，不显示错误');
            return;
          }
          console.error('Image generation error:', imageError);
          responseMsg.text = lang === 'zh' 
            ? `⚠️ 图像生成失败：${imageError.message || '未知错误'}。请检查网络连接和API配置。` 
            : `⚠️ Image generation failed: ${imageError.message || 'Unknown error'}. Please check network and API configuration.`;
        }
      }
      // 检查组件是否仍然挂载，避免在卸载后更新状态
      if (isMountedRef.current) {
        setMessages(prev => {
          const updated = [...prev, responseMsg];
          storage.saveConversation(STORAGE_KEY, updated);
          return updated;
        });
      }
    } catch (err) {
      // 检查组件是否仍然挂载
      if (isMountedRef.current) {
        setMessages(prev => {
          const updated = [...prev, { id: Date.now().toString(), role: MessageRole.MODEL, text: lang === 'zh' ? "接口中断，请重试。" : "Interface interruption. Try again." }];
          storage.saveConversation(STORAGE_KEY, updated);
          return updated;
        });
      }
    } finally {
      // 只有在组件仍然挂载时才更新 loading 状态
      if (isMountedRef.current) {
        setIsLoading(false);
      }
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
                        {isLoading && (
                          <div className="flex flex-col items-center gap-3 text-cinnabar bg-white/[0.03] px-8 py-5 rounded-full w-fit animate-pulse mx-auto">
                            <div className="flex items-center gap-4">
                              <Loader2 className="animate-spin" size={18} /> 
                              <span className="text-[10px] font-bold tracking-[0.4em] uppercase">{t.loading}</span>
                            </div>
                            {generationProgress && mode === 'IMAGE' && (
                              <div className="text-xs text-cinnabar/70 text-center space-y-1">
                                <div>
                                  {lang === 'zh' 
                                    ? `⏳ 已等待 ${Math.floor(generationProgress.waited)} 秒`
                                    : `⏳ Waited ${Math.floor(generationProgress.waited)}s`}
                                </div>
                                <div className="text-[10px] text-cinnabar/50">
                                  {lang === 'zh' 
                                    ? `预计还需约 ${Math.max(0, Math.ceil((generationProgress.maxWait - generationProgress.waited) / 60))} 分钟`
                                    : `Estimated ${Math.max(0, Math.ceil((generationProgress.maxWait - generationProgress.waited) / 60))} min remaining`}
                                </div>
                                <div className="w-48 h-1 bg-white/10 rounded-full overflow-hidden mt-2">
                                  <div 
                                    className="h-full bg-cinnabar transition-all duration-300"
                                    style={{ width: `${Math.min(100, (generationProgress.waited / generationProgress.maxWait) * 100)}%` }}
                                  />
                                </div>
                              </div>
                            )}
                          </div>
                        )}
                    </div>
                )}
            </div>
            <div className="p-8 px-10 bg-white/[0.01] border-t border-white/5">
                <div className="max-w-4xl mx-auto">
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
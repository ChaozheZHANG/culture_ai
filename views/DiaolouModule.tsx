import React, { useState, useRef, useEffect } from 'react';
import { ChatMessage, MessageRole, TokenContextType, Language } from '../types';
import ChatMessageItem from '../components/ChatMessage';
import { generateChatResponse, generateImage, generateVideo, createComfyUITask, pollComfyUITask } from '../services/aiService';
import { DIAOLOU_KNOWLEDGE_BASE, TRANSLATIONS, DIAOLOU_PROMPTS } from '../constants';
import { storage } from '../utils/storage';
import { MessageSquare, Image as ImageIcon, Video, Send, Loader2, Landmark, X, ChevronRight, Upload } from 'lucide-react';

interface Props {
  tokenContext: TokenContextType;
  lang: Language;
  onSave: (url: string, type: 'image' | 'video', prompt: string) => void;
  onJournal: (content: string, imageUrl?: string) => void;
}

const DiaolouModule: React.FC<Props> = ({ tokenContext, lang, onSave, onJournal }) => {
  const t = TRANSLATIONS[lang];
  const prompts = DIAOLOU_PROMPTS[lang];

  const STORAGE_KEY = 'diaolou';
  const [messages, setMessages] = useState<ChatMessage[]>(() => {
    // 从localStorage加载对话记录
    const saved = storage.getConversation(STORAGE_KEY);
    return saved.length > 0 ? saved : [];
  });
  const [input, setInput] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [mode, setMode] = useState<'CHAT' | 'IMAGE' | 'VIDEO'>('CHAT');
  const [generationProgress, setGenerationProgress] = useState<{ waited: number; maxWait: number; status?: string } | null>(null);
  const scrollRef = useRef<HTMLDivElement>(null);
  const [showGuide, setShowGuide] = useState(messages.length === 0);
  // 用于保存正在进行的请求，防止切换页面时中断
  const abortControllerRef = useRef<AbortController | null>(null);
  const isMountedRef = useRef(true);
  
  // 预设的测试英文提示词（包含diaolou关键词）
  const testPrompts = [
    'diaolou architectural building, Jiangmen watchtower, Chinese Western fusion style',
    'diaolou traditional tower, cultural heritage, detailed architectural photography',
    'diaolou fortress structure, historical architecture, professional photography',
    'diaolou ancient watchtower, Guangdong province, architectural detail',
    'diaolou building complex, heritage site, high quality architectural shot'
  ];
  
  // 视频生成功能：上传的图片
  const [uploadedImages, setUploadedImages] = useState<(File | string)[]>([]);
  const fileInputRef = useRef<HTMLInputElement>(null);
  
  // 视频生成参数
  const [videoModel, setVideoModel] = useState<'veo3-fast' | 'veo31-fast'>('veo3-fast');
  const [enableExtendImg, setEnableExtendImg] = useState(false);
  const [enableTranslation, setEnableTranslation] = useState(false);

  // 保存对话记录到localStorage
  useEffect(() => {
    if (messages.length > 0) {
      storage.saveConversation(STORAGE_KEY, messages);
    }
  }, [messages]);

  useEffect(() => {
    if (scrollRef.current) scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
  }, [messages, isLoading]);

  // 组件卸载时清理正在进行的请求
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
          
          try {
            const images = await pollComfyUITask(savedTaskId);
            
            if (isMountedRef.current && images) {
              const responseMsg: ChatMessage = {
                id: (Date.now() + 1).toString(),
                role: MessageRole.MODEL,
                image: images.length === 1 ? images[0] : images,
                text: lang === 'zh' 
                  ? (images.length > 1 ? `✅ 已生成 ${images.length} 张图像` : `✅ 图像生成完毕`)
                  : (images.length > 1 ? `✅ Generated ${images.length} images` : `✅ Image Generated`)
              };
              setMessages(prev => {
                const updated = [...prev, responseMsg];
                storage.saveConversation(STORAGE_KEY, updated);
                return updated;
              });
            }
          } catch (error: any) {
            console.error('恢复任务失败:', error);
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
      // 取消正在进行的请求
      if (abortControllerRef.current) {
        abortControllerRef.current.abort();
        abortControllerRef.current = null;
      }
    };
  }, [messages.length]); // 只在消息数量变化时检查

  const handleSend = async (overrideInput?: string) => {
    let textToSend = overrideInput || input;
    if (!textToSend.trim() || isLoading) return;
    const cost = mode === 'VIDEO' ? 500 : mode === 'IMAGE' ? 100 : 10;
    if (!tokenContext.consumeTokens(cost)) return;
    const userMsg: ChatMessage = { id: Date.now().toString(), role: MessageRole.USER, text: textToSend };
    setMessages(prev => [...prev, userMsg]);
    setInput('');
    setIsLoading(true);
    if(messages.length === 0) setShowGuide(false);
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
        responseMsg.text = await generateChatResponse('mimo-v2-flash', historyForApi, userMsg.text || '', DIAOLOU_KNOWLEDGE_BASE);
      } else if (mode === 'IMAGE') {
        let imageResult: string | string[] | null = null;
        try {
          const promptText = userMsg.text || '';
          
          // 创建任务并获取taskId
          const taskId = await createComfyUITask('diaolou', promptText, {
            width: 1024,
            height: 1024,
            steps: 20,  // 优化：从30减少到20，速度提升约30-40%，质量几乎相同
            baseModel: 'hunyuan_dit_1.2.safetensors'
          });
          
          // 保存任务信息以便恢复
          sessionStorage.setItem(`${STORAGE_KEY}_taskId`, taskId);
          sessionStorage.setItem(`${STORAGE_KEY}_prompt`, promptText);
          
          // 重置进度
          setGenerationProgress({ waited: 0, maxWait: 300, status: 'processing' });
          
          // 轮询任务状态（即使组件卸载也会继续），带进度回调
          // 使用更短的轮询间隔（1.5秒）以提供更实时的进度反馈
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
              responseMsg.text = lang === 'zh' ? `✅ 已生成 ${imageResult.length} 张图像` : `✅ Generated ${imageResult.length} images`;
            } else {
              responseMsg.text = lang === 'zh' ? `✅ 图像生成完毕` : `✅ Image Generated`;
            }
          } else {
            responseMsg.text = lang === 'zh' ? `⚠️ 图像生成失败，请重试` : `⚠️ Image generation failed, please try again`;
          }
        } catch (imageError: any) {
          // 清除任务信息（即使出错也要清除）
          sessionStorage.removeItem(`${STORAGE_KEY}_taskId`);
          sessionStorage.removeItem(`${STORAGE_KEY}_prompt`);
          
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
      } else if (mode === 'VIDEO') {
        // 视频生成功能敬请期待
        responseMsg.text = lang === 'zh' 
          ? "🎬 视频生成功能正在开发中，敬请期待！" 
          : "🎬 Video generation feature is coming soon, stay tuned!";
      }
      // 检查组件是否仍然挂载，避免在卸载后更新状态
      if (isMountedRef.current) {
        setMessages(prev => {
          const updated = [...prev, responseMsg];
          // 自动保存到localStorage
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
    <div className="flex h-full bg-obsidian relative text-white/90">
      <div className="flex-1 flex flex-col h-full relative z-10 px-6 py-6">
          <div className="flex-1 glass-card rounded-[2.5rem] flex flex-col overflow-hidden border border-white/5 relative">
                      <div className="px-6 md:px-10 py-6 border-b border-white/5 flex flex-col md:flex-row justify-between items-start md:items-center gap-4 bg-white/[0.02]">
                  <div className="flex items-center gap-4">
                      <div className="w-10 h-10 rounded-xl bg-bronze/10 flex items-center justify-center text-bronze border border-bronze/20">
                          <Landmark size={20} />
                      </div>
                      <div className="flex-1">
                        <h2 className="text-xl font-serif font-bold text-white tracking-wide uppercase">{t.menu.diaolou}</h2>
                        <p className="text-[9px] text-white/30 font-bold uppercase tracking-widest">Constructing Heritage</p>
                      </div>
                      {messages.length > 0 && (
                        <button 
                          onClick={() => {
                            setMessages([]);
                            setShowGuide(true);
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
                    {[{ id: 'CHAT', icon: <MessageSquare size={14}/>, label: t.modes.chat }, { id: 'IMAGE', icon: <ImageIcon size={14}/>, label: t.modes.image }, { id: 'VIDEO', icon: <Video size={14}/>, label: t.modes.video }].map(btn => (
                      <button key={btn.id} onClick={() => setMode(btn.id as any)} className={`flex items-center gap-2 px-4 md:px-6 py-2 rounded-xl text-[10px] font-bold uppercase tracking-widest transition-all flex-1 md:flex-initial ${mode === btn.id ? 'bg-white/10 text-white shadow-xl' : 'text-white/30 hover:text-white'}`}>
                        {btn.icon} <span className="hidden sm:inline">{btn.label}</span>
                      </button>
                    ))}
                  </div>
              </div>
              <div className="flex-1 overflow-y-auto p-6 md:p-10 custom-scrollbar" ref={scrollRef}>
                {messages.length === 0 ? (
                    <div className="h-full flex flex-col items-center justify-center text-center max-w-4xl mx-auto">
                        <div className="w-24 h-24 rounded-[2rem] bg-gradient-to-br from-bronze to-ink border border-bronze/20 flex items-center justify-center mb-10 shadow-2xl">
                            <Landmark size={40} className="text-white" />
                        </div>
                        <h3 className="text-6xl font-serif font-bold text-white mb-6 tracking-tighter">{t.welcomeDiaolou}</h3>
                        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 w-full">
                            {prompts.map((p, idx) => (
                                <button key={idx} onClick={() => handleSend(p.prompt)} className="text-left bg-white/[0.02] border border-white/5 p-8 rounded-[2rem] hover:bg-white/[0.05] hover:border-bronze/30 transition-all group">
                                    <div className="flex justify-between items-center mb-4"><span className="text-[10px] font-bold text-bronze uppercase tracking-[0.3em]">{p.label}</span><ChevronRight size={14}/></div>
                                    <span className="text-sm text-white/60 italic font-light line-clamp-2">"{p.prompt}"</span>
                                </button>
                            ))}
                        </div>
                    </div>
                ) : (
                    <div className="max-w-4xl mx-auto space-y-12">
                        {messages.map(m => <ChatMessageItem key={m.id} message={m} lang={lang} onSave={onSave} onJournal={onJournal} />)}
                        {isLoading && (
                          <div className="flex flex-col items-center gap-3 text-bronze bg-white/[0.03] px-8 py-5 rounded-full w-fit animate-pulse mx-auto">
                            <div className="flex items-center gap-4">
                              <Loader2 className="animate-spin" size={18} /> 
                              <span className="text-[10px] font-bold tracking-[0.4em] uppercase">{t.loading}</span>
                            </div>
                            {generationProgress && mode === 'IMAGE' && (
                              <div className="text-xs text-bronze/70 text-center space-y-1">
                                <div>
                                  {lang === 'zh' 
                                    ? `⏳ 已等待 ${Math.floor(generationProgress.waited)} 秒`
                                    : `⏳ Waited ${Math.floor(generationProgress.waited)}s`}
                                </div>
                                <div className="text-[10px] text-bronze/50">
                                  {lang === 'zh' 
                                    ? `预计还需约 ${Math.max(0, Math.ceil((generationProgress.maxWait - generationProgress.waited) / 60))} 分钟`
                                    : `Estimated ${Math.max(0, Math.ceil((generationProgress.maxWait - generationProgress.waited) / 60))} min remaining`}
                                </div>
                                <div className="w-48 h-1 bg-white/10 rounded-full overflow-hidden mt-2">
                                  <div 
                                    className="h-full bg-bronze transition-all duration-300"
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
              <div className="p-4 md:p-8 px-4 md:px-10 bg-white/[0.01] border-t border-white/5">
                <div className="max-w-4xl mx-auto w-full">
                  {mode === 'VIDEO' && (
                      <div className="bg-white/[0.03] rounded-2xl p-6 mb-6 border border-white/5 space-y-4">
                          <label className="block text-[10px] text-white/40 uppercase tracking-widest mb-2">
                            {lang === 'zh' ? '视频生成参数' : 'Video Generation Parameters'}
                          </label>
                          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                              <div>
                                  <label className="block text-[10px] text-white/40 uppercase tracking-widest mb-2">{lang === 'zh' ? '模型' : 'Model'}</label>
                                  <select value={videoModel} onChange={(e) => setVideoModel(e.target.value as any)} className="w-full bg-white/5 border border-white/10 rounded-xl px-3 py-2 text-white text-sm focus:outline-none focus:border-bronze">
                                      <option value="veo3-fast">Veo3 Fast</option>
                                      <option value="veo31-fast">Veo31 Fast</option>
                                  </select>
                              </div>
                              <div className="flex items-center gap-3 pt-6">
                                  <input 
                                      type="checkbox" 
                                      id="enable-extend-img-video" 
                                      checked={enableExtendImg} 
                                      onChange={(e) => setEnableExtendImg(e.target.checked)}
                                      className="w-4 h-4 rounded border-white/20 bg-white/5 text-bronze focus:ring-bronze"
                                  />
                                  <label htmlFor="enable-extend-img-video" className="text-sm text-white/70 cursor-pointer">
                                      {lang === 'zh' ? '扩展图片比例' : 'Extend Image Ratio'}
                                  </label>
                              </div>
                              <div className="flex items-center gap-3 pt-6">
                                  <input 
                                      type="checkbox" 
                                      id="enable-translation-video" 
                                      checked={enableTranslation} 
                                      onChange={(e) => setEnableTranslation(e.target.checked)}
                                      className="w-4 h-4 rounded border-white/20 bg-white/5 text-bronze focus:ring-bronze"
                                  />
                                  <label htmlFor="enable-translation-video" className="text-sm text-white/70 cursor-pointer">
                                      {lang === 'zh' ? '自动翻译提示词' : 'Auto Translate Prompt'}
                                  </label>
                              </div>
                          </div>
                          
                          {/* 图生视频功能：上传参考图片 */}
                          <div className="border-t border-white/5 pt-4 space-y-3">
                              <label className="block text-[10px] text-white/40 uppercase tracking-widest mb-2">
                                {lang === 'zh' ? '图生视频：上传参考图片（可选）' : 'Image-to-Video: Upload Reference Image (Optional)'}
                              </label>
                              <input
                                ref={fileInputRef}
                                type="file"
                                accept="image/*"
                                onChange={(e) => {
                                  const files = Array.from(e.target.files || []);
                                  setUploadedImages(files.slice(0, 1)); // 视频只支持一张参考图片
                                }}
                                className="hidden"
                              />
                              <div className="flex items-center gap-3">
                                <button
                                  onClick={() => fileInputRef.current?.click()}
                                  className="px-4 py-2 bg-white/5 border border-white/10 rounded-xl text-white text-sm hover:bg-white/10 transition-all flex items-center gap-2"
                                >
                                  <Upload size={16} />
                                  <span>{lang === 'zh' ? '上传参考图片' : 'Upload Reference'}</span>
                                </button>
                                {uploadedImages.length > 0 && (
                                  <button
                                    onClick={() => setUploadedImages([])}
                                    className="px-4 py-2 bg-cinnabar/20 border border-cinnabar/30 rounded-xl text-cinnabar text-sm hover:bg-cinnabar/30 transition-all"
                                  >
                                    {lang === 'zh' ? '清除' : 'Clear'}
                                  </button>
                                )}
                              </div>
                              {uploadedImages.length > 0 && (
                                <div className="mt-3">
                                  <img
                                    src={uploadedImages[0] instanceof File ? URL.createObjectURL(uploadedImages[0]) : uploadedImages[0]}
                                    alt="Reference"
                                    className="w-full max-w-xs h-32 object-cover rounded-lg border border-white/10"
                                  />
                                </div>
                              )}
                          </div>
                      </div>
                  )}
                  {mode === 'IMAGE' && (
                      <div className="bg-white/[0.03] rounded-xl p-4 mb-4 border border-white/5">
                          <label className="block text-[10px] text-white/50 uppercase tracking-widest mb-2">
                              {lang === 'zh' ? '测试提示词' : 'Test Prompts'}
                          </label>
                          <div className="flex flex-wrap gap-1.5 mb-2">
                              {testPrompts.map((testPrompt, idx) => (
                                  <button
                                      key={idx}
                                      onClick={() => handleSend(testPrompt)}
                                      disabled={isLoading}
                                      className="px-3 py-1.5 bg-white/5 border border-white/10 rounded text-white text-[10px] hover:bg-bronze/20 hover:border-bronze/50 transition-all disabled:opacity-50 disabled:cursor-not-allowed"
                                      title={testPrompt}
                                  >
                                      {idx + 1}
                                  </button>
                              ))}
                          </div>
                          <div className="text-[10px] text-white/40">
                              {lang === 'zh' 
                                ? '💡 可直接输入中文提示词，系统会自动翻译为英文' 
                                : '💡 Enter Chinese prompts, auto-translated to English'}
                          </div>
                      </div>
                  )}
                  <div className="relative group">
                    <input type="text" value={input} onChange={(e) => setInput(e.target.value)} onKeyDown={(e) => e.key === 'Enter' && handleSend()} placeholder={t.inputPlaceholder} disabled={isLoading} className="w-full bg-white/[0.03] border border-white/10 text-white rounded-3xl pl-8 pr-20 py-6 focus:outline-none focus:border-bronze/50 transition-all text-lg font-light"/>
                    <button onClick={() => handleSend()} disabled={isLoading || !input.trim()} className={`absolute right-3 top-3 bottom-3 px-6 rounded-2xl transition-all ${isLoading || !input.trim() ? 'text-white/20' : 'bg-bronze text-black hover:scale-105'}`}>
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

export default DiaolouModule;
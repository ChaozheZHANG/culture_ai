import React, { useState, useRef, useEffect } from 'react';
import { ChatMessage, MessageRole, TokenContextType, Language } from '../types';
import ChatMessageItem from '../components/ChatMessage';
import { generateChatResponse, generateImage, generateVideo } from '../services/aiService';
import { DIAOLOU_KNOWLEDGE_BASE, TRANSLATIONS, DIAOLOU_PROMPTS, STYLE_PRESETS } from '../constants';
import { storage } from '../utils/storage';
import { MessageSquare, Image as ImageIcon, Video, Send, Loader2, Landmark, X, ChevronRight, Upload, XCircle } from 'lucide-react';

interface Props {
  tokenContext: TokenContextType;
  lang: Language;
  onSave: (url: string, type: 'image' | 'video', prompt: string) => void;
  onJournal: (content: string, imageUrl?: string) => void;
}

const DiaolouModule: React.FC<Props> = ({ tokenContext, lang, onSave, onJournal }) => {
  const t = TRANSLATIONS[lang];
  const prompts = DIAOLOU_PROMPTS[lang];
  const styles = STYLE_PRESETS.diaolou;

  const STORAGE_KEY = 'diaolou';
  const [messages, setMessages] = useState<ChatMessage[]>(() => {
    // 从localStorage加载对话记录
    const saved = storage.getConversation(STORAGE_KEY);
    return saved.length > 0 ? saved : [];
  });
  const [input, setInput] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [mode, setMode] = useState<'CHAT' | 'IMAGE' | 'VIDEO'>('CHAT');
  const [selectedStyle, setSelectedStyle] = useState(styles[0]);
  const scrollRef = useRef<HTMLDivElement>(null);
  const [showGuide, setShowGuide] = useState(messages.length === 0);
  
  // Nano API 图片生成参数（默认启用并使用最强模型）
  const [useNano, setUseNano] = useState(true); // 默认启用Nano API
  const [nanoModel, setNanoModel] = useState<'nano-banana' | 'nano-banana-pro'>('nano-banana-pro'); // 默认使用最强模型
  const [nanoResolution, setNanoResolution] = useState<'1K' | '2K' | '4K'>('2K'); // 默认使用2K分辨率
  const [nanoNumImages, setNanoNumImages] = useState(1);
  const [nanoAspectRatio, setNanoAspectRatio] = useState<'21:9' | '16:9' | '9:16' | '4:3' | '3:4' | '3:2' | '2:3' | '5:4' | '4:5' | '1:1'>('1:1');
  
  // 图生图功能：上传的图片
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

  const handleSend = async (overrideInput?: string) => {
    let textToSend = overrideInput || input;
    if (!textToSend.trim() || isLoading) return;
    const cost = mode === 'VIDEO' ? 500 : mode === 'IMAGE' ? 100 : 10;
    if (!tokenContext.consumeTokens(cost)) return;
    if ((mode === 'IMAGE' || mode === 'VIDEO') && selectedStyle && !textToSend.includes(selectedStyle.prompt)) {
        textToSend = `${textToSend}, ${selectedStyle.prompt}`;
    }
    const userMsg: ChatMessage = { id: Date.now().toString(), role: MessageRole.USER, text: textToSend };
    setMessages(prev => [...prev, userMsg]);
    setInput('');
    setIsLoading(true);
    if(messages.length === 0) setShowGuide(false);
    try {
      let responseMsg: ChatMessage = { id: (Date.now() + 1).toString(), role: MessageRole.MODEL };
      if (mode === 'CHAT') {
        const historyForApi: any = messages
          .filter(m => m.text)
          .map(m => ({ 
            role: m.role === MessageRole.USER ? 'user' : 'assistant', 
            parts: [{ text: m.text || '' }] 
          }));
        responseMsg.text = await generateChatResponse('mimo-v2-flash', historyForApi, userMsg.text || '', DIAOLOU_KNOWLEDGE_BASE);
      } else if (mode === 'IMAGE') {
        let imageResult: string | string[] | null = null;
        try {
          if (useNano) {
            imageResult = await generateImage(userMsg.text || '', false, true, {
              model: nanoModel,
              resolution: nanoResolution,
              numImages: nanoNumImages,
              aspectRatio: nanoAspectRatio,
              filesUrl: uploadedImages.length > 0 ? uploadedImages : undefined
            });
          } else {
            imageResult = await generateImage(userMsg.text || '', false, false);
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
          console.error('Image generation error:', imageError);
          responseMsg.text = lang === 'zh' 
            ? `⚠️ 图像生成失败：${imageError.message || '未知错误'}。请检查网络连接和API配置。` 
            : `⚠️ Image generation failed: ${imageError.message || 'Unknown error'}. Please check network and API configuration.`;
        }
      } else if (mode === 'VIDEO') {
        let videoResult: string | null = null;
        try {
          // 如果上传了图片，使用filesUrl数组（图生视频）
          // 直接传递filesUrl数组，generateVideo函数会处理File对象转换
          videoResult = await generateVideo(userMsg.text || '', {
            model: videoModel,
            enableExtendImg,
            enableTranslation,
            filesUrl: uploadedImages.length > 0 ? uploadedImages : undefined
          });

          if (videoResult) {
            responseMsg.videoUri = videoResult;
            responseMsg.text = lang === 'zh' ? "✅ 视频生成完毕" : "✅ Video Generated";
          } else {
            responseMsg.text = lang === 'zh' ? "⚠️ 视频生成失败，请重试" : "⚠️ Video generation failed, please try again";
          }
        } catch (videoError: any) {
          console.error('Video generation error:', videoError);
          responseMsg.text = lang === 'zh' 
            ? `⚠️ 视频生成失败：${videoError.message || '未知错误'}。请检查网络连接和API配置。` 
            : `⚠️ Video generation failed: ${videoError.message || 'Unknown error'}. Please check network and API configuration.`;
        }
      }
      setMessages(prev => {
        const updated = [...prev, responseMsg];
        // 自动保存到localStorage
        storage.saveConversation(STORAGE_KEY, updated);
        return updated;
      });
    } catch (err) {
      setMessages(prev => {
        const updated = [...prev, { id: Date.now().toString(), role: MessageRole.MODEL, text: "Interface interruption. Try again." }];
        storage.saveConversation(STORAGE_KEY, updated);
        return updated;
      });
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="flex h-full bg-transparent relative text-white/90">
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
                        {isLoading && <div className="flex items-center gap-4 text-bronze bg-white/[0.03] px-8 py-5 rounded-full w-fit animate-pulse mx-auto">
                            <Loader2 className="animate-spin" size={18} /> <span className="text-[10px] font-bold tracking-[0.4em] uppercase">{t.loading}</span>
                        </div>}
                    </div>
                )}
              </div>
              <div className="p-4 md:p-8 px-4 md:px-10 bg-white/[0.01] border-t border-white/5">
                <div className="max-w-4xl mx-auto w-full">
                  {(mode === 'IMAGE' || mode === 'VIDEO') && (
                      <div className="flex gap-3 mb-6 overflow-x-auto scrollbar-hide py-1">
                          {styles.map(s => <button key={s.id} onClick={() => setSelectedStyle(s)} className={`px-5 py-2 rounded-full text-[9px] font-bold uppercase tracking-widest border transition-all ${selectedStyle.id === s.id ? 'bg-bronze text-black border-bronze' : 'bg-white/5 text-white/40 border-white/10'}`}>{s.label}</button>)}
                      </div>
                  )}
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
                      <div className="bg-white/[0.03] rounded-2xl p-6 mb-6 border border-white/5 space-y-4">
                          <div className="flex items-center gap-3 mb-4">
                              <input 
                                  type="checkbox" 
                                  id="use-nano" 
                                  checked={useNano} 
                                  onChange={(e) => setUseNano(e.target.checked)}
                                  className="w-4 h-4 rounded border-white/20 bg-white/5 text-bronze focus:ring-bronze"
                              />
                              <label htmlFor="use-nano" className="text-sm font-bold text-white uppercase tracking-wider cursor-pointer">
                                  {lang === 'zh' ? '使用 Nano API (高质量)' : 'Use Nano API (High Quality)'}
                              </label>
                          </div>
                          
                          {/* 图生图功能：图片上传 */}
                          {useNano && (
                            <div className="border-t border-white/5 pt-4 space-y-3">
                              <label className="block text-[10px] text-white/40 uppercase tracking-widest mb-2">
                                {lang === 'zh' ? '图生图：上传参考图片（可选）' : 'Image-to-Image: Upload Reference Images (Optional)'}
                              </label>
                              <input
                                ref={fileInputRef}
                                type="file"
                                accept="image/*"
                                multiple
                                onChange={(e) => {
                                  const files = Array.from(e.target.files || []);
                                  setUploadedImages(prev => [...prev, ...files]);
                                }}
                                className="hidden"
                              />
                              <div className="flex items-center gap-3">
                                <button
                                  onClick={() => fileInputRef.current?.click()}
                                  className="px-4 py-2 bg-white/5 border border-white/10 rounded-xl text-white text-sm hover:bg-white/10 transition-all flex items-center gap-2"
                                >
                                  <Upload size={16} />
                                  <span>{lang === 'zh' ? '上传图片' : 'Upload Images'}</span>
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
                                <div className="grid grid-cols-4 gap-2 mt-3">
                                  {uploadedImages.map((img, idx) => (
                                    <div key={idx} className="relative group">
                                      <img
                                        src={img instanceof File ? URL.createObjectURL(img) : img}
                                        alt={`Reference ${idx + 1}`}
                                        className="w-full h-20 object-cover rounded-lg border border-white/10"
                                      />
                                      <button
                                        onClick={() => setUploadedImages(prev => prev.filter((_, i) => i !== idx))}
                                        className="absolute -top-1 -right-1 p-1 bg-cinnabar/80 rounded-full opacity-0 group-hover:opacity-100 transition-opacity"
                                      >
                                        <XCircle size={14} className="text-white" />
                                      </button>
                                    </div>
                                  ))}
                                </div>
                              )}
                            </div>
                          )}
                          {useNano && (
                              <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                                  <div>
                                      <label className="block text-[10px] text-white/40 uppercase tracking-widest mb-2">{lang === 'zh' ? '模型' : 'Model'}</label>
                                      <select value={nanoModel} onChange={(e) => setNanoModel(e.target.value as any)} className="w-full bg-white/5 border border-white/10 rounded-xl px-3 py-2 text-white text-sm focus:outline-none focus:border-bronze">
                                          <option value="nano-banana">nano-banana</option>
                                          <option value="nano-banana-pro">nano-banana-pro</option>
                                      </select>
                                  </div>
                                  <div>
                                      <label className="block text-[10px] text-white/40 uppercase tracking-widest mb-2">{lang === 'zh' ? '分辨率' : 'Resolution'}</label>
                                      <select value={nanoResolution} onChange={(e) => setNanoResolution(e.target.value as any)} className="w-full bg-white/5 border border-white/10 rounded-xl px-3 py-2 text-white text-sm focus:outline-none focus:border-bronze">
                                          <option value="1K">1K</option>
                                          <option value="2K">2K</option>
                                          <option value="4K">4K</option>
                                      </select>
                                  </div>
                                  <div>
                                      <label className="block text-[10px] text-white/40 uppercase tracking-widest mb-2">{lang === 'zh' ? '数量' : 'Count'}</label>
                                      <input type="number" min="1" max="4" value={nanoNumImages} onChange={(e) => setNanoNumImages(Math.min(4, Math.max(1, parseInt(e.target.value) || 1)))} className="w-full bg-white/5 border border-white/10 rounded-xl px-3 py-2 text-white text-sm focus:outline-none focus:border-bronze" />
                                  </div>
                                  <div>
                                      <label className="block text-[10px] text-white/40 uppercase tracking-widest mb-2">{lang === 'zh' ? '比例' : 'Aspect'}</label>
                                      <select value={nanoAspectRatio} onChange={(e) => setNanoAspectRatio(e.target.value as any)} className="w-full bg-white/5 border border-white/10 rounded-xl px-3 py-2 text-white text-sm focus:outline-none focus:border-bronze">
                                          <option value="1:1">1:1</option>
                                          <option value="16:9">16:9</option>
                                          <option value="9:16">9:16</option>
                                          <option value="4:3">4:3</option>
                                          <option value="3:4">3:4</option>
                                          <option value="3:2">3:2</option>
                                          <option value="2:3">2:3</option>
                                          <option value="21:9">21:9</option>
                                          <option value="5:4">5:4</option>
                                          <option value="4:5">4:5</option>
                                      </select>
                                  </div>
                              </div>
                          )}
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
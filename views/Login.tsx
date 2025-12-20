import React, { useState } from 'react';
import { User, Language } from '../types';
import { TRANSLATIONS, INITIAL_TOKENS } from '../constants';
import { login, register, wechatLogin } from '../utils/auth';
import { Loader2, ArrowRight, Sparkles, Globe2, MoveRight, Mail, Phone, Lock, Fingerprint, User as UserIcon, ShieldCheck } from 'lucide-react';

interface Props {
  onLogin: (user: User) => void;
  lang: Language;
}

const Login: React.FC<Props> = ({ onLogin, lang }) => {
  const t = TRANSLATIONS[lang];
  const [isLoading, setIsLoading] = useState(false);
  const [mode, setMode] = useState<'LOGIN' | 'REGISTER'>('LOGIN');
  const [authMethod, setAuthMethod] = useState<'PHONE' | 'EMAIL'>('EMAIL');
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [error, setError] = useState('');

  const handleAction = async () => {
    setError('');
    
    if (!username.trim() && authMethod === 'EMAIL') {
      setError(lang === 'zh' ? '请输入用户名' : 'Please enter username');
      return;
    }
    
    if (authMethod === 'EMAIL' && !email.trim() && mode === 'REGISTER') {
      setError(lang === 'zh' ? '请输入邮箱' : 'Please enter email');
      return;
    }
    
    if (!password.trim()) {
      setError(lang === 'zh' ? '请输入密码' : 'Please enter password');
      return;
    }
    
    if (mode === 'REGISTER' && password !== confirmPassword) {
      setError(lang === 'zh' ? '两次输入的密码不一致' : 'Passwords do not match');
      return;
    }
    
    setIsLoading(true);
    
    try {
      const authData = mode === 'REGISTER' 
        ? await register(username || email, password, authMethod === 'EMAIL' ? email : undefined)
        : await login(authMethod === 'EMAIL' ? (username || email) : phone, password);
      
      if (authData.success && authData.user) {
        onLogin({
          username: authData.user.username,
          avatar: authData.user.avatar,
          isPro: authData.user.isPro,
          tokens: authData.user.tokens || INITIAL_TOKENS
        });
      } else {
        setError(authData.message || (lang === 'zh' ? '登录失败，请检查用户名和密码' : 'Login failed'));
      }
    } catch (err: any) {
      setError(err.message || (lang === 'zh' ? '登录时发生错误' : 'Login error occurred'));
    } finally {
      setIsLoading(false);
    }
  };

  const handleWechatLogin = () => {
    wechatLogin();
  };

  return (
    <div className="h-full w-full flex bg-obsidian overflow-hidden">
      {/* Cinematic Left Side (Fixed) */}
      <div className="hidden lg:flex w-[60%] relative bg-black items-end p-12 md:p-20 overflow-hidden">
         <div 
            className="absolute inset-0 bg-cover bg-center opacity-70 animate-pulse transition-all duration-[10s]"
            style={{ backgroundImage: 'url(/pic/diaolou/微信图片_20251218025128_688_42.jpg)' }}
         ></div>
         <div className="absolute inset-0 bg-gradient-to-t from-obsidian via-obsidian/20 to-transparent"></div>
         <div className="relative z-10 max-w-2xl animate-fade-in">
             <div className="flex items-center gap-4 mb-8">
                 <div className="w-14 h-14 bg-bronze rounded-2xl flex items-center justify-center text-black shadow-2xl">
                     <Globe2 size={28} />
                 </div>
                 <span className="text-white/60 font-bold tracking-[0.5em] text-[10px] uppercase">Heritage Intelligence v4.0</span>
             </div>
             <h1 className="text-8xl font-serif font-bold text-white mb-8 leading-[0.9] tracking-tighter">
                Digitized <br/>
                <span className="text-shimmer italic">Heritage.</span>
             </h1>
             <p className="text-2xl text-white/40 font-light leading-relaxed max-w-lg tracking-wide">
                Unlock 5000 initial credits by authorizing your cultural exploration account.
             </p>
         </div>
      </div>

      {/* Right Side (Form) */}
      <div className="w-full lg:w-[40%] flex flex-col justify-center px-6 md:px-12 lg:px-24 glass-card border-none relative overflow-y-auto custom-scrollbar">
        <div className="max-w-md w-full mx-auto py-8 md:py-12 animate-fade-in">
            {/* Logo Section */}
            <div className="mb-8 md:mb-12">
                <div className="w-16 h-16 bg-gradient-to-br from-bronze to-ink rounded-2xl flex items-center justify-center mb-8 border border-bronze/20 shadow-2xl">
                    <span className="text-4xl font-serif font-bold text-white mb-1">五</span>
                </div>
                <h2 className="text-4xl font-serif font-bold text-white mb-2 tracking-tight">
                    {mode === 'LOGIN' ? t.login.title : t.login.registerBtn}
                </h2>
                <p className="text-white/40 font-light text-sm">{t.login.subtitle}</p>
            </div>

            {/* Login/Register Mode Switcher */}
            <div className="flex gap-3 mb-8 p-1 bg-white/[0.03] rounded-2xl border border-white/5">
                <button 
                  onClick={() => setMode('LOGIN')} 
                  className={`flex-1 py-3 text-[10px] font-bold uppercase tracking-widest rounded-xl transition-all ${mode === 'LOGIN' ? 'bg-white/10 text-bronze shadow-lg' : 'text-white/30 hover:text-white/50'}`}
                >
                    登录
                </button>
                <button 
                  onClick={() => setMode('REGISTER')} 
                  className={`flex-1 py-3 text-[10px] font-bold uppercase tracking-widest rounded-xl transition-all ${mode === 'REGISTER' ? 'bg-white/10 text-bronze shadow-lg' : 'text-white/30 hover:text-white/50'}`}
                >
                    注册
                </button>
            </div>

            {/* Mode Switcher Buttons */}
            <div className="flex gap-4 mb-8 p-1.5 bg-white/[0.03] rounded-2xl border border-white/5">
                <button 
                  onClick={() => setAuthMethod('PHONE')} 
                  className={`flex-1 py-3 text-[10px] font-bold uppercase tracking-widest rounded-xl transition-all ${authMethod === 'PHONE' ? 'bg-white/10 text-bronze shadow-lg' : 'text-white/30 hover:text-white/50'}`}
                >
                    {t.login.phone}
                </button>
                <button 
                  onClick={() => setAuthMethod('EMAIL')} 
                  className={`flex-1 py-3 text-[10px] font-bold uppercase tracking-widest rounded-xl transition-all ${authMethod === 'EMAIL' ? 'bg-white/10 text-bronze shadow-lg' : 'text-white/30 hover:text-white/50'}`}
                >
                    {t.login.email}
                </button>
            </div>

            {/* Error Message */}
            {error && (
              <div className="mb-6 p-4 bg-cinnabar/10 border border-cinnabar/30 rounded-xl text-cinnabar text-sm animate-fade-in">
                {error}
              </div>
            )}

            {/* Inputs Container */}
            <div className="space-y-4 mb-8">
                {mode === 'REGISTER' && (
                  <div className="relative animate-fade-in">
                      <div className="absolute inset-y-0 left-0 pl-4 flex items-center text-white/30">
                          <UserIcon size={18} />
                      </div>
                      <input 
                          type="text" 
                          value={username}
                          onChange={(e) => setUsername(e.target.value)}
                          placeholder={t.login.username} 
                          className="w-full bg-white/[0.03] border border-white/10 rounded-xl py-4 pl-12 pr-4 text-white focus:border-bronze/50 transition-all focus:outline-none"
                      />
                  </div>
                )}
                
                <div className="relative">
                    <div className="absolute inset-y-0 left-0 pl-4 flex items-center text-white/30">
                        {authMethod === 'PHONE' ? <Phone size={18} /> : <Mail size={18} />}
                    </div>
                    {authMethod === 'PHONE' ? (
                      <input 
                          type="tel" 
                          value={phone}
                          onChange={(e) => setPhone(e.target.value)}
                          placeholder="1XX XXXX XXXX" 
                          className="w-full bg-white/[0.03] border border-white/10 rounded-xl py-4 pl-12 pr-4 text-white focus:border-bronze/50 transition-all focus:outline-none"
                      />
                    ) : (
                      <input 
                          type="email" 
                          value={email}
                          onChange={(e) => setEmail(e.target.value)}
                          placeholder={mode === 'LOGIN' ? (username ? username : "邮箱或用户名") : "scholar@academy.edu"} 
                          className="w-full bg-white/[0.03] border border-white/10 rounded-xl py-4 pl-12 pr-4 text-white focus:border-bronze/50 transition-all focus:outline-none"
                      />
                    )}
                </div>

                {mode === 'LOGIN' && authMethod === 'EMAIL' && !username && (
                  <div className="relative">
                      <div className="absolute inset-y-0 left-0 pl-4 flex items-center text-white/30">
                          <UserIcon size={18} />
                      </div>
                      <input 
                          type="text" 
                          value={username}
                          onChange={(e) => setUsername(e.target.value)}
                          placeholder="用户名（可选）" 
                          className="w-full bg-white/[0.03] border border-white/10 rounded-xl py-4 pl-12 pr-4 text-white focus:border-bronze/50 transition-all focus:outline-none"
                      />
                  </div>
                )}

                <div className="relative">
                    <div className="absolute inset-y-0 left-0 pl-4 flex items-center text-white/30">
                        <Lock size={18} />
                    </div>
                    <input 
                        type="password" 
                        value={password}
                        onChange={(e) => setPassword(e.target.value)}
                        onKeyDown={(e) => e.key === 'Enter' && handleAction()}
                        placeholder="••••••••" 
                        className="w-full bg-white/[0.03] border border-white/10 rounded-xl py-4 pl-12 pr-4 text-white focus:border-bronze/50 transition-all focus:outline-none"
                    />
                </div>

                {mode === 'REGISTER' && (
                  <div className="relative animate-fade-in">
                      <div className="absolute inset-y-0 left-0 pl-4 flex items-center text-white/30">
                          <ShieldCheck size={18} />
                      </div>
                      <input 
                          type="password" 
                          value={confirmPassword}
                          onChange={(e) => setConfirmPassword(e.target.value)}
                          onKeyDown={(e) => e.key === 'Enter' && handleAction()}
                          placeholder={t.login.confirmPassword} 
                          className="w-full bg-white/[0.03] border border-white/10 rounded-xl py-4 pl-12 pr-4 text-white focus:border-bronze/50 transition-all focus:outline-none"
                      />
                  </div>
                )}
            </div>

            {/* Primary Action */}
            <button
                onClick={handleAction}
                disabled={isLoading}
                className="w-full h-16 bg-white text-black font-bold rounded-2xl hover:bg-bronze transition-all flex items-center justify-center gap-4 group shadow-2xl disabled:opacity-50"
            >
                {isLoading ? <Loader2 className="animate-spin" /> : <Fingerprint size={20} />}
                <span className="font-serif tracking-widest uppercase text-xs">
                  {mode === 'LOGIN' ? t.login.btn : t.login.registerBtn}
                </span>
            </button>

            {/* Toggle Mode */}
            <div className="mt-8 text-center">
                <button 
                  onClick={() => setMode(mode === 'LOGIN' ? 'REGISTER' : 'LOGIN')}
                  className="text-[10px] font-bold text-white/40 uppercase tracking-widest hover:text-bronze transition-colors"
                >
                  {mode === 'LOGIN' ? t.login.toggleToRegister : t.login.toggleToLogin}
                </button>
            </div>

            {/* Social Divider */}
            <div className="mt-12 flex items-center gap-4">
                <div className="h-px flex-1 bg-white/5"></div>
                <span className="text-[10px] text-white/20 uppercase tracking-widest font-bold">Social Authentication</span>
                <div className="h-px flex-1 bg-white/5"></div>
            </div>

            {/* WeChat Login */}
            <button onClick={handleWechatLogin} className="w-full mt-8 py-4 bg-white/[0.03] border border-white/10 rounded-2xl text-[10px] font-bold uppercase tracking-widest text-white/60 hover:bg-white/10 transition-all flex items-center justify-center gap-3">
                <img src="https://upload.wikimedia.org/wikipedia/commons/7/73/WeChat_logo.svg" className="w-4 h-4 grayscale opacity-50" alt="WeChat"/>
                {t.login.wechat}
            </button>

            {/* Footer info */}
            <p className="mt-8 md:mt-12 text-[9px] text-white/20 text-center leading-relaxed font-light tracking-wide uppercase pb-4">
                By continuing, you agree to our Terms of Service <br/> and Heritage Preservation Policy.
            </p>
        </div>
      </div>
    </div>
  );
};

export default Login;
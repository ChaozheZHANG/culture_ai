// 认证工具 - JWT认证和用户管理

import { storage } from './storage';

// API基础地址
// 开发环境：如果后端服务器运行在3001端口，使用 http://localhost:3001/api
// 生产环境：使用相对路径 /api（需要配置反向代理）
const API_BASE = import.meta.env.DEV 
  ? (import.meta.env.VITE_API_BASE || 'http://localhost:3001/api')
  : '/api';

export interface AuthResponse {
  success: boolean;
  token?: string;
  user?: {
    id: string;
    username: string;
    avatar: string;
    isPro: boolean;
    tokens: number;
  };
  message?: string;
}

// 登录（支持用户名密码）
export const login = async (username: string, password: string): Promise<AuthResponse> => {
  try {
    // 这里应该调用真实的API，目前先模拟
    // 实际项目中应该连接到后端API
    const response = await fetch(`${API_BASE}/auth/login`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ username, password }),
    });

    if (response.ok) {
      const data = await response.json();
      if (data.success && data.token) {
        storage.saveToken(data.token);
        if (data.user) {
          storage.saveUser(data.user);
        }
        return data;
      }
    }

    // 如果API不存在，使用模拟登录（仅用于开发）
    if (import.meta.env.DEV) {
      const mockToken = generateMockToken(username);
      const mockUser = {
        id: '1',
        username,
        avatar: `https://api.dicebear.com/7.x/avataaars/svg?seed=${username}`,
        isPro: true,
        tokens: 5000,
      };
      
      storage.saveToken(mockToken);
      storage.saveUser(mockUser);
      
      return {
        success: true,
        token: mockToken,
        user: mockUser,
      };
    }

    return { success: false, message: 'Login failed' };
  } catch (error) {
    console.error('Login error:', error);
    
    // 开发环境模拟登录
    if (import.meta.env.DEV) {
      const mockToken = generateMockToken(username);
      const mockUser = {
        id: '1',
        username,
        avatar: `https://api.dicebear.com/7.x/avataaars/svg?seed=${username}`,
        isPro: true,
        tokens: 5000,
      };
      
      storage.saveToken(mockToken);
      storage.saveUser(mockUser);
      
      return {
        success: true,
        token: mockToken,
        user: mockUser,
      };
    }
    
    return { success: false, message: 'Network error' };
  }
};

// 注册
export const register = async (username: string, password: string, email?: string): Promise<AuthResponse> => {
  try {
    const response = await fetch(`${API_BASE}/auth/register`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ username, password, email }),
    });

    if (response.ok) {
      const data = await response.json();
      if (data.success && data.token) {
        storage.saveToken(data.token);
        if (data.user) {
          storage.saveUser(data.user);
        }
        return data;
      }
    }

    // 开发环境模拟注册
    if (import.meta.env.DEV) {
      return await login(username, password);
    }

    return { success: false, message: 'Registration failed' };
  } catch (error) {
    console.error('Register error:', error);
    if (import.meta.env.DEV) {
      return await login(username, password);
    }
    return { success: false, message: 'Network error' };
  }
};

// 微信登录
export const wechatLogin = () => {
  // 微信授权登录
  const appId = import.meta.env.VITE_WECHAT_APPID || 'YOUR_WECHAT_APPID';
  const redirectUri = encodeURIComponent(window.location.origin + '/auth/wechat/callback');
  const wechatAuthUrl = `https://open.weixin.qq.com/connect/qrconnect?appid=${appId}&redirect_uri=${redirectUri}&response_type=code&scope=snsapi_login&state=STATE#wechat_redirect`;
  
  window.location.href = wechatAuthUrl;
};

// 验证token
export const verifyToken = async (token: string): Promise<boolean> => {
  try {
    const response = await fetch(`${API_BASE}/auth/verify`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${token}`,
      },
    });

    if (response.ok) {
      const data = await response.json();
      return data.valid === true;
    }
    
    // 开发环境：简单验证token格式
    if (import.meta.env.DEV) {
      return token.startsWith('mock_');
    }
    
    return false;
  } catch (error) {
    console.error('Verify token error:', error);
    // 开发环境默认通过
    if (import.meta.env.DEV) {
      return token.startsWith('mock_');
    }
    return false;
  }
};

// 登出
export const logout = () => {
  storage.clearAll();
};

// 获取当前用户
export const getCurrentUser = async (): Promise<any | null> => {
  const token = storage.getToken();
  const user = storage.getUser();
  
  if (!token || !user) {
    return null;
  }

  // 验证token是否有效
  const isValid = await verifyToken(token);
  if (!isValid) {
    logout();
    return null;
  }

  return user;
};

// 生成模拟token（仅用于开发）
const generateMockToken = (username: string): string => {
  // 简单模拟JWT格式
  const header = btoa(JSON.stringify({ alg: 'HS256', typ: 'JWT' }));
  const payload = btoa(JSON.stringify({
    sub: username,
    iat: Math.floor(Date.now() / 1000),
    exp: Math.floor(Date.now() / 1000) + (7 * 24 * 60 * 60), // 7天过期
  }));
  const signature = btoa('mock_signature');
  return `mock_${header}.${payload}.${signature}`;
};


// 本地存储工具 - 用于持久化对话记录等数据

const STORAGE_PREFIX = 'heritage_ai_';

export const storage = {
  // 保存对话记录
  saveConversation: (module: string, messages: any[]) => {
    try {
      localStorage.setItem(`${STORAGE_PREFIX}conversation_${module}`, JSON.stringify(messages));
    } catch (error) {
      console.error('Failed to save conversation:', error);
    }
  },

  // 获取对话记录
  getConversation: (module: string): any[] => {
    try {
      const data = localStorage.getItem(`${STORAGE_PREFIX}conversation_${module}`);
      return data ? JSON.parse(data) : [];
    } catch (error) {
      console.error('Failed to get conversation:', error);
      return [];
    }
  },

  // 清除对话记录
  clearConversation: (module: string) => {
    try {
      localStorage.removeItem(`${STORAGE_PREFIX}conversation_${module}`);
    } catch (error) {
      console.error('Failed to clear conversation:', error);
    }
  },

  // 保存用户数据
  saveUser: (user: any) => {
    try {
      localStorage.setItem(`${STORAGE_PREFIX}user`, JSON.stringify(user));
    } catch (error) {
      console.error('Failed to save user:', error);
    }
  },

  // 获取用户数据
  getUser: (): any | null => {
    try {
      const data = localStorage.getItem(`${STORAGE_PREFIX}user`);
      return data ? JSON.parse(data) : null;
    } catch (error) {
      console.error('Failed to get user:', error);
      return null;
    }
  },

  // 保存token
  saveToken: (token: string) => {
    try {
      localStorage.setItem(`${STORAGE_PREFIX}token`, token);
    } catch (error) {
      console.error('Failed to save token:', error);
    }
  },

  // 获取token
  getToken: (): string | null => {
    try {
      return localStorage.getItem(`${STORAGE_PREFIX}token`);
    } catch (error) {
      console.error('Failed to get token:', error);
      return null;
    }
  },

  // 清除所有数据
  clearAll: () => {
    try {
      Object.keys(localStorage).forEach(key => {
        if (key.startsWith(STORAGE_PREFIX)) {
          localStorage.removeItem(key);
        }
      });
    } catch (error) {
      console.error('Failed to clear storage:', error);
    }
  }
};


import path from 'path';
import { defineConfig, loadEnv } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig(({ mode }) => {
    const env = loadEnv(mode, '.', '');
    return {
      server: {
        port: 3000,
        host: '0.0.0.0',
        proxy: {
          // 代理API请求以解决CORS问题
          '/api/xiaomimimo': {
            target: 'https://api.xiaomimimo.com',
            changeOrigin: true,
            rewrite: (path) => path.replace(/^\/api\/xiaomimimo/, '/v1'),
            configure: (proxy, _options) => {
              proxy.on('proxyReq', (proxyReq, req, _res) => {
                // 确保API密钥被传递
                const apiKey = 'sk-sbe68ehwumt7ymhnbh1o2hbg1p0whjy1kwwnw3i5swv0etqj';
                proxyReq.setHeader('Authorization', `Bearer ${apiKey}`);
                proxyReq.setHeader('api-key', apiKey);
              });
            },
          },
          // ComfyUI API代理
          '/api/comfyui': {
            target: 'http://localhost:8080',
            changeOrigin: true,
            rewrite: (path) => path.replace(/^\/api\/comfyui/, '/api'),
            configure: (proxy, _options) => {
              proxy.on('error', (err, req, res) => {
                console.error('ComfyUI Proxy Error:', err);
                console.error('Request URL:', req.url);
              });
              proxy.on('proxyReq', (proxyReq, req, res) => {
                console.log('ComfyUI Proxying request:', req.method, req.url, '->', proxyReq.path);
              });
              proxy.on('proxyRes', (proxyRes, req, res) => {
                console.log('ComfyUI Proxy response:', proxyRes.statusCode, req.url);
              });
            },
            timeout: 180000, // 3分钟超时
            ws: false, // 禁用WebSocket代理
          },
          // ComfyUI 图片服务器代理（用于访问生成的图片）
          '/comfyui-view': {
            target: 'http://localhost:8188',
            changeOrigin: true,
            rewrite: (path) => path.replace(/^\/comfyui-view/, ''),
            configure: (proxy, _options) => {
              proxy.on('error', (err, req, res) => {
                console.error('ComfyUI View Proxy Error:', err);
              });
            },
          },
        },
      },
      plugins: [react()],
      define: {
        'process.env.API_KEY': JSON.stringify(env.GEMINI_API_KEY || ''),
        'process.env.GEMINI_API_KEY': JSON.stringify(env.GEMINI_API_KEY || ''),
        'process.env.XIAOMIMIMO_API_KEY': JSON.stringify(env.XIAOMIMIMO_API_KEY || '')
      },
      resolve: {
        alias: {
          '@': path.resolve(__dirname, '.'),
        }
      },
      // 确保静态资源正确加载
      publicDir: 'public',
    };
});

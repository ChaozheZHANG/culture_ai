# 部署指南

## 构建生产版本

### 1. 安装依赖
```bash
npm install
```

### 2. 构建项目
```bash
npm run build
```

构建完成后，会在 `dist` 目录生成生产文件。

### 3. 预览构建结果（可选）
```bash
npm run preview
```

## 部署选项

### 方式一：Vercel 部署（推荐）

1. **安装 Vercel CLI**（如果还没有）：
   ```bash
   npm i -g vercel
   ```

2. **部署**：
   ```bash
   vercel
   ```

3. **或者直接连接 GitHub**：
   - 在 [Vercel](https://vercel.com) 注册/登录
   - 导入 GitHub 仓库
   - 自动部署

### 方式二：Netlify 部署

1. **安装 Netlify CLI**：
   ```bash
   npm i -g netlify-cli
   ```

2. **部署**：
   ```bash
   npm run build
   netlify deploy --prod --dir=dist
   ```

### 方式三：传统服务器部署

1. **构建项目**：
   ```bash
   npm run build
   ```

2. **使用 Nginx** 配置示例：
   ```nginx
   server {
       listen 80;
       server_name your-domain.com;
       root /path/to/dist;
       index index.html;

       location / {
           try_files $uri $uri/ /index.html;
       }

       # 静态资源缓存
       location /pic {
           expires 30d;
           add_header Cache-Control "public, immutable";
       }

       # API 代理（如果需要）
       location /api/xiaomimimo {
           proxy_pass https://api.xiaomimimo.com/v1;
           proxy_set_header Authorization "Bearer sk-sbe68ehwumt7ymhnbh1o2hbg1p0whjy1kwwnw3i5swv0etqj";
           proxy_set_header api-key "sk-sbe68ehwumt7ymhnbh1o2hbg1p0whjy1kwwnw3i5swv0etqj";
           proxy_set_header Host api.xiaomimimo.com;
           proxy_set_header Origin https://api.xiaomimimo.com;
       }
   }
   ```

### 方式四：GitHub Pages 部署

1. **安装 gh-pages**：
   ```bash
   npm install --save-dev gh-pages
   ```

2. **在 package.json 添加脚本**：
   ```json
   {
     "scripts": {
       "predeploy": "npm run build",
       "deploy": "gh-pages -d dist"
     }
   }
   ```

3. **部署**：
   ```bash
   npm run deploy
   ```

## 环境变量配置

生产环境需要配置 API 端点。如果使用代理，确保：

1. **开发环境**：使用 Vite 代理 (`/api/xiaomimimo`)
2. **生产环境**：需要配置后端代理或使用支持 CORS 的 API

## 注意事项

1. **静态资源**：确保 `public/pic/` 目录被正确复制到 `dist` 目录
2. **API 密钥**：生产环境建议使用环境变量存储 API 密钥
3. **CORS**：如果 API 不支持 CORS，需要配置后端代理
4. **路径**：确保所有资源路径正确（相对路径）

## 常见问题

### 图片不显示
- 检查 `public/pic/` 目录是否存在
- 确认图片路径正确
- 检查服务器配置是否允许访问静态资源

### API 调用失败
- 检查网络连接
- 确认 API 密钥有效
- 查看浏览器控制台错误信息
- 如果 CORS 错误，需要配置代理

### 路由404错误
- 配置服务器支持 SPA 路由
- 所有路由应返回 `index.html`


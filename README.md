# 五邑·智承 - 文化与历史的AI探索平台

一个现代化的AI驱动平台，用于探索和生成关于开平碉楼、抗战历史等文化遗产的内容。

## 功能特性

- **碉楼创作空间**: 使用AI生成开平碉楼风格的建筑图像和内容
- **历史回响**: 深入了解抗战历史，生成历史主题的图像和文本
- **跨时空对话**: 与虚拟的抗战老兵进行对话交流
- **教育助手**: AI驱动的教学工具，包括教案生成、知识简化、视觉教具等
- **认知测评**: AI生成的智能测评系统
- **作品集**: 保存和管理生成的内容
- **智能手帐**: 记录和整理历史灵感

### 🔥 新增功能

- ✅ **Markdown渲染** - AI响应支持Markdown格式，美观显示
- ✅ **对话记录持久化** - 所有对话自动保存，切换页面不丢失
- ✅ **JWT认证系统** - 真实的用户认证（支持用户名密码登录）
- ✅ **微信授权登录** - 集成微信扫码登录功能

## 技术栈

- React 19 + TypeScript
- Vite
- Tailwind CSS
- 小米米摩文本生成API (OpenAI兼容)
- Pollinations.ai 图片生成API

## 快速开始

**前置要求:** Node.js 18+

1. 安装依赖:
   ```bash
   npm install
   ```

2. 配置API密钥（可选）:
   
   本项目已内置API密钥。如需自定义，请修改 `services/aiService.ts` 中的 `XIAOMIMIMO_API_KEY`。

   API密钥位置：
   - 文本生成: `services/aiService.ts` - 小米米摩API（使用 `mimo-v2-flash` 模型）
   - 图片生成: 使用免费的 Pollinations.ai（无需配置）

3. 启动后端服务器（可选，用于JWT认证）:
   
   ```bash
   # 安装后端依赖
   npm install express jsonwebtoken bcryptjs cors
   
   # 启动后端服务器
   npm run dev:server
   ```
   
   如果不启动后端，系统会使用模拟登录（仅开发环境）。

3. 运行开发服务器:
   ```bash
   npm run dev
   ```

4. 访问应用:
   
   打开浏览器访问 `http://localhost:3000`

## API配置说明

### 文本生成API
- **服务商**: 小米米摩 (https://platform.xiaomimimo.com)
- **模型**: gpt-4o-mini (兼容OpenAI API格式)
- **配置位置**: `services/aiService.ts`

### 图片生成API
- **服务商**: Pollinations.ai (免费，无需API密钥)
- **模型**: Flux / Flux-dev
- **自动处理**: 自动选择适合的模型（历史主题使用flux-dev，建筑主题使用flux）

### 视频生成
- 当前为占位实现，可后续接入在线ComfyUI或其他视频生成API

## 本地图片资源

项目包含本地图片资源：
- `pic/diaolou/` - 开平碉楼相关图片
- `pic/kangzhan/` - 抗战历史相关图片

这些图片会自动在首页和各个模块中使用。

## 项目结构

```
cultureedu-ai-platform/
├── components/        # React组件
├── views/            # 页面视图
├── services/         # API服务
├── pic/             # 本地图片资源
├── constants.ts      # 常量配置
├── types.ts         # TypeScript类型定义
└── App.tsx          # 主应用组件
```

## 开发说明

- 所有API调用都在 `services/aiService.ts` 中统一管理
- 页面视图在 `views/` 目录下
- 样式使用 Tailwind CSS，自定义样式在 `index.html` 和 `index.css` 中

## 构建生产版本

```bash
npm run build
```

构建完成后，所有文件会在 `dist` 目录中。

## 部署

项目已准备好部署。详细部署指南请查看 [DEPLOY.md](./DEPLOY.md)

### 快速部署到 Vercel

```bash
npm i -g vercel
vercel
```

### 预览构建结果

```bash
npm run preview
```

## 许可证

本项目仅供学习和研究使用。
# culture_edu_ai_platform

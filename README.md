# 文化教育 AI 平台

一个集成了文字对话和图片生成功能的文化教育平台，支持抗战主题和碉楼建筑主题的 AI 图片生成。

## 功能特性

- 💬 **智能对话**: 基于 xiaomimimo API 的中文对话功能
- 🎨 **AI 图片生成**: 使用 ComfyUI LoRA 模型生成主题图片
  - 抗战主题 LoRA
  - 碉楼建筑主题 LoRA
- 📚 **教育模块**: 多个教育主题模块
- 🎯 **用户系统**: JWT 认证系统

## 技术栈

- **前端**: React + TypeScript + Vite
- **后端**: Node.js + Express
- **AI 服务**: 
  - 文字: xiaomimimo API
  - 图片: ComfyUI LoRA API

## 快速开始

### 前置要求

- Node.js (v16+)
- npm 或 yarn
- ComfyUI 环境（用于图片生成）

### 安装

```bash
# 克隆仓库
git clone git@github.com:ChaozheZHANG/culture_ai.git
cd culture_ai

# 安装依赖
npm install
```

### 启动

```bash
# 启动后端服务器（端口 3001）
npm run dev:server

# 启动前端开发服务器（端口 3000）
npm run dev
```

### 启动 ComfyUI 服务

图片生成功能需要 ComfyUI 服务：

```bash
# 1. 启动 ComfyUI API（端口 8080）
python3 comfyui_lora_api.py

# 2. 启动 ComfyUI Web UI（端口 8188）
cd ComfyUI
source miniforge3/bin/activate comfyui
python main.py --port 8188
```

详细部署说明请查看 [DEPLOYMENT.md](./DEPLOYMENT.md)

## 项目结构

```
culture_edu_ai_platform/
├── server/              # 后端服务器
│   └── index.js        # Express 服务器
├── services/            # AI 服务
│   ├── aiService.ts    # 主要 AI 服务
│   └── geminiService.ts
├── views/               # 页面组件
│   ├── Home.tsx
│   ├── Login.tsx
│   ├── HistoryModule.tsx
│   ├── DiaolouModule.tsx
│   └── ...
├── components/          # 通用组件
├── utils/              # 工具函数
├── public/             # 静态资源
└── package.json        # 依赖配置
```

## 配置

### 环境变量

创建 `.env` 文件（可选）：

```bash
COMFYUI_API_SERVER=http://localhost:8080
COMFYUI_VIEW_SERVER=http://localhost:8188
JWT_SECRET=your-secret-key
```

### ComfyUI 配置

确保 ComfyUI 服务运行在以下端口：
- API: `localhost:8080`
- Web UI: `localhost:8188`

## 开发

```bash
# 开发模式
npm run dev

# 构建生产版本
npm run build

# 预览生产版本
npm run preview
```

## 文档

- [部署指南](./DEPLOYMENT.md)
- [ComfyUI 设置](./COMFYUI_SETUP.md)
- [底层模型选择](./如何选择底层模型.md)

## 许可证

MIT

## 贡献

欢迎提交 Issue 和 Pull Request！

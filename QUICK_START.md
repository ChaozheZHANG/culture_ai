# 快速启动指南

## 一键启动脚本

```bash
# 1. 克隆项目
git clone git@github.com:ChaozheZHANG/culture_ai.git
cd culture_ai

# 2. 安装依赖
npm install

# 3. 启动服务（使用启动脚本）
./start.sh
```

## 手动启动

### 1. 安装依赖

```bash
npm install
```

### 2. 启动后端

```bash
npm run dev:server
```

### 3. 启动前端

```bash
npm run dev
```

### 4. 启动 ComfyUI 服务（必需）

```bash
# 启动 ComfyUI API
cd server
python3 comfyui_lora_api.py

# 启动 ComfyUI Web UI（另一个终端）
cd /path/to/ComfyUI
source miniforge3/bin/activate comfyui
python main.py --port 8188
```

## 访问

- 前端: http://localhost:3000
- 后端: http://localhost:3001
- ComfyUI API: http://localhost:8080
- ComfyUI Web UI: http://localhost:8188

## 检查服务状态

```bash
./check_comfyui.sh
```

## 注意事项

1. 确保所有服务都已启动
2. ComfyUI 首次启动可能需要几分钟
3. 图片生成功能需要 ComfyUI 服务运行


# 启动 ComfyUI Web UI

## 问题原因

"Failed to fetch" 错误的根本原因是：**ComfyUI Web UI (localhost:8188) 未运行**

ComfyUI API 只是一个代理服务，它需要连接到实际的 ComfyUI Web UI 才能生成图片。

## 解决方案

### 启动 ComfyUI Web UI

```bash
cd /root/ComfyUI
python main.py --port 8188
```

或者使用 conda 环境：

```bash
conda activate comfyui
cd /root/ComfyUI
python main.py --port 8188
```

### 后台运行（推荐）

```bash
cd /root/ComfyUI
nohup python main.py --port 8188 > /tmp/comfyui_web.log 2>&1 &
```

### 验证启动

```bash
# 检查是否运行
curl http://localhost:8188/system_stats

# 或者打开浏览器访问
# http://localhost:8188
```

## 当前服务状态

- ✅ 前端: http://localhost:3000
- ✅ 后端: http://localhost:3001  
- ✅ ComfyUI API: http://localhost:8080
- ❌ **ComfyUI Web UI: http://localhost:8188 <- 需要启动**

## 启动后测试

启动 ComfyUI Web UI 后，再次尝试在网站上生成图片，应该就能正常工作了。


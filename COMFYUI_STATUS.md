# ComfyUI 启动状态

## 当前状态

ComfyUI Web UI 正在启动中...

## 启动命令

```bash
cd /root/ComfyUI
source /root/miniforge3/bin/activate comfyui
python main.py --port 8188 --disable-smart-memory
```

## 查看日志

```bash
tail -f /tmp/comfyui_web.log
```

## 验证启动

```bash
curl http://localhost:8188/system_stats
```

如果返回 JSON 数据，说明启动成功。

## 注意事项

1. ComfyUI 首次启动可能需要几分钟来加载模型和依赖
2. 如果看到 torchaudio 警告，这是正常的，不会影响功能
3. 启动成功后，端口 8188 会开始监听

## 服务状态

- ✅ 前端: http://localhost:3000
- ✅ 后端: http://localhost:3001
- ✅ ComfyUI API: http://localhost:8080
- ⏳ ComfyUI Web UI: http://localhost:8188 (启动中...)

## 启动成功后

一旦 ComfyUI Web UI 启动成功，您就可以：
1. 访问 http://localhost:8188 查看 ComfyUI 界面
2. 在网站 http://localhost:3000 上正常使用图片生成功能


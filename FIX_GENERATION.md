# 修复图片生成问题

## ✅ 已修复的问题

### 1. 前端没有传递底层模型参数
**问题**: 前端调用 `generateImage` 时没有传递 `baseModel` 参数，导致可能使用了错误的默认模型。

**修复**: 
- 在 `DiaolouModule.tsx` 和 `HistoryModule.tsx` 中添加了 `baseModel: 'hunyuan_dit_1.2.safetensors'`
- 确保使用混元模型，与 ComfyUI 工作流一致

### 2. 图片尺寸不匹配
**问题**: 前端默认使用 512x512，但 ComfyUI 工作流中使用的是 1024x1024。

**修复**:
- 修改为 `width: 1024, height: 1024`，与 ComfyUI 工作流一致

### 3. 生成步数不匹配
**问题**: 前端默认使用 20 steps，但 ComfyUI 工作流中使用的是 30 steps。

**修复**:
- 修改为 `steps: 30`，与 ComfyUI 工作流一致

## 📋 当前配置（与 ComfyUI 工作流一致）

- **底层模型**: `hunyuan_dit_1.2.safetensors` ✓
- **图片尺寸**: 1024x1024 ✓
- **生成步数**: 30 steps ✓
- **CFG Scale**: 8.0 ✓
- **Sampler**: euler ✓
- **Scheduler**: normal ✓
- **Denoise**: 1.0 ✓

## 🔍 工作流验证

后端工作流配置 (`comfyui_lora_api.py`) 与 ComfyUI 中的工作流一致：

1. **Load Checkpoint** → `hunyuan_dit_1.2.safetensors` ✓
2. **Load LoRA** → `diaolou_LORA.safetensors` 或 `kangzhan_LORA_v1.0.safetensors` ✓
3. **CLIP Text Encode (Positive)** → 提示词 ✓
4. **CLIP Text Encode (Negative)** → 负面提示词 ✓
5. **Empty Latent Image** → 1024x1024 ✓
6. **KSampler** → steps=30, cfg=8.0, sampler=euler, scheduler=normal ✓
7. **VAE Decode** → 解码图片 ✓
8. **Save Image** → 保存图片 ✓

## 🚀 测试

修改后，重启开发服务器并测试：

```bash
cd /root/culture_edu_ai_platform
npm run dev
```

然后在界面上生成图片，应该会得到与 ComfyUI 中相同的结果。

## ⚠️ 如果还有问题

如果生成的图片仍然不对，请检查：

1. **VAE 模型**: 确保 ComfyUI 服务器上的 `hunyuan_dit_1.2.safetensors` 模型包含正确的 VAE，或者检查是否需要单独加载 VAE
2. **LoRA 文件**: 确保 `diaolou_LORA.safetensors` 和 `kangzhan_LORA_v1.0.safetensors` 文件存在且正确
3. **提示词格式**: 确保提示词格式正确（已自动添加触发词）
4. **服务器日志**: 查看后端 API 日志，确认工作流是否正确提交到 ComfyUI

## 📝 相关文件

- 前端视图: `/root/culture_edu_ai_platform/views/DiaolouModule.tsx`
- 前端视图: `/root/culture_edu_ai_platform/views/HistoryModule.tsx`
- 后端 API: `/root/comfyui_lora_api.py`
- 服务层: `/root/culture_edu_ai_platform/services/aiService.ts`


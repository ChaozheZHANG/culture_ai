# 底层模型选择使用说明

## ✅ 已完成的功能

现在前端已经支持指定底层模型（base model）了！这样你就可以选择不同的底层模型来生成图片，和你在 ComfyUI 上使用的一样。

## 🎯 使用方法

### 方法1: 在代码中指定底层模型

在调用 `generateImage` 时，可以通过 `comfyUIOptions.baseModel` 参数指定底层模型：

```typescript
import { generateImage } from './services/aiService';

// 使用指定的底层模型生成图片
const images = await generateImage(
  'a beautiful diaolou building',
  false, // isHistoryTheme
  false, // useNano
  undefined, // nanoOptions
  {
    width: 512,
    height: 512,
    steps: 20,
    baseModel: 'hunyuan_dit_1.2.safetensors' // 指定底层模型
  }
);
```

### 方法2: 直接调用 generateImageComfyUI

```typescript
import { generateImageComfyUI } from './services/aiService';

const images = await generateImageComfyUI(
  'diaolou', // loraType
  'a beautiful diaolou building', // prompt
  {
    width: 512,
    height: 512,
    steps: 20,
    baseModel: 'hunyuan_dit_1.2.safetensors' // 指定底层模型
  }
);
```

## 📝 API 参数说明

### generateImageComfyUI 参数

- `loraType`: `'kangzhan'` 或 `'diaolou'`
- `prompt`: 提示词（支持中文，会自动翻译）
- `options`:
  - `baseModel` (可选): 底层模型名称，如 `"hunyuan_dit_1.2.safetensors"`
  - `width` (可选): 图片宽度，默认 512
  - `height` (可选): 图片高度，默认 512
  - `steps` (可选): 生成步数，默认 20
  - `negativePrompt` (可选): 负面提示词

### generateImage 参数

- `prompt`: 提示词
- `isHistoryTheme`: `true` 使用抗战主题，`false` 使用碉楼主题
- `comfyUIOptions.baseModel` (可选): 底层模型名称

## 🔍 如何找到可用的底层模型

底层模型文件通常位于 ComfyUI 的 `models/checkpoints/` 目录下。常见的模型文件格式是 `.safetensors` 或 `.ckpt`。

你可以：
1. 在 ComfyUI 界面中查看可用的 Checkpoint 模型
2. 或者查看服务器上的模型文件列表

## 💡 示例

### 示例1: 使用默认模型（hunyuan_dit_1.2.safetensors）

```typescript
// 不指定 baseModel，使用默认值
const images = await generateImage('a beautiful building', false, false, undefined, {
  width: 512,
  height: 512
});
```

### 示例2: 使用指定的底层模型

```typescript
// 指定底层模型
const images = await generateImage('a beautiful building', false, false, undefined, {
  width: 512,
  height: 512,
  baseModel: 'your_model_name.safetensors' // 替换为你的模型名称
});
```

## 🚀 后端 API 支持

后端 API 已经支持 `base_model` 参数：

```bash
curl -X POST http://10.2.0.10:8080/api/generate \
  -H "Content-Type: application/json" \
  -d '{
    "lora_type": "diaolou",
    "prompt": "a beautiful building",
    "width": 512,
    "height": 512,
    "steps": 20,
    "base_model": "hunyuan_dit_1.2.safetensors"
  }'
```

## ⚠️ 注意事项

1. **模型名称必须准确**: 底层模型名称必须与 ComfyUI 服务器上的模型文件名完全一致（包括扩展名）
2. **默认模型**: 如果不指定 `base_model`，默认使用 `hunyuan_dit_1.2.safetensors`
3. **模型可用性**: 确保指定的模型在 ComfyUI 服务器上存在且可用

## 🔧 修改默认模型

如果你想修改默认的底层模型，可以：

1. **修改后端代码** (`/root/comfyui_lora_api.py`):
   - 在 `create_workflow` 函数中修改 `base_model` 参数的默认值
   - 在 `process_task` 函数中修改默认值

2. **修改前端代码** (`services/aiService.ts`):
   - 在调用 API 时总是传递 `base_model` 参数

## 📚 相关文件

- 后端 API: `/root/comfyui_lora_api.py`
- 前端服务: `/root/culture_edu_ai_platform/services/aiService.ts`
- API 文档: `/root/API_使用文档.md`


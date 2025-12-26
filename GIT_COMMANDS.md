# Git 上传命令

## 首次上传

```bash
cd culture_edu_ai_platform

# 初始化（如果还没有）
git init

# 添加所有文件
git add .

# 提交
git commit -m "Initial commit: Culture AI Platform"

# 设置远程仓库
git remote add origin git@github.com:ChaozheZHANG/culture_ai.git

# 推送到 GitHub
git push -u origin main
```

## 更新代码

```bash
# 添加更改
git add .

# 提交
git commit -m "Update: 描述你的更改"

# 推送
git push
```

## 注意事项

1. 确保 `.gitignore` 已正确配置，排除 `node_modules` 等大文件
2. 不要提交敏感信息（API 密钥等）
3. 大文件（>100MB）需要使用 Git LFS

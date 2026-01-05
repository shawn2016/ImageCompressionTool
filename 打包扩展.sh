#!/bin/bash

# Chrome 扩展打包脚本
# 用于创建可以上传到 Chrome Web Store 的 ZIP 文件

echo "📦 开始打包 Chrome 扩展..."

# 扩展名称
EXTENSION_NAME="图片压缩工具"
ZIP_NAME="image-compressor-extension"

# 创建临时目录
TEMP_DIR=$(mktemp -d)
echo "📁 临时目录: $TEMP_DIR"

# 复制必需文件
echo "📋 复制文件..."
cp manifest.json "$TEMP_DIR/"
cp popup.html "$TEMP_DIR/"
cp style.css "$TEMP_DIR/"
cp script.js "$TEMP_DIR/"

# 复制图标文件夹
if [ -d "icons" ]; then
    echo "🖼️  复制图标..."
    cp -r icons "$TEMP_DIR/"
fi

# 创建 ZIP 文件
echo "🗜️  创建 ZIP 文件..."
cd "$TEMP_DIR"
zip -r "../${ZIP_NAME}.zip" . -x "*.DS_Store" -x "__MACOSX" -x "*.md" -x "*.html" -x "*.sh"
cd - > /dev/null

# 移动 ZIP 文件到当前目录
mv "$TEMP_DIR/../${ZIP_NAME}.zip" "./${ZIP_NAME}.zip"

# 清理临时目录
rm -rf "$TEMP_DIR"

echo "✅ 打包完成！"
echo "📦 文件: ${ZIP_NAME}.zip"
echo ""
echo "📝 下一步："
echo "1. 登录 Chrome Web Store 开发者控制台"
echo "2. 点击'新项目'"
echo "3. 上传 ${ZIP_NAME}.zip 文件"
echo "4. 填写商店信息并提交审核"


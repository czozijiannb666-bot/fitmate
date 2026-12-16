# FITMATE — AI 私人健身、饮食与身体重组管理 PWA

## 1. 快速部署（保护 API Key，不暴露在前端）

1. 安装依赖（Node.js 18+）：
   ```bash
   npm install
   ```
2. 复制环境变量模板并填入你的 Gemini API Key：
   ```bash
   cp .env.example .env
   ```
   编辑 `.env`：
   ```env
   GEMINI_API_KEY=你的真实APIKey
   GEMINI_MODEL=gemini-2.5-flash
   PORT=3000
   ```
3. 启动服务：
   ```bash
   npm start
   ```
   使用 HTTPS 部署到 Render / Railway / Vercel / 云服务器后，即可在 iPhone Safari 中打开。

## 2. 添加到 iPhone 主屏幕（获得原生 App 体验）

1. 在 iPhone 上使用 **Safari 浏览器** 打开已部署的网址。
2. 点击底部工具栏的 **「分享」按钮**（方框带向上箭头）。
3. 向下滑动并点击 **「添加到主屏幕」**。
4. 点击右上角 **「添加」**，桌面将出现 **FITMATE** 图标，全屏无地址栏运行，支持调用摄像头拍照与相册上传。

## 3. 数据安全与本地存储

- 所有饮食记录、食物照片、训练动作、力量进阶记录、体围与对比照片均保存在设备本地 **IndexedDB** 中，刷新或关闭 App 不丢失。
- 支持在「我的」页面随时导出 **CSV / JSON** 备份（每周/每月或全量数据）。
- 若未部署后端，也可在 App「我的 -> AI 视觉与教练配置」中临时填入个人 API Key（仅存于本机浏览器）或使用内置食物库与本地智能教练引擎。

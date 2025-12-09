# Schedule Uploader

一个基于 Electron 的自动文件上传工具,专为 Windows 平台设计。

## 功能特点

- 📁 **自动监听文件夹** - 实时监控指定文件夹,自动上传新增文件
- 🚀 **手动上传** - 支持手动选择文件进行上传
- 📦 **自动归档** - 上传成功后自动移动文件到 `uploaded` 文件夹
- 📝 **详细日志** - 记录所有上传操作,包括文件名、时间、状态
- 🎨 **现代界面** - 美观的深色主题界面,使用 TailwindCSS 设计
- ⚙️ **灵活配置** - 可自定义监听文件夹和上传 URL

## 安装

### 开发环境

```bash
# 安装依赖
npm install

# 编译 TailwindCSS
npx tailwindcss -i ./styles.css -o ./dist/styles.css --minify

# 启动应用
npm start
```

### Windows 打包

```bash
# 构建安装程序
npm run build:win

# 构建便携版 exe
npm run build:portable
```

## 使用说明

### 1. 配置设置

首次运行时,需要配置以下设置:

- **监听文件夹**: 选择要监控的文件夹路径
- **上传 URL**: 设置文件上传的 API 端点

点击"保存设置"后,应用将自动开始监听文件夹。

### 2. 自动上传

将文件添加到监听文件夹后:
1. 应用自动检测新文件
2. 上传到指定的 API 端点
3. 上传成功后移动到 `uploaded` 子文件夹
4. 在日志中记录操作结果

### 3. 手动上传

使用手动上传功能:
1. 点击"选择文件"按钮
2. 选择要上传的音频文件
3. 点击"上传"按钮
4. 上传成功后文件自动移动到同级的 `uploaded` 文件夹

### 4. 查看日志

右侧面板显示所有上传操作的详细日志:
- ✅ 绿色标签 - 上传成功
- ❌ 红色标签 - 上传失败
- ℹ️ 蓝色标签 - 信息提示

## 技术栈

- **Electron** - 跨平台桌面应用框架
- **Chokidar** - 文件系统监听
- **Axios** - HTTP 请求处理
- **Electron Store** - 配置持久化
- **TailwindCSS** - 现代化 UI 样式

## API 要求

上传接口需要支持:
- HTTP POST 请求
- multipart/form-data 格式
- 文件字段名: `file`
- 成功响应: HTTP 200 或 201

## 文件结构

```
ScheduleUploader/
├── main.js              # 主进程
├── preload.js           # 预加载脚本
├── index.html           # 界面 HTML
├── renderer.js          # 渲染进程脚本
├── styles.css           # Tailwind 源文件
├── dist/
│   └── styles.css       # 编译后的 CSS
├── package.json         # 项目配置
├── tailwind.config.js   # Tailwind 配置
└── postcss.config.js    # PostCSS 配置
```

## 开发

### 修改样式

编辑 `styles.css` 后,运行以下命令重新编译:

```bash
npx tailwindcss -i ./styles.css -o ./dist/styles.css --minify
```

### 调试

取消 `main.js` 中的注释以启用开发者工具:

```javascript
mainWindow.webContents.openDevTools();
```

## 许可证

ISC

## 作者

Lei

# Terminal TTS CLI 实现计划

## 实现状态

| 功能 | 状态 | 说明 |
|------|------|------|
| HTTP 服务 | ✅ 完成 | `cli/tts-server.js` |
| CLI 客户端 | ✅ 完成 | `cli/tts-client.js` |
| 浏览器管理 | ✅ 完成 | `lib/browser-manager.js` |
| TTS 核心 | ✅ 完成 | `lib/tts-core.js` |
| 音色配置 | ✅ 完成 | `lib/speakers.js` (44个音色) |
| SRT 字幕 | ✅ 完成 | `--srt` 选项 |
| Cookie 持久化 | ✅ 完成 | `~/.doubao-cookies.json` |

## 已完成任务

- [x] 1. 核心库开发
  - [x] 1.1 浏览器管理模块 (`lib/browser-manager.js`)
    - 支持豆包浏览器、Chrome、Chromium
    - Cookie 自动保存和恢复
    - 登录状态检测
  - [x] 1.2 TTS 核心模块 (`lib/tts-core.js`)
    - WebSocket TTS 调用
    - SRT 字幕生成
  - [x] 1.3 音色配置 (`lib/speakers.js`)
    - 44 个音色（女声13、男声13、特色18）
    - 分类管理

- [x] 2. HTTP 服务 (`cli/tts-server.js`)
  - [x] 2.1 POST /tts - 生成语音
  - [x] 2.2 GET /speakers - 音色列表
  - [x] 2.3 GET /status - 服务状态
  - [x] 2.4 SRT 字幕支持

- [x] 3. CLI 客户端 (`cli/tts-client.js`)
  - [x] 3.1 基本 TTS 调用
  - [x] 3.2 音色选择 (`-s`)
  - [x] 3.3 音色列表 (`--list`)
  - [x] 3.4 SRT 字幕 (`--srt`)
  - [x] 3.5 stdin 输入支持

- [x] 4. 文档
  - [x] 4.1 README.md 更新
  - [x] 4.2 package.json 优化

## 未实现功能

- [ ] MP3 转换（浏览器内转换不稳定，建议用 ffmpeg）
- [ ] MCP Server 集成
- [ ] 并发请求优化
- [ ] 长时间运行稳定性测试

## 使用方式

```bash
# 启动服务
npm start
# 或
node cli/tts-server.js

# 调用 TTS
node cli/tts-client.js "你好世界" -o hello.aac
node cli/tts-client.js "文本" -s 磁性俊宇 --srt -o output.json

# HTTP 调用
curl -X POST http://localhost:3456/tts \
  -d '{"text": "你好世界"}' -o hello.aac
```

## 技术方案

采用 HTTP 服务方案（方案 B），原因：
1. 标准化接口，任何语言可调用
2. 一次启动，持续可用
3. Cookie 自动管理
4. 易于集成

```
HTTP 请求 → tts-server.js → Puppeteer → 浏览器页面 → WebSocket TTS
```

# Terminal TTS CLI 设计文档

## Overview

本项目提供从命令行调用豆包 TTS 的能力，采用 HTTP 服务架构，通过 Puppeteer 管理浏览器实例执行 WebSocket TTS 调用。

## Architecture

```
┌─────────────────────────────────────────────────────────────┐
│                    TTS 服务层                                │
├─────────────────────────────────────────────────────────────┤
│  ┌─────────────┐  ┌─────────────┐                          │
│  │ HTTP API    │  │ CLI Client  │                          │
│  │ :3456/tts   │  │ tts-client  │                          │
│  └──────┬──────┘  └──────┬──────┘                          │
│         │                │                                  │
│         └────────────────┘                                  │
│                   │                                         │
│  ┌────────────────▼────────────────────────────────────┐   │
│  │              Browser Manager (Puppeteer)             │   │
│  │  - 启动/管理浏览器（豆包/Chrome）                     │   │
│  │  - Cookie 持久化                                     │   │
│  │  - 页面会话管理                                      │   │
│  └──────────────────────────┬──────────────────────────┘   │
│                              │                              │
│  ┌──────────────────────────▼──────────────────────────┐   │
│  │              TTS Core (WebSocket)                    │   │
│  │  - 连接 wss://ws-samantha.doubao.com                │   │
│  │  - 发送文本，接收音频                                │   │
│  │  - SRT 字幕生成                                      │   │
│  └─────────────────────────────────────────────────────┘   │
└─────────────────────────────────────────────────────────────┘
```

## Components

### 1. Browser Manager (`lib/browser-manager.js`)

负责浏览器生命周期管理：

```javascript
class BrowserManager {
    browser: Browser      // Puppeteer 浏览器实例
    page: Page           // 豆包页面
    isReady: boolean     // 就绪状态
    
    findChrome()         // 查找浏览器可执行文件
    start(options)       // 启动浏览器
    restoreCookies()     // 恢复 Cookie
    saveCookies()        // 保存 Cookie
    evaluate(script)     // 在页面中执行脚本
    close()              // 关闭浏览器
}
```

**浏览器优先级：**
1. 豆包浏览器 (`/Applications/Doubao.app`)
2. Google Chrome
3. Chromium

### 2. TTS Core (`lib/tts-core.js`)

生成在浏览器中执行的 TTS 脚本：

```javascript
getTTSScript(text, speakerId, options)
// 返回可在 page.evaluate() 中执行的 JavaScript 字符串
// 包含 WebSocket 连接、音频接收、SRT 生成逻辑
```

**WebSocket 协议：**
```
1. 连接 wss://ws-samantha.doubao.com/samantha/audio/tts?speaker=...
2. 收到 { event: 'open_success' }
3. 发送 { event: 'text', text: '...' }
4. 发送 { event: 'finish' }
5. 接收二进制音频数据
6. 收到 { event: 'finish' } 表示完成
```

### 3. Speakers (`lib/speakers.js`)

音色配置管理：

```javascript
SPEAKERS = {
    '温柔桃子': 'zh_female_wenroutaozi_uranus_bigtts',
    '磁性俊宇': 'zh_male_nuanxinshizhe_mars_bigtts',
    // ... 44 个音色
}

SPEAKERS_BY_CATEGORY = {
    female: [...],  // 13 个女声
    male: [...],    // 13 个男声
    special: [...]  // 18 个特色音色
}

getSpeakerId(name)      // 名称 → ID
printSpeakerList()      // 打印音色列表
```

### 4. HTTP Server (`cli/tts-server.js`)

REST API 服务：

| 端点 | 方法 | 说明 |
|------|------|------|
| `/tts` | POST | 生成语音 |
| `/speakers` | GET | 音色列表 |
| `/status` | GET | 服务状态 |
| `/` | GET | 状态页面 |

### 5. CLI Client (`cli/tts-client.js`)

命令行客户端，调用 HTTP 服务：

```
tts-client.js [text] [options]

Options:
  -o, --output    输出文件
  -s, --speaker   音色名称
  --srt           生成字幕
  -l, --list      列出音色
  --server        服务地址
```

## Data Flow

### TTS 调用流程

```
1. CLI/HTTP 请求
   ↓
2. tts-server.js 接收请求
   ↓
3. getTTSScript() 生成脚本
   ↓
4. browserManager.evaluate() 在页面中执行
   ↓
5. 浏览器建立 WebSocket 连接（自动携带 Cookie）
   ↓
6. 接收音频数据，转为 Base64
   ↓
7. 返回给调用方
```

### SRT 生成流程

```
1. 获取音频 Blob
   ↓
2. 通过 Audio 元素获取时长
   ↓
3. 按标点分句
   ↓
4. 按字数比例分配时间
   ↓
5. 生成 SRT 格式字符串
```

## Error Handling

| 错误 | 处理 |
|------|------|
| 浏览器未找到 | 抛出错误，提示安装 Chrome |
| 需要登录 | 提示用户在浏览器中登录 |
| WebSocket 超时 | 60 秒超时，返回错误 |
| TTS 失败 | 返回服务器错误信息 |

## Configuration

| 配置 | 默认值 | 说明 |
|------|--------|------|
| 端口 | 3456 | HTTP 服务端口 |
| Cookie 路径 | ~/.doubao-cookies.json | Cookie 存储位置 |
| 超时 | 60000ms | WebSocket 超时 |
| 默认音色 | 温柔桃子 | 默认女声 |

## Testing

```bash
# 启动服务
npm start

# 测试 TTS
curl -X POST http://localhost:3456/tts \
  -d '{"text": "你好世界"}' -o test.aac

# 测试字幕
curl -X POST http://localhost:3456/tts \
  -d '{"text": "你好。世界。", "srt": true}'

# CLI 测试
node cli/tts-client.js "测试" -o test.aac
node cli/tts-client.js --list
```

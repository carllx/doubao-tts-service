# 设计文档

## 概述

豆包 TTS API 封装，通过 Tampermonkey 脚本在浏览器中运行，提供：
- WebSocket 通信层
- 多音色管理
- Cookie 提取工具
- UI 面板
- JavaScript API

## 架构图

```
┌─────────────────────────────────────────────────────────┐
│                    Tampermonkey 脚本                     │
├─────────────────────────────────────────────────────────┤
│  ┌─────────────┐  ┌─────────────┐  ┌─────────────────┐  │
│  │   UI 面板   │  │ JavaScript  │  │  Cookie 工具    │  │
│  │             │  │    API      │  │                 │  │
│  │ - 文本输入  │  │ - speak()   │  │ - getCookies()  │  │
│  │ - 音色选择  │  │ - tts()     │  │ - getAuthHeader │  │
│  │ - 参数调节  │  │ - ttsWithSRT│  │ - exportConfig  │  │
│  │ - 下载按钮  │  │ - download  │  │                 │  │
│  └──────┬──────┘  └──────┬──────┘  └────────┬────────┘  │
│         │                │                   │          │
│         └────────────────┼───────────────────┘          │
│                          ▼                              │
│  ┌─────────────────────────────────────────────────┐    │
│  │              TTS 核心引擎                        │    │
│  │  - WebSocket 连接管理                           │    │
│  │  - 音频数据收集                                 │    │
│  │  - 时间戳记录                                   │    │
│  │  - SRT 生成                                     │    │
│  └─────────────────────────┬───────────────────────┘    │
└────────────────────────────┼────────────────────────────┘
                             │ WebSocket
                             ▼
              ┌──────────────────────────────┐
              │  wss://ws-samantha.doubao.com │
              │     /samantha/audio/tts      │
              └──────────────────────────────┘
```

## 组件接口

### 1. 音色管理器 (SpeakerManager)

```javascript
// 音色配置
const SPEAKERS = {
  '女声-桃子': 'zh_female_taozi_conversation_v4_wvae_bigtts',
  '女声-甜美': 'zh_female_tianmei_...',
  '男声-阳光': 'zh_male_yangguang_...',
  '男声-沉稳': 'zh_male_chenwen_...',
  '童声': 'zh_child_...',
};

// 获取音色 ID
function getSpeakerId(name) {
  return SPEAKERS[name] || SPEAKERS['女声-桃子'];
}

// 获取音色列表
function getSpeakerList() {
  return Object.keys(SPEAKERS);
}
```

### 2. Cookie 工具 (CookieUtils)

```javascript
// 获取认证 Cookie
function getCookies() {
  return document.cookie;
}

// 获取认证头（用于外部调用）
function getAuthHeader() {
  return {
    'Cookie': document.cookie,
    'Origin': 'https://www.doubao.com',
    'User-Agent': navigator.userAgent
  };
}

// 导出完整配置
function exportConfig() {
  return {
    wsUrl: 'wss://ws-samantha.doubao.com/samantha/audio/tts',
    cookies: document.cookie,
    headers: getAuthHeader(),
    defaultParams: { ... }
  };
}
```

### 3. TTS 核心引擎

```javascript
// 核心 TTS 函数
async function ttsWithTimestamps(text, options = {}) {
  // 返回: { blob, srt, sentences, totalDuration }
}

// 简化 API
window.speak = (text, opts) => { ... };
window.tts = (text, opts) => { ... };
window.ttsWithSRT = (text, opts) => { ... };
window.downloadAll = (text, name, opts) => { ... };

// Cookie 工具
window.getCookies = () => { ... };
window.getAuthHeader = () => { ... };
window.exportConfig = () => { ... };
```

## 数据模型

### TTS 选项

```typescript
interface TTSOptions {
  speaker?: string;      // 音色名称或 ID
  format?: 'aac' | 'mp3' | 'wav';
  speech_rate?: number;  // -50 ~ 50
  pitch?: number;        // -50 ~ 50
}
```

### TTS 结果

```typescript
interface TTSResult {
  blob: Blob;            // 音频数据
  srt: string;           // SRT 字幕
  sentences: Sentence[]; // 句子列表
  totalDuration: number; // 总时长(ms)
}

interface Sentence {
  index: number;
  text: string;
  startTime: number;
  endTime: number;
}
```

### 导出配置

```typescript
interface ExportConfig {
  wsUrl: string;
  cookies: string;
  headers: Record<string, string>;
  defaultParams: Record<string, any>;
  speakers: Record<string, string>;
}
```

## WebSocket 协议

### 连接 URL

```
wss://ws-samantha.doubao.com/samantha/audio/tts?speaker=xxx&format=aac&speech_rate=0&pitch=0&...
```

### 消息流程

```
客户端                              服务端
   │                                  │
   │──── WebSocket 连接 ──────────────>│
   │                                  │
   │<─── {"event":"open_success"} ────│
   │                                  │
   │──── {"event":"text","text":"..."} │
   │──── {"event":"finish"} ──────────>│
   │                                  │
   │<─── {"event":"sentence_start"} ──│
   │<─── [二进制音频数据] ─────────────│
   │<─── {"event":"sentence_end"} ────│
   │<─── ... (重复) ──────────────────│
   │<─── {"event":"finish"} ──────────│
   │                                  │
```

## 正确性属性

| 属性 | 描述 | 验证需求 |
|------|------|----------|
| P1 | 语速参数在 [-50,50] 范围内 | 需求 4 |
| P2 | 音调参数在 [-50,50] 范围内 | 需求 4 |
| P3 | 完整文本作为单条消息发送 | 需求 5 |
| P4 | 每句 startTime < endTime | 需求 6 |
| P5 | SRT 序号从 1 开始递增 | 需求 6 |
| P6 | 时间格式 HH:MM:SS,mmm | 需求 6 |
| P7 | tts() 返回 audio/* Blob | 需求 3 |
| P8 | 错误时显示对应提示 | 需求 7 |

## 错误处理

| 错误类型 | 处理方式 |
|----------|----------|
| WebSocket 连接失败 | 显示错误，允许重试 |
| 超时 (5分钟) | 关闭连接，显示超时 |
| 空文本 | 阻止提交，显示提示 |
| 未登录 | 检测 Cookie，提示登录 |

## 外部调用示例

### Python 调用

```python
import websocket
import json

# 从 exportConfig() 获取
config = {
    "wsUrl": "wss://ws-samantha.doubao.com/samantha/audio/tts",
    "cookies": "...",  # 从浏览器复制
}

ws = websocket.create_connection(
    config["wsUrl"] + "?speaker=zh_female_taozi_...",
    cookie=config["cookies"]
)

ws.send(json.dumps({"event": "text", "text": "你好"}))
ws.send(json.dumps({"event": "finish"}))

# 接收音频数据...
```

### Node.js 调用

```javascript
const WebSocket = require('ws');

const config = { /* 从 exportConfig() 获取 */ };

const ws = new WebSocket(config.wsUrl + '?...', {
  headers: { Cookie: config.cookies }
});

ws.on('open', () => {
  ws.send(JSON.stringify({ event: 'text', text: '你好' }));
  ws.send(JSON.stringify({ event: 'finish' }));
});
```

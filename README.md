# doubao-tts-service

从豆包提取的 TTS 能力，支持 44 种音色、SRT 字幕生成。

## 项目结构

```
doubao-tts-service/
├── lib/                    # 核心库
│   ├── browser-manager.js  # 浏览器管理（Puppeteer）
│   ├── tts-core.js         # TTS WebSocket 逻辑
│   └── speakers.js         # 音色配置（44个）
├── cli/                    # 命令行工具
│   ├── tts-server.js       # HTTP 服务
│   └── tts-client.js       # CLI 客户端
├── src/                    # Tampermonkey 脚本
│   └── doubao-tts-final.user.js
└── test/                   # 测试文件
```

## 快速开始

### 方式一：HTTP 服务（推荐）

最通用的方案，任何语言都可以通过 HTTP 调用。

```bash
# 1. 安装依赖
npm install

# 2. 启动服务（首次需要在浏览器中登录豆包）
node cli/tts-server.js

# 3. 调用 TTS
curl -X POST http://localhost:3456/tts \
  -H "Content-Type: application/json" \
  -d '{"text": "你好世界"}' \
  -o hello.aac

# 或使用客户端
node cli/tts-client.js "你好世界" -o hello.aac
```

### 方式二：浏览器脚本

1. 安装 [Tampermonkey](https://www.tampermonkey.net/)
2. 添加脚本 `src/doubao-tts-final.user.js`
3. 打开 https://www.doubao.com 并登录
4. 使用右下角 UI 面板或控制台 API

## HTTP API

### POST /tts - 生成语音

```bash
# 基本用法
curl -X POST http://localhost:3456/tts \
  -d '{"text": "你好世界"}' -o hello.aac

# 指定音色
curl -X POST http://localhost:3456/tts \
  -d '{"text": "你好", "speaker": "磁性俊宇"}' -o hello.aac

# 带字幕（返回 JSON）
curl -X POST http://localhost:3456/tts \
  -d '{"text": "你好世界。这是测试。", "srt": true}'
```

**请求参数：**
| 参数 | 类型 | 说明 |
|------|------|------|
| text | string | 要转换的文本（必填） |
| speaker | string | 音色名称（可选，默认：温柔桃子） |
| srt | boolean | 是否返回字幕（可选） |

**响应：**
- 默认：`audio/aac` 二进制音频
- srt=true：JSON `{ audio, format, size, srt, duration }`

### GET /speakers - 音色列表

```bash
curl http://localhost:3456/speakers
```

### GET /status - 服务状态

```bash
curl http://localhost:3456/status
```

## CLI 客户端

```bash
# 基本用法
node cli/tts-client.js "你好世界" -o hello.aac

# 指定音色
node cli/tts-client.js "你好" -s 磁性俊宇 -o hello.aac

# 生成字幕（同时输出 .aac 和 .srt）
node cli/tts-client.js "你好世界。这是测试。" --srt -o output.json

# 列出所有音色
node cli/tts-client.js --list

# 从 stdin 读取
echo "你好世界" | node cli/tts-client.js -o hello.aac
```

**选项：**
| 选项 | 说明 |
|------|------|
| -o, --output | 输出文件（默认：output.aac） |
| -s, --speaker | 音色名称 |
| --srt | 生成字幕 |
| -l, --list | 列出所有音色 |
| --server | 服务地址（默认：http://localhost:3456） |

## 格式转换

输出为 AAC 格式，可用 ffmpeg 转换：

```bash
# 转 MP3
ffmpeg -i output.aac output.mp3

# 转 WAV
ffmpeg -i output.aac output.wav
```

## 多语言调用示例

### Python

```python
import requests

# 生成音频
r = requests.post('http://localhost:3456/tts', 
    json={'text': '你好世界', 'speaker': '磁性俊宇'})
with open('hello.aac', 'wb') as f:
    f.write(r.content)

# 带字幕
r = requests.post('http://localhost:3456/tts',
    json={'text': '你好世界。这是测试。', 'srt': True})
data = r.json()
print(data['srt'])
```

### Node.js

```javascript
const fs = require('fs');

// 生成音频
const res = await fetch('http://localhost:3456/tts', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ text: '你好世界' })
});
fs.writeFileSync('hello.aac', Buffer.from(await res.arrayBuffer()));

// 带字幕
const res2 = await fetch('http://localhost:3456/tts', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ text: '你好世界。', srt: true })
});
const data = await res2.json();
console.log(data.srt);
```

## 音色列表（44个）

### 女声 (13个)
温柔桃子（默认）、温柔桃子经典、知性小棠、阳光甜妹、邻家女孩、魅力苏菲、撒娇学妹、文静毛毛、北京大妞、清甜瑶瑶、活泼可昕、甜美小雪、清冷阿梦

### 男声 (13个)
磁性俊宇、邻家男孩、悠悠君子、温暖阿虎、少年梓辛、阳光阿辰、傲娇霸总、温柔子言、率性阿哲、深夜播客、东方浩然、清爽男大、渊博小叔

### 特色 (18个)
腹黑霸总、冷酷霸总、霸道总裁、温柔陆辰、病娇少爷、清朗宇澄、奶音俊少、沉稳皓轩、温柔俊彦、青涩沐阳、睿语舟舟、随性先生、俊朗男友、奶酷小宇、暖阳阿晨、低音小北、男闺蜜俊熙、深情霸总

## 浏览器 API（Tampermonkey）

```javascript
// 播放
speak('你好', { speaker: '温柔桃子' })

// 获取音频 Blob
const blob = await tts('测试文本')

// 获取音频 + SRT
const result = await ttsWithSRT('故事内容...')
// → { blob, srt, sentences, totalDuration, text }

// 下载音频 + 字幕
downloadAll('故事内容', 'story')
// → story.aac, story.srt

// 下载 MP3
downloadMp3('故事内容', 'story.mp3')

// Cookie 工具
getCookies()      // 获取 Cookie
exportConfig()    // 导出完整配置
copyCookies()     // 复制到剪贴板
```

## 技术原理

豆包 TTS 使用 WebSocket API，需要在浏览器上下文中执行才能自动携带 HttpOnly Cookie 认证。

本项目通过 Puppeteer 启动浏览器，在页面中执行 WebSocket 调用，绕过认证限制。

```
HTTP 请求 → tts-server.js → Puppeteer → 浏览器页面 → WebSocket TTS
```

## License

MIT

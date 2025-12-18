#!/usr/bin/env node

/**
 * 豆包 TTS HTTP 服务
 * 
 * 提供 REST API，方便其他项目调用 TTS
 * 
 * 启动服务：
 *   ./cli/tts-server.js
 *   ./cli/tts-server.js --port 3456
 *   ./cli/tts-server.js --headless  # 无头模式（需要已保存 Cookie）
 * 
 * API:
 *   POST /tts          - 生成语音
 *   GET  /status       - 服务状态
 *   GET  /speakers     - 音色列表
 */

const http = require('http');
const BrowserManager = require('../lib/browser-manager');
const { SPEAKERS, getSpeakerId, getTTSScript } = require('../lib/tts-core');
const { SPEAKERS_BY_CATEGORY } = require('../lib/speakers');

// 配置
const DEFAULT_PORT = 3456;

// 全局状态
let browserManager = null;

// 解析命令行参数
function parseArgs() {
    const args = process.argv.slice(2);
    const options = {
        port: DEFAULT_PORT,
        headless: false,
        help: false,
    };
    
    for (let i = 0; i < args.length; i++) {
        const arg = args[i];
        if (arg === '-h' || arg === '--help') options.help = true;
        else if (arg === '--headless') options.headless = true;
        else if (arg === '--port' || arg === '-p') options.port = parseInt(args[++i]) || DEFAULT_PORT;
        else if (arg.startsWith('--port=')) options.port = parseInt(arg.split('=')[1]) || DEFAULT_PORT;
    }
    
    return options;
}

function showHelp() {
    console.log(`
豆包 TTS HTTP 服务

使用方式:
  tts-server.js                启动服务
  tts-server.js --port 8080    指定端口
  tts-server.js --headless     无头模式

选项:
  -p, --port <number>    端口号 (默认: 3456)
  --headless             无头模式（需要已保存 Cookie）
  -h, --help             显示帮助

API:
  POST /tts              生成语音
    Body: { 
      "text": "文本",
      "speaker": "音色名",
      "srt": true            // 可选，返回 JSON 含字幕
    }
    Response: audio/aac 或 JSON (含 srt)

  GET /status            服务状态
  GET /speakers          音色列表

示例:
  # 基本用法
  curl -X POST http://localhost:3456/tts \\
    -d '{"text": "你好世界"}' -o hello.aac

  # 带字幕（返回 JSON）
  curl -X POST http://localhost:3456/tts \\
    -d '{"text": "你好世界", "srt": true}'
    
  # 转 MP3（需要 ffmpeg）
  ffmpeg -i hello.aac hello.mp3
`);
}

// TTS 调用
async function tts(text, speaker, options = {}) {
    const speakerId = getSpeakerId(speaker);
    const script = getTTSScript(text, speakerId, options);
    
    try {
        const result = await browserManager.evaluate(script);
        return result;
    } catch (err) {
        throw new Error(`TTS 失败: ${err.message}`);
    }
}

// HTTP 请求处理
async function handleRequest(req, res) {
    const url = new URL(req.url, `http://localhost`);
    
    // CORS
    res.setHeader('Access-Control-Allow-Origin', '*');
    res.setHeader('Access-Control-Allow-Methods', 'GET, POST, OPTIONS');
    res.setHeader('Access-Control-Allow-Headers', 'Content-Type');
    
    if (req.method === 'OPTIONS') {
        res.writeHead(204);
        res.end();
        return;
    }
    
    try {
        // GET /status
        if (url.pathname === '/status' && req.method === 'GET') {
            res.writeHead(200, { 'Content-Type': 'application/json' });
            res.end(JSON.stringify({
                ready: browserManager?.isReady || false,
                speakers: Object.keys(SPEAKERS).length,
            }));
            return;
        }
        
        // GET /speakers
        if (url.pathname === '/speakers' && req.method === 'GET') {
            res.writeHead(200, { 'Content-Type': 'application/json' });
            res.end(JSON.stringify({
                speakers: Object.keys(SPEAKERS),
                byCategory: SPEAKERS_BY_CATEGORY,
                default: '温柔桃子',
            }));
            return;
        }
        
        // POST /tts
        if (url.pathname === '/tts' && req.method === 'POST') {
            let body = '';
            req.on('data', chunk => body += chunk);
            req.on('end', async () => {
                try {
                    const { text, speaker, format, srt } = JSON.parse(body || '{}');
                    
                    if (!text) {
                        res.writeHead(400, { 'Content-Type': 'application/json' });
                        res.end(JSON.stringify({ error: 'Missing text parameter' }));
                        return;
                    }
                    
                    const wantSrt = srt === true;
                    
                    console.log(`🎤 TTS: "${text.substring(0, 30)}${text.length > 30 ? '...' : ''}" (${speaker || 'default'}${wantSrt ? ', srt' : ''})`);
                    
                    const result = await tts(text, speaker, { withSRT: wantSrt });
                    
                    if (!result.success) {
                        throw new Error(result.error || 'TTS failed');
                    }
                    
                    const audioBuffer = Buffer.from(result.audio, 'base64');
                    
                    // 如果请求了 SRT，返回 JSON
                    if (wantSrt) {
                        res.writeHead(200, { 'Content-Type': 'application/json' });
                        res.end(JSON.stringify({
                            audio: result.audio,
                            format: 'aac',
                            size: audioBuffer.length,
                            srt: result.srt,
                            duration: result.duration,
                        }));
                    } else {
                        res.writeHead(200, {
                            'Content-Type': 'audio/aac',
                            'Content-Length': audioBuffer.length,
                        });
                        res.end(audioBuffer);
                    }
                    
                    console.log(`✅ 完成: ${audioBuffer.length} bytes`);
                    
                } catch (err) {
                    console.error(`❌ 错误: ${err.message}`);
                    res.writeHead(500, { 'Content-Type': 'application/json' });
                    res.end(JSON.stringify({ error: err.message }));
                }
            });
            return;
        }
        
        // GET / - 简单的状态页面
        if (url.pathname === '/' && req.method === 'GET') {
            res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' });
            res.end(`
<!DOCTYPE html>
<html>
<head><title>豆包 TTS 服务</title></head>
<body style="font-family: system-ui; max-width: 600px; margin: 50px auto; padding: 20px;">
    <h1>🎤 豆包 TTS 服务</h1>
    <p>状态: ${browserManager?.isReady ? '✅ 就绪' : '❌ 未就绪'}</p>
    <h2>API</h2>
    <ul>
        <li><code>POST /tts</code> - 生成语音</li>
        <li><code>GET /status</code> - 服务状态</li>
        <li><code>GET /speakers</code> - 音色列表</li>
    </ul>
    <h2>示例</h2>
    <pre>curl -X POST http://localhost:${options.port}/tts \\
  -H "Content-Type: application/json" \\
  -d '{"text": "你好世界"}' \\
  -o hello.aac</pre>
</body>
</html>
            `);
            return;
        }
        
        // 404
        res.writeHead(404, { 'Content-Type': 'application/json' });
        res.end(JSON.stringify({ error: 'Not found' }));
        
    } catch (err) {
        res.writeHead(500, { 'Content-Type': 'application/json' });
        res.end(JSON.stringify({ error: err.message }));
    }
}

// 等待用户按 Enter
function waitForEnter(prompt) {
    return new Promise(resolve => {
        console.log(prompt);
        process.stdin.once('data', resolve);
    });
}

// 主函数
const options = parseArgs();

async function main() {
    if (options.help) {
        showHelp();
        return;
    }
    
    try {
        // 初始化浏览器
        browserManager = new BrowserManager();
        await browserManager.start({
            headless: options.headless,
            onLoginRequired: async () => {
                await waitForEnter('⚠️  请在浏览器中登录豆包，完成后按 Enter 继续...');
                await browserManager.saveCookies();
            },
        });
        
        // 启动 HTTP 服务
        const server = http.createServer(handleRequest);
        server.listen(options.port, () => {
            console.log(`
╔════════════════════════════════════════════════════╗
║          豆包 TTS HTTP 服务                         ║
╠════════════════════════════════════════════════════╣
║  地址: http://localhost:${String(options.port).padEnd(5)}                     ║
║                                                    ║
║  API:                                              ║
║    POST /tts      - 生成语音                        ║
║    GET  /status   - 服务状态                        ║
║    GET  /speakers - 音色列表                        ║
║                                                    ║
║  按 Ctrl+C 停止服务                                 ║
╚════════════════════════════════════════════════════╝
`);
        });
        
        // 优雅退出
        process.on('SIGINT', async () => {
            console.log('\n👋 关闭服务...');
            await browserManager.close();
            process.exit(0);
        });
        
    } catch (err) {
        console.error(`❌ 启动失败: ${err.message}`);
        if (browserManager) await browserManager.close();
        process.exit(1);
    }
}

main();

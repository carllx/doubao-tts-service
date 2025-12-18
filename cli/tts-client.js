#!/usr/bin/env node

/**
 * 豆包 TTS 客户端
 * 
 * 调用本地 TTS 服务生成语音
 * 
 * 使用方式：
 *   ./cli/tts-client.js "你好世界" -o hello.aac
 *   ./cli/tts-client.js "文本" -s 磁性俊宇 -o output.aac
 *   ./cli/tts-client.js --list
 *   echo "文本" | ./cli/tts-client.js -o output.aac
 */

const http = require('http');
const fs = require('fs');
const { printSpeakerList } = require('../lib/speakers');

const DEFAULT_SERVER = 'http://localhost:3456';

function parseArgs() {
    const args = process.argv.slice(2);
    const options = {
        text: '',
        output: null,
        speaker: null,
        server: DEFAULT_SERVER,
        srt: false,
        list: false,
        help: false,
    };
    
    for (let i = 0; i < args.length; i++) {
        const arg = args[i];
        if (arg === '-h' || arg === '--help') options.help = true;
        else if (arg === '-l' || arg === '--list') options.list = true;
        else if (arg === '--srt') options.srt = true;
        else if (arg === '-o' || arg === '--output') options.output = args[++i];
        else if (arg === '-s' || arg === '--speaker') options.speaker = args[++i];
        else if (arg === '--server') options.server = args[++i];
        else if (!arg.startsWith('-')) options.text = arg;
    }
    
    // 默认输出文件名
    if (!options.output) {
        options.output = options.srt ? 'output.json' : 'output.aac';
    }
    
    return options;
}

function showHelp() {
    console.log(`
豆包 TTS 客户端

使用方式:
  tts-client.js "文本"                    转换文本 (AAC)
  tts-client.js "文本" -o file.aac        指定输出
  tts-client.js "文本" -s 磁性俊宇        指定音色
  tts-client.js "文本" --srt              输出带字幕（音频+SRT）
  tts-client.js --list                    列出所有音色
  echo "文本" | tts-client.js             从 stdin 读取

选项:
  -o, --output <file>    输出文件 (默认: output.aac)
  -s, --speaker <name>   音色名称
  --srt                  生成字幕，同时输出 .aac 和 .srt 文件
  -l, --list             列出所有可用音色
  --server <url>         服务地址 (默认: http://localhost:3456)
  -h, --help             显示帮助

转换格式:
  ffmpeg -i output.aac output.mp3    # 转 MP3

前置条件:
  需要先启动 TTS 服务: ./cli/tts-server.js
`);
}

async function readStdin() {
    return new Promise(resolve => {
        if (process.stdin.isTTY) { resolve(''); return; }
        let data = '';
        process.stdin.setEncoding('utf-8');
        process.stdin.on('data', chunk => data += chunk);
        process.stdin.on('end', () => resolve(data.trim()));
    });
}

async function callTTS(server, text, speaker, options = {}) {
    return new Promise((resolve, reject) => {
        const url = new URL('/tts', server);
        const body = JSON.stringify({ 
            text, 
            speaker,
            srt: options.srt,
        });
        
        const req = http.request(url, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                'Content-Length': Buffer.byteLength(body),
            },
        }, res => {
            if (res.statusCode !== 200) {
                let data = '';
                res.on('data', chunk => data += chunk);
                res.on('end', () => {
                    try {
                        const err = JSON.parse(data);
                        reject(new Error(err.error || `HTTP ${res.statusCode}`));
                    } catch {
                        reject(new Error(`HTTP ${res.statusCode}`));
                    }
                });
                return;
            }
            
            const chunks = [];
            res.on('data', chunk => chunks.push(chunk));
            res.on('end', () => {
                const buffer = Buffer.concat(chunks);
                // 如果是 JSON 响应（带 SRT）
                if (options.srt) {
                    try {
                        resolve(JSON.parse(buffer.toString()));
                    } catch {
                        resolve(buffer);
                    }
                } else {
                    resolve(buffer);
                }
            });
        });
        
        req.on('error', reject);
        req.write(body);
        req.end();
    });
}

async function main() {
    const options = parseArgs();
    
    if (options.help) { showHelp(); return; }
    
    if (options.list) {
        printSpeakerList();
        return;
    }
    
    if (!options.text) {
        options.text = await readStdin();
    }
    
    if (!options.text) {
        console.error('❌ 请提供要转换的文本');
        console.error('   使用 --help 查看帮助');
        process.exit(1);
    }
    
    const displayText = options.text.length > 30 
        ? options.text.substring(0, 30) + '...' 
        : options.text;
    console.log(`🎤 TTS: "${displayText}"`);
    
    try {
        const result = await callTTS(options.server, options.text, options.speaker, {
            srt: options.srt,
        });
        
        if (options.srt) {
            // JSON 响应，包含音频和字幕
            fs.writeFileSync(options.output, JSON.stringify(result, null, 2));
            console.log(`✅ 已保存: ${options.output}`);
            console.log(`   音频: ${result.size} bytes (${result.format})`);
            console.log(`   时长: ${(result.duration / 1000).toFixed(1)}s`);
            
            // 同时保存单独的 SRT 文件
            const srtFile = options.output.replace(/\.[^.]+$/, '.srt');
            fs.writeFileSync(srtFile, result.srt);
            console.log(`   字幕: ${srtFile}`);
            
            // 保存音频文件
            const audioFile = options.output.replace(/\.[^.]+$/, `.${result.format}`);
            fs.writeFileSync(audioFile, Buffer.from(result.audio, 'base64'));
            console.log(`   音频: ${audioFile}`);
        } else {
            fs.writeFileSync(options.output, result);
            console.log(`✅ 已保存: ${options.output} (${result.length} bytes)`);
        }
    } catch (err) {
        console.error(`❌ 错误: ${err.message}`);
        console.error('   请确保 TTS 服务已启动: ./cli/tts-server.js');
        process.exit(1);
    }
}

main();

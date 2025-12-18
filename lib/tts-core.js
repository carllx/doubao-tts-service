/**
 * TTS 核心模块
 * 在浏览器页面上下文中执行的 WebSocket TTS 逻辑
 */

const { SPEAKERS, DEFAULT_SPEAKER, getSpeakerId } = require('./speakers');

const WS_URL = 'wss://ws-samantha.doubao.com/samantha/audio/tts';

/**
 * 生成要在浏览器中执行的 TTS 函数字符串
 * @param {string} text - 要转换的文本
 * @param {string} speakerId - 音色 ID
 * @param {Object} options - 额外选项
 * @param {boolean} options.withSRT - 是否生成 SRT 字幕
 * @param {boolean} options.mp3 - 是否转换为 MP3
 * @returns {string} - 可在 page.evaluate 中执行的函数
 */
function getTTSScript(text, speakerId, options = {}) {
    const { withSRT = false } = options;
    
    return `
        (async () => {
            const WS_URL = '${WS_URL}';
            const deviceId = Math.floor(Math.random() * 9e18 + 1e18).toString();
            const text = ${JSON.stringify(text)};
            const speakerId = ${JSON.stringify(speakerId)};
            const withSRT = ${withSRT};
            
            // 分句函数
            function splitSentences(text) {
                return text.split(/(?<=[。！？.!?\\n])/g)
                    .map(s => s.trim())
                    .filter(s => s.length > 0);
            }
            
            // 时间格式化
            function formatTime(ms) {
                const h = Math.floor(ms / 3600000);
                const m = Math.floor((ms % 3600000) / 60000);
                const s = Math.floor((ms % 60000) / 1000);
                const msRem = ms % 1000;
                return String(h).padStart(2, '0') + ':' +
                       String(m).padStart(2, '0') + ':' +
                       String(s).padStart(2, '0') + ',' +
                       String(msRem).padStart(3, '0');
            }
            
            // 获取音频时长
            async function getAudioDuration(blob) {
                return new Promise(resolve => {
                    const audio = new Audio(URL.createObjectURL(blob));
                    audio.onloadedmetadata = () => resolve(audio.duration * 1000);
                    audio.onerror = () => resolve(text.length * 200); // 估算
                });
            }
            
            const params = new URLSearchParams({
                speaker: speakerId,
                format: 'aac',
                speech_rate: '0',
                pitch: '0',
                language: 'zh',
                version_code: '20800',
                device_platform: 'web',
                aid: '497858',
                device_id: deviceId,
                web_id: deviceId,
            });
            
            return new Promise((resolve, reject) => {
                const ws = new WebSocket(WS_URL + '?' + params.toString());
                const chunks = [];
                
                ws.onmessage = async (event) => {
                    if (typeof event.data === 'string') {
                        const msg = JSON.parse(event.data);
                        if (msg.event === 'open_success') {
                            ws.send(JSON.stringify({ event: 'text', text }));
                            ws.send(JSON.stringify({ event: 'finish' }));
                        } else if (msg.event === 'finish') {
                            ws.close();
                            const blob = new Blob(chunks, { type: 'audio/aac' });
                            const buffer = await blob.arrayBuffer();
                            const base64 = btoa(String.fromCharCode(...new Uint8Array(buffer)));
                            
                            const result = { 
                                success: true, 
                                audio: base64, 
                                size: blob.size,
                                format: 'aac'
                            };
                            
                            // 生成 SRT
                            if (withSRT) {
                                const totalDuration = await getAudioDuration(blob);
                                const sentences = splitSentences(text);
                                const totalChars = sentences.reduce((sum, s) => sum + s.length, 0);
                                
                                let currentTime = 0;
                                const srtLines = sentences.map((s, i) => {
                                    const duration = (s.length / totalChars) * totalDuration;
                                    const startTime = currentTime;
                                    const endTime = currentTime + duration;
                                    currentTime = endTime;
                                    
                                    return (i + 1) + '\\n' + 
                                           formatTime(Math.round(startTime)) + ' --> ' + 
                                           formatTime(Math.round(endTime)) + '\\n' + s;
                                });
                                
                                result.srt = srtLines.join('\\n\\n');
                                result.duration = Math.round(totalDuration);
                            }
                            
                            resolve(result);
                        } else if (msg.event === 'error') {
                            ws.close();
                            reject(new Error(msg.message || msg.msg || 'TTS error'));
                        }
                    } else {
                        chunks.push(event.data);
                    }
                };
                
                ws.onerror = () => reject(new Error('WebSocket connection failed'));
                setTimeout(() => { ws.close(); reject(new Error('Timeout')); }, 60000);
            });
        })()
    `;
}

module.exports = {
    SPEAKERS,
    DEFAULT_SPEAKER,
    WS_URL,
    getSpeakerId,
    getTTSScript,
};

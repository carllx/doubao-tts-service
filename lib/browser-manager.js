/**
 * 浏览器管理模块
 * 负责启动、管理 Chrome 实例和页面会话
 */

const puppeteer = require('puppeteer-core');
const fs = require('fs');
const path = require('path');
const os = require('os');

const COOKIE_PATH = path.join(os.homedir(), '.doubao-cookies.json');
const DOUBAO_URL = 'https://www.doubao.com/chat/';

// Chrome 可执行文件路径
const CHROME_PATHS = [
    '/Applications/Doubao.app/Contents/MacOS/Doubao',
    '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
    '/Applications/Google Chrome Canary.app/Contents/MacOS/Google Chrome Canary',
    '/Applications/Chromium.app/Contents/MacOS/Chromium',
    'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe',
    'C:\\Program Files (x86)\\Google\\Chrome\\Application\\chrome.exe',
    '/usr/bin/google-chrome',
    '/usr/bin/chromium-browser',
];

class BrowserManager {
    constructor() {
        this.browser = null;
        this.page = null;
        this.isReady = false;
    }
    
    /**
     * 查找 Chrome 可执行文件
     */
    findChrome() {
        for (const p of CHROME_PATHS) {
            if (fs.existsSync(p)) return p;
        }
        return null;
    }
    
    /**
     * 启动浏览器
     * @param {Object} options - 配置选项
     * @param {boolean} options.headless - 是否无头模式
     * @param {Function} options.onLoginRequired - 需要登录时的回调
     */
    async start(options = {}) {
        const { headless = false, onLoginRequired } = options;
        
        const chromePath = this.findChrome();
        if (!chromePath) {
            throw new Error('未找到 Chrome，请安装 Google Chrome');
        }
        
        console.log('🚀 启动浏览器...');
        
        this.browser = await puppeteer.launch({
            executablePath: chromePath,
            headless: headless ? 'new' : false,
            args: [
                '--no-sandbox',
                '--disable-setuid-sandbox',
                '--disable-dev-shm-usage',
            ],
        });
        
        this.page = await this.browser.newPage();
        
        // 设置 User-Agent
        await this.page.setUserAgent(
            'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36'
        );
        
        // 恢复 Cookie
        await this.restoreCookies();
        
        // 导航到豆包
        console.log('🌐 打开豆包...');
        await this.page.goto(DOUBAO_URL, { waitUntil: 'networkidle2', timeout: 30000 });
        
        // 检查登录状态
        const isLoggedIn = await this.checkLoginStatus();
        
        if (!isLoggedIn) {
            console.log('⚠️  需要登录');
            if (onLoginRequired) {
                await onLoginRequired();
            }
            // 保存 Cookie
            await this.saveCookies();
        }
        
        this.isReady = true;
        console.log('✅ 浏览器就绪');
        
        return this;
    }
    
    /**
     * 检查登录状态
     */
    async checkLoginStatus() {
        try {
            // 检查是否有登录相关的元素
            const loginButton = await this.page.$('[class*="login"], [class*="Login"]');
            return !loginButton;
        } catch {
            return false;
        }
    }
    
    /**
     * 恢复 Cookie
     */
    async restoreCookies() {
        if (fs.existsSync(COOKIE_PATH)) {
            try {
                const cookies = JSON.parse(fs.readFileSync(COOKIE_PATH, 'utf-8'));
                if (Array.isArray(cookies) && cookies.length > 0) {
                    await this.page.setCookie(...cookies);
                    console.log('📦 已恢复登录状态');
                }
            } catch (err) {
                console.log('⚠️  Cookie 恢复失败:', err.message);
            }
        }
    }
    
    /**
     * 保存 Cookie
     */
    async saveCookies() {
        try {
            const cookies = await this.page.cookies();
            fs.writeFileSync(COOKIE_PATH, JSON.stringify(cookies, null, 2));
            console.log('💾 Cookie 已保存');
        } catch (err) {
            console.log('⚠️  Cookie 保存失败:', err.message);
        }
    }
    
    /**
     * 在页面中执行脚本
     */
    async evaluate(script) {
        if (!this.isReady || !this.page) {
            throw new Error('浏览器未就绪');
        }
        return await this.page.evaluate(script);
    }
    
    /**
     * 关闭浏览器
     */
    async close() {
        if (this.browser) {
            await this.browser.close();
            this.browser = null;
            this.page = null;
            this.isReady = false;
        }
    }
}

module.exports = BrowserManager;

const { chromium } = require('/home/hatch/workspace/makefun-best-game/shot-tool/node_modules/playwright');
const http = require('http');
const fs = require('fs');
const path = require('path');
const url = require('url');

const CHROMIUM_PATH = '/home/hatch/.cache/ms-playwright/chromium-1255/chrome-linux64/chrome';
const PORT = 8765;
const SHOTS = [
    { name: '1-start', url: `http://localhost:${PORT}/game/index.html?shot=start&seed=1` },
    { name: '2-play', url: `http://localhost:${PORT}/game/index.html?shot=play&seed=1` },
    { name: '3-return', url: `http://localhost:${PORT}/game/index.html?shot=return&seed=1` },
    { name: '4-end', url: `http://localhost:${PORT}/game/index.html?shot=end&seed=1` }
];

const SCREENSHOTS_DIR = path.join(__dirname, 'screenshots');

// Create screenshots directory
if (!fs.existsSync(SCREENSHOTS_DIR)) {
    fs.mkdirSync(SCREENSHOTS_DIR, { recursive: true });
}

// Simple static file server
function startServer() {
    return new Promise((resolve) => {
        const server = http.createServer((req, res) => {
            // Parse URL to get pathname without query string
            const parsedUrl = url.parse(req.url, true);
            let filePath = parsedUrl.pathname;
            
            if (filePath === '/') {
                filePath = '/game/index.html';
            }
            
            // Decode URL
            try {
                filePath = decodeURIComponent(filePath);
            } catch (e) {
                res.writeHead(400);
                res.end('Bad Request');
                return;
            }
            
            // Resolve to absolute path
            const fullPath = path.join(__dirname, filePath);
            
            // Security check - ensure path is within our directories
            const gameDir = path.join(__dirname, 'game');
            const screenshotsDir = path.join(__dirname, 'screenshots');
            
            if (!fullPath.startsWith(gameDir) && !fullPath.startsWith(screenshotsDir)) {
                console.log(`Forbidden access to: ${fullPath}`);
                res.writeHead(403);
                res.end('Forbidden');
                return;
            }
            
            // Check if file exists
            fs.stat(fullPath, (err, stats) => {
                if (err || !stats.isFile()) {
                    console.log(`File not found: ${fullPath}`);
                    res.writeHead(404);
                    res.end('Not Found');
                    return;
                }
                
                // Determine content type
                const ext = path.extname(fullPath).toLowerCase();
                const contentTypes = {
                    '.html': 'text/html; charset=utf-8',
                    '.js': 'text/javascript; charset=utf-8',
                    '.css': 'text/css; charset=utf-8',
                    '.json': 'application/json; charset=utf-8',
                    '.png': 'image/png',
                    '.jpg': 'image/jpeg',
                    '.jpeg': 'image/jpeg'
                };
                
                const contentType = contentTypes[ext] || 'application/octet-stream';
                
                res.writeHead(200, { 'Content-Type': contentType });
                fs.createReadStream(fullPath).pipe(res);
            });
        });
        
        server.listen(PORT, '127.0.0.1', () => {
            console.log(`Server running on port ${PORT}`);
            resolve(server);
        });
    });
}

async function takeScreenshot(browser, shot) {
    console.log(`Taking screenshot: ${shot.name}`);
    
    const context = await browser.newContext({
        viewport: { width: 1280, height: 720 }
    });
    
    const page = await context.newPage();
    
    // Listen for console errors
    page.on('console', msg => {
        if (msg.type() === 'error') {
            console.error(`Console error on ${shot.name}: ${msg.text()}`);
        }
    });
    
    page.on('pageerror', error => {
        console.error(`Page error on ${shot.name}: ${error.message}`);
    });
    
    page.on('requestfailed', request => {
        console.error(`Request failed on ${shot.name}: ${request.url()} - ${request.failure().errorText}`);
    });
    
    await page.goto(shot.url, { waitUntil: 'networkidle', timeout: 10000 });
    
    // Wait for shot to be ready
    await page.waitForFunction(() => window.__shotReady === true, { timeout: 15000 });
    
    // Take screenshot
    const screenshotPath = path.join(SCREENSHOTS_DIR, `${shot.name}.jpg`);
    await page.screenshot({
        path: screenshotPath,
        type: 'jpeg',
        quality: 82,
        fullPage: false
    });
    
    // Check file size
    const stats = fs.statSync(screenshotPath);
    const sizeKB = stats.size / 1024;
    console.log(`  Saved: ${screenshotPath} (${sizeKB.toFixed(2)} KB)`);
    
    if (sizeKB > 256) {
        console.warn(`  WARNING: Screenshot is ${sizeKB.toFixed(2)} KB, exceeds 256 KB limit!`);
    }
    
    await context.close();
    
    return screenshotPath;
}

async function generateAllShots() {
    console.log('Starting screenshot generation...');
    
    // Start server
    const server = await startServer();
    
    try {
        const browser = await chromium.launch({
            executablePath: CHROMIUM_PATH,
            args: ['--no-sandbox', '--disable-gpu', '--disable-dev-shm-usage'],
            headless: true
        });
        
        console.log('Browser launched');
        
        // Take all screenshots
        for (const shot of SHOTS) {
            try {
                await takeScreenshot(browser, shot);
            } catch (error) {
                console.error(`Failed to take screenshot ${shot.name}: ${error.message}`);
                process.exit(1);
            }
        }
        
        await browser.close();
        console.log('All screenshots generated successfully!');
        
    } catch (error) {
        console.error('Error during screenshot generation:', error);
        process.exit(1);
    } finally {
        server.close();
    }
}

// Run if this file is executed directly
if (require.main === module) {
    generateAllShots().catch(err => {
        console.error('Fatal error:', err);
        process.exit(1);
    });
}

module.exports = { generateAllShots, startServer, takeScreenshot };

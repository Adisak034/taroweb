const { spawn } = require('child_process');
const path = require('path');

console.log('🚀 Starting Tarot Web System...');

let n8nProcess, webProcess; // ประกาศตัวแปรในระดับ global
let isShuttingDown = false;

// ฟังก์ชันหยุดระบบ
function shutdown() {
    if (isShuttingDown) return;
    isShuttingDown = true;
    
    console.log('🛑 Shutting down processes...');
    
    if (webProcess && !webProcess.killed) {
        console.log('🌐 Stopping Web Server...');
        webProcess.kill('SIGTERM');
    }
    
    if (n8nProcess && !n8nProcess.killed) {
        console.log('📦 Stopping n8n...');
        n8nProcess.kill('SIGTERM');
    }
    
    // Force exit after timeout
    setTimeout(() => {
        console.log('⚠️  Force exit after timeout');
        process.exit(1);
    }, 3000);
}

// Start n8n server
console.log('📦 Starting n8n...');
n8nProcess = spawn('npx', ['n8n'], {
    stdio: 'inherit',
    shell: true,
    env: {
        ...process.env,
        N8N_PORT: '5678',
        N8N_HOST: '0.0.0.0',
        WEBHOOK_URL: 'http://localhost:5678',
        N8N_DISABLE_PRODUCTION_MAIN_PROCESS: 'true'
    }
});

// Wait a bit for n8n to start, then start web server
setTimeout(() => {
    console.log('🌐 Starting Web Server...');
    webProcess = spawn('node', ['server.js'], {
        stdio: 'inherit',
        shell: true
    });

    webProcess.on('close', (code) => {
        console.log(`Web server exited with code ${code}`);
        if (!isShuttingDown) {
            shutdown();
        }
    });

    webProcess.on('error', (err) => {
        console.error('Web server error:', err);
        shutdown();
    });
}, 5000);

n8nProcess.on('close', (code) => {
    console.log(`n8n exited with code ${code}`);
    if (!isShuttingDown) {
        shutdown();
    }
});

n8nProcess.on('error', (err) => {
    console.error('n8n error:', err);
    shutdown();
});

// Handle termination signals
process.on('SIGTERM', shutdown);
process.on('SIGINT', shutdown);

// Windows specific - handle Ctrl+C
if (process.platform === 'win32') {
    const readline = require('readline');
    const rl = readline.createInterface({
        input: process.stdin,
        output: process.stdout
    });

    rl.on('SIGINT', shutdown);
}

// Handle uncaught exceptions
process.on('uncaughtException', (err) => {
    console.error('Uncaught exception:', err);
    shutdown();
});

process.on('unhandledRejection', (reason, promise) => {
    console.error('Unhandled rejection at:', promise, 'reason:', reason);
    shutdown();
});

const express = require('express');
const cors = require('cors');
const path = require('path');
const fetch = require('node-fetch');

const app = express();
const PORT = process.env.PORT || 8080;

// Middleware
app.use(cors());
app.use(express.json());
app.use(express.static(path.join(__dirname, 'web')));

// ตัวแปรเก็บข้อมูลในหน่วยความจำ
let predictionData = [];
let sseClients = [];

// Webhook endpoint สำหรับรับข้อมูลจาก n8n
app.post('/webhook', (req, res) => {
    try {
        console.log('Received webhook data:', req.body);
        
        const newData = {
            id: Date.now(),
            timestamp: new Date().toISOString(),
            data: req.body
        };
        
        // เก็บข้อมูลล่าสุด (เก็บแค่ 10 รายการ)
        predictionData.unshift(newData);
        if (predictionData.length > 10) {
            predictionData = predictionData.slice(0, 10);
        }
        
        // ส่งข้อมูลไปยัง SSE clients ทั้งหมด
        broadcastToClients(newData);
        
        res.json({ 
            status: 'success', 
            message: 'Data received successfully',
            data: newData
        });
    } catch (error) {
        console.error('Webhook error:', error);
        res.status(500).json({ 
            status: 'error', 
            message: 'Failed to process webhook data' 
        });
    }
});

// Form submission endpoint - ส่งข้อมูลไปยัง n8n
app.post('/submit-form', async (req, res) => {
    try {
        console.log('Form submission received:', req.body);
        
        const formData = req.body;
        
        // URL ของ n8n webhook
        const n8nWebhookUrl = 'http://localhost:5678/webhook-test/tarot-prediction';
        
        console.log('Sending data to n8n:', n8nWebhookUrl);
        
        // ส่งข้อมูลไปยัง n8n
        const n8nResponse = await fetch(n8nWebhookUrl, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json'
            },
            body: JSON.stringify(formData)
        });
        
        console.log('n8n response status:', n8nResponse.status);
        
        if (n8nResponse.ok) {
            const n8nResponseData = await n8nResponse.text();
            console.log('n8n response data:', n8nResponseData);
            
            // บันทึกข้อมูลใน memory ด้วย
            const newData = {
                id: Date.now(),
                timestamp: new Date().toISOString(),
                data: {
                    topic: formData.topic,
                    prediction: `กำลังประมวลผลคำถาม: "${formData.topic}"\n\nระบบ AI กำลังวิเคราะห์ไพ่ทาโร่...\nกรุณารอสักครู่`
                }
            };
            
            predictionData.unshift(newData);
            if (predictionData.length > 10) {
                predictionData = predictionData.slice(0, 10);
            }
            
            // ส่งข้อมูลเบื้องต้นไปยัง clients
            broadcastToClients(newData);
            
            res.json({
                status: 'success',
                message: 'Form submitted to n8n successfully',
                data: newData
            });
        } else {
            const errorText = await n8nResponse.text();
            console.error('n8n error response:', errorText);
            throw new Error(`n8n response: ${n8nResponse.status} - ${errorText}`);
        }
        
    } catch (error) {
        console.error('Form submission error:', error);
        
        // ถ้าเชื่อมต่อ n8n ไม่ได้ ให้สร้างคำทำนายจำลองแทน
        const predictions = [
            "ดวงดาวบอกว่า โอกาสดี ๆ กำลังจะมาถึงคุณเร็ว ๆ นี้",
            "เส้นทางที่คุณเลือกจะนำพาคุณไปสู่ความสำเร็จ",
            "ความรักกำลังจะเข้ามาในชีวิตคุณในเร็ว ๆ นี้",
            "การงานจะมีความคืบหน้าที่ดี ควรใช้โอกาสนี้ให้เกิดประโยชน์สูงสุด"
        ];
        
        const randomPrediction = predictions[Math.floor(Math.random() * predictions.length)];
        
        const fallbackData = {
            id: Date.now(),
            timestamp: new Date().toISOString(),
            data: {
                topic: req.body.topic,
                prediction: `คำทำนายสำหรับ "${req.body.topic}":\n\n${randomPrediction}\n\n⚠️ ระบบ n8n ยังไม่พร้อม - ใช้คำทำนายจำลอง\nกรุณาตั้งค่า webhook ใน n8n ที่: http://localhost:5678\n\nข้อผิดพลาด: ${error.message}`
            }
        };
        
        predictionData.unshift(fallbackData);
        broadcastToClients(fallbackData);
        
        res.status(200).json({
            status: 'warning',
            message: 'Using fallback prediction - n8n not ready',
            data: fallbackData,
            error: error.message
        });
    }
});

// API endpoint สำหรับดึงข้อมูลที่มีอยู่
app.get('/api/data', (req, res) => {
    res.json({
        status: 'success',
        data: predictionData
    });
});

// Server-Sent Events endpoint
app.get('/api/stream', (req, res) => {
    res.writeHead(200, {
        'Content-Type': 'text/event-stream',
        'Cache-Control': 'no-cache',
        'Connection': 'keep-alive',
        'Access-Control-Allow-Origin': '*',
        'Access-Control-Allow-Headers': 'Cache-Control'
    });

    // เพิ่ม client ใหม่
    const clientId = Date.now();
    const client = { id: clientId, res };
    sseClients.push(client);

    // ส่งข้อความยืนยันการเชื่อมต่อ
    res.write(`data: ${JSON.stringify({ type: 'connected', message: 'Connected to stream' })}\n\n`);

    console.log(`SSE Client ${clientId} connected. Total clients: ${sseClients.length}`);

    // จัดการการตัดการเชื่อมต่อ
    req.on('close', () => {
        sseClients = sseClients.filter(client => client.id !== clientId);
        console.log(`SSE Client ${clientId} disconnected. Total clients: ${sseClients.length}`);
    });
});

// ฟังก์ชันส่งข้อมูลไปยัง SSE clients ทั้งหมด
function broadcastToClients(data) {
    console.log(`Broadcasting to ${sseClients.length} SSE clients`);
    
    sseClients.forEach((client, index) => {
        try {
            client.res.write(`data: ${JSON.stringify(data)}\n\n`);
        } catch (error) {
            console.error(`Error sending to SSE client ${client.id}:`, error);
            // ลบ client ที่มีปัญหา
            sseClients.splice(index, 1);
        }
    });
}

// API endpoint สำหรับทดสอบ
app.get('/api/test', (req, res) => {
    const testData = {
        id: Date.now(),
        timestamp: new Date().toISOString(),
        data: {
            topic: "การทดสอบระบบ",
            prediction: "ระบบทำงานปกติ! การเชื่อมต่อระหว่าง n8n และเว็บไซต์สำเร็จแล้ว 🎉"
        }
    };
    
    predictionData.unshift(testData);
    broadcastToClients(testData);
    
    res.json({
        status: 'success',
        message: 'Test data sent successfully',
        data: testData
    });
});

// API endpoint สำหรับทดสอบการแปลงภาพ

// Serve หน้าเว็บหลัก
app.get('/', (req, res) => {
    res.sendFile(path.join(__dirname, 'web', 'index.html'));
});

// Serve หน้าฟอร์ม
app.get('/form', (req, res) => {
    res.sendFile(path.join(__dirname, 'web', 'form.html'));
});

// เริ่มต้นเซิร์ฟเวอร์
app.listen(PORT, '0.0.0.0', () => {
    console.log(`🚀 Tarot Web Server is running on port ${PORT}`);
    console.log(`📡 Webhook endpoint: http://localhost:${PORT}/webhook`);
    console.log(`🌐 Web interface: http://localhost:${PORT}`);
    console.log(`📊 API endpoint: http://localhost:${PORT}/api/data`);
    console.log(`🔄 SSE stream: http://localhost:${PORT}/api/stream`);
    console.log(`🧪 Test endpoint: http://localhost:${PORT}/api/test`);
});

// จัดการ graceful shutdown
process.on('SIGTERM', () => {
    console.log('SIGTERM received, shutting down gracefully');
    process.exit(0);
});

process.on('SIGINT', () => {
    console.log('SIGINT received, shutting down gracefully');
    process.exit(0);
});

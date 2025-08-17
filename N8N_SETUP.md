# การตั้งค่า n8n Workflow สำหรับระบบทำนายดวงไพ่ทาโรต์

## ขั้นตอนการตั้งค่า n8n

### 1. สร้าง Webhook ใน n8n

1. เข้าไปที่ n8n interface: http://localhost:5679
2. สร้าง workflow ใหม่
3. เพิ่ม node "Webhook" เป็น trigger
4. ตั้งค่า Webhook node:
   - **HTTP Method**: POST
   - **Path**: `tarot-prediction`
   - **Response Mode**: Respond to Webhook

### 2. ประมวลผลข้อมูลที่ได้รับ

เพิ่ม node ต่อไปนี้ตามลำดับ:

#### A. Set Node (เตรียมข้อมูล)
```json
{
  "topic": "={{ $json.topic }}",
  "image": "={{ $json.image }}",
  "timestamp": "={{ $json.timestamp }}",
  "user_question": "={{ $json.topic }}"
}
```

#### B. Function Node (จำลองการวิเคราะห์ภาพ)
```javascript
// จำลองการวิเคราะห์ภาพฝ่ามือ
const predictions = [
  "ดวงชะตาของคุณในช่วงนี้เต็มไปด้วยโอกาสใหม่ๆ ที่รอคุณอยู่",
  "ในเรื่องความรัก คุณจะพบกับคนสำคัญในช่วงเวลาที่ไม่คาดคิด",
  "การงานของคุณกำลังจะมีการเปลี่ยนแปลงในทางที่ดี",
  "ความสำเร็จจะมาถึงคุณหากคุณอดทนและมุ่งมั่น",
  "ระวังเรื่องการเงินในช่วงนี้ ควรประหยัดและวางแผนที่ดี"
];

const randomPrediction = predictions[Math.floor(Math.random() * predictions.length)];

const topic = $input.first().json.topic;

return {
  json: {
    topic: topic,
    prediction: `คำทำนายสำหรับ "${topic}":

${randomPrediction}

🔮 คำแนะนำพิเศษ:
- เปิดใจรับฟังสิ่งใหม่ๆ
- มั่นใจในตัวเอง
- ใช้สติปัญญาในการตัดสินใจ

✨ ขอให้โชคดี!`,
    timestamp: new Date().toISOString()
  }
};
```

#### C. HTTP Request Node (ส่งผลลัพธ์กลับ)
- **Method**: POST
- **URL**: `http://localhost:8080/webhook`
- **Headers**: 
  ```json
  {
    "Content-Type": "application/json"
  }
  ```
- **Body**: 
  ```json
  {
    "topic": "={{ $json.topic }}",
    "prediction": "={{ $json.prediction }}"
  }
  ```

### 3. การทดสอบ Workflow

1. เปิด browser ไป http://localhost:8080/form
2. ถ่ายรูปฝ่ามือ
3. กรอกคำถาม เช่น "ความรัก" หรือ "การงาน"
4. กด Submit
5. ตรวจสอบผลลัพธ์ที่ http://localhost:8080

### 4. URL สำคัญ

- **n8n Interface**: http://localhost:5679
- **เว็บไซต์หลัก**: http://localhost:8080
- **ฟอร์มกรอกข้อมูล**: http://localhost:8080/form
- **n8n Webhook URL**: http://localhost:5679/webhook/tarot-prediction

### 5. ตัวอย่าง JSON ที่ส่งไปยัง n8n

```json
{
  "topic": "ความรัก",
  "image": "data:image/jpeg;base64,/9j/4AAQSkZJRgABAQEA...",
  "timestamp": "2025-08-16T10:30:00.000Z"
}
```

### 6. ตัวอย่าง JSON ที่ n8n ส่งกลับ

```json
{
  "topic": "ความรัก",
  "prediction": "คำทำนายสำหรับ ความรัก: ในเรื่องความรัก คุณจะพบกับคนสำคัญในช่วงเวลาที่ไม่คาดคิด..."
}
```

## การแก้ไขปัญหา

### ปัญหาการเชื่อมต่อ
- ตรวจสอบว่า n8n ทำงานที่ port 5679
- ตรวจสอบว่า web server ทำงานที่ port 8080
- ตรวจสอบ URL ใน HTTP Request node

### การปรับแต่ง
- แก้ไขคำทำนายใน Function node
- เพิ่ม AI API สำหรับวิเคราะห์ภาพจริง
- ปรับแต่ง UI ตามต้องการ

## หมายเหตุ
- ระบบนี้ใช้การจำลองการวิเคราะห์ภาพ
- สามารถต่อกับ AI vision API ได้ในอนาคต
- ข้อมูลภาพจะถูกส่งเป็น base64 string

// استيراد المكتبات المطلوبة
const express = require('express');
const mysql = require('mysql2');
const cors = require('cors');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
require('dotenv').config();

// إنشاء التطبيق
const app = express();

// Middleware - وسائط التوصيل
app.use(cors()); // للسماح بالتواصل من المتصفح
app.use(express.json()); // لقراءة البيانات من الطلبات

// الاتصال بقاعدة البيانات
const db = mysql.createConnection({
    host: process.env.DB_HOST,
    user: process.env.DB_USER,
    password: process.env.DB_PASSWORD,
    database: process.env.DB_NAME
});

// التحقق من الاتصال بقاعدة البيانات
db.connect((err) => {
    if (err) {
        console.log('❌ فشل الاتصال بقاعدة البيانات:', err);
    } else {
        console.log('✅ تم الاتصال بقاعدة البيانات بنجاح');
    }
});

// ============= المسارات (Routes) =============

// 1. مسار اختبار للتأكد أن الخادم يعمل
app.get('/', (req, res) => {
    res.send('✅ الخادم يعمل بنجاح!');
});

// 2. تسجيل مستخدم جديد
app.post('/api/register', async (req, res) => {
    try {
        const { email, password, name } = req.body;
        
        // التحقق من البيانات
        if (!email || !password) {
            return res.status(400).json({ error: 'البريد الإلكتروني وكلمة المرور مطلوبان' });
        }
        
        // تشفير كلمة المرور
        const hashedPassword = await bcrypt.hash(password, 10);
        
        // حفظ المستخدم في قاعدة البيانات
        const query = 'INSERT INTO users (email, password, name) VALUES (?, ?, ?)';
        db.query(query, [email, hashedPassword, name], (err, result) => {
            if (err) {
                if (err.code === 'ER_DUP_ENTRY') {
                    return res.status(400).json({ error: 'البريد الإلكتروني موجود مسبقاً' });
                }
                return res.status(500).json({ error: err.message });
            }
            
            res.status(201).json({ 
                message: '✅ تم تسجيل المستخدم بنجاح',
                userId: result.insertId 
            });
        });
        
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

// 3. تسجيل الدخول
app.post('/api/login', (req, res) => {
    const { email, password } = req.body;
    
    // البحث عن المستخدم
    const query = 'SELECT * FROM users WHERE email = ?';
    db.query(query, [email], async (err, results) => {
        if (err) {
            return res.status(500).json({ error: err.message });
        }
        
        if (results.length === 0) {
            return res.status(401).json({ error: '❌ البريد الإلكتروني غير موجود' });
        }
        
        const user = results[0];
        
        // التحقق من كلمة المرور
        const validPassword = await bcrypt.compare(password, user.password);
        if (!validPassword) {
            return res.status(401).json({ error: '❌ كلمة المرور غير صحيحة' });
        }
        
        // إنشاء توكن للمستخدم
        const token = jwt.sign(
            { id: user.id, email: user.email },
            process.env.JWT_SECRET,
            { expiresIn: '24h' }
        );
        
        res.json({
            message: '✅ تم تسجيل الدخول بنجاح',
            token,
            user: {
                id: user.id,
                email: user.email,
                name: user.name
            }
        });
    });
});

// 4. حفظ بيانات الصحة
app.post('/api/health-data', (req, res) => {
    const { userId, water, sleep, mood, activity, notes, date } = req.body;
    
    const query = `INSERT INTO health_data 
                   (user_id, water_intake, sleep_hours, mood, activity_minutes, notes, date) 
                   VALUES (?, ?, ?, ?, ?, ?, ?)`;
    
    db.query(query, [userId, water, sleep, mood, activity, notes, date], (err, result) => {
        if (err) {
            return res.status(500).json({ error: err.message });
        }
        res.json({ 
            message: '✅ تم حفظ البيانات بنجاح',
            id: result.insertId 
        });
    });
});

// 5. جلب بيانات المستخدم
app.get('/api/health-data/:userId', (req, res) => {
    const query = 'SELECT * FROM health_data WHERE user_id = ? ORDER BY date DESC';
    db.query(query, [req.params.userId], (err, results) => {
        if (err) {
            return res.status(500).json({ error: err.message });
        }
        res.json(results);
    });
});

// تشغيل الخادم
const PORT = process.env.PORT || 3000;
app.listen(PORT, () => {
    console.log(`🚀 الخادم يعمل على: http://localhost:${PORT}`);
});
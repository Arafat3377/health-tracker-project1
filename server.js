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
    host: process.env.DB_HOST || 'localhost',
    user: process.env.DB_USER || 'root',
    password: process.env.DB_PASSWORD || '',
    database: process.env.DB_NAME || 'health_tracker'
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
            process.env.JWT_SECRET || 'mysecretkey',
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

// 4. حفظ بيانات الصحة (محدث لاستخدام daily_health_data)
// 4. حفظ بيانات الصحة
app.post('/api/health-data', (req, res) => {
    const { userId, sleep_hours, water_glasses, mood, activity_minutes, record_date, daily_notes } = req.body;
    
    // حساب water_liters (كل كأس = 0.3 لتر تقريباً)
    const water_liters = water_glasses * 0.3;
    
    const query = `INSERT INTO daily_health_data 
                   (user_id, record_date, sleep_hours, water_glasses, water_liters, mood, activity_minutes, daily_notes) 
                   VALUES (?, ?, ?, ?, ?, ?, ?, ?)`;
    
    db.query(query, [userId, record_date, sleep_hours, water_glasses, water_liters, mood, activity_minutes, daily_notes], (err, result) => {
        if (err) {
            console.error('Database error:', err);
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
    const query = 'SELECT * FROM daily_health_data WHERE user_id = ? ORDER BY record_date DESC';
    db.query(query, [req.params.userId], (err, results) => {
        if (err) {
            console.error('Database error:', err);
            return res.status(500).json({ error: err.message });
        }
        res.json(results);
    });
});
// 5. جلب بيانات المستخدم (محدث لاستخدام daily_health_data)
app.get('/api/health-data/:userId', (req, res) => {
    const query = 'SELECT * FROM daily_health_data WHERE user_id = ? ORDER BY record_date DESC';
    db.query(query, [req.params.userId], (err, results) => {
        if (err) {
            console.error('Database error:', err);
            return res.status(500).json({ error: err.message });
        }
        res.json(results);
    });
});

// 6. حفظ تذكير جديد
app.post('/api/reminders', (req, res) => {
    const { userId, time, message, type } = req.body;
    
    const query = `INSERT INTO reminders 
                   (user_id, reminder_type, reminder_title, reminder_description, reminder_time) 
                   VALUES (?, ?, ?, ?, ?)`;
    
    db.query(query, [userId, type || 'water', 'Water Reminder', message, time], (err, result) => {
        if (err) {
            console.error('Database error:', err);
            return res.status(500).json({ error: err.message });
        }
        res.json({ 
            message: '✅ Reminder saved successfully',
            id: result.insertId 
        });
    });
});

// 7. جلب تذكيرات المستخدم
app.get('/api/reminders/:userId', (req, res) => {
    const query = 'SELECT * FROM reminders WHERE user_id = ? AND is_active = TRUE ORDER BY reminder_time';
    db.query(query, [req.params.userId], (err, results) => {
        if (err) {
            console.error('Database error:', err);
            return res.status(500).json({ error: err.message });
        }
        res.json(results);
    });
});

// 8. حذف تذكير
app.delete('/api/reminders/:id', (req, res) => {
    const query = 'DELETE FROM reminders WHERE id = ?';
    db.query(query, [req.params.id], (err, result) => {
        if (err) {
            console.error('Database error:', err);
            return res.status(500).json({ error: err.message });
        }
        res.json({ message: '✅ Reminder deleted successfully' });
    });
});

// 9. حفظ ملاحظة شخصية
app.post('/api/notes', (req, res) => {
    const { userId, content } = req.body;
    
    const query = 'INSERT INTO personal_notes (user_id, note_content) VALUES (?, ?)';
    db.query(query, [userId, content], (err, result) => {
        if (err) {
            console.error('Database error:', err);
            return res.status(500).json({ error: err.message });
        }
        res.json({ 
            message: '✅ Note saved successfully',
            id: result.insertId 
        });
    });
});

// 10. جلب ملاحظات المستخدم
app.get('/api/notes/:userId', (req, res) => {
    const query = 'SELECT * FROM personal_notes WHERE user_id = ? ORDER BY note_date DESC';
    db.query(query, [req.params.userId], (err, results) => {
        if (err) {
            console.error('Database error:', err);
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
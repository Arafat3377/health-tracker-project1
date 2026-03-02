// ============================================
// ملف api.js - نسخة مبسطة
// ============================================

const API_URL = 'http://localhost:3000/api';

// تسجيل مستخدم جديد
async function registerUser(email, password, name) {
    try {
        const res = await fetch(`${API_URL}/register`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ email, password, name })
        });
        return await res.json();
    } catch (error) {
        return { error: '❌ فشل الاتصال بالخادم' };
    }
}

// تسجيل الدخول
async function loginUser(email, password) {
    try {
        const res = await fetch(`${API_URL}/login`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ email, password })
        });
        return await res.json();
    } catch (error) {
        return { error: '❌ فشل الاتصال بالخادم' };
    }
}

// حفظ بيانات الصحة
async function saveHealthData(userId, data) {
    try {
        const res = await fetch(`${API_URL}/health-data`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ userId, ...data })
        });
        return await res.json();
    } catch (error) {
        return { error: '❌ فشل الاتصال بالخادم' };
    }
}

// جلب بيانات الصحة
async function getHealthData(userId) {
    try {
        const res = await fetch(`${API_URL}/health-data/${userId}`);
        return await res.json();
    } catch (error) {
        return [];
    }
}

// حفظ تذكير
async function saveReminder(userId, reminder) {
    try {
        const res = await fetch(`${API_URL}/reminders`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ userId, ...reminder })
        });
        return await res.json();
    } catch (error) {
        return { error: '❌ فشل الاتصال بالخادم' };
    }
}

// جلب التذكيرات
async function getReminders(userId) {
    try {
        const res = await fetch(`${API_URL}/reminders/${userId}`);
        return await res.json();
    } catch (error) {
        return [];
    }
}

// حذف تذكير
async function deleteReminder(reminderId) {
    try {
        const res = await fetch(`${API_URL}/reminders/${reminderId}`, {
            method: 'DELETE'
        });
        return await res.json();
    } catch (error) {
        return { error: '❌ فشل الاتصال بالخادم' };
    }
}

// حفظ ملاحظة
async function saveNote(userId, content) {
    try {
        const res = await fetch(`${API_URL}/notes`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ userId, content })
        });
        return await res.json();
    } catch (error) {
        return { error: '❌ فشل الاتصال بالخادم' };
    }
}

// جلب الملاحظات
async function getNotes(userId) {
    try {
        const res = await fetch(`${API_URL}/notes/${userId}`);
        return await res.json();
    } catch (error) {
        return [];
    }
}

// اختبار الاتصال
async function testConnection() {
    try {
        const res = await fetch(API_URL.replace('/api', ''));
        const text = await res.text();
        return { success: true, message: text };
    } catch (error) {
        return { success: false, message: '❌ فشل الاتصال' };
    }
}
const express = require('express');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const cors = require('cors');

const app = express();
const PORT = 3000;
const SECRET_KEY = 'your-very-secure-secret';

// ========================
// MIDDLEWARE
// ========================
app.use(cors({
    origin: ['http://127.0.0.1:5500', 'http://localhost:5500']
}));
app.use(express.json());

// ========================
// IN-MEMORY DATABASE
// ========================
let users = [
    {
        id: 1,
        email: 'admin@gmail.com',
        password: bcrypt.hashSync('Password123!', 10),
        role: 'admin'
    },
    {
        id: 2,
        email: 'user@gmail.com',
        password: bcrypt.hashSync('user123', 10),
        role: 'user'
    }
];

let employees = [];
let departments = [];

// ========================
// AUTH: REGISTER (EMAIL)
// ========================
app.post('/api/register', async (req, res) => {
    const { email, password } = req.body;

    if (!email || !password) {
        return res.status(400).json({ error: 'Email and password required' });
    }

    const existing = users.find(u => u.email === email);
    if (existing) {
        return res.status(409).json({ error: 'Email already exists' });
    }

    const hashed = await bcrypt.hash(password, 10);

    const newUser = {
        id: users.length + 1,
        email,
        password: hashed,
        role: 'user'
    };

    users.push(newUser);

    res.status(201).json({
        message: 'User registered successfully'
    });
});

// ========================
// AUTH: LOGIN
// ========================
app.post('/api/login', async (req, res) => {
    const { email, password } = req.body;

    const user = users.find(u => u.email === email);
    if (!user) return res.status(401).json({ error: 'Invalid credentials' });

    const match = await bcrypt.compare(password, user.password);
    if (!match) return res.status(401).json({ error: 'Invalid credentials' });

    const token = jwt.sign(
        { id: user.id, email: user.email, role: user.role },
        SECRET_KEY,
        { expiresIn: '1h' }
    );

    res.json({
        message: 'Login successful',
        token,
        user: {
            id: user.id,
            email: user.email,
            role: user.role
        }
    });
});

// ========================
// AUTH MIDDLEWARE
// ========================
function authenticateToken(req, res, next) {
    const authHeader = req.headers['authorization'];
    const token = authHeader && authHeader.split(' ')[1];

    if (!token) return res.status(401).json({ error: 'Token required' });

    jwt.verify(token, SECRET_KEY, (err, user) => {
        if (err) return res.status(403).json({ error: 'Invalid token' });
        req.user = user;
        next();
    });
}

function authorizeAdmin(req, res, next) {
    if (req.user.role !== 'admin') {
        return res.status(403).json({ error: 'Admins only' });
    }
    next();
}

// ========================
// DASHBOARD (ADMIN ONLY)
// ========================
app.get('/api/admin/dashboard', authenticateToken, authorizeAdmin, (req, res) => {
    res.json({
        message: 'Welcome Admin',
        users,
        employees,
        departments
    });
});

// ========================
// EMPLOYEES CRUD (ADMIN ONLY)
// ========================
app.get('/api/employees', authenticateToken, authorizeAdmin, (req, res) => {
    res.json(employees);
});

app.post('/api/employees', authenticateToken, authorizeAdmin, (req, res) => {
    const emp = {
        id: employees.length + 1,
        name: req.body.name,
        position: req.body.position
    };
    employees.push(emp);
    res.json(emp);
});

app.delete('/api/employees/:id', authenticateToken, authorizeAdmin, (req, res) => {
    employees = employees.filter(e => e.id != req.params.id);
    res.json({ message: 'Deleted' });
});

// ========================
// DEPARTMENTS CRUD
// ========================
app.get('/api/departments', authenticateToken, authorizeAdmin, (req, res) => {
    res.json(departments);
});

app.post('/api/departments', authenticateToken, authorizeAdmin, (req, res) => {
    const dept = {
        id: departments.length + 1,
        name: req.body.name
    };
    departments.push(dept);
    res.json(dept);
});

app.delete('/api/departments/:id', authenticateToken, authorizeAdmin, (req, res) => {
    departments = departments.filter(d => d.id != req.params.id);
    res.json({ message: 'Deleted' });
});

// ========================
// SERVER START
// ========================
app.listen(PORT, () => {
    console.log(`✅ Server running on http://localhost:${PORT}`);
    console.log(`Admin: admin@gmail.com / Password123!`);
    console.log(`User: user@gmail.com / user123`);
});
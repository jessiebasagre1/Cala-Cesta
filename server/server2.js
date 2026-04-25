// server.js
const express = require('express');
const mongoose = require('mongoose');
const cors = require('cors');
const path = require('path');
const dotenv = require('dotenv');

dotenv.config();

// Models
const User = require('./models/User');
const Shop = require('./models/Shop');
const Product = require('./models/Product');
const Order = require('./models/Order');

// Create Express app
const app = express();
const PORT = process.env.PORT || 3000;

// Middleware
app.use(cors({
    origin: ['http://localhost:3000', 'http://localhost:3001', 'http://127.0.0.1:3000'],
    credentials: true
}));
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true }));
app.use(express.static(path.join(__dirname, '../public')));

// Health check
app.get('/api/health', (req, res) => {
    res.json({ 
        status: 'OK', 
        timestamp: new Date().toISOString(),
        message: 'CALA-CESTA Server Running! 🚀'
    });
});

// ----------------- SHOPS -----------------
// Get all shops with filters
app.get('/api/shops', async (req, res) => {
    try {
        const { category, rating, search, status } = req.query;
        const query = {};
        if (category) query.category = category;
        if (status) query.status = status;

        let shops = await Shop.find(query).lean();

        if (rating) shops = shops.filter(s => s.rating >= parseFloat(rating));
        if (search) shops = shops.filter(s => s.name.toLowerCase().includes(search.toLowerCase()));

        res.json({ success: true, count: shops.length, data: shops });
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

// Get single shop + its products
app.get('/api/shops/:id', async (req, res) => {
    try {
        const shop = await Shop.findById(req.params.id).lean();
        if (!shop) return res.status(404).json({ error: 'Shop not found' });

        const products = await Product.find({ shopId: shop._id }).lean();
        res.json({ success: true, shop, products });
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

// ----------------- PRODUCTS -----------------
// Get all products with filters
app.get('/api/products', async (req, res) => {
    try {
        const { category, price, shopId, search, stock } = req.query;
        const query = {};

        if (category) query.category = category;
        if (shopId) query.shopId = shopId;
        if (stock === 'available') query.stock = { $gt: 0 };
        if (price) {
            const [min, max] = price.split('-').map(Number);
            query.price = {};
            if (!isNaN(min)) query.price.$gte = min;
            if (!isNaN(max)) query.price.$lte = max;
        }

        let products = await Product.find(query).lean();
        if (search) products = products.filter(p => p.name.toLowerCase().includes(search.toLowerCase()));

        res.json({ success: true, count: products.length, data: products });
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

// Get single product
app.get('/api/products/:id', async (req, res) => {
    try {
        const product = await Product.findById(req.params.id).lean();
        if (!product) return res.status(404).json({ error: 'Product not found' });

        res.json({ success: true, product });
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

// ----------------- ORDERS -----------------
// Create a new order
app.post('/api/orders', async (req, res) => {
    try {
        const { customerId, shopId, total, status, items } = req.body;

        const newOrder = new Order({ customerId, shopId, total, status, items });
        await newOrder.save();

        res.status(201).json({ success: true, order: newOrder });
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

// Get all orders
app.get('/api/orders', async (req, res) => {
    try {
        const orders = await Order.find().lean();
        res.json({ success: true, count: orders.length, data: orders });
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

// ----------------- USERS -----------------
// Create user
app.post('/api/users', async (req, res) => {
    try {
        const { name, email, password, role } = req.body;
        const user = new User({ name, email, password, role });
        await user.save();
        res.status(201).json({ success: true, user });
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

// Get all users
app.get('/api/users', async (req, res) => {
    try {
        const users = await User.find().lean();
        res.json({ success: true, count: users.length, data: users });
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

// ----------------- SPA CATCH-ALL -----------------
app.get('*', (req, res) => {
    res.sendFile(path.join(__dirname, '../public/index.html'));
});

// ----------------- MONGODB CONNECTION -----------------
const connectDB = async () => {
    try {
        const URI = process.env.MONGODB_URI || 'mongodb://127.0.0.1:27017/calacesta';
        await mongoose.connect(URI);
        console.log('✅ MongoDB Connected');
    } catch (error) {
        console.error('❌ MongoDB Connection Error:', error.message);
        setTimeout(connectDB, 5000); // retry after 5 seconds
    }
};

// 🛡️ Auth API
app.post('/api/auth/login', async (req, res) => {
    try {
        const { email, password } = req.body;
        const user = db.users.find(u => u.email === email);
        
        if (!user || !(await bcrypt.compare(password, user.password))) {
            return res.status(401).json({ success: false, error: 'Invalid credentials' });
        }
        
        const token = generateToken(user);
        res.json({
            success: true,
            token,
            user: { id: user.id, name: user.name, email: user.email, role: user.role }
        });
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

app.post('/api/auth/register', async (req, res) => {
    try {
        const { name, email, password } = req.body;
        
        if (db.users.find(u => u.email === email)) {
            return res.status(400).json({ success: false, error: 'Email already exists' });
        }
        
        const hashedPassword = await bcrypt.hash(password, 10);
        const newUser = {
            id: db.nextId.user++,
            name,
            email,
            password: hashedPassword,
            role: 'customer'
        };
        
        db.users.push(newUser);
        const token = generateToken(newUser);
        
        res.json({
            success: true,
            token,
            user: { id: newUser.id, name: newUser.name, email: newUser.email, role: newUser.role }
        });
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});



// ----------------- START SERVER -----------------
const startServer = async () => {
    await connectDB();
    app.listen(PORT, () => {
        console.log(`🚀 Server running on http://localhost:${PORT}`);
        console.log(`📊 Health check: http://localhost:${PORT}/api/health`);
    });
};

startServer();
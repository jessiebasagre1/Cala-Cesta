const express = require('express');
const path = require('path');
const cors = require('cors');
const jwt = require('jsonwebtoken');
const bcrypt = require('bcryptjs');
const rateLimit = require('express-rate-limit');
const helmet = require('helmet');
const morgan = require('morgan');

const app = express();
const PORT = process.env.PORT || 3000;
const JWT_SECRET = process.env.JWT_SECRET || 'cala-cesta-super-secret-key-2024!@#';

// Middleware
app.use(helmet());
app.use(morgan('combined'));
app.use(cors({
    origin: ['http://localhost:3000', 'http://localhost:5500', 'http://127.0.0.1:5500'],
    credentials: true
}));
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true }));

// Rate Limiting
const apiLimiter = rateLimit({
    windowMs: 15 * 60 * 1000,
    max: 100,
    message: { error: 'Too many requests from this IP' }
});

// Serve static files from public folder
app.use(express.static(path.join(__dirname, 'public'), {
    maxAge: '1d',
    etag: true
}));

// In-Memory Database (Production: use MongoDB/PostgreSQL)
let db = {
    nextId: { user: 3, shop: 4, product: 4, order: 3 },
    users: [
        {
            id: 1,
            name: 'Admin User',
            email: 'admin@calacesta.com',
            password: '$2a$10$92IXUNpkjO0rOQ5byMi.Ye4oKoEa3Ro9llC/.og/at2.uheWG/igi', // password
            role: 'admin'
        },
        {
            id: 2,
            name: 'Seller Account',
            email: 'seller@calacesta.com',
            password: '$2a$10$92IXUNpkjO0rOQ5byMi.Ye4oKoEa3Ro9llC/.og/at2.uheWG/igi', // password
            role: 'seller'
        }
    ],
    shops: [
        {
            id: 1,
            name: "Lola's Native Delicacies",
            category: "delicacies",
            rating: 4.9,
            products: 25,
            location: "Calabanga Central",
            ownerId: 2,
            status: "approved",
            description: "Authentic Bicolano sweets and treats",
            image: "https://images.unsplash.com/photo-1571877226796-aac4d099ded8?w=400&h=300&fit=crop"
        },
        {
            id: 2,
            name: "Kuya's Handicrafts",
            category: "crafts",
            rating: 4.8,
            products: 18,
            location: "Calabanga Market",
            ownerId: 2,
            status: "approved",
            description: "Handmade abaca products & souvenirs",
            image: "https://images.unsplash.com/photo-1551028719-00167b16eac5?w=400&h=300&fit=crop"
        },
        {
            id: 3,
            name: "Tita's Pastries",
            category: "pastries",
            rating: 4.7,
            products: 12,
            location: "San Roque",
            ownerId: 2,
            status: "pending",
            description: "Freshly baked native cakes",
            image: "https://images.unsplash.com/photo-1565299624946-b28f40a0ca4b?w=400&h=300&fit=crop"
        }
    ],
    products: [
        {
            id: 1,
            name: "Pili Nut Brittle",
            price: 150,
            category: "delicacies",
            shopId: 1,
            stock: 50,
            image: "https://images.unsplash.com/photo-1571877226796-aac4d099ded8?w=300&h=300&fit=crop",
            description: "Crunchy pili nut brittle"
        },
        {
            id: 2,
            name: "Abaca Basket",
            price: 450,
            category: "crafts",
            shopId: 2,
            stock: 25,
            image: "https://images.unsplash.com/photo-1551028719-00167b16eac5?w=300&h=300&fit=crop",
            description: "Handwoven abaca basket"
        },
        {
            id: 3,
            name: "Bicol Express Cake",
            price: 280,
            category: "pastries",
            shopId: 3,
            stock: 18,
            image: "https://images.unsplash.com/photo-1565299624946-b28f40a0ca4b?w=300&h=300&fit=crop",
            description: "Spicy Bicol express flavored cake"
        },
        {
            id: 4,
            name: "Traditional Piaya",
            price: 80,
            category: "delicacies",
            shopId: 1,
            stock: 75,
            image: "https://images.unsplash.com/photo-1556909114-f6e7ad7d3133?w=300&h=300&fit=crop",
            description: "Sweet traditional piaya"
        }
    ],
    orders: [
        {
            id: 1,
            customerId: 1,
            shopId: 1,
            total: 450,
            status: "completed",
            items: [{ productId: 1, quantity: 2, price: 150 }],
            date: new Date(Date.now() - 86400000).toISOString()
        },
        {
            id: 2,
            customerId: 2,
            shopId: 2,
            total: 1200,
            status: "shipping",
            items: [{ productId: 2, quantity: 1, price: 450 }, { productId: 1, quantity: 4, price: 150 }],
            date: new Date().toISOString()
        }
    ]
};

// Utility Functions
const generateToken = (user) => jwt.sign(
    { id: user.id, email: user.email, role: user.role }, 
    JWT_SECRET, 
    { expiresIn: '24h' }
);

const authenticateToken = (req, res, next) => {
    const authHeader = req.headers['authorization'];
    const token = authHeader?.split(' ')[1];
    
    if (!token) return res.status(401).json({ error: 'Access token required' });
    
    jwt.verify(token, JWT_SECRET, (err, user) => {
        if (err) return res.status(403).json({ error: 'Invalid/expired token' });
        req.user = user;
        next();
    });
};

const requireRole = (role) => (req, res, next) => {
    if (!req.user || req.user.role !== role) {
        return res.status(403).json({ error: `Admin access required` });
    }
    next();
};

// 🛒 API Routes
app.use('/api', apiLimiter);

// Shops API
app.get('/api/shops', async (req, res) => {
    try {
        const { category, rating, search, status } = req.query;
        let filteredShops = [...db.shops];
        
        if (category) filteredShops = filteredShops.filter(s => s.category === category);
        if (rating) filteredShops = filteredShops.filter(s => s.rating >= parseFloat(rating));
        if (search) filteredShops = filteredShops.filter(s => s.name.toLowerCase().includes(search.toLowerCase()));
        if (status) filteredShops = filteredShops.filter(s => s.status === status);
        
        res.json({
            success: true,
            count: filteredShops.length,
            data: filteredShops
        });
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

app.get('/api/shops/:id', async (req, res) => {
    const shop = db.shops.find(s => s.id === parseInt(req.params.id));
    if (!shop) return res.status(404).json({ error: 'Shop not found' });
    
    // Get shop products
    const shopProducts = db.products.filter(p => p.shopId === shop.id);
    
    res.json({
        success: true,
        shop,
        products: shopProducts
    });
});

// Products API
app.get('/api/products', async (req, res) => {
    try {
        const { category, price, shopId, search, stock } = req.query;
        let filteredProducts = [...db.products];
        
        if (category) filteredProducts = filteredProducts.filter(p => p.category === category);
        if (shopId) filteredProducts = filteredProducts.filter(p => p.shopId == shopId);
        if (search) filteredProducts = filteredProducts.filter(p => p.name.toLowerCase().includes(search.toLowerCase()));
        if (stock === 'available') filteredProducts = filteredProducts.filter(p => (p.stock || 0) > 0);
        
        if (price) {
            const [min, max] = price.split('-').map(Number);
            if (!isNaN(min)) {
                if (!isNaN(max) && max > 0) {
                    filteredProducts = filteredProducts.filter(p => 
                        (p.price || 0) >= min && (p.price || 0) <= max
                    );
                } else {
                    filteredProducts = filteredProducts.filter(p => (p.price || 0) >= min);
                }
            }
        }
        
        res.json({
            success: true,
            count: filteredProducts.length,
            data: filteredProducts
        });
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

app.get('/api/products/:id', async (req, res) => {
    const product = db.products.find(p => p.id === parseInt(req.params.id));
    if (!product) return res.status(404).json({ error: 'Product not found' });
    res.json({ success: true, product });
});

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

// 👑 Admin API
app.get('/api/admin/stats', authenticateToken, requireRole('admin'), (req, res) => {
    const stats = {
        totalSales: db.orders.reduce((sum, o) => sum + o.total, 0),
        totalOrders: db.orders.length,
        totalShops: db.shops.length,
        totalProducts: db.products.length,
        pendingShops: db.shops.filter(s => s.status === 'pending').length,
        lowStockProducts: db.products.filter(p => (p.stock || 0) <= 5).length,
        ordersByStatus: {
            pending: db.orders.filter(o => o.status === 'pending').length,
            shipping: db.orders.filter(o => o.status === 'shipping').length,
            completed: db.orders.filter(o => o.status === 'completed').length
        }
    };
    res.json({ success: true, stats });
});

app.get('/api/admin/orders', authenticateToken, requireRole('admin'), (req, res) => {
    res.json({
        success: true,
        count: db.orders.length,
        data: db.orders.map(order => ({
            ...order,
            customer: db.users.find(u => u.id === order.customerId)?.name || 'Unknown',
            shop: db.shops.find(s => s.id === order.shopId)?.name || 'Unknown'
        }))
    });
});

// 🛒 Cart & Orders API
app.post('/api/cart/add', authenticateToken, async (req, res) => {
    const { productId, quantity = 1 } = req.body;
    const product = db.products.find(p => p.id === productId);
    
    if (!product) return res.status(404).json({ error: 'Product not found' });
    if ((product.stock || 0) < quantity) {
        return res.status(400).json({ error: 'Insufficient stock' });
    }
    
    res.json({ 
        success: true, 
        product,
        message: `${quantity}x ${product.name} added to cart` 
    });
});

app.post('/api/orders', authenticateToken, async (req, res) => {
    const { items, total } = req.body;
    
    // Validate & update stock
    for (let item of items) {
        const product = db.products.find(p => p.id === item.productId);
        if (!product || (product.stock || 0) < item.quantity) {
            return res.status(400).json({ 
                error: `Insufficient stock for ${product?.name || 'product'}` 
            });
        }
        product.stock -= item.quantity;
    }
    
    const newOrder = {
        id: db.nextId.order++,
        customerId: req.user.id,
        items,
        total,
        status: 'pending',
        date: new Date().toISOString()
    };
    
    db.orders.unshift(newOrder); // Add to beginning
    
    res.json({ 
        success: true, 
        orderId: newOrder.id,
        message: 'Order created successfully!' 
    });
});

// 🏠 Frontend Routes (SPA-like)
app.get(['/', '/shops', '/products', '/admin'], (req, res) => {
    const page = req.path === '/' ? 'index.html' : 
                 req.path === '/shops' ? 'shops.html' :
                 req.path === '/products' ? 'products.html' : 'admin.html';
    res.sendFile(path.join(__dirname, 'public', page));
});

// Dynamic routes
app.get('/shop/:id', (req, res) => {
    res.sendFile(path.join(__dirname, 'public', 'shops.html'));
});

app.get('/product/:id', (req, res) => {
    res.sendFile(path.join(__dirname, 'public', 'products.html'));
});

// Health Check & Info
app.get('/api/health', (req, res) => {
    res.json({ 
        status: 'OK', 
        timestamp: new Date().toISOString(),
        uptime: process.uptime(),
        db: {
            users: db.users.length,
            shops: db.shops.length,
            products: db.products.length,
            orders: db.orders.length
        }
    });
});

// 404 Handler
app.use((req, res) => {
    res.status(404).json({ 
        error: 'Route not found', 
        available: ['/api/shops', '/api/products', '/api/admin/stats'] 
    });
});

// Error Handler
app.use((err, req, res, next) => {
    console.error(err.stack);
    res.status(500).json({ error: 'Something went wrong!' });
});


const mongoose = require('mongoose');


require('dotenv').config();

const authRoutes = require('./routes/auth');


// Middleware
app.use(cors({
  origin: ['http://localhost:3000', 'http://localhost:3001'],
  credentials: true
}));
app.use(express.json());
app.use(express.static(path.join(__dirname, '../public')));

// MongoDB Connection
mongoose.connect(process.env.MONGODB_URI || 'mongodb://localhost:27017/calacesta', {
  useNewUrlParser: true,
  useUnifiedTopology: true,
})
.then(() => console.log('MongoDB connected'))
.catch(err => console.error('MongoDB connection error:', err));

// Routes
app.use('/api/auth', authRoutes);

// Serve static files
app.get('*', (req, res) => {
  res.sendFile(path.join(__dirname, '../public/index.html'));
});




// Start Server
app.listen(PORT, () => {
    console.log('\n' + '='.repeat(60));
    console.log('🚀 CALA-CESTA EXPRESS SERVER v2.0');
    console.log('='.repeat(60));
    console.log(`📱 Frontend:   http://localhost:${PORT}/`);
    console.log(`🏪 Shops:      http://localhost:${PORT}/shops`);
    console.log(`📦 Products:   http://localhost:${PORT}/products`);
    console.log(`👨‍💼 Admin:    http://localhost:${PORT}/admin`);
    console.log(`🔧 API Base:   http://localhost:${PORT}/api`);
    console.log(`🩺 Health:     http://localhost:${PORT}/api/health`);
    console.log('\n👤 Login Credentials:');
    console.log('   Admin: admin@calacesta.com / password');
    console.log('   Seller: seller@calacesta.com / password');
    console.log('='.repeat(60));
});
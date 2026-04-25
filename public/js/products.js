// public/js/products.js
const productsGrid = document.getElementById('productsGrid');
let allProducts = [];
let cartCount = parseInt(localStorage.getItem('cartCount') || '0');

// ---------------------- INIT ----------------------
document.addEventListener('DOMContentLoaded', async () => {
    await initNavbar();
    initCart();
    await loadProducts();
    initProductFilters();
});

// ---------------------- LOAD PRODUCTS ----------------------
async function loadProducts() {
    try {
        showNotification('Loading products...', 'info');
        const res = await api.getProducts(); // CalaCestaAPI
        const products = res.data;           // <-- FIX: get the array
        allProducts = products;
        renderProducts(products);
        showNotification(`✅ Loaded ${products.length} products!`, 'success');
    } catch (error) {
        console.error('Failed to load products:', error);
        showNotification('❌ Failed to load products. Showing demo data.', 'error');
        loadDemoProducts();
    }
}

// ---------------------- RENDER PRODUCTS ----------------------
function renderProducts(products) {
    if (!products || products.length === 0) {
        productsGrid.innerHTML = `<p class="no-products">No products found.</p>`;
        return;
    }

    productsGrid.innerHTML = products.map(product => {
        const lowStock = (product.stock || 0) <= 5;
        return `
            <div class="product-card" 
                 data-category="${product.category || 'general'}"
                 data-price="${product.price || 0}"
                 data-name="${(product.name || '').toLowerCase()}">
                
                ${lowStock ? '<div class="low-stock">Low Stock!</div>' : ''}
                
                <div class="product-image">
                    <img src="${product.image || 'https://images.unsplash.com/photo-1571877226796-aac4d099ded8?w=300'}" 
                         alt="${product.name || 'Product'}" loading="lazy">
                    <div class="add-to-cart" onclick="addToCart(${product.id})">
                        <i class="fas fa-plus"></i>
                    </div>
                </div>

                <div class="product-info">
                    <h3>${product.name || 'Unnamed Product'}</h3>
                    <p>${getShopName(product.shopId)}</p>
                    <div class="price">₱${(product.price || 0).toFixed(0)}</div>
                    <div class="product-stock">📦 ${product.stock || 0} in stock</div>
                    <button class="add-cart-btn" onclick="addToCart(${product.id})">
                        Add to Cart
                    </button>
                </div>
            </div>
        `;
    }).join('');
}

// ---------------------- SHOP NAME HELPER ----------------------
function getShopName(shopId) {
    const shops = {
        1: "Lola's Delicacies",
        2: "Kuya's Crafts",
        3: "Tita's Pastries"
    };
    return shops[shopId] || 'Local Seller';
}

// ---------------------- FILTER PRODUCTS ----------------------
function filterProducts() {
    const searchTerm = document.getElementById('productSearch').value.toLowerCase();
    const category = document.getElementById('categoryFilter').value;
    const priceFilter = document.getElementById('priceFilter').value;

    const filtered = allProducts.filter(product => {
        const name = (product.name || '').toLowerCase();
        const productCategory = product.category || 'general';
        const price = product.price || 0;

        // Search
        const matchesSearch = !searchTerm || name.includes(searchTerm);

        // Category
        const matchesCategory = !category || productCategory === category;

        // Price
        let matchesPrice = true;
        if (priceFilter) {
            const [min, max] = priceFilter.split('-').map(Number);
            if (!isNaN(max)) matchesPrice = price >= min && price <= max;
            else matchesPrice = price >= min;
        }

        return matchesSearch && matchesCategory && matchesPrice;
    });

    renderProducts(filtered);
    showNotification(`Found ${filtered.length} product(s)`, 'info');
}

// ---------------------- INIT FILTERS ----------------------
function initProductFilters() {
    const inputs = ['productSearch', 'categoryFilter', 'priceFilter'];
    inputs.forEach(id => {
        const el = document.getElementById(id);
        if (!el) return;
        el.addEventListener('input', debounce(filterProducts, 300));
        el.addEventListener('change', filterProducts);
    });

    document.getElementById('clearFilters')?.addEventListener('click', () => {
        document.getElementById('productSearch').value = '';
        document.getElementById('categoryFilter').value = '';
        document.getElementById('priceFilter').value = '';
        filterProducts();
    });
}

// ---------------------- ADD TO CART ----------------------
async function addToCart(productId) {
    const product = allProducts.find(p => p.id === productId);
    if (!product || (product.stock || 0) <= 0) {
        showNotification('❌ Out of stock!', 'error');
        return;
    }

    try {
        const res = await api.request('/api/cart/add', {
            method: 'POST',
            body: JSON.stringify({ productId, quantity: 1 })
        });
        if (res.success) {
            updateCartCount(1);
            showNotification(`✅ ${product.name} added to cart!`, 'success');
        }
    } catch (error) {
        // Fallback to local storage
        localCartAdd(productId);
        showNotification(`🛒 ${product.name} added locally`, 'success');
    }
}

// ---------------------- CART ----------------------
function initCart() {
    updateCartCount(0);
}

function updateCartCount(change) {
    cartCount += change;
    localStorage.setItem('cartCount', cartCount);
    document.querySelectorAll('.cart-count').forEach(el => el.textContent = cartCount);
}

function localCartAdd(productId) {
    updateCartCount(1);
}

// ---------------------- DEMO PRODUCTS ----------------------
function loadDemoProducts() {
    const demoProducts = [
        { id: 1, name: "Pili Nut Brittle", price: 150, category: "delicacies", shopId: 1, stock: 50 },
        { id: 2, name: "Abaca Basket", price: 450, category: "crafts", shopId: 2, stock: 25 },
        { id: 3, name: "Bicol Cake", price: 280, category: "pastries", shopId: 3, stock: 18 }
    ];
    allProducts = demoProducts;
    renderProducts(demoProducts);
}

// ---------------------- DEBOUNCE ----------------------
function debounce(fn, wait) {
    let timeout;
    return function (...args) {
        clearTimeout(timeout);
        timeout = setTimeout(() => fn.apply(this, args), wait);
    };
}

// ---------------------- NOTIFICATION ----------------------
function showNotification(msg, type = 'success') {
    const colors = { success: '🟢', error: '🔴', info: '🔵' };
    console.log(`${colors[type] || '⚪'} ${msg}`);
}

// ---------------------- NAVBAR PLACEHOLDER ----------------------
async function initNavbar() { console.log('Navbar ready'); }
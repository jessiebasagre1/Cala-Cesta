// public/js/shops.js
import { api } from './api.js';

const shopsGrid = document.getElementById('shopsGrid');
let allShops = [];

// Initialize Shops Page
document.addEventListener('DOMContentLoaded', async () => {
    await initNavbar();
    await initCart();
    await loadAllShops();
    initFilters();
});

// Load shops from server
async function loadAllShops() {
    try {
        const shops = await api.getShops(); // fetch from Express API
        allShops = shops;
        renderShops(shops);
    } catch (err) {
        console.error(err);
        loadDemoShops();
    }
}

// Render shops in DOM
function renderShops(shops) {
    shopsGrid.innerHTML = shops.map(shop => `
        <div class="shop-card" 
             data-category="${shop.category || 'general'}" 
             data-rating="${shop.rating || 0}" 
             data-name="${(shop.name || '').toLowerCase()}">
            
            ${shop.rating >= 4.8 ? '<div class="popular-badge">TOP RATED</div>' : ''}
            
            <div class="shop-image">
                <img src="${shop.image || 'https://via.placeholder.com/400'}" 
                     alt="${shop.name}" loading="lazy">
            </div>
            
            <div class="shop-info">
                <h3>${shop.name}</h3>
                <p>${shop.description || 'Local products'}</p>
                <div class="shop-meta">
                    <div class="shop-rating">${generateStars(shop.rating)} <span>(${shop.rating?.toFixed(1) || 0})</span></div>
                    <div class="shop-products">${shop.products || 0} Products</div>
                    <div class="shop-location"><i class="fas fa-map-marker-alt"></i> ${shop.location || ''}</div>
                    <span class="shop-status">${shop.status === 'pending' ? '⏳ Pending' : '✅ Approved'}</span>
                </div>
                <button class="visit-shop-btn" onclick="openShop('${shop._id}')">Visit Shop</button>
            </div>
        </div>
    `).join('');
}

// Generate stars
function generateStars(rating = 0) {
    const fullStars = Math.floor(rating);
    const halfStar = rating % 1 >= 0.5 ? 1 : 0;
    const emptyStars = 5 - fullStars - halfStar;
    return '★'.repeat(fullStars) + '⭐'.repeat(halfStar) + '☆'.repeat(emptyStars);
}

// Filter Shops
function filterShops() {
    const searchTerm = document.getElementById('shopSearch').value.toLowerCase();
    const category = document.getElementById('categoryFilter').value;
    const rating = parseFloat(document.getElementById('ratingFilter').value) || 0;

    const filtered = allShops.filter(shop => {
        return (!searchTerm || shop.name.toLowerCase().includes(searchTerm)) &&
               (!category || shop.category === category) &&
               (shop.rating >= rating);
    });

    renderShops(filtered);
}

// Init filters
function initFilters() {
    ['shopSearch', 'categoryFilter', 'ratingFilter'].forEach(id => {
        const el = document.getElementById(id);
        if (el) {
            el.addEventListener('input', debounce(filterShops, 300));
            el.addEventListener('change', filterShops);
        }
    });

    document.getElementById('clearFilters')?.addEventListener('click', () => {
        document.getElementById('shopSearch').value = '';
        document.getElementById('categoryFilter').value = '';
        document.getElementById('ratingFilter').value = '';
        filterShops();
    });
}

// Debounce
function debounce(fn, delay) {
    let timeout;
    return (...args) => {
        clearTimeout(timeout);
        timeout = setTimeout(() => fn(...args), delay);
    };
}

// Fallback demo data
function loadDemoShops() {
    allShops = [
        { _id: '1', name: "Lola's Delicacies", category: "delicacies", rating: 4.9, products: 25, location: "Calabanga Central", status: "approved" },
        { _id: '2', name: "Kuya's Crafts", category: "crafts", rating: 4.8, products: 18, location: "Calabanga Market", status: "approved" }
    ];
    renderShops(allShops);
}

// Shop actions
window.openShop = function(shopId) {
    console.log('Open Shop', shopId);
    // navigate to shop details page, e.g. window.location.href = `/shop/${shopId}`;
}

// Navbar & Cart placeholders
async function initNavbar() { console.log('Navbar ready'); }
async function initCart() { console.log('Cart ready'); }
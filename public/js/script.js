// Use dynamic import for API service to avoid module conflicts
class ApiService {
  static async request(endpoint, options = {}) {
    try {
      const token = localStorage.getItem('token');
      const config = {
        headers: {
          'Content-Type': 'application/json',
          ...options.headers
        },
        ...options
      };

      if (token) {
        config.headers.Authorization = `Bearer ${token}`;
      }

      const response = await fetch(`http://localhost:3000/api${endpoint}`, config);
      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || 'Something went wrong');
      }

      return data;
    } catch (error) {
      console.error('API Error:', error);
      throw error;
    }
  }

  static async login(credentials) {
    return this.request('/auth/login', {
      method: 'POST',
      body: JSON.stringify(credentials)
    });
  }

  static async register(userData) {
    return this.request('/auth/register', {
      method: 'POST',
      body: JSON.stringify(userData)
    });
  }

  static async getCurrentUser() {
    return this.request('/auth/me');
  }

  static logout() {
    localStorage.removeItem('token');
    localStorage.removeItem('user');
  }
}

// DOM Elements
const navbar = document.getElementById('navbar');
const mobileMenu = document.getElementById('mobile-menu');
const navMenu = document.querySelector('.nav-menu');
const mobileMenuOverlay = document.getElementById('mobileMenuOverlay');
const cartIcon = document.querySelector('.cart-icon');
const cartModal = document.getElementById('cartModal');
const closeCart = document.getElementById('closeCart');
const cartItemsEl = document.getElementById('cartItems');
const cartTotalEl = document.getElementById('cartTotal');
const cartCountEl = document.querySelector('.cart-count');
const authModal = document.getElementById('authModal');
const loginBtn = document.querySelector('.btn-login');
const closeAuth = document.getElementById('closeAuth');
const tabBtns = document.querySelectorAll('.tab-btn');

// Cart Data
let cart = JSON.parse(localStorage.getItem('cala_cesta_cart')) || [];
let currentUser = null;

// Initialize App
document.addEventListener('DOMContentLoaded', async function() {
    await initApp();
});

// Main App Initialization
async function initApp() {
    initNavbar();
    initCart();
    initAuth();
    initSmoothScroll();
    initAnimations();
    updateCartUI();
    await checkAuthStatus();
}

// Navigation Functions
function initNavbar() {
    // Sticky navbar effect
    window.addEventListener('scroll', () => {
        if (window.scrollY > 50) {
            navbar.style.background = 'rgba(255, 255, 255, 0.98)';
            navbar.style.boxShadow = '0 5px 30px rgba(0,0,0,0.15)';
        } else {
            navbar.style.background = 'rgba(255, 255, 255, 0.95)';
            navbar.style.boxShadow = '0 2px 20px rgba(0,0,0,0.1)';
        }
    });

    // Mobile menu toggle
    mobileMenu.addEventListener('click', toggleMobileMenu);
    mobileMenuOverlay.addEventListener('click', closeMobileMenu);

    // Close mobile menu when clicking nav links
    document.querySelectorAll('.nav-link').forEach(link => {
        link.addEventListener('click', closeMobileMenu);
    });
}

function toggleMobileMenu() {
    mobileMenu.classList.toggle('active');
    navMenu.classList.toggle('active');
    mobileMenuOverlay.style.opacity = '1';
    mobileMenuOverlay.style.visibility = 'visible';
}

function closeMobileMenu() {
    mobileMenu.classList.remove('active');
    navMenu.classList.remove('active');
    mobileMenuOverlay.style.opacity = '0';
    mobileMenuOverlay.style.visibility = 'hidden';
}

// Authentication Functions
// FIXED initAuth function - Replace in your script.js
async function initAuth() {
    const loginBtn = document.getElementById('loginBtn'); // Use ID now
    
    // Login button - FIXED
    loginBtn.addEventListener('click', (e) => {
        e.preventDefault();
        e.stopPropagation();
        if (!currentUser) {
            authModal.classList.add('active');
            document.body.style.overflow = 'hidden';
        }
    });

    // Close auth modal
    closeAuth.addEventListener('click', closeAuthModal);
    authModal.addEventListener('click', (e) => {
        if (e.target === authModal) closeAuthModal();
    });

    // ESC key closes modal
    document.addEventListener('keydown', (e) => {
        if (e.key === 'Escape' && authModal.classList.contains('active')) {
            closeAuthModal();
        }
    });

    // Tab switching
    tabBtns.forEach(btn => {
        btn.addEventListener('click', () => {
            const tab = btn.dataset.tab;
            document.querySelector('.tab-btn.active')?.classList.remove('active');
            btn.classList.add('active');
            document.querySelectorAll('.auth-form').forEach(form => 
                form.classList.toggle('hidden', !form.id.includes(tab))
            );
        });
    });

    // Forms
    document.getElementById('loginForm').addEventListener('submit', handleLogin);
    document.getElementById('registerForm').addEventListener('submit', handleRegister);
}

async function checkAuthStatus() {
    const token = localStorage.getItem('token');
    const userData = localStorage.getItem('user');
    
    if (token && userData) {
        try {
            currentUser = JSON.parse(userData);
            updateAuthUI();
        } catch (error) {
            ApiService.logout();
        }
    }
}

function updateAuthUI() {
    if (currentUser) {
        loginBtn.innerHTML = `
            <i class="fas fa-user"></i> ${currentUser.fullName || currentUser.email}
        `;
        loginBtn.classList.remove('btn-login');
        loginBtn.classList.add('user-profile');
        loginBtn.href = '#';
        
        // Add logout functionality
        loginBtn.onclick = handleLogout;
    } else {
        loginBtn.innerHTML = 'Login';
        loginBtn.classList.add('btn-login');
        loginBtn.classList.remove('user-profile');
        loginBtn.onclick = null;
    }
}

async function handleLogin(e) {
    e.preventDefault();
    const formData = new FormData(e.target);
    const credentials = {
        email: formData.get('email'),
        password: formData.get('password')
    };

    const submitBtn = e.target.querySelector('.auth-submit');
    const originalText = submitBtn.textContent;
    submitBtn.textContent = 'Logging in...';
    submitBtn.disabled = true;

    try {
        const response = await ApiService.login(credentials);
        localStorage.setItem('token', response.token);
        localStorage.setItem('user', JSON.stringify(response.user));
        currentUser = response.user;
        
        showNotification('✅ Login successful! Welcome back.', 'success');
        closeAuthModal();
        updateAuthUI();
    } catch (error) {
        showNotification(`❌ ${error.message}`, 'error');
    } finally {
        submitBtn.textContent = originalText;
        submitBtn.disabled = false;
    }
}

async function handleRegister(e) {
    e.preventDefault();
    const formData = new FormData(e.target);
    const userData = {
        fullName: formData.get('fullName'),
        email: formData.get('email'),
        password: formData.get('password')
    };

    const submitBtn = e.target.querySelector('.auth-submit');
    const originalText = submitBtn.textContent;
    submitBtn.textContent = 'Creating account...';
    submitBtn.disabled = true;

    try {
        const response = await ApiService.register(userData);
        localStorage.setItem('token', response.token);
        localStorage.setItem('user', JSON.stringify(response.user));
        currentUser = response.user;
        
        showNotification('✅ Registration successful! Welcome to CALA-CESTA.', 'success');
        closeAuthModal();
        updateAuthUI();
    } catch (error) {
        showNotification(`❌ ${error.message}`, 'error');
    } finally {
        submitBtn.textContent = originalText;
        submitBtn.disabled = false;
    }
}

async function handleLogout() {
    await ApiService.logout();
    currentUser = null;
    updateAuthUI();
    showNotification('👋 Logged out successfully', 'success');
}

function closeAuthModal() {
    authModal.classList.remove('active');
    document.body.style.overflow = 'auto';
    document.getElementById('loginForm').reset();
    document.getElementById('registerForm').reset();
}

// Cart Functions (unchanged - your existing code)
function initCart() {
    cartIcon.addEventListener('click', () => {
        cartModal.classList.add('active');
        document.body.style.overflow = 'hidden';
        renderCartItems();
    });

    closeCart.addEventListener('click', closeCartModal);
    cartModal.addEventListener('click', (e) => {
        if (e.target === cartModal) closeCartModal();
    });

    // Add to cart buttons
    document.querySelectorAll('.add-cart-btn, .add-to-cart').forEach(btn => {
        btn.addEventListener('click', addToCart);
    });

    // Checkout button
    document.querySelector('.checkout-btn')?.addEventListener('click', proceedToCheckout);
}

function addToCart(e) {
    const productCard = e.currentTarget.closest('.product-card');
    const product = {
        id: Date.now(),
        name: productCard.querySelector('h3').textContent,
        price: parseFloat(productCard.querySelector('.price').textContent.replace('₱', '')),
        image: productCard.querySelector('img').src,
        quantity: 1
    };

    // Check if item already exists
    const existingItem = cart.find(item => item.name === product.name);
    if (existingItem) {
        existingItem.quantity++;
    } else {
        cart.push(product);
    }

    saveCart();
    updateCartUI();
    
    // Show success animation
    showNotification(`${product.name} added to cart!`, 'success');
}

function removeFromCart(itemId) {
    cart = cart.filter(item => item.id !== itemId);
    saveCart();
    updateCartUI();
    renderCartItems();
}

function updateQuantity(itemId, change) {
    const item = cart.find(item => item.id === itemId);
    if (item) {
        item.quantity += change;
        if (item.quantity <= 0) {
            removeFromCart(itemId);
        } else {
            saveCart();
            updateCartUI();
            renderCartItems();
        }
    }
}

function saveCart() {
    localStorage.setItem('cala_cesta_cart', JSON.stringify(cart));
}

function updateCartUI() {
    const totalItems = cart.reduce((sum, item) => sum + item.quantity, 0);
    const totalPrice = cart.reduce((sum, item) => sum + (item.price * item.quantity), 0);

    cartCountEl.textContent = totalItems;
    cartTotalEl.textContent = totalPrice.toFixed(2);
}

function renderCartItems() {
    if (cart.length === 0) {
        cartItemsEl.innerHTML = '<p style="text-align: center; color: #666; padding: 2rem;">Your cart is empty</p>';
        return;
    }

    cartItemsEl.innerHTML = cart.map(item => `
        <div class="cart-item" style="display: flex; gap: 1rem; padding: 1rem 0; border-bottom: 1px solid #eee;">
            <img src="${item.image}" alt="${item.name}" style="width: 60px; height: 60px; object-fit: cover; border-radius: 8px;">
            <div style="flex: 1;">
                <h4 style="margin: 0 0 0.5rem 0; font-size: 1rem;">${item.name}</h4>
                <div style="display: flex; align-items: center; gap: 1rem; margin-top: 0.5rem;">
                    <button onclick="updateQuantity(${item.id}, -1)" style="width: 30px; height: 30px; border: 1px solid #ddd; background: white; border-radius: 50%; cursor: pointer;">-</button>
                    <span style="min-width: 20px; text-align: center; font-weight: 600;">${item.quantity}</span>
                    <button onclick="updateQuantity(${item.id}, 1)" style="width: 30px; height: 30px; border: 1px solid #ddd; background: white; border-radius: 50%; cursor: pointer;">+</button>
                </div>
            </div>
            <div style="text-align: right;">
                <div style="font-weight: 700; font-size: 1.1rem; color: #8B4513; margin-bottom: 0.5rem;">₱${(item.price * item.quantity).toFixed(2)}</div>
                <button onclick="removeFromCart(${item.id})" style="background: #ff4757; color: white; border: none; padding: 0.3rem 0.8rem; border-radius: 20px; font-size: 0.8rem; cursor: pointer;">Remove</button>
            </div>
        </div>
    `).join('');
}

function closeCartModal() {
    cartModal.classList.remove('active');
    document.body.style.overflow = 'auto';
}

function proceedToCheckout() {
    if (cart.length === 0) {
        showNotification('Your cart is empty!', 'error');
        return;
    }
    
    if (!currentUser) {
        showNotification('Please login to checkout!', 'warning');
        authModal.classList.add('active');
        return;
    }
    
    showNotification(`Redirecting to checkout for ${currentUser.fullName}...`, 'success');
    // In real app, redirect to checkout page with user data
    setTimeout(() => {
        alert(`Order Summary for ${currentUser.fullName}\n\n${cart.length} items totaling ₱${cart.reduce((sum, item) => sum + (item.price * item.quantity), 0).toFixed(2)}`);
        // Don't clear cart automatically - send to backend
    }, 1000);
}

// Smooth Scrolling
function initSmoothScroll() {
    document.querySelectorAll('a[href^="#"]').forEach(anchor => {
        anchor.addEventListener('click', function (e) {
            e.preventDefault();
            const target = document.querySelector(this.getAttribute('href'));
            if (target) {
                target.scrollIntoView({
                    behavior: 'smooth',
                    block: 'start'
                });
            }
        });
    });
}

// Scroll Animations
function initAnimations() {
    const observerOptions = {
        threshold: 0.1,
        rootMargin: '0px 0px -50px 0px'
    };

    const observer = new IntersectionObserver((entries) => {
        entries.forEach(entry => {
            if (entry.isIntersecting) {
                entry.target.style.opacity = '1';
                entry.target.style.transform = 'translateY(0)';
            }
        });
    }, observerOptions);

    document.querySelectorAll('.shop-card, .product-card, .about-content > *, .contact-item').forEach(el => {
        el.style.opacity = '0';
        el.style.transform = 'translateY(30px)';
        el.style.transition = 'all 0.6s ease';
        observer.observe(el);
    });
}

// Notification System
function showNotification(message, type = 'success') {
    const notification = document.createElement('div');
    notification.style.cssText = `
        position: fixed;
        top: 100px;
        right: 20px;
        background: ${type === 'success' ? '#51cf66' : type === 'error' ? '#ff4757' : '#ffa726'};
        color: white;
        padding: 1rem 1.5rem;
        border-radius: 10px;
        box-shadow: 0 10px 30px rgba(0,0,0,0.3);
        z-index: 3000;
        transform: translateX(400px);
        transition: all 0.3s ease;
        font-weight: 500;
        max-width: 350px;
        word-wrap: break-word;
    `;
    notification.textContent = message;
    
    document.body.appendChild(notification);
    
    setTimeout(() => {
        notification.style.transform = 'translateX(0)';
    }, 100);
    
    setTimeout(() => {
        notification.style.transform = 'translateX(400px)';
        setTimeout(() => {
            document.body.removeChild(notification);
        }, 300);
    }, 4000);
}

// Shop Visit Simulation
document.querySelectorAll('.visit-shop-btn').forEach(btn => {
    btn.addEventListener('click', function() {
        const shopName = this.closest('.shop-card').querySelector('h3').textContent;
        showNotification(`Opening ${shopName} shop page...`, 'success');
        setTimeout(() => {
            alert(`Welcome to ${shopName}!\n\nExplore their delicious native delicacies and handmade crafts from Calabanga.`);
        }, 500);
    });
});

// Contact Form
document.querySelector('.contact-form')?.addEventListener('submit', function(e) {
    e.preventDefault();
    if (currentUser) {
        showNotification(`Thank you ${currentUser.fullName}! Your message has been sent.`, 'success');
    } else {
        showNotification('Thank you! Your message has been sent.', 'success');
    }
    this.reset();
});

// Expose cart functions globally for dynamic HTML
window.updateQuantity = updateQuantity;
window.removeFromCart = removeFromCart;

// Update cart when modal opens
cartModal.addEventListener('transitionend', () => {
    if (cartModal.classList.contains('active')) {
        renderCartItems();
    }
});

// Initial cart render
updateCartUI();
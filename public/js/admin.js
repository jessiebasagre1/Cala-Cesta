// Admin Dashboard with Chart.js
let salesChart, ordersChart;

// Mock Admin Data
const mockAdminData = {
    sales: [1200, 1900, 3000, 5000, 2000, 3000],
    orders: { pending: 15, confirmed: 25, shipping: 8, completed: 45 },
    recentOrders: [
        { id: '#ORD001', customer: 'Juan Dela Cruz', shop: 'Lola\'s Delicacies', total: 450, status: 'completed', date: '2024-01-15' },
        { id: '#ORD002', customer: 'Maria Santos', shop: 'Kuya\'s Crafts', total: 1200, status: 'shipping', date: '2024-01-14' },
        // ... more orders
    ]
};

document.addEventListener('DOMContentLoaded', function() {
    initAdminCharts();
        loadRecentOrders();
    initAdminNavbar();
});

function initAdminCharts() {
    // Sales Chart
    const salesCtx = document.getElementById('salesChart').getContext('2d');
    salesChart = new Chart(salesCtx, {
        type: 'line',
        data: {
            labels: ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun'],
            datasets: [{
                label: 'Sales (₱)',
                data: mockAdminData.sales,
                borderColor: '#8B4513',
                backgroundColor: 'rgba(139, 69, 19, 0.1)',
                tension: 0.4,
                fill: true
            }]
        },
        options: {
            responsive: true,
            plugins: { legend: { display: false } },
            scales: {
                y: { beginAtZero: true }
            }
        }
    });

    // Orders Pie Chart
    const ordersCtx = document.getElementById('ordersChart').getContext('2d');
    ordersChart = new Chart(ordersCtx, {
        type: 'doughnut',
        data: {
            labels: ['Pending', 'Confirmed', 'Shipping', 'Completed'],
            datasets: [{
                data: [mockAdminData.orders.pending, mockAdminData.orders.confirmed, 
                       mockAdminData.orders.shipping, mockAdminData.orders.completed],
                backgroundColor: ['#ff9f43', '#54a0ff', '#5f27cd', '#00d2d3']
            }]
        },
        options: {
            responsive: true,
            plugins: { legend: { position: 'bottom' } }
        }
    });
}

function loadRecentOrders() {
    const tbody = document.getElementById('ordersTable');
    tbody.innerHTML = mockAdminData.recentOrders.map(order => `
        <tr>
            <td>${order.id}</td>
            <td>${order.customer}</td>
            <td>${order.shop}</td>
            <td>₱${order.total}</td>
            <td>
                <span class="status-badge ${order.status}">${order.status.toUpperCase()}</span>
            </td>
            <td>${order.date}</td>
            <td>
                <button class="action-btn view">View</button>
                <button class="action-btn update">Update</button>
            </td>
        </tr>
    `).join('');
}

function initAdminNavbar() {
    document.querySelectorAll('.sidebar-nav .nav-item').forEach(item => {
        item.addEventListener('click', function(e) {
            e.preventDefault();
            document.querySelector('.sidebar-nav .active').classList.remove('active');
            this.classList.add('active');
        });
    });

    document.querySelector('.logout-btn').addEventListener('click', function() {
        if (confirm('Are you sure you want to logout?')) {
            window.location.href = 'index.html';
        }
    });
}
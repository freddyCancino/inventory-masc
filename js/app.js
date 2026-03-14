const API_URL = '/api/products';

let editingProductId = null;
let allProducts = [];

document.addEventListener('DOMContentLoaded', () => {
    loadProducts();

    document.getElementById('product-form').addEventListener('submit', handleSubmit);
    document.getElementById('cancel-btn').addEventListener('click', resetForm);
    document.getElementById('search-input').addEventListener('input', handleSearch);
    document.getElementById('sort-select').addEventListener('change', handleSort);
});

async function loadProducts() {
    const container = document.getElementById('products-container');

    try {
        const response = await fetch(API_URL);

        if (!response.ok) {
            throw new Error('Failed to load products');
        }

        allProducts = await response.json();

        updateStats();
        renderProducts(allProducts);

    } catch (error) {
        container.innerHTML = `<p class="error">Error loading products: ${error.message}</p>`;
    }
}

function renderProducts(products) {
    const container = document.getElementById('products-container');

    if (products.length === 0) {
        container.innerHTML = '<p class="loading"><span class="loading-spinner">📦</span>No products found. Add your first product!</p>';
        return;
    }

    container.innerHTML = products.map(product => {
        const stockClass = product.stock < 10 ? 'low' : '';
        const createdDate = new Date(product.createdAt).toLocaleDateString();

        return `
            <div class="product-card" data-id="${product.id}">
                <div class="product-header">
                    <h3 class="product-title">${escapeHtml(product.name)}</h3>
                    <span class="product-price">$${product.price.toFixed(2)}</span>
                </div>
                <p class="product-description">${escapeHtml(product.description)}</p>
                <div class="product-metadata">
                    <span class="product-stock ${stockClass}">📦 Stock: ${product.stock}</span>
                    <span class="product-created">📅 ${createdDate}</span>
                </div>
                <div class="product-actions">
                    <button class="btn btn-edit" onclick="editProduct(${product.id})">
                        <span class="btn-icon">✏️</span>
                        Edit
                    </button>
                    <button class="btn btn-delete" onclick="deleteProduct(${product.id})">
                        <span class="btn-icon">🗑️</span>
                        Delete
                    </button>
                </div>
            </div>
        `;
    }).join('');
}

function updateStats() {
    const totalProducts = allProducts.length;
    const totalValue = allProducts.reduce((sum, p) => sum + (p.price * p.stock), 0);
    const lowStockCount = allProducts.filter(p => p.stock < 10).length;

    document.getElementById('stat-total').textContent = totalProducts;
    document.getElementById('stat-value').textContent = `$${totalValue.toFixed(2)}`;
    document.getElementById('stat-low-stock').textContent = lowStockCount;
}

function handleSearch(e) {
    const searchTerm = e.target.value.toLowerCase();

    if (!searchTerm) {
        renderProducts(allProducts);
        return;
    }

    const filtered = allProducts.filter(product =>
        product.name.toLowerCase().includes(searchTerm) ||
        product.description.toLowerCase().includes(searchTerm)
    );

    renderProducts(filtered);
}

function handleSort(e) {
    const sortValue = e.target.value;
    let sorted = [...allProducts];

    switch (sortValue) {
        case 'name-asc':
            sorted.sort((a, b) => a.name.localeCompare(b.name));
            break;
        case 'name-desc':
            sorted.sort((a, b) => b.name.localeCompare(a.name));
            break;
        case 'price-asc':
            sorted.sort((a, b) => a.price - b.price);
            break;
        case 'price-desc':
            sorted.sort((a, b) => b.price - a.price);
            break;
        case 'newest':
        default:
            sorted.sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
    }

    renderProducts(sorted);
}

async function handleSubmit(e) {
    e.preventDefault();

    const product = {
        name: document.getElementById('product-name').value,
        description: document.getElementById('product-description').value,
        price: parseFloat(document.getElementById('product-price').value),
        stock: parseInt(document.getElementById('product-stock').value)
    };

    try {
        let response;

        if (editingProductId) {
            product.id = editingProductId;
            response = await fetch(`${API_URL}/${editingProductId}`, {
                method: 'PUT',
                headers: {
                    'Content-Type': 'application/json'
                },
                body: JSON.stringify(product)
            });
        } else {
            response = await fetch(API_URL, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json'
                },
                body: JSON.stringify(product)
            });
        }

        if (!response.ok) {
            throw new Error('Failed to save product');
        }

        resetForm();
        loadProducts();

    } catch (error) {
        alert('Error saving product: ' + error.message);
    }
}

async function editProduct(id) {
    try {
        const response = await fetch(`${API_URL}/${id}`);

        if (!response.ok) {
            throw new Error('Failed to load product');
        }

        const product = await response.json();

        document.getElementById('product-id').value = product.id;
        document.getElementById('product-name').value = product.name;
        document.getElementById('product-description').value = product.description;
        document.getElementById('product-price').value = product.price;
        document.getElementById('product-stock').value = product.stock;

        editingProductId = id;

        document.getElementById('form-title').textContent = 'Edit Product';
        document.getElementById('submit-btn').innerHTML = '<span class="btn-icon">💾</span><span>Update Product</span>';
        document.getElementById('cancel-btn').style.display = 'inline-flex';

        scrollToForm();

    } catch (error) {
        alert('Error loading product: ' + error.message);
    }
}

async function deleteProduct(id) {
    if (!confirm('Are you sure you want to delete this product?')) {
        return;
    }

    try {
        const response = await fetch(`${API_URL}/${id}`, {
            method: 'DELETE'
        });

        if (!response.ok) {
            throw new Error('Failed to delete product');
        }

        loadProducts();

    } catch (error) {
        alert('Error deleting product: ' + error.message);
    }
}

function resetForm() {
    document.getElementById('product-form').reset();
    document.getElementById('product-id').value = '';
    editingProductId = null;

    document.getElementById('form-title').textContent = 'Add New Product';
    document.getElementById('submit-btn').innerHTML = '<span class="btn-icon">➕</span><span>Add Product</span>';
    document.getElementById('cancel-btn').style.display = 'none';
}

function escapeHtml(text) {
    const div = document.createElement('div');
    div.textContent = text;
    return div.innerHTML;
}

function scrollToForm(e) {
    if (e) {
        e.preventDefault();
    }
    const formSection = document.getElementById('form-section');
    formSection.scrollIntoView({ behavior: 'smooth', block: 'start' });
}

function scrollToProducts(e) {
    e.preventDefault();
    const productsSection = document.getElementById('products-section');
    productsSection.scrollIntoView({ behavior: 'smooth', block: 'start' });
}
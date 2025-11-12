document.addEventListener('DOMContentLoaded', () => {
    // --- DOM Elements ---
    const productGrid = document.getElementById('product-grid');
    const loadingSpinner = document.getElementById('loading-spinner');
    const cartCountElement = document.getElementById('cart-count');
    const cartItemsContainer = document.getElementById('cart-items-container');
    const cartTotalElement = document.getElementById('cart-total');
    const checkoutBtn = document.getElementById('checkout-btn');
    const processPaymentBtn = document.getElementById('process-payment-btn');
    const paymentForm = document.getElementById('payment-form');
    const customerNameInput = document.getElementById('customer-name');

    // --- Modals & Offcanvas ---
    const productModal = new bootstrap.Modal(document.getElementById('product-modal'));
    const paymentModal = new bootstrap.Modal(document.getElementById('payment-modal'));

    // --- State ---
    let products = [];
    let cart = JSON.parse(localStorage.getItem('cart')) || [];

    const API_URL = 'https://fakestoreapi.com/products';

    // --- Functions ---

    /**
     * Fetches products from the API and renders them.
     */
    const fetchAndRenderProducts = async () => {
        try {
            loadingSpinner.style.display = 'block';
            const response = await fetch(API_URL);
            if (!response.ok) throw new Error('Network response was not ok');
            products = await response.json();
            renderProducts(products);
        } catch (error) {
            productGrid.innerHTML = `<p class="text-danger text-center">Error al cargar los productos: ${error.message}</p>`;
        } finally {
            loadingSpinner.style.display = 'none';
        }
    };

    /**
     * Renders product cards into the grid.
     * @param {Array} productsToRender - The array of products to display.
     */
    const renderProducts = (productsToRender) => {
        productGrid.innerHTML = '';
        productsToRender.forEach(product => {
            const card = document.createElement('div');
            card.className = 'col-lg-3 col-md-4 col-sm-6';
            card.innerHTML = `
                <div class="card h-100">
                    <div class="card-img-container">
                        <img src="${product.image}" class="card-img-top" alt="${product.title}">
                    </div>
                    <div class="card-body">
                        <h5 class="card-title">${product.title}</h5>
                        <p class="card-price">$${product.price.toFixed(2)}</p>
                        <button class="btn btn-outline-primary w-100 view-details-btn" data-id="${product.id}">Ver más</button>
                    </div>
                </div>
            `;
            productGrid.appendChild(card);
        });
    };

    /**
     * Shows the product detail modal with information.
     * @param {number} productId - The ID of the product to show.
     */
    const showProductModal = (productId) => {
        const product = products.find(p => p.id === productId);
        if (!product) return;

        document.getElementById('product-modal-title').textContent = product.title;
        document.getElementById('product-modal-body').innerHTML = `
            <div class="row">
                <div class="col-md-6 text-center">
                    <img src="${product.image}" class="modal-img" alt="${product.title}">
                </div>
                <div class="col-md-6">
                    <p class="modal-category">${product.category}</p>
                    <p>${product.description}</p>
                    <h3 class="modal-price">$${product.price.toFixed(2)}</h3>
                    <div class="d-flex align-items-center mt-3">
                        <label for="quantity-input" class="form-label me-2">Cantidad:</label>
                        <input type="number" id="quantity-input" class="form-control" value="1" min="1" style="width: 80px;">
                    </div>
                    <div class="d-grid mt-4">
                        <button class="btn btn-primary add-to-cart-modal-btn" data-id="${product.id}">🛒 Agregar al carrito</button>
                    </div>
                </div>
            </div>
        `;
        productModal.show();
    };

    /**
     * Adds an item to the cart or updates its quantity.
     * @param {number} productId - The ID of the product to add.
     * @param {number} quantity - The quantity to add.
     */
    const addToCart = (productId, quantity) => {
        const existingItem = cart.find(item => item.id === productId);
        if (existingItem) {
            existingItem.quantity += quantity;
        } else {
            const product = products.find(p => p.id === productId);
            cart.push({ ...product, quantity });
        }
        saveCart();
        renderCart();
        new bootstrap.Offcanvas(document.getElementById('cartOffcanvas')).show();
    };

    /**
     * Updates the quantity of an item in the cart.
     * @param {number} productId - The ID of the product to update.
     * @param {number} quantity - The new quantity.
     */
    const updateCartItemQuantity = (productId, quantity) => {
        const item = cart.find(item => item.id === productId);
        if (item) {
            if (quantity > 0) {
                item.quantity = quantity;
            } else {
                cart = cart.filter(item => item.id !== productId);
            }
            saveCart();
            renderCart();
        }
    };

    /**
     * Renders the items in the shopping cart offcanvas.
     */
    const renderCart = () => {
        if (cart.length === 0) {
            cartItemsContainer.innerHTML = '<p class="text-center">Tu carrito está vacío.</p>';
        } else {
            cartItemsContainer.innerHTML = cart.map(item => `
                <div class="cart-item">
                    <img src="${item.image}" class="cart-item-img" alt="${item.title}">
                    <div class="cart-item-details">
                        <p class="cart-item-title">${item.title}</p>
                        <div class="quantity-controls">
                            <button class="btn btn-sm btn-outline-secondary quantity-change" data-id="${item.id}" data-change="-1">-</button>
                            <span class="mx-2">${item.quantity}</span>
                            <button class="btn btn-sm btn-outline-secondary quantity-change" data-id="${item.id}" data-change="1">+</button>
                        </div>
                    </div>
                    <p class="ms-auto fw-bold">$${(item.price * item.quantity).toFixed(2)}</p>
                </div>
            `).join('');
        }

        const total = cart.reduce((sum, item) => sum + item.price * item.quantity, 0);
        cartTotalElement.textContent = `$${total.toFixed(2)}`;
        cartCountElement.textContent = cart.reduce((sum, item) => sum + item.quantity, 0);
        checkoutBtn.disabled = cart.length === 0;
    };

    /**
     * Saves the cart to localStorage.
     */
    const saveCart = () => {
        localStorage.setItem('cart', JSON.stringify(cart));
    };

    /**
     * Generates a PDF ticket simulating a thermal receipt.
     */
    const generateTicket = () => {
        const { jsPDF } = window.jspdf;
        const doc = new jsPDF({
            orientation: 'p',
            unit: 'mm',
            format: [80, 200] // 80mm width, 200mm height
        });

        doc.setFont('Courier', 'normal');
        doc.setFontSize(10);

        const customerName = customerNameInput.value;
        const now = new Date();
        const total = cart.reduce((sum, item) => sum + item.price * item.quantity, 0);

        let y = 10;
        const line = (text, align = 'left', customY) => {
            if (customY) y = customY;
            const x = align === 'center' ? doc.internal.pageSize.getWidth() / 2 : 5;
            doc.text(text, x, y, { align });
            y += 5;
        };

        line('** IsaShop **', 'center');
        y += 5;
        line(`Fecha: ${now.toLocaleDateString()}`);
        line(`Hora: ${now.toLocaleTimeString()}`);
        line(`Cliente: ${customerName}`);
        line('-'.repeat(30));
        
        cart.forEach(item => {
            line(`${item.quantity}x ${item.title.substring(0, 15)}...`);
            line(`$${item.price.toFixed(2)} c/u`, 'right', y - 5);
        });

        line('-'.repeat(30));
        doc.setFont('Courier', 'bold');
        line('TOTAL:', 'left');
        line(`$${total.toFixed(2)}`, 'right', y - 5);
        y += 5;
        doc.setFont('Courier', 'normal');
        line('Gracias por su compra!', 'center');

        doc.save(`ticket-IsaShop-${Date.now()}.pdf`);
    };

    // --- Event Listeners ---

    // Show product details
    productGrid.addEventListener('click', (e) => {
        if (e.target.classList.contains('view-details-btn')) {
            const productId = parseInt(e.target.dataset.id, 10);
            showProductModal(productId);
        }
    });

    // Add to cart from modal
    document.getElementById('product-modal').addEventListener('click', (e) => {
        if (e.target.classList.contains('add-to-cart-modal-btn')) {
            const productId = parseInt(e.target.dataset.id, 10);
            const quantity = parseInt(document.getElementById('quantity-input').value, 10);
            addToCart(productId, quantity);
            productModal.hide();
        }
    });

    // Change quantity in cart
    cartItemsContainer.addEventListener('click', (e) => {
        if (e.target.classList.contains('quantity-change')) {
            const productId = parseInt(e.target.dataset.id, 10);
            const change = parseInt(e.target.dataset.change, 10);
            const item = cart.find(i => i.id === productId);
            if (item) {
                updateCartItemQuantity(productId, item.quantity + change);
            }
        }
    });

    // Open payment modal
    checkoutBtn.addEventListener('click', () => {
        if (cart.length > 0) {
            paymentModal.show();
        }
    });

    // Process payment
    processPaymentBtn.addEventListener('click', () => {
        if (paymentForm.checkValidity()) {
            generateTicket();
            alert('✅ ¡Pago exitoso! Tu ticket se está descargando.');
            
            // Reset state
            cart = [];
            saveCart();
            renderCart();
            paymentModal.hide();
            paymentForm.reset();
            new bootstrap.Offcanvas(document.getElementById('cartOffcanvas')).hide();
        } else {
            paymentForm.reportValidity();
        }
    });

    // --- Initial Load ---
    fetchAndRenderProducts();
    renderCart();
});

// =================== МОДЕЛЬ (Model) ===================
class ShopModel {
    constructor() {
        this.products = [];
        
        this.employees = [
            { id: 1, name: "Иванов И.И.", position: "Администратор", login: "admin", password: "admin123" },
            { id: 2, name: "Петрова М.С.", position: "Товаровед", login: "merch", password: "merch123" },
            { id: 3, name: "Сидоров А.В.", position: "Начальник ТО", login: "manager", password: "manager123" }
        ];
        
        this.cart = [];
        this.currentUser = null;
        
        this.USER_STATE = {
            name: null,
            role: null,
            isAdmin: false,
            isMerchandiser: false,
            isCustomer: false
        };
        
        this.adminCalls = [];
        
        this.filters = {
            category: "all",
            minPrice: null,
            maxPrice: null,
            inStock: false,
            searchText: ""
        };
        
        this.sortBy = "name";
        this.sortDirection = "asc";
        this.nextId = 1;
        
        this.stats = {
            totalProducts: 0,
            totalValue: 0,
            popularProducts: []
        };
        
        this.paymentData = {
            discountCard: null,
            discountAmount: 0,
            paymentMethod: null,
            receiptNumber: null
        };
        
        this.weightData = {
            panel1: 0,
            panel2: 0,
            expectedWeight: 0
        };
        
        this.purchaseHistory = [];
    }
    
    login(username, password) {
        const employee = this.employees.find(e => 
            e.login === username && e.password === password
        );
        
        if (employee) {
            this.currentUser = {
                id: employee.id,
                name: employee.name,
                position: employee.position,
                role: this.getRoleByPosition(employee.position)
            };
            
            this.updateUserState(employee.position);
            return this.currentUser;
        }
        return null;
    }
    
    logout() {
        this.currentUser = null;
        this.USER_STATE = {
            name: null,
            role: null,
            isAdmin: false,
            isMerchandiser: false,
            isCustomer: false
        };
    }
    
    updateUserState(position) {
        const role = this.getRoleByPosition(position);
        
        this.USER_STATE = {
            name: this.currentUser.name,
            role: role,
            isAdmin: role === 'admin',
            isMerchandiser: role === 'merchandiser',
            isCustomer: role === 'customer'
        };
    }
    
    setUserState(name, role) {
        this.USER_STATE = {
            name: name,
            role: role,
            isAdmin: role === 'admin',
            isMerchandiser: role === 'merchandiser',
            isCustomer: role === 'customer'
        };
        
        this.currentUser = {
            name: name,
            role: role
        };
    }
    
    getRoleByPosition(position) {
        switch(position.toLowerCase()) {
            case "администратор": return "admin";
            case "товаровед": return "merchandiser";
            case "начальник то": return "to_manager";
            default: return "customer";
        }
    }
    
    getFilteredAndSortedProducts() {
        let filtered = [...this.products];
        
        if (this.filters.category !== "all") {
            filtered = filtered.filter(p => p.category === this.filters.category);
        }
        
        if (this.filters.minPrice !== null) {
            filtered = filtered.filter(p => p.price >= this.filters.minPrice);
        }
        
        if (this.filters.maxPrice !== null) {
            filtered = filtered.filter(p => p.price <= this.filters.maxPrice);
        }
        
        if (this.filters.inStock) {
            filtered = filtered.filter(p => p.stock > 0);
        }
        
        if (this.filters.searchText) {
            const searchLower = this.filters.searchText.toLowerCase();
            filtered = filtered.filter(p => 
                p.name.toLowerCase().includes(searchLower) ||
                p.category.toLowerCase().includes(searchLower)
            );
        }
        
        filtered.sort((a, b) => {
            let aVal, bVal;
            
            switch(this.sortBy) {
                case "name":
                    aVal = a.name.toLowerCase();
                    bVal = b.name.toLowerCase();
                    break;
                case "price":
                    aVal = a.price;
                    bVal = b.price;
                    break;
                case "stock":
                    aVal = a.stock;
                    bVal = b.stock;
                    break;
                case "category":
                    aVal = a.category.toLowerCase();
                    bVal = b.category.toLowerCase();
                    break;
                default:
                    return 0;
            }
            
            if (this.sortDirection === "asc") {
                return aVal > bVal ? 1 : -1;
            } else {
                return aVal < bVal ? 1 : -1;
            }
        });
        
        return filtered;
    }
    
    getAllProducts() {
        return this.getFilteredAndSortedProducts();
    }
    
    getProductCategories() {
        const categories = new Set(this.products.map(p => p.category));
        return Array.from(categories);
    }
    
    addProduct(productData) {
        const newProduct = {
            id: this.nextId++,
            ...productData,
            stock: parseInt(productData.stock) || 0,
            price: parseFloat(productData.price) || 0,
            discount: parseInt(productData.discount) || 0,
            barcode: productData.barcode || `460${String(this.nextId).padStart(10, '0')}`
        };
        this.products.push(newProduct);
        this.updateStats();
        return newProduct;
    }
    
    deleteProduct(id) {
        const index = this.products.findIndex(p => p.id == id);
        if (index !== -1) {
            const deletedProduct = this.products.splice(index, 1)[0];
            this.updateStats();
            return deletedProduct;
        }
        return null;
    }
    
    editProduct(id, newData) {
        const product = this.products.find(p => p.id == id);
        if (product) {
            Object.assign(product, newData);
            this.updateStats();
            return product;
        }
        return null;
    }
    
    addToCart(productId) {
        const product = this.products.find(p => p.id == productId);
        if (product && product.stock > 0) {
            const cartItem = this.cart.find(item => item.product.id == productId);
            if (cartItem) {
                cartItem.quantity++;
            } else {
                this.cart.push({ 
                    product: { ...product }, 
                    quantity: 1,
                    addedAt: new Date().toLocaleTimeString()
                });
            }
            product.stock--;
            this.updateStats();
            return true;
        }
        return false;
    }
    
    removeFromCart(productId) {
        const index = this.cart.findIndex(item => item.product.id == productId);
        if (index !== -1) {
            const product = this.products.find(p => p.id == productId);
            if (product) {
                product.stock += this.cart[index].quantity;
            }
            this.cart.splice(index, 1);
            this.updateStats();
            return true;
        }
        return false;
    }
    
    updateCartQuantity(productId, newQuantity) {
        const item = this.cart.find(item => item.product.id == productId);
        if (item) {
            const product = this.products.find(p => p.id == productId);
            if (product) {
                const difference = newQuantity - item.quantity;
                if (product.stock >= difference) {
                    item.quantity = newQuantity;
                    product.stock -= difference;
                    this.updateStats();
                    return true;
                }
            }
        }
        return false;
    }
    
    clearCart() {
        this.cart.forEach(item => {
            const product = this.products.find(p => p.id == item.product.id);
            if (product) {
                product.stock += item.quantity;
            }
        });
        this.cart = [];
        this.updateStats();
    }
    
    getCartTotal() {
        return this.cart.reduce((total, item) => {
            const priceWithDiscount = item.product.price * (1 - item.product.discount / 100);
            return total + (priceWithDiscount * item.quantity);
        }, 0);
    }
    
    updateStats() {
        this.stats.totalProducts = this.products.length;
        this.stats.totalValue = this.products.reduce((sum, p) => sum + p.price, 0);
        
        this.stats.popularProducts = [...this.products]
            .sort((a, b) => b.stock - a.stock)
            .slice(0, 5);
    }
}

// =================== ВЬЮ (View) ===================
class ShopView {
    constructor() {
        this.templates = {};
        this.loadTemplates();
    }
    
    loadTemplates() {
        const templateElements = document.querySelectorAll('template');
        templateElements.forEach(template => {
            this.templates[template.id] = template;
        });
    }
    
    renderPage(pageName, data = {}) {
        const templateId = `template-page-${pageName}`;
        const template = this.templates[templateId];
        
        if (!template) {
            return this.renderErrorPage(`Страница "${pageName}" не найдена`);
        }
        
        const pageContent = template.content.cloneNode(true);
        this.bindData(pageContent, data);
        
        return pageContent;
    }
    
    renderProductList(products) {
        if (products.length === 0) {
            return '<div class="empty-list">Товары не найдены. Используйте ShopAPI.demo.fillProducts() из консоли.</div>';
        }
        
        return products.map(product => {
            const discountedPrice = product.price * (1 - product.discount / 100);
            
            return `
                <div class="product-card" data-id="${product.id}">
                    <div class="product-image">
                        <i class="fas fa-box"></i>
                    </div>
                    <div class="product-info">
                        <h4>${product.name}</h4>
                        <div class="product-meta">
                            <span class="product-code">Код: ${product.barcode || product.id}</span>
                            <span class="product-category">${product.category}</span>
                        </div>
                        <div class="product-price">
                            ${product.discount > 0 ? `
                                <span class="old-price">${product.price.toFixed(2)} руб.</span>
                                <span class="current-price">${discountedPrice.toFixed(2)} руб.</span>
                                <span class="discount-badge">-${product.discount}%</span>
                            ` : `
                                <span class="current-price">${product.price.toFixed(2)} руб.</span>
                            `}
                        </div>
                        <div class="product-stock ${product.stock <= 10 ? 'low-stock' : ''}">
                            Остаток: ${product.stock} шт.
                        </div>
                    </div>
                    <button class="btn btn-primary" disabled>
                        <i class="fas fa-cart-plus"></i> В корзину (исп. addToCart(${product.id}))
                    </button>
                </div>
            `;
        }).join('');
    }
    
    renderProductTable(products) {
        if (products.length === 0) {
            return '<tr><td colspan="7" class="empty-list">Нет товаров</td></tr>';
        }
        
        return products.map(product => {
            const discountedPrice = product.price * (1 - product.discount / 100);
            
            return `
                <tr class="product-row" data-id="${product.id}">
                    <td>${product.barcode || product.id}</td>
                    <td>${product.name}</td>
                    <td>${product.category}</td>
                    <td>
                        ${product.discount > 0 ? `
                            <span class="old-price">${product.price.toFixed(2)}</span>
                            <span class="current-price">${discountedPrice.toFixed(2)}</span>
                        ` : product.price.toFixed(2)}
                    </td>
                    <td class="${product.stock <= 10 ? 'low-stock' : ''}">${product.stock}</td>
                    <td>${product.discount > 0 ? `${product.discount}%` : '-'}</td>
                    <td>
                        <button class="btn btn-sm btn-primary" disabled>
                            <i class="fas fa-edit"></i>
                        </button>
                        <button class="btn btn-sm btn-danger" disabled>
                            <i class="fas fa-trash"></i>
                        </button>
                    </td>
                </tr>
            `;
        }).join('');
    }
    
    renderCartItems(cartItems) {
        if (cartItems.length === 0) {
            return '<div class="empty-cart">Корзина пуста</div>';
        }
        
        return cartItems.map(item => {
            const discountedPrice = item.product.price * (1 - item.product.discount / 100);
            const total = discountedPrice * item.quantity;
            
            return `
                <div class="cart-item" data-id="${item.product.id}">
                    <div class="item-info">
                        <span class="item-name">${item.product.name}</span>
                        <span class="item-code">(${item.product.barcode || item.product.id})</span>
                    </div>
                    <div class="item-details">
                        <span class="item-quantity">
                            Количество: ${item.quantity} шт.
                        </span>
                        <span class="item-price">${discountedPrice.toFixed(2)} руб./шт.</span>
                        <span class="item-total">${total.toFixed(2)} руб.</span>
                    </div>
                </div>
            `;
        }).join('');
    }
    
    renderFilters(categories, currentFilters) {
        return `
            <div class="filters-panel">
                <h4>Фильтры (используйте ShopAPI.updateFilter() из консоли)</h4>
                
                <div class="filter-group">
                    <label>Категория:</label>
                    <select class="form-control" disabled>
                        <option value="all" ${currentFilters.category === 'all' ? 'selected' : ''}>Все категории</option>
                        ${categories.map(cat => `
                            <option value="${cat}" ${currentFilters.category === cat ? 'selected' : ''}>${cat}</option>
                        `).join('')}
                    </select>
                    <small class="text-muted">Исп. ShopAPI.updateFilter('category', '${categories[0] || 'all'}')</small>
                </div>
                
                <div class="filter-group">
                    <label>Поиск:</label>
                    <input type="text" class="form-control" placeholder="Поиск отключен" disabled>
                    <small class="text-muted">Исп. ShopAPI.updateFilter('searchText', 'текст')</small>
                </div>
            </div>
        `;
    }
    
    renderSortControls(currentSort) {
        return `
            <div class="sort-panel">
                <h4>Сортировка (используйте ShopAPI.updateSort() из консоли)</h4>
                
                <div class="sort-group">
                    <label>Сортировать по:</label>
                    <select class="form-control" disabled>
                        <option value="name" ${currentSort.by === 'name' ? 'selected' : ''}>Названию</option>
                        <option value="price" ${currentSort.by === 'price' ? 'selected' : ''}>Цене</option>
                        <option value="stock" ${currentSort.by === 'stock' ? 'selected' : ''}>Остатку</option>
                    </select>
                    <small class="text-muted">Исп. ShopAPI.updateSort('price', 'asc')</small>
                </div>
            </div>
        `;
    }
    
    renderVirtualKeyboard() {
        return `
            <div class="virtual-keyboard">
                <div class="keyboard-row">
                    <button class="keyboard-key" disabled>1</button>
                    <button class="keyboard-key" disabled>2</button>
                    <button class="keyboard-key" disabled>3</button>
                    <button class="keyboard-key" disabled>4</button>
                    <button class="keyboard-key" disabled>5</button>
                </div>
                <div class="keyboard-row">
                    <button class="keyboard-key" disabled>6</button>
                    <button class="keyboard-key" disabled>7</button>
                    <button class="keyboard-key" disabled>8</button>
                    <button class="keyboard-key" disabled>9</button>
                    <button class="keyboard-key" disabled>0</button>
                </div>
                <p class="text-muted mt-2">Виртуальная клавиатура (статичный вид)</p>
            </div>
        `;
    }
    
    renderErrorPage(message) {
        const div = document.createElement('div');
        div.className = 'page';
        div.innerHTML = `
            <section class="screen-header">
                <h2>Ошибка системы</h2>
                <p>Произошла ошибка при работе с системой</p>
            </section>
            <div class="error-content">
                <div class="error-icon">
                    <i class="fas fa-exclamation-triangle"></i>
                </div>
                <div class="error-message">
                    ${message}
                </div>
            </div>
        `;
        return div;
    }
    
    renderWireframeDiagram() {
        return `
            <div class="wireframe-content">
                <div class="wireframe-node main" style="top: 100px; left: 50%;">
                    <h4>Главная</h4>
                    <p>ShopAPI.navigateTo('index')</p>
                </div>
                <div class="wireframe-node customer" style="top: 250px; left: 30%;">
                    <h4>Покупатель</h4>
                    <p>ShopAPI.navigateTo('customer')</p>
                </div>
                <div class="wireframe-node merchandiser" style="top: 250px; left: 50%;">
                    <h4>Товаровед</h4>
                    <p>ShopAPI.navigateTo('merchandiser')</p>
                </div>
                <div class="wireframe-node reports" style="top: 250px; left: 70%;">
                    <h4>Отчеты</h4>
                    <p>ShopAPI.navigateTo('reports')</p>
                </div>
                <div class="wireframe-connections">
                    <div class="connection" style="top: 150px; left: 50%; width: 100px; transform: rotate(-30deg);"></div>
                    <div class="connection" style="top: 150px; left: 50%; width: 100px; transform: rotate(0deg);"></div>
                    <div class="connection" style="top: 150px; left: 50%; width: 100px; transform: rotate(30deg);"></div>
                </div>
            </div>
        `;
    }
    
    bindData(element, data) {
        const elements = element.querySelectorAll ? element.querySelectorAll('[data-bind]') : [];
        
        elements.forEach(el => {
            const key = el.getAttribute('data-bind');
            if (data[key] !== undefined) {
                if (el.tagName === 'INPUT' || el.tagName === 'SELECT' || el.tagName === 'TEXTAREA') {
                    el.value = data[key];
                } else {
                    el.textContent = data[key];
                }
            }
        });
    }
}

// =================== КОНТРОЛЛЕР (Controller) ===================
class ShopController {
    constructor(model, view) {
        this.model = model;
        this.view = view;
        this.currentPage = 'index';
    }
    
    init() {
        this.renderLayout();
        this.navigateTo('index');
        this.showConsoleInstructions();
    }
    
    renderLayout() {
        this.renderHeader();
        this.renderFooter();
    }
    
    renderHeader() {
        const header = document.getElementById('app-header');
        if (!header) return;
        
        const template = this.view.templates['template-header'];
        if (!template) return;
        
        header.innerHTML = '';
        header.appendChild(template.content.cloneNode(true));
        
        const userName = header.querySelector('[data-bind="user-name"]');
        const userRole = header.querySelector('[data-bind="user-role"]');
        
        if (this.model.currentUser) {
            userName.textContent = this.model.currentUser.name;
            userRole.textContent = ` - ${this.model.currentUser.position}`;
        } else {
            userName.textContent = 'Гость';
            userRole.textContent = ' - Используйте ShopAPI.setUser()';
        }
        
        this.updateNavigation();
    }
    
    updateNavigation() {
        const navList = document.querySelector('[data-bind="nav-links"]');
        if (!navList) return;
        
        const pages = [
            { id: 'index', name: 'Главная' },
            { id: 'customer', name: 'Покупатель' },
            { id: 'merchandiser', name: 'Товаровед' },
            { id: 'reports', name: 'Отчеты' },
            { id: 'wireframe', name: 'Схема связей' }
        ];
        
        navList.innerHTML = pages.map(page => `
            <li>
                <a href="#" class="nav-link ${this.currentPage === page.id ? 'active' : ''}" 
                   onclick="ShopAPI.navigateTo('${page.id}'); return false;">${page.name}</a>
            </li>
        `).join('');
    }
    
    renderFooter() {
        const footer = document.getElementById('app-footer');
        if (!footer) return;
        
        const template = this.view.templates['template-footer'];
        if (!template) return;
        
        footer.innerHTML = '';
        footer.appendChild(template.content.cloneNode(true));
    }
    
    navigateTo(page) {
        this.currentPage = page;
        
        const container = document.getElementById('page-container');
        if (!container) return;
        
        container.innerHTML = '';
        
        let pageContent;
        switch(page) {
            case 'index':
                pageContent = this.renderIndexPage();
                break;
            case 'customer':
                pageContent = this.renderCustomerPage();
                break;
            case 'merchandiser':
                pageContent = this.renderMerchandiserPage();
                break;
            case 'reports':
                pageContent = this.renderReportsPage();
                break;
            case 'wireframe':
                pageContent = this.renderWireframePage();
                break;
            default:
                pageContent = this.view.renderErrorPage('Страница не найдена');
        }
        
        container.appendChild(pageContent);
        this.renderHeader();
    }
    
    renderIndexPage() {
        const page = this.view.renderPage('index');
        
        const userCards = [
            {
                title: '👤 Покупатель',
                description: 'Используйте функции из консоли для имитации покупок',
                page: 'customer'
            },
            {
                title: '📦 Товаровед',
                description: 'Управление товарами через консоль',
                page: 'merchandiser'
            },
            {
                title: '📊 Отчеты',
                description: 'Аналитика и статистика продаж',
                page: 'reports'
            },
            {
                title: '📋 Схема связей',
                description: 'Структура приложения и навигация',
                page: 'wireframe'
            }
        ];
        
        const cardsContainer = page.querySelector('[data-bind="user-cards"]');
        if (cardsContainer) {
            cardsContainer.innerHTML = userCards.map(card => `
                <div class="user-type-card">
                    <div class="card-icon">${card.title.split(' ')[0]}</div>
                    <h3>${card.title}</h3>
                    <p>${card.description}</p>
                    <button class="btn btn-primary" onclick="ShopAPI.navigateTo('${card.page}'); return false;">
                        Перейти на страницу
                    </button>
                </div>
            `).join('');
        }
        
        return page;
    }
    
    renderCustomerPage() {
        const page = this.view.renderPage('customer');
        
        this.updateProductsList(page);
        this.updateCartDisplay(page);
        this.updateWeightDisplay(page);
        
        const scannerPanel = page.querySelector('.scanner-section');
        if (scannerPanel) {
            const keyboardSection = document.createElement('div');
            keyboardSection.className = 'virtual-keyboard-section mt-3';
            keyboardSection.innerHTML = this.view.renderVirtualKeyboard();
            scannerPanel.appendChild(keyboardSection);
        }
        
        return page;
    }
    
    renderMerchandiserPage() {
        const page = this.view.renderPage('merchandiser');
        
        const tbody = page.querySelector('[data-bind="products-table-body"]');
        if (tbody) {
            tbody.innerHTML = this.view.renderProductTable(this.model.getAllProducts());
        }
        
        const filtersContainer = page.querySelector('.filters-section');
        if (filtersContainer) {
            const categories = this.model.getProductCategories();
            filtersContainer.innerHTML += this.view.renderFilters(categories, this.model.filters);
            filtersContainer.innerHTML += this.view.renderSortControls({
                by: this.model.sortBy,
                direction: this.model.sortDirection
            });
        }
        
        return page;
    }
    
    renderReportsPage() {
        const page = this.view.renderPage('reports');
        
        const statsContainer = page.querySelector('[data-bind="reports-stats"]');
        if (statsContainer) {
            statsContainer.innerHTML = `
                <div class="report-stat">
                    <h4>Всего товаров</h4>
                    <div class="stat-value">${this.model.stats.totalProducts}</div>
                </div>
                <div class="report-stat">
                    <h4>Общая стоимость</h4>
                    <div class="stat-value">${this.model.stats.totalValue.toFixed(2)} руб.</div>
                </div>
                <div class="report-stat">
                    <h4>Товаров в корзине</h4>
                    <div class="stat-value">${this.model.cart.length}</div>
                </div>
            `;
        }
        
        return page;
    }
    
    renderWireframePage() {
        const page = this.view.renderPage('wireframe');
        
        const diagramContainer = page.querySelector('[data-bind="diagram-container"]');
        if (diagramContainer) {
            diagramContainer.innerHTML = this.view.renderWireframeDiagram();
        }
        
        return page;
    }
    
    updateProductsList(container = document) {
        const productsList = container.querySelector('[data-bind="products-list"]');
        if (!productsList) return;
        
        productsList.innerHTML = this.view.renderProductList(this.model.getAllProducts());
    }
    
    updateCartDisplay(container = document) {
        const cartPreview = container.querySelector('[data-bind="cart-preview"]');
        const cartTotal = container.querySelector('[data-bind="cart-total"]');
        
        if (cartPreview) {
            cartPreview.innerHTML = this.view.renderCartItems(this.model.cart);
        }
        
        if (cartTotal) {
            const total = this.model.getCartTotal();
            cartTotal.textContent = `Итого: ${total.toFixed(2)} руб.`;
        }
    }
    
    updateWeightDisplay(container = document) {
        const currentWeight = container.querySelector('[data-bind="current-weight"]');
        const expectedWeight = container.querySelector('[data-bind="expected-weight"]');
        const actualWeight = container.querySelector('[data-bind="actual-weight"]');
        const weightStatus = container.querySelector('[data-bind="weight-status"]');
        
        if (currentWeight) currentWeight.textContent = this.model.weightData.panel1.toFixed(2);
        if (expectedWeight) expectedWeight.textContent = this.model.weightData.expectedWeight.toFixed(2);
        if (actualWeight) actualWeight.textContent = this.model.weightData.panel2.toFixed(2);
        
        if (weightStatus) {
            const diff = Math.abs(this.model.weightData.panel2 - this.model.weightData.expectedWeight);
            if (diff < 0.05) {
                weightStatus.textContent = '✓ Вес соответствует';
                weightStatus.className = 'weight-status status-success';
            } else if (this.model.weightData.panel2 > 0) {
                weightStatus.textContent = '⚠ Вес не соответствует';
                weightStatus.className = 'weight-status status-warning';
            } else {
                weightStatus.textContent = 'Ожидание проверки';
                weightStatus.className = 'weight-status';
            }
        }
    }
    
    showConsoleInstructions() {
        console.log(`
╔══════════════════════════════════════════════════════════════╗
║     ЛАБОРАТОРНАЯ РАБОТА №6.b - Магазин самообслуживания     ║
╚══════════════════════════════════════════════════════════════╝

=== ИНСТРУКЦИЯ ДЛЯ ИМИТАЦИИ ДЕЙСТВИЙ ИЗ КОНСОЛИ ===

1. УПРАВЛЕНИЕ ПОЛЬЗОВАТЕЛЯМИ:
   ShopAPI.setUser('Иван Иванов', 'admin')      - установить пользователя
   ShopAPI.setUser('Мария Петрова', 'merch')    - установить товароведа
   ShopAPI.setUser()                            - сбросить пользователя

2. CRUD ОПЕРАЦИИ С ТОВАРАМИ:
   ShopAPI.addProduct({name: 'Молоко', price: 85, stock: 100, category: 'Молочные'})
   ShopAPI.deleteProduct(1)                      - удалить товар по ID
   ShopAPI.editProduct(1, {price: 90, stock: 50}) - изменить товар

3. РАБОТА С КОРЗИНОЙ:
   ShopAPI.addToCart(1)                         - добавить товар в корзину
   ShopAPI.removeFromCart(1)                    - удалить из корзины
   ShopAPI.clearCart()                          - очистить корзину

4. ФИЛЬТРАЦИЯ И СОРТИРОВКА:
   ShopAPI.updateFilter('category', 'Напитки')  - фильтр по категории
   ShopAPI.updateFilter('minPrice', 50)         - минимальная цена
   ShopAPI.updateSort('price', 'desc')          - сортировка по цене

5. ОПЛАТА И ОТЧЕТЫ:
   ShopAPI.processPayment()                     - имитация оплаты
   ShopAPI.generateReport('month')              - отчет за месяц

6. ДЕМО-ФУНКЦИИ:
   ShopAPI.demo.fillProducts()                  - заполнить демо-данные
   ShopAPI.demo.testAll()                       - тест всех функций

===================================================
        `);
    }
}

// =================== ГЛОБАЛЬНЫЙ API ===================
window.ShopAPI = {
    setUser: (name = null, role = 'customer') => {
        if (!name) {
            model.currentUser = null;
            model.USER_STATE = {
                name: null,
                role: null,
                isAdmin: false,
                isMerchandiser: false,
                isCustomer: false
            };
            console.log('Пользователь сброшен');
        } else {
            model.setUserState(name, role);
            console.log(`Установлен пользователь: ${name} (${role})`);
        }
        controller.renderHeader();
    },
    
    addProduct: (productData) => {
        const result = model.addProduct(productData);
        console.log('✅ Товар добавлен:', result);
        controller.updateProductsList();
        return result;
    },
    
    deleteProduct: (id) => {
        const result = model.deleteProduct(id);
        if (result) {
            console.log('❌ Товар удален:', result);
            controller.updateProductsList();
        } else {
            console.log('Товар не найден');
        }
        return result;
    },
    
    editProduct: (id, newData) => {
        const result = model.editProduct(id, newData);
        if (result) {
            console.log('✏️ Товар изменен:', result);
            controller.updateProductsList();
        } else {
            console.log('Товар не найден');
        }
        return result;
    },
    
    getProducts: () => {
        const products = model.getAllProducts();
        console.log('📦 Товары:', products);
        return products;
    },
    
    addToCart: (productId) => {
        const result = model.addToCart(productId);
        if (result) {
            console.log('🛒 Товар добавлен в корзину');
            controller.updateCartDisplay();
            controller.updateWeightDisplay();
        } else {
            console.log('Товар не найден или нет в наличии');
        }
        return result;
    },
    
    removeFromCart: (productId) => {
        const result = model.removeFromCart(productId);
        if (result) {
            console.log('🗑️ Товар удален из корзины');
            controller.updateCartDisplay();
            controller.updateWeightDisplay();
        } else {
            console.log('Товар не найден в корзине');
        }
        return result;
    },
    
    clearCart: () => {
        model.clearCart();
        console.log('🧹 Корзина очищена');
        controller.updateCartDisplay();
        controller.updateWeightDisplay();
    },
    
    getCart: () => {
        const cart = model.cart;
        console.log('🛒 Корзина:', cart);
        return cart;
    },
    
    updateFilter: (filterName, value) => {
        model.filters[filterName] = value;
        console.log(`🔍 Фильтр "${filterName}" установлен: ${value}`);
        controller.updateProductsList();
    },
    
    updateSort: (sortBy, direction = 'asc') => {
        model.sortBy = sortBy;
        model.sortDirection = direction;
        console.log(`📊 Сортировка: ${sortBy} (${direction})`);
        controller.updateProductsList();
    },
    
    resetFilters: () => {
        model.filters = {
            category: "all",
            minPrice: null,
            maxPrice: null,
            inStock: false,
            searchText: ""
        };
        model.sortBy = "name";
        model.sortDirection = "asc";
        console.log('🔄 Фильтры сброшены');
        controller.updateProductsList();
    },
    
    processPayment: () => {
        if (model.cart.length === 0) {
            console.log('⚠️ Корзина пуста');
            return;
        }
        
        const total = model.getCartTotal();
        const receiptNumber = 'CHK-' + Date.now();
        
        console.log(`💰 Оплата прошла успешно!`);
        console.log(`   Чек №: ${receiptNumber}`);
        console.log(`   Сумма: ${total.toFixed(2)} руб.`);
        console.log(`   Товаров: ${model.cart.length}`);
        
        model.clearCart();
        controller.updateCartDisplay();
        controller.updateWeightDisplay();
        
        return {
            success: true,
            receiptNumber: receiptNumber,
            amount: total
        };
    },
    
    generateReport: (period = 'month') => {
        const report = {
            period: period,
            totalProducts: model.products.length,
            totalInCart: model.cart.length,
            popularProducts: model.stats.popularProducts.slice(0, 3)
        };
        
        console.log(`📊 Отчет за ${period}:`, report);
        return report;
    },
    
    navigateTo: (page) => controller.navigateTo(page),
    
    showState: () => {
        console.log('📋 Текущее состояние:');
        console.log('- Пользователь:', model.USER_STATE);
        console.log('- Товаров:', model.products.length);
        console.log('- В корзине:', model.cart.length);
        console.log('- Фильтры:', model.filters);
        console.log('- Сортировка:', model.sortBy, model.sortDirection);
    },
    
    demo: {
        fillProducts: () => {
            const demoProducts = [
                { name: "Молоко", price: 85.50, stock: 100, category: "Молочные", discount: 0 },
                { name: "Хлеб", price: 56.80, stock: 50, category: "Хлебные", discount: 5 },
                { name: "Вода", price: 45.20, stock: 80, category: "Напитки", discount: 0 },
                { name: "Шоколад", price: 120.75, stock: 40, category: "Сладости", discount: 10 },
                { name: "Сыр", price: 450.30, stock: 20, category: "Молочные", discount: 0 }
            ];
            
            demoProducts.forEach(p => model.addProduct(p));
            controller.updateProductsList();
            console.log('✅ Демо-товары добавлены');
        },
        
        fillCart: () => {
            if (model.products.length >= 3) {
                model.addToCart(model.products[0].id);
                model.addToCart(model.products[1].id);
                model.addToCart(model.products[2].id);
                controller.updateCartDisplay();
                controller.updateWeightDisplay();
                console.log('✅ Корзина заполнена');
            } else {
                console.log('⚠️ Добавьте товары сначала');
            }
        },
        
        testCRUD: () => {
            console.log('🧪 Тестирование CRUD операций...');
            
            const newProduct = ShopAPI.addProduct({
                name: "Тестовый товар",
                price: 100,
                stock: 50,
                category: "Тест"
            });
            
            setTimeout(() => {
                ShopAPI.editProduct(newProduct.id, { price: 120, stock: 30 });
            }, 500);
            
            setTimeout(() => {
                ShopAPI.deleteProduct(newProduct.id);
            }, 1000);
        },
        
        testAll: () => {
            console.log('🚀 Запуск полного теста...');
            
            ShopAPI.setUser('Тестовый Пользователь', 'admin');
            ShopAPI.demo.fillProducts();
            
            setTimeout(() => ShopAPI.demo.fillCart(), 300);
            setTimeout(() => {
                ShopAPI.updateFilter('category', 'Молочные');
            }, 600);
            setTimeout(() => {
                ShopAPI.processPayment();
            }, 900);
            
            console.log('✅ Тест завершен через 1 секунду');
        }
    }
};

// =================== ИНИЦИАЛИЗАЦИЯ ===================
const model = new ShopModel();
const view = new ShopView();
const controller = new ShopController(model, view);

document.addEventListener('DOMContentLoaded', () => {
    controller.init();
    
    window.model = model;
    window.view = view;
    window.controller = controller;
    
    console.log(`
🎉 Система магазина загружена!

Для начала работы используйте команды из консоли:

1. ShopAPI.demo.fillProducts() - добавить демо-товары
2. ShopAPI.addToCart(1) - добавить товар в корзину
3. ShopAPI.processPayment() - имитация оплаты

Или запустите полный тест:
   ShopAPI.demo.testAll()

Все элементы на странице НЕ кликабельны - 
только имитация действий через консоль!
    `);
});

window.addProduct = (name, price, stock, category = "Разное") => {
    return ShopAPI.addProduct({name, price, stock, category});
};

window.deleteProduct = (id) => {
    return ShopAPI.deleteProduct(id);
};

window.editProduct = (id, newData) => {
    return ShopAPI.editProduct(id, newData);
};

window.setUser = (name, role) => {
    return ShopAPI.setUser(name, role);
};
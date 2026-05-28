/**
 * app.js - Orquestrador principal do Nexus ERP
 * Controla navegação SPA, Renderização de Dados, Formulários de Cadastro, PDV de Venda,
 * Baixa de Contas a Receber e Integração Dinâmica de Relatórios com Chart.js.
 */

// Armazena referências dos gráficos para que possam ser reinicializados sem conflito
let salesChartInstance = null;
let receivablesChartInstance = null;
let rankingChartInstance = null;

// Carrinho de Compras ativo no PDV
let shoppingCart = [];

// Modo de autenticação ativo (login ou cadastro)
let isLoginMode = true;

// Inicializa a aplicação no carregamento
window.addEventListener('DOMContentLoaded', () => {
    // Configura data atual na interface
    const hoje = new Date();
    document.getElementById('header-date').innerText = hoje.toLocaleDateString('pt-BR');
    
    // Verifica se já existe login persistido na sessão (Mock session)
    const savedUser = sessionStorage.getItem('nexus_session_user');
    if (savedUser) {
        AppState.currentUser = JSON.parse(savedUser);
        enterApp();
    } else {
        // Exibe tela de login por padrão
        document.getElementById('auth-section').style.display = 'flex';
        document.getElementById('app-section').style.display = 'none';
    }
});

/* ==================== SISTEMA DE NOTIFICAÇÕES (TOAST) ==================== */
function showToast(message, type = 'info', duration = 3500) {
    const container = document.getElementById('toast-container');
    const toast = document.createElement('div');
    toast.className = `toast ${type}`;
    
    let icon = 'fa-circle-info';
    if (type === 'success') icon = 'fa-circle-check';
    if (type === 'error') icon = 'fa-circle-exclamation';
    if (type === 'warning') icon = 'fa-triangle-exclamation';
    
    toast.innerHTML = `
        <i class="fa-solid ${icon}"></i>
        <div style="font-size: 13px; font-weight: 500;">${message}</div>
    `;
    
    container.appendChild(toast);
    
    // Remove após a animação e delay
    setTimeout(() => {
        toast.style.animation = 'slideIn 0.3s ease-in reverse forwards';
        setTimeout(() => {
            if (toast.parentNode) {
                container.removeChild(toast);
            }
        }, 300);
    }, duration);
}

/* ==================== MÓDULO DE AUTENTICAÇÃO ==================== */
function toggleAuthMode() {
    isLoginMode = !isLoginMode;
    const form = document.getElementById('auth-form');
    const cardTitle = document.getElementById('auth-card-title');
    const cardSubtitle = document.getElementById('auth-card-subtitle');
    const registerFields = document.getElementById('register-fields');
    const btnSubmit = document.getElementById('btn-auth-submit');
    const toggleText = document.getElementById('auth-toggle-text');
    const toggleLink = document.getElementById('auth-toggle-link');
    
    form.reset();
    
    if (isLoginMode) {
        cardTitle.innerText = "Acesse o Nexus ERP";
        cardSubtitle.innerText = "Entre com suas credenciais para gerenciar sua empresa";
        registerFields.style.display = 'none';
        document.getElementById('auth-fullname').required = false;
        btnSubmit.innerHTML = `<span>Entrar no Sistema</span> <i class="fa-solid fa-right-to-bracket"></i>`;
        toggleText.innerText = "Novo por aqui? ";
        toggleLink.innerText = "Criar uma conta";
    } else {
        cardTitle.innerText = "Crie sua Conta";
        cardSubtitle.innerText = "Cadastre-se rapidamente no sistema comercial acadêmico";
        registerFields.style.display = 'block';
        document.getElementById('auth-fullname').required = true;
        btnSubmit.innerHTML = `<span>Finalizar Cadastro</span> <i class="fa-solid fa-user-plus"></i>`;
        toggleText.innerText = "Já possui conta? ";
        toggleLink.innerText = "Acessar Login";
    }
}

function handleAuthSubmit(event) {
    event.preventDefault();
    const userVal = document.getElementById('auth-username').value.trim().toLowerCase();
    const passVal = document.getElementById('auth-password').value;
    
    if (isLoginMode) {
        // LOGIN
        const user = AppState.users.find(u => u.username === userVal && u.password === passVal);
        if (user) {
            AppState.currentUser = user;
            sessionStorage.setItem('nexus_session_user', JSON.stringify(user));
            showToast(`Bem-vindo de volta, ${user.fullname}!`, 'success');
            enterApp();
        } else {
            showToast("Usuário ou senha incorretos!", "error");
        }
    } else {
        // REGISTRO
        const fullnameVal = document.getElementById('auth-fullname').value.trim();
        
        // Verifica se usuário já existe
        if (AppState.users.some(u => u.username === userVal)) {
            showToast("Nome de usuário já está em uso!", "warning");
            return;
        }
        
        const newId = AppState.users.length > 0 ? Math.max(...AppState.users.map(u => u.id)) + 1 : 1;
        const newUser = {
            id: newId,
            fullname: fullnameVal,
            username: userVal,
            password: passVal,
            dateCreated: new Date().toISOString().split('T')[0]
        };
        
        AppState.users.push(newUser);
        saveDatabase();
        
        showToast("Conta criada com sucesso! Faça login.", "success");
        toggleAuthMode();
    }
}

function enterApp() {
    // Configura dados do usuário logado na barra lateral
    document.getElementById('app-user-name').innerText = AppState.currentUser.fullname;
    // Pega as iniciais do nome
    const initials = AppState.currentUser.fullname
        .split(' ')
        .map(n => n[0])
        .slice(0, 2)
        .join('')
        .toUpperCase();
    document.getElementById('app-user-avatar').innerText = initials;
    
    // Transiciona as telas
    document.getElementById('auth-section').style.display = 'none';
    document.getElementById('app-section').style.display = 'flex';
    
    // Inicializa carregando dados
    switchView('dashboard');
}

function handleLogout() {
    AppState.currentUser = null;
    sessionStorage.removeItem('nexus_session_user');
    
    document.getElementById('app-section').style.display = 'none';
    document.getElementById('auth-section').style.display = 'flex';
    isLoginMode = true;
    toggleAuthMode();
    showToast("Você encerrou sua sessão no sistema.", "info");
}

/* ==================== SPA NAVEGAÇÃO / ROTAS ==================== */
function switchView(viewId) {
    // Esconde todos os painéis e remove classe 'active'
    document.querySelectorAll('.app-view').forEach(view => view.classList.remove('active'));
    document.querySelectorAll('.nav-link').forEach(link => link.classList.remove('active'));
    
    // Exibe o painel selecionado
    const selectedView = document.getElementById(`view-${viewId}`);
    if (selectedView) {
        selectedView.classList.add('active');
    }
    
    // Marca link ativo na barra lateral
    const activeLink = document.getElementById(`nav-${viewId}`);
    if (activeLink) {
        activeLink.classList.add('active');
    }
    
    // Ajusta título e subtítulo dinamicamente
    const titleObj = document.getElementById('view-title');
    const subtitleObj = document.getElementById('view-subtitle');
    
    switch (viewId) {
        case 'dashboard':
            titleObj.innerText = "Dashboard Comercial";
            subtitleObj.innerText = "Resumo analítico das operações comerciais.";
            renderDashboard();
            break;
        case 'cadastros':
            titleObj.innerText = "Central de Cadastros";
            subtitleObj.innerText = "Gerencie os registros fundamentais de sua corporação.";
            switchCadastroTab('clientes');
            break;
        case 'venda':
            titleObj.innerText = "Registrar Vendas (PDV)";
            subtitleObj.innerText = "Ponto de Venda ágil. Monte o carrinho e feche negócios instantaneamente.";
            initPOS();
            break;
        case 'receber':
            titleObj.innerText = "Contas a Receber";
            subtitleObj.innerText = "Controle o fluxo de entradas geradas pelas vendas a prazo.";
            renderReceivables();
            break;
        case 'relatorios':
            titleObj.innerText = "Relatórios & Business Intelligence";
            subtitleObj.innerText = "Gráficos corporativos interativos e projeções comerciais.";
            renderReports();
            break;
        case 'arquitetura':
            titleObj.innerText = "Arquitetura e Engenharia do Projeto";
            subtitleObj.innerText = "Visão técnica dos arquivos e fluxo de informação para envio acadêmico.";
            break;
    }
}

/* ==================== VIEW: DASHBOARD ==================== */
function renderDashboard() {
    // 1. Calcula indicadores principais
    const totalSalesSum = AppState.sales.reduce((acc, sale) => acc + sale.total, 0);
    const outstandingReceivables = AppState.receivables
        .filter(r => r.status === 'Pendente')
        .reduce((acc, r) => acc + r.value, 0);
    
    const cashSales = AppState.sales
        .filter(s => s.paymentType === 'A Vista')
        .reduce((acc, s) => acc + s.total, 0);
    const receivedAccounts = AppState.receivables
        .filter(r => r.status === 'Pago')
        .reduce((acc, r) => acc + r.value, 0);
    const totalCashBalance = cashSales + receivedAccounts;
    
    document.getElementById('dash-total-vendas').innerText = formatCurrency(totalSalesSum);
    document.getElementById('dash-total-receber').innerText = formatCurrency(outstandingReceivables);
    document.getElementById('dash-total-clientes').innerText = AppState.customers.length;
    document.getElementById('dash-total-produtos').innerText = AppState.products.length;
    
    // Destaques adicionais
    document.getElementById('dash-cash-balance').innerText = formatCurrency(totalCashBalance);
    
    // Melhor cliente (quem gastou mais)
    const clientSpent = {};
    AppState.sales.forEach(sale => {
        clientSpent[sale.customerName] = (clientSpent[sale.customerName] || 0) + sale.total;
    });
    let bestCustomer = "-";
    let maxSpent = 0;
    for (const client in clientSpent) {
        if (clientSpent[client] > maxSpent) {
            maxSpent = clientSpent[client];
            bestCustomer = client;
        }
    }
    document.getElementById('dash-best-customer').innerText = bestCustomer !== "-" ? `${bestCustomer} (${formatCurrency(maxSpent)})` : "-";
    
    // Produto mais vendido (quem somou mais quantidade)
    const productSoldQty = {};
    AppState.sales.forEach(sale => {
        sale.items.forEach(item => {
            productSoldQty[item.desc] = (productSoldQty[item.desc] || 0) + item.qty;
        });
    });
    let topProduct = "-";
    let maxQty = 0;
    for (const prod in productSoldQty) {
        if (productSoldQty[prod] > maxQty) {
            maxQty = productSoldQty[prod];
            topProduct = prod;
        }
    }
    document.getElementById('dash-top-product').innerText = topProduct !== "-" ? `${topProduct} (${maxQty} un)` : "-";

    // 2. Renderiza Vendas Recentes
    const tbody = document.getElementById('dash-recent-sales-tbody');
    tbody.innerHTML = '';
    
    // Ordena vendas por data de forma decrescente, exibe as últimas 5
    const recentSales = [...AppState.sales].reverse().slice(0, 5);
    
    if (recentSales.length === 0) {
        tbody.innerHTML = `<tr><td colspan="6" style="text-align: center; color: var(--text-muted);">Nenhuma venda realizada até o momento.</td></tr>`;
        return;
    }
    
    recentSales.forEach(sale => {
        const tr = document.createElement('tr');
        tr.innerHTML = `
            <td><strong>#${sale.id}</strong></td>
            <td>${sale.customerName}</td>
            <td>${formatDate(sale.date)}</td>
            <td><span class="badge ${sale.paymentType === 'A Vista' ? 'badge-success' : 'badge-pending'}">${sale.paymentType}</span></td>
            <td style="font-weight: 600; color: var(--text-primary);">${formatCurrency(sale.total)}</td>
            <td>
                <button class="btn btn-outline btn-sm btn-icon-only" onclick="showSaleDetails(${sale.id})" title="Ver Detalhes">
                    <i class="fa-solid fa-eye"></i>
                </button>
            </td>
        `;
        tbody.appendChild(tr);
    });
}

function showSaleDetails(saleId) {
    const sale = AppState.sales.find(s => s.id === saleId);
    if (!sale) return;
    
    let itemsStr = sale.items.map(item => `• ${item.desc} (${item.qty}x ${formatCurrency(item.preco)})`).join('\n');
    alert(`Detalhes da Venda #${sale.id}\n-----------------------------------\nCliente: ${sale.customerName}\nData: ${formatDate(sale.date)}\nPagamento: ${sale.paymentType}\nDesconto: ${formatCurrency(sale.discount)}\nAcréscimo: ${formatCurrency(sale.fees)}\n\nPRODUTOS:\n${itemsStr}\n-----------------------------------\nTOTAL GERAL: ${formatCurrency(sale.total)}`);
}

/* ==================== VIEW: CADASTROS (TAB HUB) ==================== */
let activeCadastroTab = 'clientes';

function switchCadastroTab(tabId) {
    activeCadastroTab = tabId;
    
    // Alterna abas visuais
    document.querySelectorAll('.tab-btn').forEach(btn => btn.classList.remove('active'));
    document.querySelectorAll('.tab-content').forEach(content => content.classList.remove('active'));
    
    document.getElementById(`tab-${tabId}-btn`).classList.add('active');
    document.getElementById(`tab-${tabId}`).classList.add('active');
    
    // Atualiza dados específicos
    if (tabId === 'clientes') renderClientesTable();
    if (tabId === 'produtos') renderProdutosTable();
    if (tabId === 'usuarios') renderUsuariosTable();
}

// 1. CRUD CLIENTES
function renderClientesTable(filtered = null) {
    const tbody = document.getElementById('table-clientes-tbody');
    tbody.innerHTML = '';
    
    const list = filtered || AppState.customers;
    if (list.length === 0) {
        tbody.innerHTML = `<tr><td colspan="6" style="text-align: center; color: var(--text-muted);">Nenhum cliente localizado.</td></tr>`;
        return;
    }
    
    list.forEach(c => {
        const tr = document.createElement('tr');
        tr.innerHTML = `
            <td>#${c.id}</td>
            <td><strong>${c.nome}</strong></td>
            <td>${c.cpf}</td>
            <td>${c.email}</td>
            <td>${c.phone}</td>
            <td style="text-align: right;">
                <button class="btn btn-outline btn-sm btn-icon-only" onclick="editCliente(${c.id})" style="margin-right: 4px;" title="Editar">
                    <i class="fa-solid fa-pen-to-square"></i>
                </button>
                <button class="btn btn-outline btn-sm btn-icon-only" onclick="deleteCliente(${c.id})" style="border-color: rgba(244,63,94,0.3); color: var(--accent);" title="Excluir">
                    <i class="fa-solid fa-trash-can"></i>
                </button>
            </td>
        `;
        tbody.appendChild(tr);
    });
}

function filterClientes() {
    const term = document.getElementById('search-clientes').value.toLowerCase().trim();
    if (term === '') {
        renderClientesTable();
        return;
    }
    const filtered = AppState.customers.filter(c => 
        c.nome.toLowerCase().includes(term) || 
        c.cpf.includes(term) || 
        c.email.toLowerCase().includes(term)
    );
    renderClientesTable(filtered);
}

function editCliente(id) {
    const c = AppState.customers.find(item => item.id === id);
    if (!c) return;
    
    document.getElementById('modal-cliente-title').innerText = "Editar Cliente";
    document.getElementById('form-cliente-id').value = c.id;
    document.getElementById('form-cliente-nome').value = c.nome;
    document.getElementById('form-cliente-cpf').value = c.cpf;
    document.getElementById('form-cliente-phone').value = c.phone;
    document.getElementById('form-cliente-email').value = c.email;
    
    document.getElementById('modal-cliente').classList.add('active');
}

function deleteCliente(id) {
    if (confirm("Deseja realmente excluir este cliente?")) {
        // Verifica se cliente tem vendas cadastradas
        const temVendas = AppState.sales.some(s => s.customerId === id);
        if (temVendas) {
            showToast("Não é possível excluir o cliente pois há vendas vinculadas a ele!", "error");
            return;
        }
        AppState.customers = AppState.customers.filter(c => c.id !== id);
        saveDatabase();
        showToast("Cliente removido com sucesso!", "success");
        renderClientesTable();
    }
}

function saveCliente(event) {
    event.preventDefault();
    const idVal = document.getElementById('form-cliente-id').value;
    const nomeVal = document.getElementById('form-cliente-nome').value.trim();
    const cpfVal = document.getElementById('form-cliente-cpf').value.trim();
    const phoneVal = document.getElementById('form-cliente-phone').value.trim();
    const emailVal = document.getElementById('form-cliente-email').value.trim();
    
    if (idVal) {
        // Atualizando
        const index = AppState.customers.findIndex(c => c.id === parseInt(idVal));
        if (index !== -1) {
            AppState.customers[index] = { id: parseInt(idVal), nome: nomeVal, cpf: cpfVal, phone: phoneVal, email: emailVal };
            showToast("Cliente atualizado com sucesso!", "success");
        }
    } else {
        // Criando Novo
        const newId = AppState.customers.length > 0 ? Math.max(...AppState.customers.map(c => c.id)) + 1 : 1;
        AppState.customers.push({ id: newId, nome: nomeVal, cpf: cpfVal, phone: phoneVal, email: emailVal });
        showToast("Novo cliente cadastrado com sucesso!", "success");
    }
    
    saveDatabase();
    closeModal('cliente');
    renderClientesTable();
}

// 2. CRUD PRODUTOS
function renderProdutosTable(filtered = null) {
    const tbody = document.getElementById('table-produtos-tbody');
    tbody.innerHTML = '';
    
    const list = filtered || AppState.products;
    if (list.length === 0) {
        tbody.innerHTML = `<tr><td colspan="5" style="text-align: center; color: var(--text-muted);">Nenhum produto cadastrado.</td></tr>`;
        return;
    }
    
    list.forEach(p => {
        const tr = document.createElement('tr');
        const semEstoque = p.estoque <= 0;
        tr.innerHTML = `
            <td>#${p.id}</td>
            <td><strong>${p.desc}</strong></td>
            <td><span class="badge ${semEstoque ? 'badge-danger' : 'badge-success'}" style="font-weight:700;">${p.estoque} un</span></td>
            <td style="font-weight: 600; color: var(--text-primary);">${formatCurrency(p.preco)}</td>
            <td style="text-align: right;">
                <button class="btn btn-outline btn-sm btn-icon-only" onclick="editProduto(${p.id})" style="margin-right: 4px;" title="Editar">
                    <i class="fa-solid fa-pen-to-square"></i>
                </button>
                <button class="btn btn-outline btn-sm btn-icon-only" onclick="deleteProduto(${p.id})" style="border-color: rgba(244,63,94,0.3); color: var(--accent);" title="Excluir">
                    <i class="fa-solid fa-trash-can"></i>
                </button>
            </td>
        `;
        tbody.appendChild(tr);
    });
}

function filterProdutos() {
    const term = document.getElementById('search-produtos').value.toLowerCase().trim();
    if (term === '') {
        renderProdutosTable();
        return;
    }
    const filtered = AppState.products.filter(p => 
        p.desc.toLowerCase().includes(term) || 
        p.id.toString() === term
    );
    renderProdutosTable(filtered);
}

function editProduto(id) {
    const p = AppState.products.find(item => item.id === id);
    if (!p) return;
    
    document.getElementById('modal-produto-title').innerText = "Editar Produto";
    document.getElementById('form-produto-id').value = p.id;
    document.getElementById('form-produto-desc').value = p.desc;
    document.getElementById('form-produto-estoque').value = p.estoque;
    document.getElementById('form-produto-preco').value = p.preco;
    
    document.getElementById('modal-produto').classList.add('active');
}

function deleteProduto(id) {
    if (confirm("Deseja realmente excluir este produto?")) {
        // Verifica se há alguma venda contendo o produto
        const temVendas = AppState.sales.some(s => s.items.some(i => i.productId === id));
        if (temVendas) {
            showToast("Não é possível excluir o produto pois há registros de vendas vinculados a ele!", "error");
            return;
        }
        AppState.products = AppState.products.filter(p => p.id !== id);
        saveDatabase();
        showToast("Produto removido do catálogo com sucesso!", "success");
        renderProdutosTable();
    }
}

function saveProduto(event) {
    event.preventDefault();
    const idVal = document.getElementById('form-produto-id').value;
    const descVal = document.getElementById('form-produto-desc').value.trim();
    const estoqueVal = parseInt(document.getElementById('form-produto-estoque').value);
    const precoVal = parseFloat(document.getElementById('form-produto-preco').value);
    
    if (idVal) {
        // Atualizando
        const index = AppState.products.findIndex(p => p.id === parseInt(idVal));
        if (index !== -1) {
            AppState.products[index] = { id: parseInt(idVal), desc: descVal, estoque: estoqueVal, preco: precoVal };
            showToast("Produto atualizado no catálogo!", "success");
        }
    } else {
        // Criando Novo
        const newId = AppState.products.length > 0 ? Math.max(...AppState.products.map(p => p.id)) + 1 : 1;
        AppState.products.push({ id: newId, desc: descVal, estoque: estoqueVal, preco: precoVal });
        showToast("Novo produto inserido no catálogo!", "success");
    }
    
    saveDatabase();
    closeModal('produto');
    renderProdutosTable();
}

// 3. CRUD USUÁRIOS
function renderUsuariosTable() {
    const tbody = document.getElementById('table-usuarios-tbody');
    tbody.innerHTML = '';
    
    if (AppState.users.length === 0) {
        tbody.innerHTML = `<tr><td colspan="5" style="text-align: center; color: var(--text-muted);">Nenhum usuário cadastrado.</td></tr>`;
        return;
    }
    
    AppState.users.forEach(u => {
        const tr = document.createElement('tr');
        tr.innerHTML = `
            <td>#${u.id}</td>
            <td><strong>${u.fullname}</strong></td>
            <td><code class="badge-tech" style="font-size:12px;">@${u.username}</code></td>
            <td>${formatDate(u.dateCreated)}</td>
            <td style="text-align: right;">
                <button class="btn btn-outline btn-sm btn-icon-only" onclick="editUsuario(${u.id})" style="margin-right: 4px;" title="Editar">
                    <i class="fa-solid fa-pen-to-square"></i>
                </button>
                <button class="btn btn-outline btn-sm btn-icon-only" onclick="deleteUsuario(${u.id})" style="border-color: rgba(244,63,94,0.3); color: var(--accent);" title="Excluir">
                    <i class="fa-solid fa-trash-can"></i>
                </button>
            </td>
        `;
        tbody.appendChild(tr);
    });
}

function editUsuario(id) {
    const u = AppState.users.find(item => item.id === id);
    if (!u) return;
    
    document.getElementById('modal-usuario-title').innerText = "Editar Usuário";
    document.getElementById('form-usuario-id').value = u.id;
    document.getElementById('form-usuario-fullname').value = u.fullname;
    document.getElementById('form-usuario-username').value = u.username;
    document.getElementById('form-usuario-password').value = u.password;
    
    document.getElementById('modal-usuario').classList.add('active');
}

function deleteUsuario(id) {
    if (AppState.currentUser && AppState.currentUser.id === id) {
        showToast("Não é permitido excluir a si mesmo enquanto está logado!", "error");
        return;
    }
    
    if (confirm("Deseja realmente remover este usuário do sistema?")) {
        AppState.users = AppState.users.filter(u => u.id !== id);
        saveDatabase();
        showToast("Usuário removido com sucesso!", "success");
        renderUsuariosTable();
    }
}

function saveUsuario(event) {
    event.preventDefault();
    const idVal = document.getElementById('form-usuario-id').value;
    const fullnameVal = document.getElementById('form-usuario-fullname').value.trim();
    const usernameVal = document.getElementById('form-usuario-username').value.trim().toLowerCase();
    const passwordVal = document.getElementById('form-usuario-password').value;
    
    // Verifica duplicidade se for novo
    if (!idVal && AppState.users.some(u => u.username === usernameVal)) {
        showToast("Nome de usuário já está em uso!", "warning");
        return;
    }
    
    if (idVal) {
        // Atualizando
        const index = AppState.users.findIndex(u => u.id === parseInt(idVal));
        if (index !== -1) {
            const oldUser = AppState.users[index];
            AppState.users[index] = { ...oldUser, fullname: fullnameVal, username: usernameVal, password: passwordVal };
            showToast("Usuário atualizado com sucesso!", "success");
            
            // Se for o próprio logado, atualiza sessão
            if (AppState.currentUser.id === parseInt(idVal)) {
                AppState.currentUser = AppState.users[index];
                sessionStorage.setItem('nexus_session_user', JSON.stringify(AppState.currentUser));
                document.getElementById('app-user-name').innerText = fullnameVal;
            }
        }
    } else {
        // Criando Novo
        const newId = AppState.users.length > 0 ? Math.max(...AppState.users.map(u => u.id)) + 1 : 1;
        AppState.users.push({
            id: newId,
            fullname: fullnameVal,
            username: usernameVal,
            password: passwordVal,
            dateCreated: new Date().toISOString().split('T')[0]
        });
        showToast("Novo usuário adicionado ao Nexus ERP!", "success");
    }
    
    saveDatabase();
    closeModal('usuario');
    renderUsuariosTable();
}

// GERAL MODAL TRIGGER
function openModal(type) {
    document.getElementById(`modal-${type}-title`).innerText = "Novo " + (type === 'usuario' ? 'Usuário' : type.charAt(0).toUpperCase() + type.slice(1));
    document.getElementById(`form-${type}-id`).value = "";
    
    // Limpa formulário
    const form = document.querySelector(`#modal-${type} form`);
    if (form) form.reset();
    
    document.getElementById(`modal-${type}`).classList.add('active');
}

function closeModal(type) {
    document.getElementById(`modal-${type}`).classList.remove('active');
}

/* ==================== VIEW: VENDA (PDV) ==================== */
function initPOS() {
    shoppingCart = [];
    
    // Preenche combo de clientes
    const customerSelect = document.getElementById('sale-customer-select');
    customerSelect.innerHTML = '';
    if (AppState.customers.length === 0) {
        customerSelect.innerHTML = '<option value="">CADASTRAR UM CLIENTE ANTES</option>';
    } else {
        AppState.customers.forEach(c => {
            const opt = document.createElement('option');
            opt.value = c.id;
            opt.innerText = `${c.nome} (CPF: ${c.cpf})`;
            customerSelect.appendChild(opt);
        });
    }
    
    // Preenche combo de produtos
    const productSelect = document.getElementById('sale-product-select');
    productSelect.innerHTML = '';
    if (AppState.products.length === 0) {
        productSelect.innerHTML = '<option value="">CADASTRAR UM PRODUTO ANTES</option>';
    } else {
        AppState.products.forEach(p => {
            const opt = document.createElement('option');
            opt.value = p.id;
            opt.innerText = `${p.desc} - R$ ${p.preco.toFixed(2)}`;
            productSelect.appendChild(opt);
        });
    }
    
    updateProductMaxStock();
    renderCart();
    
    // Limpa descontos / acréscimos
    document.getElementById('sale-discount').value = 0;
    document.getElementById('sale-fees').value = 0;
}

function updateProductMaxStock() {
    const prodId = parseInt(document.getElementById('sale-product-select').value);
    const badge = document.getElementById('pos-stock-badge');
    const inputQty = document.getElementById('sale-product-qty');
    
    if (isNaN(prodId)) {
        badge.innerText = "(Estoque: 0)";
        return;
    }
    
    const prod = AppState.products.find(p => p.id === prodId);
    if (prod) {
        badge.innerText = `(Estoque: ${prod.estoque})`;
        inputQty.max = prod.estoque;
        inputQty.value = prod.estoque > 0 ? 1 : 0;
    }
}

function addProductToCart() {
    const prodId = parseInt(document.getElementById('sale-product-select').value);
    const qty = parseInt(document.getElementById('sale-product-qty').value);
    
    if (isNaN(prodId)) {
        showToast("Selecione um produto antes!", "warning");
        return;
    }
    
    if (qty <= 0) {
        showToast("A quantidade inserida deve ser maior que zero!", "warning");
        return;
    }
    
    const product = AppState.products.find(p => p.id === prodId);
    if (!product) return;
    
    // Checa se já existe no carrinho para validar estoque acumulado
    const cartItem = shoppingCart.find(item => item.productId === prodId);
    const currentQtyInCart = cartItem ? cartItem.qty : 0;
    
    if (currentQtyInCart + qty > product.estoque) {
        showToast(`Limite de estoque excedido! Você já tem ${currentQtyInCart} un no carrinho e o estoque atual é ${product.estoque} un.`, "error");
        return;
    }
    
    if (cartItem) {
        cartItem.qty += qty;
        cartItem.total = cartItem.qty * cartItem.preco;
    } else {
        shoppingCart.push({
            productId: product.id,
            desc: product.desc,
            preco: product.preco,
            qty: qty,
            total: qty * product.preco
        });
    }
    
    showToast(`Produto '${product.desc.split(' ')[0]}' adicionado ao carrinho!`, "success");
    renderCart();
    
    // Reseta campo quantidade
    document.getElementById('sale-product-qty').value = 1;
}

function removeCartItem(prodId) {
    shoppingCart = shoppingCart.filter(item => item.productId !== prodId);
    showToast("Item removido do carrinho.", "info");
    renderCart();
}

function updateCartItemQty(prodId, newQty) {
    const qty = parseInt(newQty);
    const product = AppState.products.find(p => p.id === prodId);
    const cartItem = shoppingCart.find(item => item.productId === prodId);
    
    if (!cartItem || !product) return;
    
    if (isNaN(qty) || qty <= 0) {
        removeCartItem(prodId);
        return;
    }
    
    if (qty > product.estoque) {
        showToast(`Estoque máximo excedido! Disponível: ${product.estoque} un.`, "error");
        renderCart(); // força rerender para reverter o input
        return;
    }
    
    cartItem.qty = qty;
    cartItem.total = qty * cartItem.preco;
    renderCart();
}

function renderCart() {
    const tbody = document.getElementById('pos-cart-tbody');
    tbody.innerHTML = '';
    
    if (shoppingCart.length === 0) {
        tbody.innerHTML = `
            <tr>
                <td colspan="5" style="text-align: center; color: var(--text-muted); padding: 30px;">
                    <i class="fa-solid fa-cart-flatbed" style="font-size: 28px; margin-bottom: 10px; display: block;"></i>
                    Nenhum item adicionado ao carrinho de compras
                </td>
            </tr>
        `;
        calculateCartTotals();
        return;
    }
    
    shoppingCart.forEach(item => {
        const tr = document.createElement('tr');
        tr.innerHTML = `
            <td>
                <strong>${item.desc}</strong>
                <div style="font-size: 11px; color: var(--text-muted);">Cód. Ref: #${item.productId}</div>
            </td>
            <td>${formatCurrency(item.preco)}</td>
            <td style="text-align: center;">
                <input type="number" class="cart-qty-input" value="${item.qty}" min="1" onchange="updateCartItemQty(${item.productId}, this.value)">
            </td>
            <td style="font-weight:600; color:var(--text-primary);">${formatCurrency(item.total)}</td>
            <td style="text-align: right;">
                <button class="btn btn-outline btn-sm btn-icon-only" onclick="removeCartItem(${item.productId})" style="border-color: rgba(244,63,94,0.3); color: var(--accent);">
                    <i class="fa-solid fa-trash-can"></i>
                </button>
            </td>
        `;
        tbody.appendChild(tr);
    });
    
    calculateCartTotals();
}

function calculateCartTotals() {
    const subtotal = shoppingCart.reduce((acc, item) => acc + item.total, 0);
    
    let discount = parseFloat(document.getElementById('sale-discount').value) || 0;
    let fees = parseFloat(document.getElementById('sale-fees').value) || 0;
    
    if (discount < 0) { discount = 0; document.getElementById('sale-discount').value = 0; }
    if (fees < 0) { fees = 0; document.getElementById('sale-fees').value = 0; }
    
    // Evita desconto maior que o subtotal
    if (discount > subtotal) {
        discount = subtotal;
        document.getElementById('sale-discount').value = subtotal.toFixed(2);
    }
    
    const grandTotal = Math.max(0, subtotal - discount + fees);
    
    document.getElementById('pos-subtotal').innerText = formatCurrency(subtotal);
    document.getElementById('pos-discount').innerText = `- ${formatCurrency(discount)}`;
    document.getElementById('pos-fees').innerText = `+ ${formatCurrency(fees)}`;
    document.getElementById('pos-grand-total').innerText = formatCurrency(grandTotal);
}

function clearCart() {
    if (shoppingCart.length > 0 && confirm("Deseja realmente esvaziar o carrinho e cancelar a venda ativa?")) {
        shoppingCart = [];
        renderCart();
        showToast("Venda cancelada com sucesso.", "info");
    }
}

function checkoutSale() {
    if (shoppingCart.length === 0) {
        showToast("O carrinho está vazio! Adicione produtos antes de finalizar.", "warning");
        return;
    }
    
    const customerId = parseInt(document.getElementById('sale-customer-select').value);
    const paymentType = document.getElementById('sale-payment-type').value;
    
    if (isNaN(customerId)) {
        showToast("Por favor, selecione ou cadastre um cliente!", "warning");
        return;
    }
    
    const customer = AppState.customers.find(c => c.id === customerId);
    if (!customer) return;
    
    // Calcula valores finais
    const subtotal = shoppingCart.reduce((acc, item) => acc + item.total, 0);
    const discount = parseFloat(document.getElementById('sale-discount').value) || 0;
    const fees = parseFloat(document.getElementById('sale-fees').value) || 0;
    const grandTotal = subtotal - discount + fees;
    
    // 1. Gera registro de Venda
    const newSaleId = AppState.sales.length > 0 ? Math.max(...AppState.sales.map(s => s.id)) + 1 : 1001;
    const todayStr = new Date().toISOString().split('T')[0];
    
    const newSale = {
        id: newSaleId,
        customerId: customer.id,
        customerName: customer.nome,
        date: todayStr,
        items: [...shoppingCart],
        subtotal: subtotal,
        discount: discount,
        fees: fees,
        total: grandTotal,
        paymentType: paymentType
    };
    
    // 2. Deduz estoque dos produtos cadastrados
    shoppingCart.forEach(item => {
        const prod = AppState.products.find(p => p.id === item.productId);
        if (prod) {
            prod.estoque = Math.max(0, prod.estoque - item.qty);
        }
    });
    
    // 3. Se for venda "A Prazo", cria entrada correspondente em Contas a Receber
    if (paymentType === 'A Prazo') {
        const newReceivableId = AppState.receivables.length > 0 ? Math.max(...AppState.receivables.map(r => r.id)) + 1 : 2001;
        // Data de vencimento em 30 dias
        const dueDate = new Date();
        dueDate.setDate(dueDate.getDate() + 30);
        
        AppState.receivables.push({
            id: newReceivableId,
            saleId: newSaleId,
            customerName: customer.nome,
            dueDate: dueDate.toISOString().split('T')[0],
            value: grandTotal,
            status: "Pendente",
            paymentDate: ""
        });
        
        showToast("Venda finalizada! Título a receber de 30 dias gerado.", "success");
    } else {
        showToast("Venda à vista finalizada com sucesso! Caixa atualizado.", "success");
    }
    
    // Adiciona venda no estado e grava banco local
    AppState.sales.push(newSale);
    saveDatabase();
    
    // Limpa carrinho e recarrega PDV
    shoppingCart = [];
    initPOS();
    
    // Redireciona para visualização do dashboard
    setTimeout(() => {
        switchView('dashboard');
    }, 1000);
}

/* ==================== VIEW: RECEBER ==================== */
function renderReceivables(filtered = null) {
    const tbody = document.getElementById('table-receber-tbody');
    tbody.innerHTML = '';
    
    const list = filtered || AppState.receivables;
    
    // Atualiza indicador pendente
    const outstanding = AppState.receivables
        .filter(r => r.status === 'Pendente')
        .reduce((acc, r) => acc + r.value, 0);
    document.getElementById('receber-outstanding-badge').innerText = `${formatCurrency(outstanding)} Pendente`;
    
    if (list.length === 0) {
        tbody.innerHTML = `<tr><td colspan="8" style="text-align: center; color: var(--text-muted); padding: 20px;">Nenhum título financeiro cadastrado ou correspondente aos filtros.</td></tr>`;
        return;
    }
    
    list.forEach(r => {
        const tr = document.createElement('tr');
        const isPago = r.status === 'Pago';
        
        tr.innerHTML = `
            <td>#${r.id}</td>
            <td><strong>#${r.saleId}</strong></td>
            <td>${r.customerName}</td>
            <td>${formatDate(r.dueDate)}</td>
            <td style="font-weight: 600; color: ${isPago ? 'var(--secondary)' : 'var(--warning)'};">${formatCurrency(r.value)}</td>
            <td>
                <span class="badge ${isPago ? 'badge-success' : 'badge-pending'}">${r.status}</span>
            </td>
            <td>${r.paymentDate ? formatDate(r.paymentDate) : '-'}</td>
            <td style="text-align: right;">
                ${!isPago ? `
                    <button class="btn btn-success btn-sm" onclick="receivePayment(${r.id})" style="width: auto;">
                        <i class="fa-solid fa-hand-holding-dollar"></i> Receber
                    </button>
                ` : `
                    <button class="btn btn-outline btn-sm btn-icon-only" style="border-color: rgba(16,185,129,0.3); color: var(--secondary);" disabled>
                        <i class="fa-solid fa-check-double"></i>
                    </button>
                `}
            </td>
        `;
        tbody.appendChild(tr);
    });
}

function filterReceivables() {
    const term = document.getElementById('search-receber').value.toLowerCase().trim();
    const statusFilter = document.getElementById('filter-receber-status').value;
    
    let list = AppState.receivables;
    
    if (statusFilter !== 'TODOS') {
        list = list.filter(r => r.status === statusFilter);
    }
    
    if (term !== '') {
        list = list.filter(r => 
            r.customerName.toLowerCase().includes(term) || 
            r.saleId.toString().includes(term) ||
            r.id.toString().includes(term)
        );
    }
    
    renderReceivables(list);
}

function receivePayment(id) {
    const r = AppState.receivables.find(item => item.id === id);
    if (!r) return;
    
    if (confirm(`Confirmar recebimento financeiro no valor de ${formatCurrency(r.value)} do cliente ${r.customerName}?`)) {
        r.status = "Pago";
        r.paymentDate = new Date().toISOString().split('T')[0];
        
        saveDatabase();
        showToast("Título financeiro quitado com sucesso! Caixa abastecido.", "success");
        renderReceivables();
    }
}

/* ==================== VIEW: RELATÓRIOS (BI) ==================== */
function renderReports() {
    // 1. Calcula indicadores
    const totalSales = AppState.sales.reduce((acc, s) => acc + s.total, 0);
    const outstanding = AppState.receivables.filter(r => r.status === 'Pendente').reduce((acc, r) => acc + r.value, 0);
    const ticketAvg = AppState.sales.length > 0 ? (totalSales / AppState.sales.length) : 0;
    
    document.getElementById('rep-billing-total').innerText = formatCurrency(totalSales);
    document.getElementById('rep-receivable-total').innerText = formatCurrency(outstanding);
    document.getElementById('rep-ticket-average').innerText = formatCurrency(ticketAvg);
    
    // 2. Destrói gráficos se já existirem para renderizar do zero
    if (salesChartInstance) salesChartInstance.destroy();
    if (receivablesChartInstance) receivablesChartInstance.destroy();
    if (rankingChartInstance) rankingChartInstance.destroy();
    
    // --- GRÁFICO 1: Faturamento Diário (Line Chart) ---
    // Agrupa faturamento dos últimos 7 dias
    const dailySalesObj = {};
    // Cria dias padrão para garantir exibição bonita
    for (let i = 6; i >= 0; i--) {
        const d = new Date();
        d.setDate(d.getDate() - i);
        const key = d.toISOString().split('T')[0];
        dailySalesObj[key] = 0;
    }
    
    AppState.sales.forEach(sale => {
        if (dailySalesObj[sale.date] !== undefined) {
            dailySalesObj[sale.date] += sale.total;
        }
    });
    
    const datesLabels = Object.keys(dailySalesObj).map(d => formatDate(d));
    const salesValues = Object.values(dailySalesObj);
    
    const ctx1 = document.getElementById('salesCurveChart').getContext('2d');
    salesChartInstance = new Chart(ctx1, {
        type: 'line',
        data: {
            labels: datesLabels,
            datasets: [{
                label: 'Faturamento Diário (R$)',
                data: salesValues,
                borderColor: '#6366f1',
                backgroundColor: 'rgba(99, 102, 241, 0.1)',
                borderWidth: 3,
                tension: 0.3,
                fill: true,
                pointBackgroundColor: '#10b981',
                pointBorderColor: '#fff',
                pointRadius: 5
            }]
        },
        options: {
            responsive: true,
            maintainAspectRatio: false,
            plugins: {
                legend: { display: false }
            },
            scales: {
                y: {
                    grid: { color: 'rgba(255, 255, 255, 0.05)' },
                    ticks: { color: '#a1a1aa' }
                },
                x: {
                    grid: { display: false },
                    ticks: { color: '#a1a1aa' }
                }
            }
        }
    });
    
    // --- GRÁFICO 2: Proporção Contas a Receber (Pie/Doughnut Chart) ---
    const totalPago = AppState.receivables.filter(r => r.status === 'Pago').reduce((acc, r) => acc + r.value, 0);
    const totalPendente = AppState.receivables.filter(r => r.status === 'Pendente').reduce((acc, r) => acc + r.value, 0);
    
    const ctx2 = document.getElementById('receivablesPieChart').getContext('2d');
    receivablesChartInstance = new Chart(ctx2, {
        type: 'doughnut',
        data: {
            labels: ['Quitados (Pago)', 'Em aberto (Pendente)'],
            datasets: [{
                data: [totalPago, totalPendente],
                backgroundColor: ['#10b981', '#f59e0b'],
                borderWidth: 2,
                borderColor: '#121214'
            }]
        },
        options: {
            responsive: true,
            maintainAspectRatio: false,
            plugins: {
                legend: {
                    position: 'bottom',
                    labels: { color: '#f4f4f5', font: { family: 'Plus Jakarta Sans', size: 12 } }
                }
            }
        }
    });
    
    // --- GRÁFICO 3: Ranking de Produtos mais vendidos (Bar Chart) ---
    const productSalesMap = {};
    // Preenche com zeros os produtos catalogados
    AppState.products.forEach(p => {
        productSalesMap[p.desc] = 0;
    });
    
    AppState.sales.forEach(sale => {
        sale.items.forEach(item => {
            productSalesMap[item.desc] = (productSalesMap[item.desc] || 0) + item.qty;
        });
    });
    
    // Ordena de forma decrescente
    const sortedProducts = Object.keys(productSalesMap)
        .map(key => ({ desc: key, qty: productSalesMap[key] }))
        .sort((a, b) => b.qty - a.qty)
        .slice(0, 5); // top 5
        
    const productLabels = sortedProducts.map(p => p.desc.split(' ').slice(0, 3).join(' ')); // limita texto
    const productValues = sortedProducts.map(p => p.qty);
    
    const ctx3 = document.getElementById('productRankingChart').getContext('2d');
    rankingChartInstance = new Chart(ctx3, {
        type: 'bar',
        data: {
            labels: productLabels,
            datasets: [{
                label: 'Unidades Vendidas',
                data: productValues,
                backgroundColor: 'rgba(16, 185, 129, 0.8)',
                borderColor: '#10b981',
                borderWidth: 1,
                borderRadius: 4
            }]
        },
        options: {
            responsive: true,
            maintainAspectRatio: false,
            plugins: {
                legend: { display: false }
            },
            scales: {
                y: {
                    grid: { color: 'rgba(255, 255, 255, 0.05)' },
                    ticks: { color: '#a1a1aa', stepSize: 1 }
                },
                x: {
                    grid: { display: false },
                    ticks: { color: '#a1a1aa' }
                }
            }
        }
    });
}

/* ==================== UTILS E CONVERSORES DE INTERFACE ==================== */
function formatCurrency(value) {
    return new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(value);
}

function formatDate(dateStr) {
    if (!dateStr) return '';
    const parts = dateStr.split('-');
    if (parts.length !== 3) return dateStr;
    return `${parts[2]}/${parts[1]}/${parts[0]}`;
}

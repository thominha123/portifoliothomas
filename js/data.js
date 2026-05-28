/**
 * data.js - Persistência local e Geração de Massa de Dados (Seeds)
 * Fornece dados iniciais estruturados para o Nexus ERP funcionar imediatamente com estatísticas de encher os olhos.
 */

// Chave para armazenamento no LocalStorage
const STORAGE_KEY = 'nexus_erp_database';

// Estado global da aplicação
let AppState = {
    currentUser: null,
    users: [],
    products: [],
    customers: [],
    sales: [],
    receivables: []
};

// Dados sementes (Mock Data) para inicializar o sistema
const SEED_DATA = {
    users: [
        { id: 1, fullname: "Administrador Geral", username: "admin", password: "admin", dateCreated: "2026-05-01" },
        { id: 2, fullname: "Thiago Silva (Professor)", username: "thiago", password: "123", dateCreated: "2026-05-15" },
        { id: 3, fullname: "Thomas Selingardi (RA: 8129208)", username: "thomas", password: "123", dateCreated: "2026-05-20" }
    ],
    products: [
        { id: 1, desc: "Notebook Asus Rog Strix i9 32GB SSD 1TB", estoque: 14, preco: 12499.90 },
        { id: 2, desc: "Smartphone Apple iPhone 15 Pro Max 256GB", estoque: 8, preco: 8999.00 },
        { id: 3, desc: "Monitor Ultrawide LG Curved 34\" IPS", estoque: 18, preco: 2899.90 },
        { id: 4, desc: "Teclado Mecânico Custom GMMK Pro RGB", estoque: 22, preco: 1450.00 },
        { id: 5, desc: "Mouse Gamer Logitech G Pro X Superlight", estoque: 35, preco: 849.90 },
        { id: 6, desc: "Cadeira Ergonômica Herman Miller Aeron", estoque: 4, preco: 11200.00 }
    ],
    customers: [
        { id: 1, nome: "Thomas Selingardi", cpf: "111.222.333-44", email: "thomas.selingardi@faculdade.edu.br", phone: "(11) 98765-4321" },
        { id: 2, nome: "Ana Julia Medeiros", cpf: "222.333.444-55", email: "ana.julia@gmail.com", phone: "(19) 99823-1122" },
        { id: 3, nome: "Roberto Carlos Almeida", cpf: "333.444.555-66", email: "roberto.almeida@empresa.com.br", phone: "(21) 97711-2233" },
        { id: 4, nome: "Clara Schumann Nunes", cpf: "444.555.666-77", email: "clara.sch@outlook.com", phone: "(41) 96622-4455" }
    ],
    sales: [
        {
            id: 1001,
            customerId: 1,
            customerName: "Thomas Selingardi",
            date: "2026-05-24",
            items: [
                { productId: 1, desc: "Notebook Asus Rog Strix i9 32GB SSD 1TB", qty: 1, preco: 12499.90 },
                { productId: 5, desc: "Mouse Gamer Logitech G Pro X Superlight", qty: 1, preco: 849.90 }
            ],
            subtotal: 13349.80,
            discount: 349.80,
            fees: 0.00,
            total: 13000.00,
            paymentType: "A Prazo"
        },
        {
            id: 1002,
            customerId: 2,
            customerName: "Ana Julia Medeiros",
            date: "2026-05-25",
            items: [
                { productId: 2, desc: "Smartphone Apple iPhone 15 Pro Max 256GB", qty: 1, preco: 8999.00 }
            ],
            subtotal: 8999.00,
            discount: 0.00,
            fees: 101.00,
            total: 9100.00,
            paymentType: "A Vista"
        },
        {
            id: 1003,
            customerId: 3,
            customerName: "Roberto Carlos Almeida",
            date: "2026-05-26",
            items: [
                { productId: 3, desc: "Monitor Ultrawide LG Curved 34\" IPS", qty: 2, preco: 2899.90 },
                { productId: 4, desc: "Teclado Mecânico Custom GMMK Pro RGB", qty: 1, preco: 1450.00 }
            ],
            subtotal: 7249.80,
            discount: 249.80,
            fees: 0.00,
            total: 7000.00,
            paymentType: "A Prazo"
        },
        {
            id: 1004,
            customerId: 4,
            customerName: "Clara Schumann Nunes",
            date: "2026-05-27",
            items: [
                { productId: 5, desc: "Mouse Gamer Logitech G Pro X Superlight", qty: 2, preco: 849.90 }
            ],
            subtotal: 1699.80,
            discount: 99.80,
            fees: 0.00,
            total: 1600.00,
            paymentType: "A Vista"
        },
        {
            id: 1005,
            customerId: 1,
            customerName: "Thomas Selingardi",
            date: "2026-05-28",
            items: [
                { productId: 4, desc: "Teclado Mecânico Custom GMMK Pro RGB", qty: 1, preco: 1450.00 }
            ],
            subtotal: 1450.00,
            discount: 50.00,
            fees: 0.00,
            total: 1400.00,
            paymentType: "A Prazo"
        }
    ],
    receivables: [
        { id: 2001, saleId: 1001, customerName: "Thomas Selingardi", dueDate: "2026-06-24", value: 13000.00, status: "Pendente", paymentDate: "" },
        { id: 2002, saleId: 1003, customerName: "Roberto Carlos Almeida", dueDate: "2026-06-26", value: 7000.00, status: "Pago", paymentDate: "2026-05-28" },
        { id: 2003, saleId: 1005, customerName: "Thomas Selingardi", dueDate: "2026-06-28", value: 1400.00, status: "Pendente", paymentDate: "" }
    ]
};

/**
 * Inicializa os dados da aplicação carregando do localStorage ou usando as seeds
 */
function initDatabase() {
    try {
        const stored = localStorage.getItem(STORAGE_KEY);
        if (stored) {
            AppState = JSON.parse(stored);
            // Mantém usuário nulo ao iniciar para exigir login
            AppState.currentUser = null;
        } else {
            // Seed inicial
            AppState.users = [...SEED_DATA.users];
            AppState.products = [...SEED_DATA.products];
            AppState.customers = [...SEED_DATA.customers];
            AppState.sales = [...SEED_DATA.sales];
            AppState.receivables = [...SEED_DATA.receivables];
            AppState.currentUser = null;
            saveDatabase();
        }
    } catch (e) {
        console.error("Erro ao ler LocalStorage, inicializando banco temporário.", e);
        AppState.users = [...SEED_DATA.users];
        AppState.products = [...SEED_DATA.products];
        AppState.customers = [...SEED_DATA.customers];
        AppState.sales = [...SEED_DATA.sales];
        AppState.receivables = [...SEED_DATA.receivables];
    }
}

/**
 * Persiste o estado global atualizado no LocalStorage
 */
function saveDatabase() {
    try {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(AppState));
    } catch (e) {
        console.error("Falha ao salvar dados no LocalStorage.", e);
    }
}

// Inicializar banco no carregamento
initDatabase();

# Nexus ERP - Sistema Integrado de Gestão Comercial e Vendas (SPA)

**Aluno:** Thomas Selingardi | **RA:** 8129208

Este é um projeto acadêmico completo e de alta fidelidade para a gestão comercial de micro e pequenas empresas, integrando módulos de Autenticação, Cadastros, Ponto de Vendas (PDV), Contas a Receber (Financeiro) e Relatórios em Tempo Real (Business Intelligence).

## 🚀 Como Executar o Projeto

Para avaliar e utilizar o sistema, **não é necessária nenhuma etapa de instalação de dependências ou servidores locais (como Node.js, npm, docker, etc.)**. O projeto foi planejado e arquitetado sob o padrão de **Single Page Application (SPA) Nativa**.

1. Baixe e extraia o pacote do projeto (`projeto.zip`).
2. Localize o arquivo `index.html` no diretório raiz.
3. Dê um **duplo clique** ou abra o `index.html` diretamente em qualquer navegador moderno (Chrome, Edge, Firefox, Safari ou Opera).
4. O sistema irá carregar instantaneamente pelo protocolo `file://` com total funcionalidade, livre de bloqueios CORS.

---

## 🔑 Credenciais Padrão de Acesso (Login)

Para fins de avaliação rápida pelo professor, o banco de dados já possui sementes de dados configuradas. Você pode acessar a aplicação utilizando qualquer um dos seguintes acessos:

* **Administrador Geral:**
  * **Usuário:** `admin`
  * **Senha:** `admin`
* **Usuário Acadêmico (Professor):**
  * **Usuário:** `thiago`
  * **Senha:** `123`
* **Usuário Acadêmico (Aluno):**
  * **Usuário:** `thomas`
  * **Senha:** `123`

*Dica: Você também pode clicar em **"Criar uma conta"** na tela de login para se registrar em tempo real e testar a persistência do banco.*

---

## 📁 Estrutura de Diretórios e Arquivos

O código fonte foi cuidadosamente modulado e organizado para demonstrar conformidade com as boas práticas de engenharia de software acadêmica:

```text
trabalho-nexus-erp/
│
├── index.html            # Estrutura HTML5 semântica de telas, modais de cadastros e links CDN
├── README.md             # Manual oficial do projeto (este arquivo)
├── prompt_chatgpt.txt    # Prompt profissional simulado gerado pelo ChatGPT
│
├── css/
│   └── styles.css        # Folha de estilo Vanilla CSS com tema escuro (Dark Mode) e Glassmorphic UI
│
└── js/
    ├── data.js           # Camada de Dados: Sementes (Seeds) e persistência de dados (LocalStorage)
    └── app.js            # Camada Controladora: Lógica SPA, validações, checkout e gráficos BI
```

---

## 🏗️ Engenharia e Decisões de Arquitetura

O **Nexus ERP** foi estruturado em cima de um design pattern **MVC Simplificado nativo em SPA**, detalhado a seguir:

### 1. Camada de Dados (Model) — `js/data.js`
* **Estado da Aplicação (`AppState`):** Centraliza todos os dados dinâmicos em arrays em memória (`users`, `products`, `customers`, `sales`, `receivables`).
* **Persistência no Navegador:** Integra um sincronizador automático bidirecional com o `localStorage` do navegador. Qualquer inclusão de cliente, produto, venda registrada ou recebimento de conta persiste entre recarregamentos de tela.
* **Seeds (Dados Iniciais):** O sistema já inicia populado com vendas de teste retroativas, gráficos preenchidos e históricos para enriquecer a apresentação inicial.

### 2. Camada Visual (View) — `index.html` e `css/styles.css`
* **SPA com Views Ocultas:** Todo o HTML reside em um único documento estruturado. A navegação oculta/exibe blocos dinâmicos (`display: none` para `display: block`), otimizando o carregamento e proporcionando transições instantâneas.
* **UI Design Premium (Wow Effect):** Cores escuras inspiradas em interfaces modernas de desenvolvedores (Tailwind/Vercel) com fundo obsidiana e acentos vibrantes nas cores Índigo e Esmeralda.
* **Efeitos Modernos:** Cantos arredondados, sombras de profundidade flutuante e aplicação avançada de **Glassmorphism** (`backdrop-filter: blur()`) com bordas suaves semi-transparentes de vidro.
* **Micro-animações:** Movimentações de escala suave nos botões ao passar o mouse e ao clicar, glow neon nas caixas de texto ativas e fade-in com transição vertical na renderização de novas páginas.

### 3. Camada Controladora (Controller) — `js/app.js`
* **Gestão de Rotas:** A função `switchView(viewId)` gerencia a ativação visual dos links laterais e renderiza a seção correspondente.
* **Módulo de Vendas (PDV):** Gerencia um carrinho de compras em memória (`shoppingCart`), realiza verificações críticas de estoque físico de produtos, e faz as reduções automáticas de inventário no banco de dados.
* **Contas a Receber (Fluxo de Caixa):** Associa vendas com condição a prazo diretamente para a tabela de contas a receber com cálculo de vencimento automático para 30 dias. A quitação de qualquer fatura dispara a entrada de caixa e marca a data exata da baixa.
* **Notificações Internas (Toasts):** Um componente nativo de alerta toast gera popups temporários e auto-destrutivos para informar o usuário sobre o sucesso ou erro de suas ações.
* **Dashboard e Relatórios (Chart.js):** Renderiza dinamicamente gráficos analíticos de faturamento, proporções financeiras de adimplência e ranking de mercadorias. Os gráficos se destroem e se recriam a cada transição de tela para assegurar dados 100% atualizados.

---

## 🛠️ Tecnologias e Dependências

* **Estrutura:** HTML5 Nativo
* **Visual:** CSS3 Nativo (Vanilla CSS) com fontes do Google (*Plus Jakarta Sans* e *Outfit*)
* **Programação:** JavaScript Nativo (ES6 Moderno)
* **Gráficos:** [Chart.js](https://www.chartjs.org/) via CDN oficial (carregamento rápido)
* **Ícones:** [Font Awesome](https://fontawesome.com/) via CDN oficial cdnjs

# 🛠️ Alta Repair — Calculadora de Mecânica

Aplicação web (SPA) desenvolvida para agilizar o atendimento de mecânicos em servidores de Roleplay (FiveM), com cálculo em tempo real, precificação dinâmica de guincho por KM, autenticação SSO via Discord, sincronização assíncrona com webhook do Discord e histórico persistente local.

## ✨ Funcionalidades

- **Catálogo e Carrinho em Tempo Real:** categorias dedicadas (`MECÂNICA` em sidebar lateral, `KIT's`, `SEGURO`, `ESTÉTICA` e `OUTROS`), busca instantânea e formatação monetária `pt-BR`.
- **Cálculo Dinâmico de Guincho (KM):** ao informar a quilometragem na barra de checkout, o item *Guincho Adicional* é adicionado automaticamente com valor `KM × 50`, sincronizado entre o carrinho e o total final.
- **Autenticação SSO Discord (OAuth2 com `?code=`):** troca de código temporário de uso único via `POST /api/v1/auth/oauth/exchange` (com suporte híbrido temporário ao legado `?token=` durante a migração), limpeza imediata da query string e recuperação de carrinho interrompido em caso de expiração de sessão (`401`).
- **Sincronização com Discord e Logs Manuais:** envia automaticamente vendas com *Kit Avançado* e *Ceras* para `POST /api/v1/calculator/webhook` quando autenticado, mantendo status de envio (`Enviando`, `Enviado`, `Falhou` com opção de reenvio) e blocos prontos para cópia manual no histórico.
- **Histórico Local Persistente:** armazena até os últimos 100 atendimentos no `localStorage` com validação de schema e recuperação de registros interrompidos.
- **Calculadora Auxiliar de Tuning e Mochila:** conversão em packs de 99 unidades e cálculo de peso adicional com alerta de limite de mochila.
- **Tema Claro e Escuro Persistente:** inicializado globalmente antes da montagem da SPA (padrão escuro) e sincronizado em todas as rotas.

## 🚀 Stack

- [Vue 3](https://vuejs.org/) (`<script setup lang="ts">`) + [Vue Router 5](https://router.vuejs.org/)
- [TypeScript](https://www.typescriptlang.org/) (`strict: true`, `noUncheckedIndexedAccess: true`)
- [Vite 8](https://vite.dev/) + [Tailwind CSS v3](https://tailwindcss.com/)
- [Vitest](https://vitest.dev/) + [happy-dom](https://github.com/capricorn86/happy-dom)
- [pnpm](https://pnpm.io/)

## ⚙️ Configuração e Execução

1. **Clone o repositório:**
   ```bash
   git clone https://github.com/imlokdev/alta-repair-calc.git
   cd alta-repair-calc
   ```

2. **Configure as variáveis de ambiente:**
   Copie `.env.example` para `.env` e informe a URL da API SSO (aceita origem pura ou já com `/api/v1`):
   ```env
   VITE_API_URL="http://localhost:3000/api/v1"
   ```

3. **Instale as dependências:**
   ```bash
   pnpm install
   ```

4. **Comandos disponíveis:**
   ```bash
   pnpm dev        # Servidor de desenvolvimento (Vite)
   pnpm test       # Executa suíte de testes unitários (Vitest)
   pnpm test:watch # Executa testes em modo watch
   pnpm build      # Typecheck estrito (vue-tsc -b) + build de produção
   pnpm preview    # Preview local do build de produção
   ```

## 🏗️ Estrutura Principal (`src/`)

- `src/config/api.ts`: resolução normalizada de `VITE_API_URL`, timeouts e endpoints.
- `src/services/`: clientes `authService.ts` (OAuth2 e sessão) e `webhookService.ts` (validação e envio de webhook).
- `src/composables/`: estado e lógica desacoplados (`useAuth`, `useCart`, `useHistory`, `useTheme`, `useToast`, `useDrawer`).
- `src/views/`: `CalculatorHome.vue`, `AuthCallback.vue` e `AuthError.vue` (lazy-loaded).
- `src/components/`: UI modular (`AppHeader`, `MechanicsSidebar`, `CartSidebar`, `ServiceCard`, `CheckoutBar`, `HistoryModal`, `CalculatorModal`, `ReloginModal`, `ToastNotification`).
- `src/utils/`: formatação (`formatters.ts`), helpers de entrada (`inputHelpers.ts`) e tema global (`theme.ts`).

## 🔗 Projeto Online

👉 **[alta-repair-calc.vercel.app](https://alta-repair-calc.vercel.app)**

---

## 👨‍💻 Créditos

Desenvolvido por **Gabriel Santos** ([@imlokdev](https://github.com/imlokdev)).

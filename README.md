# DigitalStore

Loja de produtos digitais e físicos (e-books, templates, planilhas e produtos com estoque) com pagamento online. Projeto do desafio técnico de Desenvolvedor.

## Objetivo

Permitir que o usuário veja produtos digitais e físicos, faça um pedido e pague por um checkout hospedado, com o status do fluxo exibido na tela. O foco é mostrar uma aplicação simples, funcional e bem organizada, com front-end, API, banco de dados e integração com um gateway de pagamento.

## Tecnologias

- **Front-end:** Next.js, React, TypeScript, Tailwind CSS, TanStack Query, React Hook Form, nuqs
- **Back-end:** NestJS, TypeScript, Prisma
- **Banco de dados:** PostgreSQL hospedado no **Supabase**
- **Pagamento:** Stripe Checkout (modo de teste)
- **Deploy:** front-end na Vercel e API no Render

## Estrutura

```
backend/digital-store-api        # API NestJS
frontend/digital-store-frontend  # Interface Next.js
```

## Como executar localmente

Requisitos: Node.js 24, Yarn, um projeto no Supabase (ou um PostgreSQL local) e uma conta Stripe em modo de teste.

**1. API** (http://localhost:4000)

```bash
cd backend/digital-store-api
cp .env.example .env      # preencha os valores
yarn install
npx prisma migrate dev
yarn start:dev
```

**2. Front-end** (http://localhost:3000)

```bash
cd frontend/digital-store-frontend
cp .env.example .env.local
yarn install
yarn dev
```

## Variáveis de ambiente

Os valores reais nunca vão para o repositório. Use os arquivos `.env.example` como modelo.

**API** (`backend/digital-store-api/.env`)

| Variável                | Descrição                                                                                                                              |
| ----------------------- | -------------------------------------------------------------------------------------------------------------------------------------- |
| `DATABASE_URL`          | String de conexão do PostgreSQL do Supabase (Project Settings → Database), no formato `postgresql://USUARIO:SENHA@HOST:PORTA/postgres` |
| `PORT`                  | Porta da API (padrão: 4000)                                                                                                            |
| `WEB_ORIGIN`            | URL(s) do front-end liberada(s) no CORS, separadas por vírgula; em desenvolvimento, `http://localhost:3000` também é permitido         |
| `STRIPE_SECRET_KEY`     | Chave secreta do Stripe (modo de teste)                                                                                                |
| `STRIPE_WEBHOOK_SECRET` | Segredo de assinatura do webhook do Stripe                                                                                             |
| `SUPABASE_URL`          | URL do projeto Supabase que hospeda o bucket de imagens                                                                                |
| `SUPABASE_SERVICE_ROLE_KEY` | Chave `service_role` do Supabase; mantenha somente na API e nunca exponha ao front-end                                           |

Crie no Supabase Storage o bucket público `digital-store-products-images` para que as imagens dos produtos possam ser exibidas na loja. A API usa a chave `service_role` somente para enviar e remover arquivos.

**Front-end** (`frontend/digital-store-frontend/.env.local`)

| Variável              | Descrição          |
| --------------------- | ------------------ |
| `NEXT_PUBLIC_API_URL` | URL pública da API |

## Gateway de pagamento

**Stripe Checkout**, usado somente em **modo de teste** (nenhum dinheiro real é movimentado).

### Como a integração funciona

1. O front-end cria o pedido: `POST /orders`.
2. Ao clicar em "Iniciar pagamento", chama `POST /payment/orders/:id/checkout`.
3. A API cria uma sessão do Stripe Checkout para o pedido e devolve `{ url }`.
4. O front-end confere se a URL é `https` do domínio `checkout.stripe.com` e redireciona o usuário.
5. Depois do pagamento, o Stripe devolve o usuário para a aplicação.

As chaves do Stripe ficam apenas nas variáveis de ambiente da API.

## Funcionalidades

- Listagem de produtos com busca
- Página de detalhes do produto
- Cadastro e exclusão de produtos, com validação do formulário
- Upload opcional de até 10 imagens por produto para o bucket público `digital-store-products-images` (máximo de 5 MB por imagem)
- Criação de pedido a partir do produto
- Início do pagamento com redirecionamento ao checkout
- Etapas do fluxo guardadas na URL (`?step=`)
- Interface responsiva, com mensagens de erro e carregamento

**Limitação desta versão:** os dados do comprador (nome e e-mail) ainda são fixos no código, como exemplo.

## Uso de Inteligência Artificial

- **Ferramenta:** Claude (Anthropic), usado por chat.
- **Interface visual:** o código de design da interface foi **gerado com IA**. Isso inclui a aparência e a estrutura dos componentes React com Tailwind (cards, formulário, modal, telas de detalhe e de pedido, cores, gradientes e responsividade).
- **Outras etapas:** apoio no planejamento da arquitetura e do modelo de dados, na pesquisa sobre gateways, em código de apoio do front-end (serviços de API, consultas com TanStack Query, validação de formulários, estado na URL com nuqs) e na depuração de erros (portas, CORS e deploy na Vercel).
- **Finalidade:** ganhar velocidade e apoiar decisões técnicas, sem substituir o entendimento do código.
- **Revisão e validação:** o código gerado foi lido, executado localmente e ajustado por mim. Os problemas encontrados foram investigados e corrigidos. Consigo explicar as decisões técnicas, a arquitetura e as regras de negócio.

## Aplicação hospedada

- Front-end: https://digital-store-red-nu.vercel.app
- API (Render): https://digital-store-6fl4.onrender.com

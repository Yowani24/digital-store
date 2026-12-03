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

| Variável                    | Descrição |
| --------------------------- | --------- |
| `DATABASE_URL`, `DIRECT_URL` | Conexões PostgreSQL usadas pelo Prisma |
| `PORT`                      | Porta da API (padrão: 4000) |
| `CORS_ORIGINS`              | Origens exatas do frontend, separadas por vírgula |
| `STRIPE_SECRET_KEY`         | Chave secreta do Stripe |
| `STRIPE_WEBHOOK_SECRET`     | Segredo de assinatura do webhook Stripe |
| `SUPABASE_URL`              | URL do projeto Supabase |
| `SUPABASE_ANON_KEY`         | Chave pública usada para validar o usuário Supabase |
| `SUPABASE_JWKS_URL`         | Endpoint de chaves públicas JWT; recomendado |
| `SUPABASE_JWT_SECRET`       | Alternativa legada ao JWKS, somente no backend |
| `SUPABASE_SERVICE_ROLE_KEY` | Usada apenas pelo Storage de imagens; mantenha somente na API |

Crie no Supabase Storage o bucket público `digital-store-products-images` para que as imagens dos produtos possam ser exibidas na loja. A API usa a chave `service_role` somente para enviar e remover arquivos.

## Autenticação

A autenticação usa Supabase Auth com e-mail/senha e Google OAuth; a sessão é
mantida em cookies `httpOnly` pelo Next.js e validada pelo NestJS. Consulte
[AUTHENTICATION.md](./AUTHENTICATION.md) para as variáveis, configuração
manual de Supabase/Google, migrações e comandos de validação.

**Front-end** (`frontend/digital-store-frontend/.env.local`)

| Variável                           | Descrição |
| ---------------------------------- | --------- |
| `NEXT_PUBLIC_SUPABASE_URL`         | URL do projeto Supabase |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY`    | Chave pública do Supabase |
| `NEXT_PUBLIC_SITE_URL`             | Origem do frontend, usada nos callbacks |
| `BACKEND_API_URL`                  | URL server-side da API Nest |

## Gateway de pagamento

**Stripe Checkout**, usado somente em **modo de teste** (nenhum dinheiro real é movimentado).

### Como a integração funciona

1. O comprador escolhe a forma de entrega e o endereço; para entrega, o front-end mostra o frete fixo configurado no produto.
2. Ao clicar em **Criar pedido**, a API cria a order com o total calculado e status pendente. Nenhuma sessão Stripe é aberta nessa etapa.
3. Só depois de clicar em **Comprar** para esse pedido, o front-end chama `POST /payment/orders/:id/checkout`.
4. A API cria ou reutiliza uma sessão do Stripe Checkout, valida a URL devolvida e redireciona o usuário.
5. Somente o webhook assinado do Stripe confirma o pagamento e atualiza o pedido para `PAID`. As vendas dos produtos são contabilizadas a partir de pedidos pagos.
6. Pedidos não pagos continuam pendentes; em **Sua conta → Meus pedidos**, o comprador pode clicar em **Comprar** para retomá-los ou **Cancelar pedido**. O cancelamento também expira uma sessão Stripe ainda aberta.

O endereço ativo pode ser cadastrado em **Sua conta** e é armazenado criptografado. Antes de usar essa função, aplique a migration `20261202173000_add_user_shipping_address` ao banco pelo procedimento de migração do ambiente.

### Webhook Stripe

Configure o endpoint `https://<URL-DA-API>/payment/webhooks/stripe` (para
desenvolvimento local, `http://localhost:4000/payment/webhooks/stripe`) para
receber estes eventos:

- `checkout.session.completed`
- `checkout.session.expired`
- `checkout.session.async_payment_succeeded`
- `checkout.session.async_payment_failed`
- `payment_intent.succeeded`
- `payment_intent.payment_failed`

Use o signing secret (`whsec_...`) gerado para esse endpoint como
`STRIPE_WEBHOOK_SECRET` na API. O segredo do Stripe CLI é diferente do segredo
do endpoint cadastrado no Dashboard; configure cada um no ambiente
correspondente. As chaves e o endpoint também precisam estar no mesmo modo
(teste ou produção).

Para testar localmente, instale e autentique o Stripe CLI e execute:

```bash
stripe listen --forward-to http://localhost:4000/payment/webhooks/stripe
```

Copie o `whsec_...` exibido pelo CLI para `STRIPE_WEBHOOK_SECRET` no `.env` da
API e reinicie-a. Faça um pagamento de teste e confirme no Stripe Dashboard que
a entrega do webhook recebeu resposta `200`; em seguida, atualize **Sua conta →
Meus pedidos** e confira se o pedido está como pago.

As chaves do Stripe ficam apenas nas variáveis de ambiente da API.

## Funcionalidades

- Listagem de produtos com busca
- Página de detalhes do produto
- Cadastro e exclusão de produtos, com validação do formulário
- Upload opcional de até 10 imagens por produto para o bucket público `digital-store-products-images` (máximo de 5 MB por imagem)
- Criação do pedido antes do pagamento
- Retomada ou cancelamento de pedidos pendentes
- Início do Stripe Checkout somente após clicar em Comprar
- Etapas do fluxo guardadas na URL (`?step=`)
- Interface responsiva, com mensagens de erro e carregamento

## Uso de Inteligência Artificial

- **Ferramenta:** Claude (Anthropic), usado por chat.
- **Interface visual:** o código de design da interface foi **gerado com IA**. Isso inclui a aparência e a estrutura dos componentes React com Tailwind (cards, formulário, modal, telas de detalhe e de pedido, cores, gradientes e responsividade).
- **Outras etapas:** apoio no planejamento da arquitetura e do modelo de dados, na pesquisa sobre gateways, em código de apoio do front-end (serviços de API, consultas com TanStack Query, validação de formulários, estado na URL com nuqs) e na depuração de erros (portas, CORS e deploy na Vercel).
- **Finalidade:** ganhar velocidade e apoiar decisões técnicas, sem substituir o entendimento do código.
- **Revisão e validação:** o código gerado foi lido, executado localmente e ajustado por mim. Os problemas encontrados foram investigados e corrigidos. Consigo explicar as decisões técnicas, a arquitetura e as regras de negócio.

## Aplicação hospedada

- Front-end: https://digital-store-red-nu.vercel.app
- API (Render): https://digital-store-6fl4.onrender.com

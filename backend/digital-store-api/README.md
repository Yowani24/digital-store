<p align="center">
  <a href="http://nestjs.com/" target="blank"><img src="https://nestjs.com/img/logo-small.svg" width="120" alt="Nest Logo" /></a>
</p>

[circleci-image]: https://img.shields.io/circleci/build/github/nestjs/nest/master?token=abc123def456
[circleci-url]: https://circleci.com/gh/nestjs/nest

  <p align="center">A progressive <a href="http://nodejs.org" target="_blank">Node.js</a> framework for building efficient and scalable server-side applications.</p>
    <p align="center">
<a href="https://www.npmjs.com/~nestjscore" target="_blank"><img src="https://img.shields.io/npm/v/@nestjs/core.svg" alt="NPM Version" /></a>
<a href="https://www.npmjs.com/~nestjscore" target="_blank"><img src="https://img.shields.io/npm/l/@nestjs/core.svg" alt="Package License" /></a>
<a href="https://www.npmjs.com/~nestjscore" target="_blank"><img src="https://img.shields.io/npm/dm/@nestjs/common.svg" alt="NPM Downloads" /></a>
<a href="https://circleci.com/gh/nestjs/nest" target="_blank"><img src="https://img.shields.io/circleci/build/github/nestjs/nest/master" alt="CircleCI" /></a>
<a href="https://discord.gg/G7Qnnhy" target="_blank"><img src="https://img.shields.io/badge/discord-online-brightgreen.svg" alt="Discord"/></a>
<a href="https://opencollective.com/nest#backer" target="_blank"><img src="https://opencollective.com/nest/backers/badge.svg" alt="Backers on Open Collective" /></a>
<a href="https://opencollective.com/nest#sponsor" target="_blank"><img src="https://opencollective.com/nest/sponsors/badge.svg" alt="Sponsors on Open Collective" /></a>
  <a href="https://paypal.me/kamilmysliwiec" target="_blank"><img src="https://img.shields.io/badge/Donate-PayPal-ff3f59.svg" alt="Donate us"/></a>
    <a href="https://opencollective.com/nest#sponsor"  target="_blank"><img src="https://img.shields.io/badge/Support%20us-Open%20Collective-41B883.svg" alt="Support us"></a>
  <a href="https://twitter.com/nestframework" target="_blank"><img src="https://img.shields.io/twitter/follow/nestframework.svg?style=social&label=Follow" alt="Follow us on Twitter"></a>
</p>
  <!--[![Backers on Open Collective](https://opencollective.com/nest/backers/badge.svg)](https://opencollective.com/nest#backer)
  [![Sponsors on Open Collective](https://opencollective.com/nest/sponsors/badge.svg)](https://opencollective.com/nest#sponsor)-->

## Description

[Nest](https://github.com/nestjs/nest) framework TypeScript starter repository.

## Project setup

```bash
$ yarn install
```

## Compile and run the project

```bash
# development
$ yarn run start

# watch mode
$ yarn run start:dev

# production mode
$ yarn run start:prod
```

## Run tests

```bash
# unit tests
$ yarn run test

# e2e tests
$ yarn run test:e2e

# test coverage
$ yarn run test:cov
```

## Store API

Authentication uses Supabase Auth. Nest globally verifies Supabase access-token
signatures and claims, checks the verified account with Supabase, and syncs a
local profile by `authId`. Public catalog/store routes and the Stripe webhook
are explicitly public; buyer, seller, and administrator routes require a
bearer token. Admin routes require the local `ADMIN` role. See the repository
root's `AUTHENTICATION.md` for setup and manual provider configuration.

### Accounts, stores, and products

- `GET /api/v1/me` returns the authenticated local profile.
- `POST /categories` creates a category with `name` and optional `description`;
  `GET /categories` lists categories.
- `POST /stores` creates a store draft. It requires `name`, `legalName`, a
  valid CPF/CNPJ, Brazilian address, and payout details. Legal documents,
  address, and payout details are encrypted at rest; they are not returned by
  owner or public store serializers. The active customer delivery address is
  also encrypted and managed through `GET/PUT /user/shipping-address`. Set
  `STORE_DATA_ENCRYPTION_KEY` to a
  base64-encoded 32-byte key before creating store drafts. Preserve and back up
  this key securely; losing it makes the encrypted details unrecoverable.
  Generate a key with
  `node -e "console.log(require('crypto').randomBytes(32).toString('base64'))"`.
- `GET /stores/mine` lists the authenticated user's stores.
- `PATCH /stores/:id` updates a draft or rejected store. `POST
/stores/:id/submit` sends it for manual review.
- `POST /stores/:id/activate` selects an approved store as active; activating
  another store deactivates the previously selected store. `POST
/stores/:id/deactivate` deactivates it.
- `POST /stores/:id/changes` submits post-approval changes for administrator
  review. The proposed data remains encrypted until an administrator reads or
  reviews it.
- `POST /stores/additional-requests` requests permission for another store.
  `GET /stores/additional-requests` shows its status and review reason. Admin
  approval grants a 30-day window; a user may own at most three stores.
- `GET /stores/public/:slug` and `GET /stores/public/:slug/products` return
  only approved, active stores and their active products.
- Seller endpoints are `GET /stores/:id/products`, `/orders`, `/summary`, and
  `/audit`, and `/change-requests`; the authenticated identity must own the
  store. Order details are scoped to that store.
- Admin review queues are available at `GET /stores/admin/review-queue`,
  `/additional-store-requests`, and `/change-requests`. Store decisions use
  `POST /stores/admin/:id/approve`, `/reject`, `/suspend`, and `/reinstate`.
  Additional-store and post-approval change requests have their own
  `/approve` and `/reject` endpoints under `/stores/admin/...`.
  `GET /stores/admin/:id` and `GET /stores/admin/change-requests/:id` expose
  confidential onboarding/proposed-change details only to administrators.
- `POST /product` creates a product for an authenticated user's approved,
  active store and requires `storeId` and `categoryId`; products cannot be
  transferred between stores. Product update and deactivation are owner-scoped.
- `POST /order` requires `productId` and fulfillment details; the buyer is
  derived from the authenticated identity. Buyers can only list, view, remove,
  and pay for their own orders.
- `POST /payment/orders/:id/checkout` starts payment for an order, which is
  associated with its user.
- `POST /product/:id/reviews` accepts a `rating` from 1 to 5 and an optional
  `comment`; the user ID is taken from the authenticated identity. A user can
  submit one review per product.
- `GET /product/analytics/best-selling` lists active products ordered by paid
  sales; `GET /product/analytics/top-rated` lists active products ordered by
  average rating.
- `GET /product/:id/related` suggests active products in the same category.
  Analytics and related-product endpoints accept an optional `limit` from 1
  through 100.

Store approval is manual. Legacy products are associated with draft stores by
the migration and remain hidden until their sellers complete onboarding and
receive approval. Migrations are added but have not been applied to a database.

## Deployment

When you're ready to deploy your NestJS application to production, there are some key steps you can take to ensure it runs as efficiently as possible. Check out the [deployment documentation](https://docs.nestjs.com/deployment) for more information.

If you are looking for a cloud-based platform to deploy your NestJS application, check out [Mau](https://mau.nestjs.com), our official platform for deploying NestJS applications on AWS. Mau makes deployment straightforward and fast, requiring just a few simple steps:

```bash
$ yarn install -g @nestjs/mau
$ mau deploy
```

With Mau, you can deploy your application in just a few clicks, allowing you to focus on building features rather than managing infrastructure.

## Observability

In production applications, observability is essential for understanding how your system behaves, detecting issues early, and maintaining reliable performance.

[NestJS Observe](https://observe.nestjs.com) automatically instruments your NestJS application, giving you deep visibility into your system with minimal setup:

- **Distributed tracing:** Follow requests across services and understand how they flow through your system.
- **Waterfall analysis:** Visualize request execution and identify slow operations, bottlenecks, and unexpected delays.
- **Performance analysis:** Analyze application performance in real time and quickly pinpoint areas that need optimization.
- **Metrics:** Track key application and infrastructure metrics to understand system health and performance trends.
- **Logging:** Centralize and correlate logs with traces and other telemetry to make debugging easier.
- **Error tracking:** Detect errors quickly and investigate their root causes with the surrounding context.
- **SLA monitoring:** Track service-level objectives and identify when your application is approaching or exceeding defined thresholds.
- **Alarms and alerts:** Set up alerts for critical errors, performance degradation, SLA violations, and other anomalies so your team can react quickly.

This project is already instrumented. To connect it, run this and approve the code it prints at [observe.nestjs.com/link](https://observe.nestjs.com/link) - signing up for free if you have no account:

```bash
$ npx @nestjs/observe link
```

It writes the app key and secret into `.env` and makes every `nest start` script (`start`, `start:dev`, `start:debug`) load it. In production, set `OBSERVE_APP_KEY` and `OBSERVE_APP_SECRET` in the environment instead.

Or do it by hand: create an application and an API key at [observe.nestjs.com](https://observe.nestjs.com), and set the pair as `OBSERVE_APP_KEY` and `OBSERVE_APP_SECRET` in the environment the app runs in.

The free plan needs no payment details and covers 300,000 events a month. You can also browse the [live demo](https://www.observe-demo.nestjs.com/dashboard) first - the whole dashboard over a busy service's data, with nothing to install.

## Resources

Check out a few resources that may come in handy when working with NestJS:

- Visit the [NestJS Documentation](https://docs.nestjs.com) to learn more about the framework.
- For questions and support, please visit our [Discord channel](https://discord.gg/G7Qnnhy).
- To dive deeper and get more hands-on experience, check out our official video [courses](https://courses.nestjs.com/).
- Deploy your application to AWS with the help of [NestJS Mau](https://mau.nestjs.com) in just a few clicks.
- Auto-instrument your application with [NestJS Observe](https://observe.nestjs.com). Distributed tracing, metrics, and logging made easy. Error tracking and performance monitoring for your NestJS applications.
- Visualize your application graph and interact with the NestJS application in real-time using [NestJS Devtools](https://devtools.nestjs.com).
- Need help with your project (part-time to full-time)? Check out our official [enterprise support](https://enterprise.nestjs.com).
- To stay in the loop and get updates, follow us on [X](https://x.com/nestframework) and [LinkedIn](https://linkedin.com/company/nestjs).
- Looking for a job, or have a job to offer? Check out our official [Jobs board](https://jobs.nestjs.com).

## Support

Nest is an MIT-licensed open source project. It can grow thanks to the sponsors and support by the amazing backers. If you'd like to join them, please [read more here](https://docs.nestjs.com/support).

## Stay in touch

- Author - [Kamil Myśliwiec](https://twitter.com/kammysliwiec)
- Website - [https://nestjs.com](https://nestjs.com/)
- Twitter - [@nestframework](https://twitter.com/nestframework)

## License

Nest is [MIT licensed](https://github.com/nestjs/nest/blob/master/LICENSE).

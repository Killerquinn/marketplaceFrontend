# Abene frontend

React + TypeScript storefront for the Abene key marketplace. It needs the Go backend from `marketplaceBackend`.

## Run everything with Docker

Compose is in the backend repository and builds this one too. See its [README](https://github.com/Killerquinn/marketplaceBackend#run-with-docker).

## Run for development

```bash
npm install
npm run dev        # http://localhost:5173, sends /api to http://localhost:8080
API_URL=http://localhost:9000 npm run dev   # another backend address
```

Locally the backend doesn't send emails: codes and login links are in its log, or on the page with `APP_DEMO_MODE=true`.
The demo box is only for reviewers, not a real auth flow. It appears when the response has `demo_code` or `demo_link`, so there is no setting for it here.
Use Chrome or Firefox. The session cookie is `Secure`, and Safari refuses such cookies on `http://localhost`.

## Test

```bash
npm test           # unit tests
npm run lint
npm run e2e        # the whole purchase in a real browser
```

`npm run e2e` starts a temporary Postgres and the backend by itself. It needs the Postgres programs, Go, and `../marketplaceBackend` (or `BACKEND_DIR`).
The first time, also run `npx playwright install chromium`.

## Structure

| Folder | Content |
|---|---|
| `src/api` | requests, types that mirror the backend's DTOs, cart and session hooks |
| `src/lib` | code without UI: guest cart, prices, store URL, toasts |
| `src/components`, `src/layouts`, `src/pages` | UI, one file per page |
| `src/index.css` | the theme: every color is defined here |

## Decisions

- **Who is logged in.** The cookie is `HttpOnly` and no endpoint returns the user, so `GET /api/cart` decides: 200 is a user, 401 is a guest. That is also why the account icon shows no name.
- **Guest cart.** Only this lives in `localStorage`. Prices and stock are loaded again from the product pages, the stored ones are just a preview.
- **Merging.** Every open tab notices a login. A browser lock lets one tab merge the guest cart, otherwise the quantities would double.
- **Login link.** It opens in a new tab, so the first tab checks for the session every 3 seconds and then continues to the page in its own `?next=`. The link is used only after a click, because email scanners open links too.
- **Paying on the order page.** Placing an order empties the cart, so a refresh at checkout would lose the order. `/orders/:id` has the timer and the pay button, and later the keys.
- **Declined payment.** The backend doesn't restore the cart, so the order's items are merged back into it.
- **Homepage.** It shows the blocks the API sends, in that order. A missing block leaves no gap. If there are none, it links to the store, and a failed request can be tried again.
- **Banners.** The first one starts open, the others are folded. Hovering or focusing one opens it, and it stays open. Without a mouse, the first tap opens a banner and the second follows its link. The API's `size` isn't used, because every banner can be open.
- **Store URL.** It uses the API's own parameters, with prices in cents, so banner links work and every view can be shared. "Load more" fits the API's cursors, which have no page numbers.

## Limits of the API

- An unpaid order can't be cancelled. The user pays it or waits up to 15 minutes.
- The homepage blocks have no "See all" link, so none is shown.
- The mock payment is never declined. The test fakes that answer.

## Deploy

On Vercel: import this repository and keep the suggested settings. [vercel.json](vercel.json) sends `/api/*` to the backend on Render, so the cookie stays on one domain, and answers every other path with `index.html`.

- If Render gave the backend another address than `abene-api.onrender.com`, change it in `vercel.json`.
- Set `APP_OPTIONS_FRONTEND_URL` in Render to the address of the site, because login links start with it.

`Dockerfile` and `nginx.conf` do the same for Docker.

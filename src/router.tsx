import { Outlet, ScrollRestoration, createBrowserRouter } from 'react-router'
import { useMergeGuestCart } from './api/cart'
import { Toaster } from './components/Toaster'
import { Message } from './components/ui'
import { CartPage } from './pages/CartPage'
import { NotFoundPage } from './pages/NotFoundPage'
import { ProductPage } from './pages/ProductPage'
import { StorePage } from './pages/StorePage'

function Root() {
  useMergeGuestCart()
  return (
    <>
      <Outlet />
      <Toaster />
      <ScrollRestoration />
    </>
  )
}

function Crash() {
  return (
    <Message title="Something went wrong" text="Please reload the page.">
      <a href="/" className="font-bold text-accent underline">
        Go to the homepage
      </a>
    </Message>
  )
}

export const router = createBrowserRouter([
  {
    element: <Root />,
    errorElement: <Crash />,
    children: [
      { path: '/store', element: <StorePage /> },
      { path: '/product/:slug', element: <ProductPage /> },
      { path: '/cart', element: <CartPage /> },
      { path: '*', element: <NotFoundPage /> },
    ],
  },
])

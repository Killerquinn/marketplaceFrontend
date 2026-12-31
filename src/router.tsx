import { Outlet, ScrollRestoration, createBrowserRouter } from 'react-router'
import { useMergeGuestCart } from './api/cart'
import { Toaster } from './components/Toaster'
import { Message } from './components/ui'
import { CartPage } from './pages/CartPage'
import { CheckoutPage } from './pages/CheckoutPage'
import { HomePage } from './pages/HomePage'
import { LoginPage } from './pages/LoginPage'
import { MagicPage } from './pages/MagicPage'
import { NotFoundPage } from './pages/NotFoundPage'
import { OrderPage } from './pages/OrderPage'
import { OrdersPage } from './pages/OrdersPage'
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
      { path: '/', element: <HomePage /> },
      { path: '/store', element: <StorePage /> },
      { path: '/product/:slug', element: <ProductPage /> },
      { path: '/cart', element: <CartPage /> },
      { path: '/checkout', element: <CheckoutPage /> },
      { path: '/login', element: <LoginPage /> },
      { path: '/auth/magic', element: <MagicPage /> },
      { path: '/orders', element: <OrdersPage /> },
      { path: '/orders/:id', element: <OrderPage /> },
      { path: '*', element: <NotFoundPage /> },
    ],
  },
])

import { ButtonLink, Message } from '../components/ui'
import { FullLayout } from '../layouts/FullLayout'

export function NotFoundPage() {
  return (
    <FullLayout>
      <Message title="Page not found" text="The link may be old or mistyped.">
        <ButtonLink to="/store">Go to the store</ButtonLink>
      </Message>
    </FullLayout>
  )
}

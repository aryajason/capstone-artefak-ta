import Button from '../../components/Button.tsx'
import ErrorScreen from '../../components/ErrorScreen.tsx'

export default function NotFoundPage() {
  return (
    <main className="min-h-screen">
      <ErrorScreen
        code="404"
        title="Page not found"
        message="The page you're looking for doesn't exist."
        action={<Button to="/">Go to the home page</Button>}
      />
    </main>
  )
}

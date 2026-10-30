import { homePaths } from '../../auth/redirect.ts'
import { useSession } from '../../auth/sessionContext.ts'
import Button from '../../components/Button.tsx'
import ErrorScreen from '../../components/ErrorScreen.tsx'
import { roleLabels } from '../../types/index.ts'

// Shown inside the user's own layout when they open a page meant for another role.
export default function ForbiddenPage() {
  const { user } = useSession()

  return (
    <ErrorScreen
      code="403"
      title="You don't have access to this page"
      message={
        user
          ? `This page isn't available to your role (${roleLabels[user.role]}).`
          : "This page isn't available to your role."
      }
      action={<Button to={user ? homePaths[user.role] : '/'}>Go to your dashboard</Button>}
    />
  )
}

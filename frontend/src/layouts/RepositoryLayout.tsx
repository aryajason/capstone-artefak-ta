import { useSession } from '../auth/sessionContext.ts'
import AppLayout from './AppLayout.tsx'
import PublicLayout from './PublicLayout.tsx'

// The repository is open to everyone. Logged-in users see it inside their own sidebar layout;
// visitors get the public header.
export default function RepositoryLayout() {
  const { user } = useSession()
  return user ? <AppLayout /> : <PublicLayout />
}

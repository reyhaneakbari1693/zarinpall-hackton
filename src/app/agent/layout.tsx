import { AuthGuard } from '../../components/auth/AuthGuard';

export default function AgentLayout({ children }: { children: React.ReactNode }) {
  return <AuthGuard role="merchant">{children}</AuthGuard>;
}

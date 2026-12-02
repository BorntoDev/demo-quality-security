import { redirectToHome } from '@/features/auth/session.server';

/** "/" sends users to their role's home page (or to /login). */
export default async function HomePage() {
  await redirectToHome();
}

import { useEffect } from 'react';
import { useRouter } from 'next/router';

// Legacy path: keep redirecting any /visitor traffic to the new /register page.
export default function VisitorRedirect() {
  const router = useRouter();

  useEffect(() => {
    router.replace('/register');
  }, [router]);

  return null;
}

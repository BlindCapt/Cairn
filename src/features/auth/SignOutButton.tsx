import { useState } from 'react';
import { Button } from '@/shared/ui';
import { useAuth } from './useAuth';

export function SignOutButton() {
  const { signOut } = useAuth();
  const [pending, setPending] = useState(false);

  async function handleClick() {
    setPending(true);
    try {
      await signOut();
    } finally {
      setPending(false);
    }
  }

  return (
    <Button onClick={handleClick} pending={pending}>
      Se déconnecter
    </Button>
  );
}

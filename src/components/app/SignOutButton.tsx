'use client'

import { useTransition } from 'react'
import { Button } from '@/components/ui/Button'
import { signOutAction } from '@/lib/actions/auth'

interface SignOutButtonProps {
  readonly variant?: 'ghost' | 'primary'
}

export function SignOutButton({ variant = 'ghost' }: SignOutButtonProps) {
  const [isPending, startTransition] = useTransition()

  return (
    <Button
      type="button"
      variant={variant}
      disabled={isPending}
      onClick={() => startTransition(() => void signOutAction())}
      data-testid="signout-button"
    >
      {isPending ? 'Saindo…' : 'Sair'}
    </Button>
  )
}

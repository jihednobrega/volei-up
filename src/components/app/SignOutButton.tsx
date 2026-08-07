'use client'

import { useTransition } from 'react'
import { Button } from '@/components/ui/Button'
import { signOutAction } from '@/lib/actions/auth'

interface SignOutButtonProps {
  readonly variant?: 'ghost' | 'ghost-inverse' | 'primary'
  readonly 'data-testid'?: string
}

export function SignOutButton({
  variant = 'ghost',
  'data-testid': testId = 'signout-button',
}: SignOutButtonProps) {
  const [isPending, startTransition] = useTransition()

  return (
    <Button
      type="button"
      variant={variant}
      disabled={isPending}
      onClick={() => startTransition(() => void signOutAction())}
      data-testid={testId}
    >
      {isPending ? 'Saindo…' : 'Sair'}
    </Button>
  )
}

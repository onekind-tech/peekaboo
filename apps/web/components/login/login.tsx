'use client';

import { PeekingEyes, type EyesState } from '@/components/brand/eyes';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Text } from '@/components/ui/text';
import { useSignIn } from '@onekind/peekaboo-api-client/react';
import { Time } from '@onekind/peekaboo-shared';
import { EyeIcon, EyeOffIcon } from 'lucide-react';
import { useRouter } from 'next/navigation';
import { useState } from 'react';

const MESSAGES: Record<number, string> = {
  401: 'Wrong password. Check it and try again.',
  429: 'Too many attempts. Try again in 1 minute.',
};

export function Login() {
  const router = useRouter();
  const signIn = useSignIn();
  const [password, setPassword] = useState('');
  const [shown, setShown] = useState(false);
  const status = signIn.error?.status;
  const locked = status === 429;

  let eyes: EyesState = 'open';
  if (locked || (password && !shown)) eyes = 'shut';
  else if (status && !password) eyes = 'side';

  const submit = () =>
    signIn.mutate(password, {
      onSuccess: () => router.push('/sites'),
      onError: (error) => {
        setPassword('');
        if (error.status === 429) setTimeout(signIn.reset, Time.MINUTE);
      },
    });

  return (
    <main className="flex min-h-dvh flex-col items-center overflow-hidden bg-login-ground px-6">
      <form
        className="my-auto flex w-full max-w-[360px] flex-col gap-3 py-12"
        onSubmit={(event) => {
          event.preventDefault();
          submit();
        }}
      >
        <Text as="h1" variant="wordmark" className="mb-3">
          peekaboo
        </Text>
        <Text as="label" htmlFor="password" variant="section">
          Password
        </Text>
        <div className="relative">
          <Input
            id="password"
            type={shown ? 'text' : 'password'}
            autoComplete="current-password"
            required
            disabled={locked}
            aria-invalid={status === 401}
            aria-describedby="password-note"
            className="h-12 pr-13 border-foreground text-[16px] desk:h-12"
            value={password}
            onChange={(event) => setPassword(event.target.value)}
          />
          <Button
            variant="ghost"
            size="icon"
            aria-label="Show password"
            aria-pressed={shown}
            disabled={locked}
            onClick={() => setShown(!shown)}
            className="absolute top-0.5 right-0.5 size-11 text-muted-foreground"
          >
            {shown ? <EyeOffIcon /> : <EyeIcon />}
          </Button>
        </div>
        <Button
          type="submit"
          disabled={locked || signIn.isPending}
          className="h-12 bg-login-eyes text-[16px] text-white hover:bg-login-eyes/85 desk:h-12 dark:text-brand-foreground"
        >
          Sign in
        </Button>
        <div id="password-note" className="min-h-12">
          {status !== undefined && (
            <Text as="p" variant="section" role="alert">
              {MESSAGES[status] ?? 'Signing in did not work. Try again.'}
            </Text>
          )}
        </div>
      </form>
      <div className="w-[min(720px,92vw)] shrink-0">
        <PeekingEyes state={eyes} />
      </div>
    </main>
  );
}

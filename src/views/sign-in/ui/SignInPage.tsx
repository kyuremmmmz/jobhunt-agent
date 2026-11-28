import { SignIn } from '@clerk/nextjs';

export function SignInPage() {
  return (
    <main className="flex min-h-screen flex-col items-center justify-center gap-6 bg-background px-4 py-10">
      <h1 className="text-[28px] leading-9 font-[650] tracking-[-0.01em] text-foreground">
        Job Hunt Agent
      </h1>
      <SignIn
        appearance={{
          variables: {
            colorPrimary: 'var(--primary)',
            colorForeground: 'var(--foreground)',
            colorBackground: 'var(--card)',
            fontFamily: 'var(--font-geist-sans), ui-sans-serif, system-ui, sans-serif',
          },
        }}
      />
    </main>
  );
}

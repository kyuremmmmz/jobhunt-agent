import { clerkMiddleware } from '@clerk/nextjs/server';
import { NextResponse } from 'next/server';
import { decideAccess, SIGN_IN_PATH } from '@/shared/lib/decideAccess';

export default clerkMiddleware(
  async (auth, request) => {
    const { userId, redirectToSignIn } = await auth();
    const decision = decideAccess({
      path: request.nextUrl.pathname,
      userId,
      ownerId: process.env.OWNER_CLERK_USER_ID,
    });

    switch (decision) {
      case 'allow':
        return NextResponse.next();
      case 'sign-in':
        return redirectToSignIn({ returnBackUrl: request.url });
      case 'unauthorized':
        return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
      case 'forbidden':
        return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
      default: {
        const unhandled: never = decision;
        throw new Error(`Unhandled access decision: ${unhandled}`);
      }
    }
  },
  { signInUrl: SIGN_IN_PATH },
);

export const config = {
  matcher: [
    // Skip Next.js internals and static files, unless found in search params
    '/((?!_next|[^?]*\\.(?:html?|css|js(?!on)|jpe?g|webp|png|gif|svg|ttf|woff2?|ico|csv|docx?|xlsx?|zip|webmanifest)).*)',
    // Always run for API routes
    '/(api|trpc)(.*)',
  ],
};

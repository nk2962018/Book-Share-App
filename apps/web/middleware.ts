import { NextResponse } from 'next/server';
import type { NextRequest } from 'next/request';
import { verifyToken } from './lib/auth';

export async function middleware(request: NextRequest) {
  const token = request.headers.get('authorization')?.split(' ')[1];

  if (!token) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  const decoded = verifyToken(token);

  if (!decoded) {
    return NextResponse.json({ error: 'Invalid token' }, { status: 401 });
  }

  // Pass user info in headers or context if needed
  const response = NextResponse.next();
  response.headers.set('x-user-id', decoded.userId);
  response.headers.set('x-user-role', decoded.role);
  
  return response;
}

export const config = {
  matcher: [
    '/api/books/:path*',
    '/api/transactions/:path*',
    '/api/chat/:path*',
    '/api/users/me/:path*',
  ],
};

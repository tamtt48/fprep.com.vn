import { NextResponse, NextRequest } from 'next/server';
import { sanitizeNextPath } from '@/lib/authRedirect';

const FALLBACK_JWT_SECRET = 'fprep-lms-jwt-secret-secure-2026';

function base64UrlToUint8Array(base64Url: string): Uint8Array {
  const padded = base64Url.replace(/-/g, '+').replace(/_/g, '/') + '='.repeat((4 - (base64Url.length % 4)) % 4);
  const raw = atob(padded);
  const bytes = new Uint8Array(raw.length);
  for (let i = 0; i < raw.length; i++) {
    bytes[i] = raw.charCodeAt(i);
  }
  return bytes;
}

// Giải mã JWT payload thuần (có padding Base64Url) để chạy được trên cả Edge & Node Runtime
function decodeJwtPayload(token: string) {
  try {
    const parts = token.split('.');
    if (parts.length !== 3) return null;
    const payload = parts[1];

    // Base64Url sang Base64 kèm padding
    const base64 = payload.replace(/-/g, '+').replace(/_/g, '/') + '='.repeat((4 - (payload.length % 4)) % 4);
    const rawData = atob(base64);

    // Xử lý ký tự Unicode tiếng Việt
    const utf8Data = rawData
      .split('')
      .map((c) => '%' + ('00' + c.charCodeAt(0).toString(16)).slice(-2))
      .join('');

    return JSON.parse(decodeURIComponent(utf8Data));
  } catch {
    return null;
  }
}

// Xác thực chữ ký HS256 bằng Web Crypto để tránh redirect lặp khi cookie cũ sai khoá JWT_SECRET
async function verifyJwtSignatureAndDecode(token: string) {
  try {
    const parts = token.split('.');
    if (parts.length !== 3) return null;
    const [headerB64, payloadB64, signatureB64] = parts;

    const secret = process.env.SUPABASE_JWT_SECRET || FALLBACK_JWT_SECRET;
    const encoder = new TextEncoder();
    const key = await crypto.subtle.importKey(
      'raw',
      encoder.encode(secret),
      { name: 'HMAC', hash: 'SHA-256' },
      false,
      ['verify']
    );

    const data = encoder.encode(`${headerB64}.${payloadB64}`);
    const signature = base64UrlToUint8Array(signatureB64);
    const isValid = await crypto.subtle.verify('HMAC', key, signature as BufferSource, data);
    if (!isValid) return null;

    return decodeJwtPayload(token);
  } catch {
    return null;
  }
}

export async function proxy(request: NextRequest) {
  const tokenCookie = request.cookies.get('supabase-jwt');
  const token = tokenCookie?.value;
  
  const { pathname, search } = request.nextUrl;
  const fullPath = `${pathname}${search || ''}`;
  const buildLoginRedirectUrl = () => {
    const loginUrl = new URL('/', request.url);
    const safeNext = sanitizeNextPath(fullPath);
    if (safeNext) {
      loginUrl.searchParams.set('next', safeNext);
    }
    return loginUrl;
  };
  
  // 1. Nếu người dùng chưa đăng nhập
  if (!token) {
    // Nếu cố gắng vào dashboard, chuyển hướng về Landing Page (Trang chủ) kèm đường dẫn đích
    if (pathname.startsWith('/dashboard')) {
      return NextResponse.redirect(buildLoginRedirectUrl());
    }
    return NextResponse.next();
  }

  // 2. Nếu đã có token, xác thực cả chữ ký HS256 lẫn thời hạn
  const payload = await verifyJwtSignatureAndDecode(token);
  
  // Token không hợp lệ, sai chữ ký hoặc đã hết hạn -> luôn xóa cookie ở cả / và /dashboard để tránh vòng lặp redirect
  if (!payload || !payload.sub || !payload.role || (payload.exp && Date.now() >= payload.exp * 1000)) {
    if (pathname.startsWith('/dashboard')) {
      const response = NextResponse.redirect(buildLoginRedirectUrl());
      response.cookies.delete('supabase-jwt');
      return response;
    }
    const response = NextResponse.next();
    response.cookies.delete('supabase-jwt');
    return response;
  }

  const role = payload.role as 'student' | 'teacher' | 'admin' | 'head_of_department';
  const targetDashboardRole = role === 'head_of_department' ? 'teacher' : role;

  // 3. Nếu đang ở trang chủ (Landing Page) mà đã đăng nhập, ưu tiên chuyển thẳng tới link đề (?next=...) hoặc Dashboard tương ứng
  if (pathname === '/') {
    const safeNext = sanitizeNextPath(request.nextUrl.searchParams.get('next'));
    if (safeNext) {
      return NextResponse.redirect(new URL(safeNext, request.url));
    }
    return NextResponse.redirect(new URL(`/dashboard/${targetDashboardRole}`, request.url));
  }

  // 4. Bảo vệ định tuyến dựa trên vai trò (Role-based Authorization)
  // Tài khoản Admin được phép truy cập cả 3 khu vực (/admin, /teacher, /student) để kiểm tra và vận hành toàn hệ thống
  const isTeacherExamPreview =
    pathname.startsWith('/dashboard/student/exams/') &&
    pathname !== '/dashboard/student/exams' &&
    (role === 'teacher' || role === 'head_of_department' || role === 'admin');

  if (pathname.startsWith('/dashboard/student') && role !== 'student' && role !== 'admin' && !isTeacherExamPreview) {
    return NextResponse.redirect(new URL(`/dashboard/${targetDashboardRole}`, request.url));
  }
  
  if (pathname.startsWith('/dashboard/teacher') && role !== 'teacher' && role !== 'head_of_department' && role !== 'admin') {
    return NextResponse.redirect(new URL(`/dashboard/${targetDashboardRole}`, request.url));
  }

  if (pathname.startsWith('/dashboard/admin/users')) {
    if (role !== 'admin' && role !== 'head_of_department') {
      return NextResponse.redirect(new URL(`/dashboard/${targetDashboardRole}`, request.url));
    }
  } else if (pathname.startsWith('/dashboard/admin') && role !== 'admin') {
    return NextResponse.redirect(new URL(`/dashboard/${targetDashboardRole}`, request.url));
  }

  return NextResponse.next();
}

// Chỉ áp dụng middleware cho Landing Page và các trang Dashboard
export const config = {
  matcher: ['/', '/dashboard/:path*'],
};

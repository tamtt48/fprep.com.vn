import type { Metadata } from "next";
import localFont from "next/font/local";
import "./globals.css";
import { AuthProvider } from "@/lib/auth-context";
import { Suspense } from "react";
import RouteProgressBar from "@/components/RouteProgressBar";

const googleSans = localFont({
  src: [
    {
      path: "./fonts/GoogleSans-VariableFont_GRAD,opsz,wght.ttf",
      style: "normal",
    },
    {
      path: "./fonts/GoogleSans-Italic-VariableFont_GRAD,opsz,wght.ttf",
      style: "italic",
    },
  ],
  variable: "--font-google-sans",
  display: "swap",
});

export const metadata: Metadata = {
  title: "LMS FPT School Cần Thơ | Hệ thống Tự học Khối 12",
  description: "Nền tảng học tập trực tuyến hiện đại, trực quan dành riêng cho học sinh Khối 12 tự học tại THPT FPT Cần Thơ. Một sản phẩm của Tổ Tự Nhiên - Trường THPT FPT Cần Thơ.",
  keywords: "LMS, FPT School Cần Thơ, Khối 12, Tự học, THPT FPT, Tổ Tự Nhiên",
  authors: [{ name: "Tổ Tự Nhiên - Trường THPT FPT Cần Thơ" }, { name: "Trần Ngọc Minh Thông" }],
  icons: {
    icon: "/favicon.png",
    apple: "/favicon.png",
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="vi"
      className={`${googleSans.variable} min-h-screen antialiased`}
      suppressHydrationWarning
    >
      <head>
        <link
          rel="stylesheet"
          href="https://cdn.jsdelivr.net/npm/katex@0.16.8/dist/katex.min.css"
          crossOrigin="anonymous"
        />
        <script
          dangerouslySetInnerHTML={{
            __html: `
              // Bỏ qua cảnh báo hydration do tiện ích trình duyệt (Bitwarden bis_skin_checked) chèn vào DOM
              (function() {
                if (typeof window !== 'undefined') {
                  var origError = console.error;
                  console.error = function() {
                    var msg = arguments[0];
                    if (typeof msg === 'string' && (msg.indexOf('bis_skin_checked') !== -1 || msg.indexOf('hydration-mismatch') !== -1)) {
                      return;
                    }
                    origError.apply(console, arguments);
                  };
                }
              })();
            `,
          }}
        />
      </head>
      <body className="min-h-screen flex flex-col font-sans bg-background text-foreground" suppressHydrationWarning>
        <Suspense fallback={null}>
          <RouteProgressBar />
        </Suspense>
        <AuthProvider>
          {children}
        </AuthProvider>
      </body>
    </html>
  );
}

'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { 
  Shield, 
  User, 
  ArrowRight, 
  CheckCircle2,
  Lock,
  Zap,
  Globe
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { authClient } from '@/lib/auth';

export default function HomePage() {
  const router = useRouter();
  const [user, setUser] = useState<{ email: string; name?: string } | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    const checkAuth = async () => {
      try {
        const session = await authClient.getSession();
        if (session.data?.user) {
          setUser({
            email: session.data.user.email || '',
            name: session.data.user.name || '',
          });
        }
      } catch (error) {
        console.error('Auth check error:', error);
      } finally {
        setIsLoading(false);
      }
    };

    checkAuth();
  }, []);

  if (isLoading) {
    return (
      <div className="min-h-screen w-full flex items-center justify-center bg-white">
        <div className="flex items-center gap-3">
          <div className="w-6 h-6 border-2 border-blue-900 border-t-transparent rounded-full animate-spin" />
          <span className="text-slate-600">로딩 중...</span>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen w-full flex bg-white">
      {/* Left Side - Branding (Desktop) */}
      <div className="hidden lg:flex lg:w-1/2 bg-slate-50 flex-col justify-between p-12 relative overflow-hidden">
        {/* Background Pattern */}
        <div className="absolute inset-0 opacity-[0.02]">
          <div className="absolute inset-0" style={{
            backgroundImage: `url("data:image/svg+xml,%3Csvg width='60' height='60' viewBox='0 0 60 60' xmlns='http://www.w3.org/2000/svg'%3E%3Cg fill='none' fill-rule='evenodd'%3E%3Cg fill='%23000000' fill-opacity='1'%3E%3Cpath d='M36 34v-4h-2v4h-4v2h4v4h2v-4h4v-2h-4zm0-30V0h-2v4h-4v2h4v4h2V6h4V4h-4zM6 34v-4H4v4H0v2h4v4h2v-4h4v-2H6zM6 4V0H4v4H0v2h4v4h2V6h4V4H6z'/%3E%3C/g%3E%3C/g%3E%3C/svg%3E")`,
          }} />
        </div>

        {/* Top Section */}
        <div className="relative z-10">
          <Link href="/" className="flex items-center gap-3">
            <div className="w-10 h-10 bg-blue-900 rounded-lg flex items-center justify-center">
              <Shield className="w-5 h-5 text-white" />
            </div>
            <span className="text-xl font-bold text-slate-900">간편한 인증</span>
          </Link>
        </div>

        {/* Middle Section */}
        <div className="relative z-10 max-w-md">
          <h2 className="text-3xl font-bold text-slate-900 mb-4 leading-tight">
            안전하고 편리한<br />
            인증 서비스
          </h2>
          <p className="text-slate-600 text-lg leading-relaxed">
            최고 수준의 보안 시스템으로<br />
            안전한 인증을 제공합니다
          </p>

          {/* Feature List */}
          <div className="mt-8 space-y-4">
            {[
              '은행권 수준의 보안 시스템',
              '24/7 실시간 모니터링',
              '간편한 생체인증 로그인',
            ].map((feature, index) => (
              <div key={index} className="flex items-center gap-3">
                <CheckCircle2 className="w-5 h-5 text-blue-700 flex-shrink-0" />
                <span className="text-slate-700">{feature}</span>
              </div>
            ))}
          </div>
        </div>

        {/* Bottom Section */}
        <div className="relative z-10">
          <p className="text-sm text-slate-500">
            © 2025 간편한 인증. All rights reserved.
          </p>
        </div>
      </div>

      {/* Right Side - Main Content */}
      <div className="w-full lg:w-1/2 flex items-center justify-center p-6 sm:p-12 relative">
        <div className="w-full max-w-[420px]">
          {/* Mobile Logo */}
          <div className="lg:hidden flex items-center justify-center gap-3 mb-8">
            <div className="w-10 h-10 bg-blue-900 rounded-lg flex items-center justify-center">
              <Shield className="w-5 h-5 text-white" />
            </div>
            <span className="text-xl font-bold text-slate-900">간편한 인증</span>
          </div>

          {/* Main Card */}
          <div className="bg-white" style={{ marginTop: '4.25rem' }}>

            {/* Header */}
            <div className="text-center mb-8">
              <h1 className="text-2xl sm:text-3xl font-bold text-slate-900 mb-12">
                {user ? (
                  <>
                    환영합니다,
                    <br />
                    <span className="bg-gradient-to-r from-blue-700 to-blue-900 bg-clip-text text-transparent">
                      {user.name || user.email.split('@')[0]}님!
                    </span>
                  </>
                ) : (
                  <>
                    안전하고 간편한
                    <br />
                    <span className="bg-gradient-to-r from-blue-700 to-blue-900 bg-clip-text text-transparent">
                      인증 시스템
                    </span>
                  </>
                )}
              </h1>
              <p className="text-slate-600 mb-8">
                {user 
                  ? '계정 설정을 관리하고 세션을 확인하세요.' 
                  : '최신 보안 기술로 안전한 인증을 제공합니다.'}
              </p>
            </div>

            {/* Feature Cards */}
            {!user && (
              <div className="space-y-3 mb-8">
                {[
                  {
                    icon: Lock,
                    title: '안전한 인증',
                    description: 'Neon Auth를 활용한 최신 보안 기술',
                  },
                  {
                    icon: Zap,
                    title: '빠른 로그인',
                    description: '이메일과 비밀번호로 간편하게',
                  },
                  {
                    icon: Globe,
                    title: '세션 관리',
                    description: '모든 기기의 세션을 한눈에',
                  },
                ].map((feature, index) => (
                  <div 
                    key={index}
                    className="flex items-start gap-4 p-4 bg-slate-50 rounded-xl border border-slate-100"
                  >
                    <div className="w-10 h-10 bg-blue-50 rounded-lg flex items-center justify-center flex-shrink-0">
                      <feature.icon className="w-5 h-5 text-blue-700" />
                    </div>
                    <div>
                      <h3 className="font-semibold text-slate-900 mb-1">
                        {feature.title}
                      </h3>
                      <p className="text-sm text-slate-600">
                        {feature.description}
                      </p>
                    </div>
                  </div>
                ))}
              </div>
            )}

            {/* CTA Buttons */}
            <div className="space-y-3">
              {user ? (
                <>
                  <Link href="/account">
                    <Button 
                      className="w-full h-12 bg-blue-900 hover:bg-blue-800 text-white font-semibold rounded-lg transition-all flex items-center justify-center gap-2"
                    >
                      <User className="w-5 h-5" />
                      계정 관리
                      <ArrowRight className="w-4 h-4" />
                    </Button>
                  </Link>
                  <Link href="/auth">
                    <Button 
                      variant="outline"
                      className="w-full h-12 border-slate-300 hover:bg-slate-50 font-semibold rounded-lg transition-all"
                    >
                      로그아웃
                    </Button>
                  </Link>
                </>
              ) : (
                <>
                  <Link href="/auth" className="block">
                    <Button 
                      className="w-full h-12 !bg-blue-900 hover:!bg-blue-800 !text-white font-semibold rounded-lg transition-all flex items-center justify-center gap-2"
                    >
                      <Lock className="w-5 h-5" />
                      로그인하기
                      <ArrowRight className="w-4 h-4" />
                    </Button>
                  </Link>
                  <Link href="/auth/signup" className="block">
                    <Button 
                      variant="outline"
                      className="w-full h-12 !border-slate-300 hover:!bg-slate-50 !text-slate-900 font-semibold rounded-lg transition-all"
                    >
                      회원가입
                    </Button>
                  </Link>
                </>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

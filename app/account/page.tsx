'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { zodResolver } from '@hookform/resolvers/zod';
import { useForm } from 'react-hook-form';
import { 
  Eye, 
  EyeOff, 
  Lock, 
  ArrowRight, 
  Shield, 
  CheckCircle2, 
  User,
  LogOut,
  ChevronLeft,
  Mail,
  AlertCircle,
  Monitor,
  Smartphone,
  Tablet,
  Globe,
  X,
  Clock
} from 'lucide-react';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Button } from '@/components/ui/button';
import { authClient, tokenManager } from '@/lib/auth';
import { z } from 'zod';

// 비밀번호 변경 스키마
const passwordChangeSchema = z.object({
  currentPassword: z.string().min(8, '비밀번호는 최소 8자 이상이어야 합니다'),
  newPassword: z.string().min(8, '새 비밀번호는 최소 8자 이상이어야 합니다'),
  confirmPassword: z.string(),
}).refine((data) => data.newPassword === data.confirmPassword, {
  message: '새 비밀번호가 일치하지 않습니다',
  path: ['confirmPassword'],
});

type PasswordChangeInput = z.infer<typeof passwordChangeSchema>;

// 세션 타입 정의
type Session = {
  id: string;
  deviceType: 'desktop' | 'mobile' | 'tablet';
  browser: string;
  os: string;
  location: string;
  lastActive: string;
  isCurrentSession: boolean;
};

export default function AccountPage() {
  const router = useRouter();
  const [user, setUser] = useState<{ email: string; name?: string } | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [showCurrentPassword, setShowCurrentPassword] = useState(false);
  const [showNewPassword, setShowNewPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);
  const [isChangingPassword, setIsChangingPassword] = useState(false);
  const [isLoggingOut, setIsLoggingOut] = useState(false);
  const [sessions, setSessions] = useState<Session[]>([]);
  const [isLoadingSessions, setIsLoadingSessions] = useState(false);
  const [terminatingSessionId, setTerminatingSessionId] = useState<string | null>(null);

  const {
    register,
    handleSubmit,
    formState: { errors },
    reset,
  } = useForm<PasswordChangeInput>({
    resolver: zodResolver(passwordChangeSchema),
  });

  // 인증 상태 확인
  useEffect(() => {
    const checkAuth = async () => {
      try {
        const session = await authClient.getSession();
        if (!session.data?.user) {
          router.push('/auth');
          return;
        }
        setUser({
          email: session.data.user.email || '',
          name: session.data.user.name || '',
        });
      } catch (error) {
        console.error('Auth check error:', error);
        router.push('/auth');
      } finally {
        setIsLoading(false);
      }
    };

    checkAuth();
  }, [router]);

  // 세션 목록 가져오기 (모의 데이터)
  useEffect(() => {
    const fetchSessions = async () => {
      setIsLoadingSessions(true);
      try {
        // 실제 구현에서는 서버에서 세션 목록을 가져와야 합니다
        // 현재는 모의 데이터로 표시
        await new Promise(resolve => setTimeout(resolve, 500));
        
        const mockSessions: Session[] = [
          {
            id: '1',
            deviceType: 'desktop',
            browser: 'Chrome',
            os: 'Windows 11',
            location: 'Seoul, South Korea',
            lastActive: '현재 활동 중',
            isCurrentSession: true,
          },
          {
            id: '2',
            deviceType: 'mobile',
            browser: 'Safari',
            os: 'iOS 17',
            location: 'Seoul, South Korea',
            lastActive: '2시간 전',
            isCurrentSession: false,
          },
          {
            id: '3',
            deviceType: 'tablet',
            browser: 'Chrome',
            os: 'iPadOS 17',
            location: 'Busan, South Korea',
            lastActive: '3일 전',
            isCurrentSession: false,
          },
        ];
        
        setSessions(mockSessions);
      } catch (error) {
        console.error('Failed to fetch sessions:', error);
      } finally {
        setIsLoadingSessions(false);
      }
    };

    if (!isLoading && user) {
      fetchSessions();
    }
  }, [isLoading, user]);

  // 비밀번호 변경 처리
  const onSubmit = async (data: PasswordChangeInput) => {
    setAuthError(null);
    setSuccessMessage(null);
    setIsChangingPassword(true);

    try {
      // Neon Auth의 changePassword 사용
      const result = await authClient.changePassword({
        currentPassword: data.currentPassword,
        newPassword: data.newPassword,
      });

      if (result.error) {
        setAuthError(result.error.message || '비밀번호 변경에 실패했습니다.');
      } else {
        setSuccessMessage('비밀번호가 성공적으로 변경되었습니다.');
        reset();
      }
    } catch (error) {
      setAuthError('비밀번호 변경 중 오류가 발생했습니다.');
    } finally {
      setIsChangingPassword(false);
    }
  };

  // 세션 종료 처리
  const handleTerminateSession = async (sessionId: string) => {
    setTerminatingSessionId(sessionId);
    try {
      // 실제 구현에서는 서버에 세션 종료 요청
      await new Promise(resolve => setTimeout(resolve, 800));
      
      // 로컬 상태에서 세션 제거
      setSessions(prev => prev.filter(s => s.id !== sessionId));
    } catch (error) {
      console.error('Failed to terminate session:', error);
    } finally {
      setTerminatingSessionId(null);
    }
  };

  // 디바이스 아이콘 선택
  const getDeviceIcon = (deviceType: string) => {
    switch (deviceType) {
      case 'mobile':
        return <Smartphone className="w-5 h-5" />;
      case 'tablet':
        return <Tablet className="w-5 h-5" />;
      default:
        return <Monitor className="w-5 h-5" />;
    }
  };

  // 로그아웃 처리
  const handleLogout = async () => {
    setIsLoggingOut(true);
    try {
      // Neon Auth 서버에 로그아웃 요청 (CORS 오류 가능성 있음)
      await authClient.signOut();
    } catch (error) {
      // CORS/Origin 오류 시에도 로컬 토큰은 삭제
      console.warn('Server logout failed (possibly CORS), clearing local tokens:', error);
    } finally {
      // 로컬 토큰 강제 삭제 (CORS 오류와 무관하게 실행)
      tokenManager.clearAll();
      router.push('/auth');
    }
  };

  // 로딩 중이면 표시
  if (isLoading) {
    return (
      <div className="min-h-screen w-full flex items-center justify-center bg-white dark:bg-slate-950">
        <div className="flex items-center gap-3">
          <div className="w-6 h-6 border-2 border-blue-700 border-t-transparent rounded-full animate-spin" />
          <span className="text-slate-600 dark:text-slate-400">로딩 중...</span>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen w-full flex bg-white dark:bg-slate-950">
      {/* Left Side - Navigation (Desktop) */}
      <div className="hidden lg:flex lg:w-1/2 bg-slate-50 dark:bg-slate-900 flex-col justify-between p-12 relative overflow-hidden">
        {/* Background Pattern */}
        <div className="absolute inset-0 opacity-[0.02] dark:opacity-[0.05]">
          <div className="absolute inset-0" style={{
            backgroundImage: `url("data:image/svg+xml,%3Csvg width='60' height='60' viewBox='0 0 60 60' xmlns='http://www.w3.org/2000/svg'%3E%3Cg fill='none' fill-rule='evenodd'%3E%3Cg fill='%23000000' fill-opacity='1'%3E%3Cpath d='M36 34v-4h-2v4h-4v2h4v4h2v-4h4v-2h-4zm0-30V0h-2v4h-4v2h4v4h2V6h4V4h-4zM6 34v-4H4v4H0v2h4v4h2v-4h4v-2H6zM6 4V0H4v4H0v2h4v4h2V6h4V4H6z'/%3E%3C/g%3E%3C/g%3E%3C/svg%3E")`,
          }} />
        </div>

        {/* Top Section */}
        <div className="relative z-10">
          <Link 
            href="/" 
            className="flex items-center gap-3 hover:opacity-80 transition-opacity"
          >
            <div className="w-10 h-10 bg-blue-900 dark:bg-blue-700 rounded-lg flex items-center justify-center">
              <Shield className="w-5 h-5 text-white" />
            </div>
            <span className="text-xl font-bold text-slate-900 dark:text-slate-100">간편한 인증</span>
          </Link>
        </div>

        {/* Middle Section */}
        <div className="relative z-10 max-w-md">
          <div className="flex items-center gap-2 mb-6">
            <div className="w-16 h-16 bg-gradient-to-br from-blue-500 to-blue-700 rounded-2xl flex items-center justify-center shadow-lg">
              <User className="w-8 h-8 text-white" />
            </div>
          </div>
          
          <h2 className="text-3xl font-bold text-slate-900 dark:text-slate-100 mb-4 leading-tight">
            계정 관리
          </h2>
          <p className="text-slate-600 dark:text-slate-400 text-lg leading-relaxed">
            개인정보를 안전하게 관리하고<br />
            보안 설정을 업데이트하세요
          </p>

          {/* Feature List */}
          <div className="mt-8 space-y-4">
            {[
              '프로필 정보 확인',
              '비밀번호 변경',
              '보안 설정 관리',
            ].map((feature, index) => (
              <div key={index} className="flex items-center gap-3">
                <CheckCircle2 className="w-5 h-5 text-blue-700 dark:text-blue-400 flex-shrink-0" />
                <span className="text-slate-700 dark:text-slate-300">{feature}</span>
              </div>
            ))}
          </div>
        </div>

        {/* Bottom Section */}
        <div className="relative z-10">
          <Link 
            href="/"
            className="inline-flex items-center gap-2 text-slate-500 hover:text-slate-700 dark:text-slate-400 dark:hover:text-slate-200 transition-colors"
          >
            <ChevronLeft className="w-4 h-4" />
            <span className="text-sm">홈으로 돌아가기</span>
          </Link>
        </div>
      </div>

      {/* Right Side - Account Form */}
      <div className="w-full lg:w-1/2 flex items-center justify-center p-6 sm:p-12">
        <div className="w-full max-w-[420px]">
          {/* Mobile Logo */}
          <div className="lg:hidden flex items-center justify-center gap-3 mb-8">
            <div className="w-10 h-10 bg-blue-900 rounded-lg flex items-center justify-center">
              <Shield className="w-5 h-5 text-white" />
            </div>
            <span className="text-xl font-bold text-slate-900 dark:text-slate-100">간편한 인증</span>
          </div>

          {/* Mobile Back Button */}
          <div className="lg:hidden mb-6">
            <Link 
              href="/"
              className="inline-flex items-center gap-2 text-slate-500 hover:text-slate-700 dark:text-slate-400 dark:hover:text-slate-200 transition-colors"
            >
              <ChevronLeft className="w-4 h-4" />
              <span className="text-sm">홈으로</span>
            </Link>
          </div>

          {/* Account Card - Glassmorphism */}
          <div className="bg-white/80 dark:bg-slate-900/80 backdrop-blur-xl rounded-2xl border border-slate-200/50 dark:border-slate-800/50 shadow-xl shadow-slate-200/50 dark:shadow-slate-950/50 p-6 sm:p-8">
            {/* Header */}
            <div className="mb-8">
              <h1 className="text-2xl font-bold text-slate-900 dark:text-slate-100 mb-2">
                계정 정보
              </h1>
              <p className="text-slate-500 dark:text-slate-400">
                개인정보를 확인하고 보안을 관리하세요
              </p>
            </div>

            {/* Security Badge */}
            <div className="flex items-center gap-2 mb-6 p-3 bg-blue-50 dark:bg-blue-950/50 rounded-lg border border-blue-100 dark:border-blue-900">
              <Shield className="w-4 h-4 text-blue-700 dark:text-blue-400" />
              <span className="text-sm text-blue-800 dark:text-blue-300 font-medium">안전한 보안 접속 중</span>
            </div>

            {/* User Info Section */}
            <div className="mb-8 p-4 bg-slate-50 dark:bg-slate-800/50 rounded-xl border border-slate-200 dark:border-slate-700">
              <div className="flex items-center gap-4">
                <div className="w-12 h-12 bg-gradient-to-br from-blue-500 to-blue-700 rounded-xl flex items-center justify-center shadow-md">
                  <User className="w-6 h-6 text-white" />
                </div>
                <div className="flex-1 min-w-0">
                  <p className="text-sm text-slate-500 dark:text-slate-400 mb-0.5">이메일</p>
                  <p className="font-semibold text-slate-900 dark:text-slate-100 truncate">
                    {user?.email}
                  </p>
                </div>
              </div>
            </div>

            {/* Error Message */}
            {authError && (
              <div className="mb-6 p-4 bg-red-50 dark:bg-red-950/30 border border-red-200 dark:border-red-900 rounded-lg flex items-start gap-3">
                <AlertCircle className="w-5 h-5 text-red-600 dark:text-red-400 flex-shrink-0 mt-0.5" />
                <p className="text-red-700 dark:text-red-400 text-sm font-medium">{authError}</p>
              </div>
            )}

            {/* Success Message */}
            {successMessage && (
              <div className="mb-6 p-4 bg-green-50 dark:bg-green-950/30 border border-green-200 dark:border-green-900 rounded-lg flex items-start gap-3">
                <CheckCircle2 className="w-5 h-5 text-green-600 dark:text-green-400 flex-shrink-0 mt-0.5" />
                <p className="text-green-700 dark:text-green-400 text-sm font-medium">{successMessage}</p>
              </div>
            )}

            {/* Password Change Form */}
            <form onSubmit={handleSubmit(onSubmit)} className="space-y-5">
              <div className="border-t border-slate-200 dark:border-slate-700 pt-6">
                <h3 className="text-lg font-semibold text-slate-900 dark:text-slate-100 mb-4 flex items-center gap-2">
                  <Lock className="w-4 h-4 text-slate-500" />
                  비밀번호 변경
                </h3>
              </div>

              {/* Current Password Field */}
              <div className="space-y-2">
                <Label 
                  htmlFor="currentPassword" 
                  className="text-slate-700 dark:text-slate-300 text-sm font-semibold"
                >
                  현재 비밀번호
                </Label>
                <div className="relative">
                  <Lock className="absolute left-4 top-1/2 -translate-y-1/2 h-5 w-5 text-slate-400" />
                  <Input
                    id="currentPassword"
                    type={showCurrentPassword ? 'text' : 'password'}
                    placeholder="현재 비밀번호를 입력하세요"
                    className="h-12 pl-12 pr-12 bg-white dark:bg-slate-800 border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-slate-100 placeholder:text-slate-400 dark:placeholder:text-slate-500 focus:border-blue-600 focus:ring-2 focus:ring-blue-100 dark:focus:ring-blue-900 transition-all duration-200"
                    {...register('currentPassword')}
                  />
                  <button
                    type="button"
                    onClick={() => setShowCurrentPassword(!showCurrentPassword)}
                    className="absolute right-4 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 dark:hover:text-slate-300 transition-colors"
                  >
                    {showCurrentPassword ? (
                      <EyeOff className="h-5 w-5" />
                    ) : (
                      <Eye className="h-5 w-5" />
                    )}
                  </button>
                </div>
                {errors.currentPassword && (
                  <p className="text-red-600 dark:text-red-400 text-sm">{errors.currentPassword.message}</p>
                )}
              </div>

              {/* New Password Field */}
              <div className="space-y-2">
                <Label 
                  htmlFor="newPassword" 
                  className="text-slate-700 dark:text-slate-300 text-sm font-semibold"
                >
                  새 비밀번호
                </Label>
                <div className="relative">
                  <Lock className="absolute left-4 top-1/2 -translate-y-1/2 h-5 w-5 text-slate-400" />
                  <Input
                    id="newPassword"
                    type={showNewPassword ? 'text' : 'password'}
                    placeholder="새 비밀번호를 입력하세요"
                    className="h-12 pl-12 pr-12 bg-white dark:bg-slate-800 border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-slate-100 placeholder:text-slate-400 dark:placeholder:text-slate-500 focus:border-blue-600 focus:ring-2 focus:ring-blue-100 dark:focus:ring-blue-900 transition-all duration-200"
                    {...register('newPassword')}
                  />
                  <button
                    type="button"
                    onClick={() => setShowNewPassword(!showNewPassword)}
                    className="absolute right-4 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 dark:hover:text-slate-300 transition-colors"
                  >
                    {showNewPassword ? (
                      <EyeOff className="h-5 w-5" />
                    ) : (
                      <Eye className="h-5 w-5" />
                    )}
                  </button>
                </div>
                {errors.newPassword && (
                  <p className="text-red-600 dark:text-red-400 text-sm">{errors.newPassword.message}</p>
                )}
              </div>

              {/* Confirm Password Field */}
              <div className="space-y-2">
                <Label 
                  htmlFor="confirmPassword" 
                  className="text-slate-700 dark:text-slate-300 text-sm font-semibold"
                >
                  새 비밀번호 확인
                </Label>
                <div className="relative">
                  <Lock className="absolute left-4 top-1/2 -translate-y-1/2 h-5 w-5 text-slate-400" />
                  <Input
                    id="confirmPassword"
                    type={showConfirmPassword ? 'text' : 'password'}
                    placeholder="새 비밀번호를 다시 입력하세요"
                    className="h-12 pl-12 pr-12 bg-white dark:bg-slate-800 border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-slate-100 placeholder:text-slate-400 dark:placeholder:text-slate-500 focus:border-blue-600 focus:ring-2 focus:ring-blue-100 dark:focus:ring-blue-900 transition-all duration-200"
                    {...register('confirmPassword')}
                  />
                  <button
                    type="button"
                    onClick={() => setShowConfirmPassword(!showConfirmPassword)}
                    className="absolute right-4 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 dark:hover:text-slate-300 transition-colors"
                  >
                    {showConfirmPassword ? (
                      <EyeOff className="h-5 w-5" />
                    ) : (
                      <Eye className="h-5 w-5" />
                    )}
                  </button>
                </div>
                {errors.confirmPassword && (
                  <p className="text-red-600 dark:text-red-400 text-sm">{errors.confirmPassword.message}</p>
                )}
              </div>

              {/* Submit Button */}
              <button
                type="submit"
                disabled={isChangingPassword}
                className="w-full h-12 bg-gradient-to-r from-blue-700 to-blue-900 hover:from-blue-800 hover:to-blue-950 text-white font-semibold rounded-lg transition-all duration-200 disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2 cursor-pointer shadow-md hover:shadow-lg"
              >
                {isChangingPassword ? (
                  <>
                    <div className="w-5 h-5 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                    변경 중...
                  </>
                ) : (
                  <>
                    비밀번호 변경
                    <ArrowRight className="w-4 h-4" />
                  </>
                )}
              </button>
            </form>

            {/* Sessions Section */}
            <div className="border-t border-slate-200 dark:border-slate-700 pt-6 mb-6">
              <h3 className="text-lg font-semibold text-slate-900 dark:text-slate-100 mb-4 flex items-center gap-2">
                <Globe className="w-4 h-4 text-slate-500" />
                활성 세션
              </h3>
              
              {isLoadingSessions ? (
                <div className="flex items-center justify-center py-8">
                  <div className="w-5 h-5 border-2 border-slate-300 border-t-blue-600 rounded-full animate-spin" />
                </div>
              ) : sessions.length === 0 ? (
                <p className="text-slate-500 dark:text-slate-400 text-sm py-4">
                  활성 세션이 없습니다.
                </p>
              ) : (
                <div className="space-y-3">
                  {sessions.map((session) => (
                    <div
                      key={session.id}
                      className={`p-4 rounded-xl border ${
                        session.isCurrentSession
                          ? 'bg-blue-50 dark:bg-blue-950/30 border-blue-200 dark:border-blue-800'
                          : 'bg-slate-50 dark:bg-slate-800/50 border-slate-200 dark:border-slate-700'
                      }`}
                    >
                      <div className="flex items-start justify-between gap-3">
                        <div className="flex items-start gap-3">
                          <div className={`w-10 h-10 rounded-lg flex items-center justify-center ${
                            session.isCurrentSession
                              ? 'bg-blue-100 dark:bg-blue-900 text-blue-700 dark:text-blue-300'
                              : 'bg-slate-200 dark:bg-slate-700 text-slate-600 dark:text-slate-400'
                          }`}>
                            {getDeviceIcon(session.deviceType)}
                          </div>
                          <div>
                            <div className="flex items-center gap-2">
                              <p className="font-semibold text-slate-900 dark:text-slate-100 text-sm">
                                {session.browser} · {session.os}
                              </p>
                              {session.isCurrentSession && (
                                <span className="px-2 py-0.5 bg-blue-100 dark:bg-blue-900 text-blue-700 dark:text-blue-300 text-xs rounded-full font-medium">
                                  현재 세션
                                </span>
                              )}
                            </div>
                            <div className="flex items-center gap-3 mt-1 text-xs text-slate-500 dark:text-slate-400">
                              <span className="flex items-center gap-1">
                                <Globe className="w-3 h-3" />
                                {session.location}
                              </span>
                              <span className="flex items-center gap-1">
                                <Clock className="w-3 h-3" />
                                {session.lastActive}
                              </span>
                            </div>
                          </div>
                        </div>
                        
                        {!session.isCurrentSession && (
                          <button
                            type="button"
                            onClick={() => handleTerminateSession(session.id)}
                            disabled={terminatingSessionId === session.id}
                            className="p-2 text-slate-400 hover:text-red-600 dark:hover:text-red-400 hover:bg-red-50 dark:hover:bg-red-950/30 rounded-lg transition-colors disabled:opacity-50"
                            title="세션 종료"
                          >
                            {terminatingSessionId === session.id ? (
                              <div className="w-4 h-4 border-2 border-slate-300 border-t-red-500 rounded-full animate-spin" />
                            ) : (
                              <X className="w-4 h-4" />
                            )}
                          </button>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              )}
              
              <p className="mt-3 text-xs text-slate-500 dark:text-slate-400">
                다른 기기에서 로그인된 세션을 종료할 수 있습니다. 현재 세션은 종료할 수 없습니다.
              </p>
            </div>

            {/* Divider */}
            <div className="relative my-8">
              <div className="absolute inset-0 flex items-center">
                <div className="w-full border-t border-slate-200 dark:border-slate-700" />
              </div>
              <div className="relative flex justify-center text-sm">
                <span className="px-4 bg-white dark:bg-slate-900 text-slate-400">또는</span>
              </div>
            </div>

            {/* Logout Button */}
            <button
              type="button"
              onClick={handleLogout}
              disabled={isLoggingOut}
              className="w-full h-12 bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-300 font-semibold rounded-lg transition-all duration-200 disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2 cursor-pointer border border-slate-200 dark:border-slate-700"
            >
              {isLoggingOut ? (
                <>
                  <div className="w-5 h-5 border-2 border-slate-400 border-t-transparent rounded-full animate-spin" />
                  로그아웃 중...
                </>
              ) : (
                <>
                  <LogOut className="w-4 h-4" />
                  로그아웃
                </>
              )}
            </button>

            {/* Footer */}
            <p className="mt-6 text-center text-slate-400 text-xs">
              계정 관리 페이지에서 개인정보를 안전하게 보호하세요
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}

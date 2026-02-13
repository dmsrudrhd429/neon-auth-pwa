'use client';

import Link from 'next/link';
import { Shield, ArrowLeft } from 'lucide-react';

export default function PrivacyPage() {
  return (
    <div className="min-h-screen w-full flex bg-white">
      <div className="w-full max-w-3xl mx-auto px-6 py-12">
        {/* Header */}
        <div className="mb-8">
          <Link 
            href="/" 
            className="inline-flex items-center gap-2 text-slate-600 hover:text-slate-900 mb-6"
          >
            <ArrowLeft className="w-4 h-4" />
            돌아가기
          </Link>
          
          <div className="flex items-center gap-3 mb-4">
            <div className="w-10 h-10 bg-blue-900 rounded-lg flex items-center justify-center">
              <Shield className="w-5 h-5 text-white" />
            </div>
            <h1 className="text-2xl font-bold text-slate-900">개인정보 처리방침</h1>
          </div>
          
          <p className="text-slate-600">
            최종 수정일: 2025년 2월 13일
          </p>
        </div>

        {/* Content */}
        <div className="prose prose-slate max-w-none">
          <section className="mb-8">
            <h2 className="text-xl font-bold text-slate-900 mb-4">1. 개인정보 수집</h2>
            <p className="text-slate-700 mb-4">
              저희 서비스는 다음의 개인정보를 수집합니다:
            </p>
            <ul className="list-disc list-inside text-slate-700 space-y-2">
              <li>이메일 주소</li>
              <li>비밀번호 (암호화되어 저장)</li>
              <li>사용자 이름 (선택사항)</li>
              <li>세션 정보 (로그인 상태 유지용)</li>
            </ul>
          </section>

          <section className="mb-8">
            <h2 className="text-xl font-bold text-slate-900 mb-4">2. 개인정보 이용 목적</h2>
            <p className="text-slate-700 mb-4">
              수집된 개인정보는 다음 목적으로 사용됩니다:
            </p>
            <ul className="list-disc list-inside text-slate-700 space-y-2">
              <li>회원 가입 및 관리</li>
              <li>서비스 제공 및 운영</li>
              <li>보안 및 사기 방지</li>
              <li>고객 지원</li>
            </ul>
          </section>

          <section className="mb-8">
            <h2 className="text-xl font-bold text-slate-900 mb-4">3. 개인정보 보관</h2>
            <p className="text-slate-700">
              개인정보는 Neon 데이터베이스에 안전하게 저장되며, 
              회원 탈퇴 시 즉시 삭제됩니다. 세션 정보는 브라우저를 닫으면 자동으로 삭제됩니다.
            </p>
          </section>

          <section className="mb-8">
            <h2 className="text-xl font-bold text-slate-900 mb-4">4. 개인정보 보안</h2>
            <p className="text-slate-700">
              저희는 다음과 같은 보안 조치를 취하고 있습니다:
            </p>
            <ul className="list-disc list-inside text-slate-700 space-y-2 mt-4">
              <li>SSL/TLS 암호화 통신</li>
              <li>비밀번호 해시화 저장</li>
              <li>세션 기반 인증</li>
              <li>Neon 보안 인프라 활용</li>
            </ul>
          </section>

          <section className="mb-8">
            <h2 className="text-xl font-bold text-slate-900 mb-4">5. 문의처</h2>
            <p className="text-slate-700">
              개인정보 관련 문의는 아래 연락처로 해주세요:
            </p>
            <p className="text-slate-700 mt-2">
              이메일: privacy@example.com
            </p>
          </section>
        </div>

        {/* Footer */}
        <div className="mt-12 pt-8 border-t border-slate-200">
          <p className="text-sm text-slate-500 text-center">
            © 2025 간편한 인증. All rights reserved.
          </p>
        </div>
      </div>
    </div>
  );
}

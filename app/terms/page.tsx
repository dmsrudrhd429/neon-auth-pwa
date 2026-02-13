'use client';

import Link from 'next/link';
import { FileText, ArrowLeft } from 'lucide-react';

export default function TermsPage() {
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
              <FileText className="w-5 h-5 text-white" />
            </div>
            <h1 className="text-2xl font-bold text-slate-900">서비스 약관</h1>
          </div>
          
          <p className="text-slate-600">
            최종 수정일: 2025년 2월 13일
          </p>
        </div>

        {/* Content */}
        <div className="prose prose-slate max-w-none">
          <section className="mb-8">
            <h2 className="text-xl font-bold text-slate-900 mb-4">1. 서비스 소개</h2>
            <p className="text-slate-700">
              "간편한 인증"은 Neon Auth 기술을 활용한 안전한 인증 서비스입니다. 
              본 약관은 서비스 이용에 관한 조건과 절차를 규정합니다.
            </p>
          </section>

          <section className="mb-8">
            <h2 className="text-xl font-bold text-slate-900 mb-4">2. 회원 가입</h2>
            <p className="text-slate-700 mb-4">
              서비스를 이용하려면 회원 가입이 필요합니다. 회원 가입 시 다음 사항을 준수해야 합니다:
            </p>
            <ul className="list-disc list-inside text-slate-700 space-y-2">
              <li>정확하고 진실된 정보를 제공해야 합니다</li>
              <li>타인의 정보를 도용해서는 안 됩니다</li>
              <li>한 사람이 여러 계정을 생성할 수 없습니다</li>
              <li>14세 미만은 가입할 수 없습니다</li>
            </ul>
          </section>

          <section className="mb-8">
            <h2 className="text-xl font-bold text-slate-900 mb-4">3. 계정 보안</h2>
            <p className="text-slate-700">
              회원은 자신의 계정 정보(이메일, 비밀번호)를 안전하게 관리할 책임이 있습니다. 
              계정 정보 유출로 인한 문제는 회원 본인의 책임입니다.
            </p>
          </section>

          <section className="mb-8">
            <h2 className="text-xl font-bold text-slate-900 mb-4">4. 서비스 이용 제한</h2>
            <p className="text-slate-700 mb-4">
              다음의 경우 서비스 이용이 제한될 수 있습니다:
            </p>
            <ul className="list-disc list-inside text-slate-700 space-y-2">
              <li>법률을 위반하는 행위</li>
              <li>타인의 권리를 침해하는 행위</li>
              <li>서비스 시스템을 해킹하거나 공격하는 행위</li>
              <li>스팸이나 악성 코드를 전송하는 행위</li>
            </ul>
          </section>

          <section className="mb-8">
            <h2 className="text-xl font-bold text-slate-900 mb-4">5. 서비스 중단 및 변경</h2>
            <p className="text-slate-700">
              다음의 경우 서비스 제공이 중단되거나 변경될 수 있습니다:
            </p>
            <ul className="list-disc list-inside text-slate-700 space-y-2 mt-4">
              <li>시스템 정기점검 및 유지보수</li>
              <li>불가피한 기술적 문제</li>
              <li>천재지변, 전쟁 등 불가항력</li>
              <li>서비스 종료 결정</li>
            </ul>
          </section>

          <section className="mb-8">
            <h2 className="text-xl font-bold text-slate-900 mb-4">6. 면책 조항</h2>
            <p className="text-slate-700">
              서비스는 최선을 다해 안정적인 서비스를 제공하기 위해 노력하지만, 
              기술적 문제, 해킹, 데이터 손실 등에 대해 책임을 지지 않습니다. 
              중요한 데이터는 별도로 백업하시기 바랍니다.
            </p>
          </section>

          <section className="mb-8">
            <h2 className="text-xl font-bold text-slate-900 mb-4">7. 약관 변경</h2>
            <p className="text-slate-700">
              본 약관은 필요에 따라 변경될 수 있습니다. 
              변경 시 서비스 내 공지사항을 통해 안내하며, 
              변경된 약관에 동의하지 않으면 서비스 이용을 중단하고 회원 탈퇴를 하실 수 있습니다.
            </p>
          </section>

          <section className="mb-8">
            <h2 className="text-xl font-bold text-slate-900 mb-4">8. 문의처</h2>
            <p className="text-slate-700">
              서비스 약관에 대한 문의는 아래 연락처로 해주세요:
            </p>
            <p className="text-slate-700 mt-2">
              이메일: support@example.com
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

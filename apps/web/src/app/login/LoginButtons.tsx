'use client'

import { useTranslations } from 'next-intl'
import { useRouter } from 'next/navigation'
import { useState } from 'react'
import { authClient } from '@/auth/client'

const DEV = { email: 'dev@prolang.local', password: 'dev-password-123', name: 'Dev' }

// only: 버튼 하나만 둔다 (첫 화면 맨 아래). 배포에서는 GitHub로, 개발에서는 개발용 계정으로 들어간다.
export function LoginButtons({ next, devLogin, only = false }: { next: string; devLogin: boolean; only?: boolean }) {
  const t = useTranslations('login')
  const router = useRouter()
  const [pending, setPending] = useState<'github' | 'dev' | null>(null)
  const [failed, setFailed] = useState(false)

  async function github() {
    setPending('github')
    setFailed(false)
    const { error } = await authClient.signIn.social({ provider: 'github', callbackURL: next, errorCallbackURL: '/login' })
    if (error) {
      setFailed(true)
      setPending(null)
    }
  }

  // 개발용: 고정 계정으로 로그인하고, 없으면 만든다. 서버가 개발·e2e에서만 이메일 로그인을 받는다.
  async function dev() {
    setPending('dev')
    setFailed(false)
    let { error } = await authClient.signIn.email({ email: DEV.email, password: DEV.password })
    if (error) ({ error } = await authClient.signUp.email(DEV))
    if (error) {
      setFailed(true)
      setPending(null)
      return
    }
    router.replace(next)
    router.refresh()
  }

  return (
    <div className="flex flex-wrap items-center gap-3">
      <button type="button" disabled={pending !== null} onClick={only && devLogin ? dev : github} className="btn btn-primary">
        {pending !== null && (only || pending === 'github') ? t('pending') : only ? t('start') : t('github')}
      </button>
      {devLogin && !only && (
        <button type="button" disabled={pending !== null} onClick={dev} className="btn">
          {pending === 'dev' ? t('pending') : t('dev')}
        </button>
      )}
      {failed && (
        <p role="alert" className="w-full font-semibold text-alert">
          {t('error')}
        </p>
      )}
    </div>
  )
}

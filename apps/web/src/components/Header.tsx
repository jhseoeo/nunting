import { getTranslations } from 'next-intl/server'
import Link from 'next/link'
import { getUser } from '@/auth/server'
import { DexLink } from './DexLink'
import { LocaleSwitcher } from './LocaleSwitcher'
import { UserMenu } from './UserMenu'
import { Wordmark } from './Wordmark'

// 사이트의 머리줄. 레슨을 푸는 화면에서는 레슨의 머리줄(RoundSession)이 대신한다 (globals.css의 data-lesson-belt).
export async function Header() {
  const t = await getTranslations('common')
  const user = await getUser()
  return (
    <header data-site-belt className="belt justify-between px-2 lg:px-7">
      <Link href="/" className="belt-patch">
        <Wordmark label={t('appName')} />
      </Link>
      <div className="belt-patch flex min-w-0 items-center gap-4 text-label-md lg:gap-5">
        {user && <DexLink>{t('dex')}</DexLink>}
        <LocaleSwitcher />
        {user && <UserMenu name={user.name} image={user.image} />}
      </div>
    </header>
  )
}

import { Link } from 'react-router-dom'
import { ArrowLeft, Compass } from 'lucide-react'
import { Logo } from '../components/layout/Logo'
import { Panel } from '../components/ui/Panel'
import { Button } from '../components/ui/Button'

export function NotFound() {
  return (
    <div className="app-bg flex min-h-screen items-center justify-center p-6">
      <Panel className="w-full max-w-md p-8 text-center">
        <Logo size={44} className="mx-auto" />
        <div className="mt-5 font-mono text-[10px] uppercase tracking-[0.24em] text-faint">ERROR / 404</div>
        <h1 className="mt-2 text-[22px] font-semibold text-ink">页面不存在</h1>
        <p className="mt-2 text-[11.5px] leading-6 text-muted">
          你访问的页面可能已被移动或尚未实现。返回首页继续浏览 NEXUS。
        </p>
        <div className="mt-6 flex justify-center gap-2">
          <Link to="/">
            <Button variant="primary"><ArrowLeft className="h-4 w-4" /> 返回首页</Button>
          </Link>
          <Link to="/contests">
            <Button variant="secondary"><Compass className="h-4 w-4" /> 浏览赛事</Button>
          </Link>
        </div>
      </Panel>
    </div>
  )
}
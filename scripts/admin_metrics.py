import re
from pathlib import Path

def patch(path, items_js, add_icons_import=None):
    p = Path(path)
    s = p.read_text(encoding='utf-8')
    pattern = re.compile(r'      <div className="mb-4 grid grid-cols-2 gap-3 sm:grid-cols-4">\n.*?\n      </div>\n', re.S)
    if not pattern.search(s):
        print('MISS block', path)
        return
    s = pattern.sub('      <MetricsBand\n        items={' + items_js + '}\n      />\n', s, count=1)
    s = re.sub(r"(import \{[^}]*\} from '../../components/ui/Panel'\n)", r"\1import { MetricsBand } from '../../components/admin/MetricsBand'\n", s, count=1)
    if add_icons_import and add_icons_import not in s:
        s = re.sub(r"(import \{[^}]*\} from 'lucide-react'\n)", r"\1" + add_icons_import + "\n", s, count=1)
    p.write_text(s, encoding='utf-8')
    print('patched', path)

patch('src/pages/admin/AdminContests.tsx', """[
          { label: '全部赛事', value: counts.all, icon: Swords, tone: 'text-ink', sub: 'THIS SEASON' },
          { label: '进行中', value: counts.live, icon: Play, tone: 'text-rose', sub: 'LIVE NOW' },
          { label: '即将开始', value: counts.upcoming, icon: CalendarClock, tone: 'text-cyan', sub: 'REGISTRATION' },
          { label: '已结束', value: counts.ended, icon: CheckCircle2, tone: 'text-faint', sub: 'ARCHIVED' },
        ]""")

patch('src/pages/admin/AdminProblems.tsx', """[
          { label: '全部题目', value: counts.all, sub: 'PROBLEM BANK' },
          { label: '已发布', value: counts.published, sub: 'PUBLISHED' },
          { label: '待审核', value: counts.review, sub: 'IN REVIEW' },
          { label: '已下架', value: counts.draft, sub: 'ARCHIVED' },
        ]""")

patch('src/pages/admin/AdminUsers.tsx', """[
          { label: '用户总数', value: users.length, sub: '本页样本', icon: Users, tone: 'text-ink' },
          { label: '正常账号', value: counts.normal, sub: 'ACTIVE', icon: UserCheck, tone: 'text-green' },
          { label: '受限账号', value: counts.restricted, sub: 'RESTRICTED', icon: UserX, tone: 'text-rose' },
          { label: '运营团队', value: counts.staff, sub: 'STAFF', icon: ShieldCheck, tone: 'text-cyan' },
        ]""")

patch('src/pages/admin/AdminRegistrations.tsx', """[
          { label: '报名总数', value: counts.all, icon: ClipboardList, tone: 'text-ink', sub: 'ALL ENTRIES' },
          { label: '待审核', value: counts.pending, icon: Search, tone: 'text-amber', sub: 'PENDING' },
          { label: '已通过', value: counts.approved, icon: Check, tone: 'text-green', sub: 'APPROVED' },
          { label: '参赛队伍', value: teams.length, icon: Users, tone: 'text-cyan', sub: 'TEAMS' },
        ]""")

patch('src/pages/admin/AdminOrgs.tsx', """[
          { label: '入驻组织', value: schools.length, icon: Building2, tone: 'text-ink', sub: 'ORGANIZATIONS' },
          { label: '覆盖成员', value: 12840, icon: Users, tone: 'text-cyan', sub: 'MEMBERS' },
          { label: '本月新增', value: 2, icon: Plus, tone: 'text-green', sub: 'THIS MONTH' },
          { label: '平均 Rating', value: 1904, icon: Award, tone: 'text-amber', sub: 'AVERAGE' },
        ]""")

patch('src/pages/admin/AdminLogs.tsx', """[
          { label: '全部记录', value: counts.all, icon: ScrollText, tone: 'text-ink', sub: 'AUDIT ENTRIES' },
          { label: '信息事件', value: counts.info, icon: Info, tone: 'text-cyan', sub: 'INFORMATION' },
          { label: '警告事件', value: counts.warning, icon: AlertTriangle, tone: 'text-amber', sub: 'WARNINGS' },
          { label: '风险事件', value: counts.danger, icon: ShieldAlert, tone: 'text-rose', sub: 'CRITICAL' },
        ]""")

patch('src/pages/admin/AdminBank.tsx', """[
          { label: '题目总数', value: problems.length, icon: BookOpen, tone: 'text-ink', sub: 'TOTAL PROBLEMS' },
          { label: '已发布', value: publishedCount, icon: CheckCircle2, tone: 'text-green', sub: 'PUBLISHED' },
          { label: '待审核', value: reviewCount, icon: Sparkles, tone: 'text-amber', sub: 'IN REVIEW' },
          { label: '算法标签', value: tagCounts.length, icon: Tag, tone: 'text-cyan', sub: 'TAXONOMY' },
        ]""")

print('metrics bands applied')
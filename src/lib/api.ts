import type {
  AppNotification,
  CompetitionTeam,
  Contest,
  ContestConfigDTO,
  Registration,
  RegistrationProfile,
  RegistrationReviewDTO,
} from './types'

/**
 * 学生端一期 API 适配层。
 *
 * 当前项目仍是前端原型，因此默认使用 Mock 实现；接入真实后端时只需把
 * `createMockStudentApi()` 换成 `createHttpStudentApi()`，页面和 store 不需要改。
 */
export interface StudentApi {
  getContests(options?: { view?: string; source?: string; type?: string; query?: string }): Promise<Contest[]>
  getContest(contestId: string): Promise<Contest | null>
  getMyRegistrations(): Promise<Registration[]>
  submitRegistration(input: {
    contest: Contest
    profile: RegistrationProfile
    team?: CompetitionTeam
  }): Promise<Registration>
  withdrawRegistration(contestId: string): Promise<Registration | null>
  resubmitRegistration(input: {
    contest: Contest
    profile: RegistrationProfile
    team?: CompetitionTeam
  }): Promise<Registration | null>
  getMyTeams(): Promise<CompetitionTeam[]>
  getContestTeams(contestId: string): Promise<CompetitionTeam[]>
  createTeam(input: { contestId: string; name: string; leader: RegistrationProfile }): Promise<CompetitionTeam>
  joinTeam(input: { inviteCode: string; profile: RegistrationProfile }): Promise<CompetitionTeam | null>
  getNotifications(): Promise<AppNotification[]>
  readAllNotifications(): Promise<void>
  readNotification(id: string): Promise<void>
  publishContestConfig(config: ContestConfigDTO): Promise<void>
  reviewRegistration(input: RegistrationReviewDTO): Promise<void>
}

export function createMockStudentApi(): StudentApi {
  return {
    async getContests() { return [] },
    async getContest() { return null },
    async getMyRegistrations() { return [] },
    async submitRegistration({ contest, profile, team }) {
      return {
        id: `reg-${contest.id}`,
        contestId: contest.id,
        contestTitle: contest.title,
        playerId: 'u-nova',
        handle: 'nova',
        name: profile.name,
        school: profile.school,
        profile,
        type: team ? 'team' : 'individual',
        teamId: team?.id,
        teamName: team?.name,
        at: Date.now(),
        updatedAt: Date.now(),
        status: contest.registrationMode === 'manual' ? 'pending' : 'approved',
        reviewMode: contest.registrationMode ?? 'auto',
      }
    },
    async withdrawRegistration() { return null },
    async resubmitRegistration() { return null },
    async getMyTeams() { return [] },
    async getContestTeams() { return [] },
    async createTeam({ contestId, name }) {
      return {
        id: `team-${Date.now()}`,
        contestId,
        name,
        leaderId: 'u-nova',
        inviteCode: Math.random().toString(36).slice(2, 8).toUpperCase(),
        createdAt: Date.now(),
        members: [],
        status: 'recruiting',
      }
    },
    async joinTeam() { return null },
    async getNotifications() { return [] },
    async readAllNotifications() {},
    async readNotification() {},
    async publishContestConfig() {},
    async reviewRegistration() {},
  }
}

/** 后续接真实后端时实现这个工厂。 */
export function createHttpStudentApi(baseUrl: string): StudentApi {
  const request = async <T,>(path: string, init?: RequestInit): Promise<T> => {
    const response = await fetch(`${baseUrl}${path}`, {
      headers: { 'Content-Type': 'application/json', ...(init?.headers ?? {}) },
      ...init,
    })
    if (!response.ok) throw new Error(`API ${response.status}: ${response.statusText}`)
    return response.json() as Promise<T>
  }

  return {
    getContests: (options = {}) => {
      const query = new URLSearchParams(Object.entries(options).filter(([, v]) => v !== undefined) as string[][])
      return request<Contest[]>(`/contests?${query.toString()}`)
    },
    getContest: (contestId) => request<Contest | null>(`/contests/${contestId}`),
    getMyRegistrations: () => request<Registration[]>('/me/registrations'),
    submitRegistration: ({ contest, profile, team }) => request<Registration>(`/contests/${contest.id}/registrations`, {
      method: 'POST',
      body: JSON.stringify({ profile, teamId: team?.id, type: team ? 'team' : 'individual' }),
    }),
    withdrawRegistration: (contestId) => request<Registration | null>(`/me/registrations/${contestId}/withdraw`, { method: 'POST' }),
    resubmitRegistration: ({ contest, profile, team }) => request<Registration | null>(`/me/registrations/${contest.id}/resubmit`, {
      method: 'POST',
      body: JSON.stringify({ profile, teamId: team?.id }),
    }),
    getMyTeams: () => request<CompetitionTeam[]>('/me/teams'),
    getContestTeams: (contestId) => request<CompetitionTeam[]>(`/contests/${contestId}/teams`),
    createTeam: ({ contestId, name, leader }) => request<CompetitionTeam>(`/contests/${contestId}/teams`, {
      method: 'POST',
      body: JSON.stringify({ name, leader }),
    }),
    joinTeam: ({ inviteCode }) => request<CompetitionTeam | null>('/teams/join', { method: 'POST', body: JSON.stringify({ inviteCode }) }),
    getNotifications: () => request<AppNotification[]>('/me/notifications'),
    readAllNotifications: async () => { await request('/me/notifications/read-all', { method: 'POST' }) },
    readNotification: async (id) => { await request(`/me/notifications/${id}/read`, { method: 'POST' }) },
    publishContestConfig: async (config) => { await request('/admin/contests/config', { method: 'POST', body: JSON.stringify(config) }) },
    reviewRegistration: async (input) => { await request(`/admin/registrations/${input.registrationId}/review`, { method: 'PATCH', body: JSON.stringify(input) }) },
  }
}

export const studentApi = createMockStudentApi()

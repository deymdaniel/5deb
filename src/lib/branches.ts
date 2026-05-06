export type Branch = {
  id: string
  name: string
  color: string
}

export const BRANCHES: Branch[] = [
  { id: 'bahay', name: 'Bahay', color: 'bg-red-500' },
  { id: 'pasig-line', name: 'Pasig Line', color: 'bg-yellow-500' },
  { id: 'project-4', name: 'Project 4', color: 'bg-emerald-500' },
]

export const DEFAULT_GOAL = 30

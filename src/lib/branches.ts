import { BUSINESS_CONFIG, type BranchConfig } from '../config/business.config'

export type Branch = BranchConfig

export const BRANCHES: Branch[] = BUSINESS_CONFIG.branches

export const DEFAULT_GOAL = BUSINESS_CONFIG.defaultQuotaGoal


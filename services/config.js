export const CLOUD_FUNCTION_BASE = 'https://mp-02c0cdb6-e9ba-4344-806d-7626ebb8f055.cloudfunctions.net'

export const ADMIN_PASSWORD = process.env.ADMIN_PASSWORD || 'arts2024admin'

export const COMPETITION_TYPES = {
  VOCAL: 'vocal',
  DANCE: 'dance',
  INSTRUMENTAL: 'instrumental'
}

export const GROUP_NAMES = {
  JUNIOR: 'junior',
  SENIOR: 'senior'
}

export const CompetitionStatus = {
  PENDING: 'pending',
  ACTIVE: 'active',
  COMPLETED: 'completed'
}

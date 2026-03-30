export class AuthMeResponseDto {
  user!: {
    id: string
    email: string
    firstName: string
    lastName: string
    emailVerified: boolean
    rppsNumber: string | null
    preferences: {
      roundingStep?: 0.25 | 0.5 | 1.0 | 2.5
      defaultRER?: number
      weightUnit?: 'kg'
    } | null
  }
  tenant!: {
    id: string
    name: string
    subscriptionStatus: 'trial' | 'active' | 'past_due' | 'expired' | 'tester'
    trialEndsAt: Date | null
  }
}


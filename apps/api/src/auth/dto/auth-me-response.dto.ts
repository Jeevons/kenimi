export class AuthMeResponseDto {
  user!: {
    id: string
    email: string
    firstName: string
    lastName: string
    emailVerified: boolean
  }
  tenant!: {
    id: string
    name: string
    subscriptionStatus: 'trial' | 'active' | 'past_due' | 'expired' | 'tester'
    trialEndsAt: Date | null
  }
}


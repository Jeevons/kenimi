import { createAuthClient } from 'better-auth/react'
import { organizationClient } from 'better-auth/client/plugins'
import { twoFactorClient } from 'better-auth/client/plugins'
import { magicLinkClient } from 'better-auth/client/plugins'
import { sentinelClient } from '@better-auth/infra/client'

export const authClient = createAuthClient({
  baseURL: process.env['NEXT_PUBLIC_API_URL'] ?? 'http://localhost:3001',
  plugins: [
    organizationClient(),
    twoFactorClient(),
    magicLinkClient(),
    sentinelClient(),
  ],
})

// Named exports pour usage direct dans les composants
export const { signIn, signUp, signOut, useSession } = authClient

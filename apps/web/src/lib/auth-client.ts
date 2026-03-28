import { createAuthClient } from 'better-auth/react'
import { organizationClient } from 'better-auth/client/plugins'
import { twoFactorClient } from 'better-auth/client/plugins'
import { magicLinkClient } from 'better-auth/client/plugins'

export const authClient = createAuthClient({
  baseURL: process.env['NEXT_PUBLIC_API_URL'] ?? 'http://localhost:3001',
  plugins: [
    organizationClient(),
    twoFactorClient(),
    magicLinkClient(),
  ],
})

// Named exports pour usage direct dans les composants
export const { signIn, signUp, signOut, useSession } = authClient

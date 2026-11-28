import { signIn } from 'next-auth/react'

// openSession signs in with the tokens account-api returned: after the emailed code, or at a sign-up whose email
// domain the team exempted from it.
export async function openSession(tokens: { access_token: string; refresh_token: string }) {
    const res = await signIn('tokens', { access_token: tokens.access_token, refresh_token: tokens.refresh_token, redirect: false })
    if (!res || res.error) throw new Error('sign-in with account-api tokens')
}

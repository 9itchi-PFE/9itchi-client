import { api } from './ApiService'
import type { FirstTouch } from '@/lib/attribution'

type AuthResponse = { user: { id: string; name: string; email: string; role: string; status: string }; access_token: string; refresh_token: string }

// SignUpResponse: a code to ask for, or, for an email domain the team exempted, the tokens verify-email would return.
export type SignUpResponse = { email: string; verification_required: true } | (AuthResponse & { email: string; verification_required: false })

// Sign-in itself goes through NextAuth (configs/auth.config.ts); these are the calls made from the browser.
const AuthService = {
    // A new account gets no session: account-api emails a 6-digit code first (verifyEmail opens the session), unless
    // its email domain is exempted, then the session opens at once.
    signUp: (data: { name: string; email: string; password: string; school?: string; language?: string; first_touch?: FirstTouch }) =>
        api('account').post<SignUpResponse>('/auth/signup', data),
    verifyEmail: (data: { email: string; code: string }) => api('account').post<AuthResponse>('/auth/verify-email', data),
    resendVerification: (email: string) => api('account').post('/auth/resend-verification', { email }),
    forgotPassword: (email: string) => api('account').post('/auth/forgot-password', { email }),
    resetPassword: (data: { email: string; code: string; new_password: string }) => api('account').post('/auth/reset-password', data),
}

export default AuthService

"use client"

import { useState, useRef, Suspense } from "react"
import Link from "next/link"
import { useRouter, useSearchParams } from "next/navigation"
import { Eye, EyeOff, Mail, Lock, User, Loader2 } from "lucide-react"
import { useForm } from "react-hook-form"
import { zodResolver } from "@hookform/resolvers/zod"

import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Separator } from "@/components/ui/separator"
import { Form, FormField, FormItem, FormLabel, FormControl, FormMessage } from "@/components/ui/form"
import { PasswordStrength } from "@/components/ui/password-strength"
import Logo from "@/components/logo"
import { authClient } from "@/lib/auth-client"
import { signUpSchema, type SignUpFormValues } from "@/validation"
import { checkEmailAvailability } from "@/actions/check-email"

function GoogleIcon({ className }: { className?: string }) {
    return (
        <svg viewBox="0 0 24 24" className={className} fill="none">
            <path
                d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92a5.06 5.06 0 0 1-2.2 3.32v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.1z"
                fill="#4285F4"
            />
            <path
                d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
                fill="#34A853"
            />
            <path
                d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z"
                fill="#FBBC05"
            />
            <path
                d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"
                fill="#EA4335"
            />
        </svg>
    )
}

function FacebookIcon({ className }: { className?: string }) {
    return (
        <svg viewBox="0 0 24 24" className={className} fill="#1877F2">
            <path d="M24 12.073c0-6.627-5.373-12-12-12s-12 5.373-12 12c0 5.99 4.388 10.954 10.125 11.854v-8.385H7.078v-3.47h3.047V9.43c0-3.007 1.792-4.669 4.533-4.669 1.312 0 2.686.235 2.686.235v2.953H15.83c-1.491 0-1.956.925-1.956 1.874v2.25h3.328l-.532 3.47h-2.796v8.385C19.612 23.027 24 18.062 24 12.073z" />
        </svg>
    )
}

export default function SignUpPage() {
    return (
        <Suspense fallback={<div className="mx-auto w-full max-w-7xl flex items-center justify-center min-h-screen"><Loader2 className="size-6 animate-spin text-muted-foreground" /></div>}>
            <SignUpForm />
        </Suspense>
    )
}

function SignUpForm() {
    const router = useRouter()
    const searchParams = useSearchParams()
    const redirectTo = searchParams.get("redirectTo")
    const [showPassword, setShowPassword] = useState(false)
    const [showConfirmPassword, setShowConfirmPassword] = useState(false)
    const [error, setError] = useState("")

    const form = useForm<SignUpFormValues>({
        resolver: zodResolver(signUpSchema),
        defaultValues: {
            name: "",
            email: "",
            password: "",
            confirmPassword: "",
        },
    })

    const passwordValue = form.watch("password")
    const { formState: { isSubmitting } } = form

    async function handleSubmit(values: SignUpFormValues) {
        setError("")
        try {
            const { available, reason } = await checkEmailAvailability(values.email)
            if (!available && (reason === "disposable" || reason === "invalid")) {
                setError(
                    reason === "disposable"
                        ? "Disposable email addresses are not allowed. Please use a permanent email."
                        : "This email domain does not appear to accept emails. Please use a valid email address."
                )
                return
            }

            const { error: authError } = await authClient.signUp.email({
                name: values.name,
                email: values.email,
                password: values.password,
            })

            if (authError) {
                setError(
                    authError.message?.toLowerCase().includes("already")
                        ? "This email is already registered. Please sign in instead."
                        : authError.message || "Could not create account"
                )
                return
            }

            const verifyUrl = new URL(`/verify-email`, window.location.origin)
            verifyUrl.searchParams.set("email", values.email)
            if (redirectTo) {
                verifyUrl.searchParams.set("redirectTo", redirectTo)
            }
            router.push(verifyUrl.pathname + verifyUrl.search)
        } catch {
            setError("Something went wrong. Please try again.")
        }
    }

    const [checkingEmail, setCheckingEmail] = useState(false)
    const emailCheckRef = useRef(0)

    async function handleEmailBlur(emailValue: string) {
        if (!emailValue || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(emailValue)) return

        const tick = ++emailCheckRef.current
        setCheckingEmail(true)

        try {
            const { available, reason } = await checkEmailAvailability(emailValue)

            if (tick !== emailCheckRef.current) return

            if (!available) {
                const message = reason === "disposable"
                    ? "Disposable email addresses are not allowed"
                    : "This email domain does not accept emails"
                form.setError("email", { type: "server", message })
            }
        } catch {
            // Silently fail — server-side validation on submit will catch issues
        } finally {
            if (tick === emailCheckRef.current) {
                setCheckingEmail(false)
            }
        }
    }

    const GoogleWithSignIn = async () => {
        const opts: { provider: "google"; callbackURL?: string } = {
            provider: "google",
        }
        if (redirectTo) {
            opts.callbackURL = redirectTo
        }
        await authClient.signIn.social(opts)
    }

    return (
        <div className="mx-auto w-full max-w-7xl flex items-center justify-center min-h-screen">
            <div className="grid min-h-[600px] grid-cols-1 overflow-hidden rounded-[40px] border border-border bg-card shadow-xl lg:grid-cols-[1fr_1.1fr]">
                {/* Left — Brand Panel */}
                <div className="relative flex flex-col justify-between bg-primary p-0 text-primary-foreground md:p-0 lg:p-0">
                    <div className="flex flex-col gap-6 p-8 md:p-10 lg:p-12">
                        <Logo />
                        <div className="space-y-4">
                            <h1 className="font-heading text-3xl font-bold leading-tight md:text-4xl">
                                Join Us!
                            </h1>
                            <p className="max-w-xs text-sm leading-relaxed text-primary-foreground/85 md:text-base">
                                Create your account to shop, book services, and access
                                exclusive pet care resources.
                            </p>
                        </div>
                    </div>

                    <div className="hidden space-y-4 p-8 md:p-10 lg:block lg:p-12">
                        <div className="flex items-center gap-3">
                            <div className="size-2 rounded-full bg-primary-foreground/40" />
                            <div className="size-2 rounded-full bg-primary-foreground/60" />
                            <div className="size-2 rounded-full bg-primary-foreground" />
                        </div>
                        <p className="text-sm text-primary-foreground/70">
                            From Grooming to Goodies — we&apos;ve got your pet covered.
                        </p>
                    </div>

                    <img
                        src="/paw-gold.svg"
                        alt=""
                        className="absolute -bottom-6 -right-6 size-32 opacity-20"
                    />
                </div>

                {/* Right — Form Panel */}
                <div className="flex flex-col justify-center p-8 md:p-10 lg:p-12">
                    <div>
                        <h2 className="font-heading text-2xl font-bold text-foreground">
                            Create Account
                        </h2>
                        <p className="mt-1 text-sm text-muted-foreground">
                            Fill in your details to get started.
                        </p>
                    </div>

                    <Form {...form}>
                        <form onSubmit={form.handleSubmit(handleSubmit)} className="mt-8 space-y-5">
                            <FormField
                                control={form.control}
                                name="name"
                                render={({ field }) => (
                                    <FormItem>
                                        <FormLabel>Full Name</FormLabel>
                                        <FormControl>
                                            <div className="relative">
                                                <User className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
                                                <Input
                                                    {...field}
                                                    placeholder="John Doe"
                                                    className="h-12 border-border bg-secondary pl-10"
                                                    autoComplete="name"
                                                />
                                            </div>
                                        </FormControl>
                                        <FormMessage />
                                    </FormItem>
                                )}
                            />

                            <FormField
                                control={form.control}
                                name="email"
                                render={({ field }) => (
                                    <FormItem>
                                        <FormLabel>Email Address</FormLabel>
                                        <FormControl>
                                            <div className="relative">
                                                <Mail className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
                                                <Input
                                                    {...field}
                                                    type="email"
                                                    placeholder="hello@example.com"
                                                    className="h-12 border-border bg-secondary pl-10"
                                                    autoComplete="email"
                                                    onChange={(e) => {
                                                        field.onChange(e)
                                                        if (form.formState.errors.email?.type === "server") {
                                                            form.clearErrors("email")
                                                        }
                                                    }}
                                                    onBlur={() => {
                                                        field.onBlur()
                                                        handleEmailBlur(field.value)
                                                    }}
                                                />
                                                {checkingEmail && (
                                                    <Loader2 className="absolute right-3 top-1/2 size-4 -translate-y-1/2 animate-spin text-muted-foreground" />
                                                )}
                                            </div>
                                        </FormControl>
                                        <FormMessage />
                                    </FormItem>
                                )}
                            />

                            <FormField
                                control={form.control}
                                name="password"
                                render={({ field }) => (
                                    <FormItem>
                                        <FormLabel>Password</FormLabel>
                                        <FormControl>
                                            <div className="relative">
                                                <Lock className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
                                                <Input
                                                    {...field}
                                                    type={showPassword ? "text" : "password"}
                                                    placeholder="At least 8 characters"
                                                    className="h-12 border-border bg-secondary pl-10"
                                                    autoComplete="new-password"
                                                />
                                                <button
                                                    type="button"
                                                    onClick={() => setShowPassword(!showPassword)}
                                                    className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground cursor-pointer"
                                                    aria-label={showPassword ? "Hide password" : "Show password"}
                                                >
                                                    {showPassword ? (
                                                        <EyeOff className="size-4" />
                                                    ) : (
                                                        <Eye className="size-4" />
                                                    )}
                                                </button>
                                            </div>
                                        </FormControl>
                                        <FormMessage />
                                        <PasswordStrength password={passwordValue} />
                                    </FormItem>
                                )}
                            />

                            <FormField
                                control={form.control}
                                name="confirmPassword"
                                render={({ field }) => (
                                    <FormItem>
                                        <FormLabel>Confirm Password</FormLabel>
                                        <FormControl>
                                            <div className="relative">
                                                <Lock className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
                                                <Input
                                                    {...field}
                                                    type={showConfirmPassword ? "text" : "password"}
                                                    placeholder="Re-enter your password"
                                                    className="h-12 border-border bg-secondary pl-10"
                                                    autoComplete="new-password"
                                                />
                                                <button
                                                    type="button"
                                                    onClick={() => setShowConfirmPassword(!showConfirmPassword)}
                                                    className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground cursor-pointer"
                                                    aria-label={showConfirmPassword ? "Hide password" : "Show password"}
                                                >
                                                    {showConfirmPassword ? (
                                                        <EyeOff className="size-4" />
                                                    ) : (
                                                        <Eye className="size-4" />
                                                    )}
                                                </button>
                                            </div>
                                        </FormControl>
                                        <FormMessage />
                                    </FormItem>
                                )}
                            />

                            {error && (
                                <p className="text-destructive text-sm">{error}</p>
                            )}

                            <Button
                                type="submit"
                                disabled={isSubmitting}
                                className="h-12 w-full rounded-full text-base font-semibold shadow-md cursor-pointer"
                            >
                                {isSubmitting ? "Creating account..." : "Create Account"}
                            </Button>
                        </form>
                    </Form>

                    {/* Divider */}
                    <div className="my-6 flex items-center gap-3">
                        <Separator className="flex-1" />
                        <span className="text-xs text-muted-foreground">
                            Or continue with
                        </span>
                        <Separator className="flex-1" />
                    </div>

                    {/* Social Buttons */}
                    <div className="grid grid-cols-2 gap-3">
                        <Button
                            variant="outline"
                            className="flex h-12 items-center gap-2.5 rounded-full border-border text-sm font-medium cursor-pointer"
                            onClick={GoogleWithSignIn}
                        >
                            <GoogleIcon className="size-5 shrink-0" />
                            Google
                        </Button>
                        <Button
                            variant="outline"
                            disabled
                            className="flex h-12 items-center gap-2.5 rounded-full border-border text-sm font-medium opacity-50 cursor-not-allowed"
                        >
                            <FacebookIcon className="size-5 shrink-0" />
                            Facebook
                        </Button>
                    </div>

                    {/* Sign In Link */}
                    <p className="mt-8 text-center text-sm text-muted-foreground">
                        Already have an account?{" "}
                        <Link
                            href={`/login${redirectTo ? `?redirectTo=${encodeURIComponent(redirectTo)}` : ""}`}
                            className="font-semibold text-primary underline-offset-4 hover:underline"
                        >
                            Sign in
                        </Link>
                    </p>
                </div>
            </div>
        </div>
    )
}

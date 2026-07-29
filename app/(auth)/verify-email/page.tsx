"use client"

import { useState, useRef, useEffect, Suspense } from "react"
import { useRouter, useSearchParams } from "next/navigation"
import Link from "next/link"
import { Mail, CheckCircle2 } from "lucide-react"
import { Button } from "@/components/ui/button"
import Logo from "@/components/logo"
import { authClient } from "@/lib/auth-client"
import { verifySignupOtp, resendSignupOtp } from "@/actions/pending-signup"

function VerifyEmailForm() {
    const router = useRouter()
    const searchParams = useSearchParams()
    const email = searchParams.get("email") || ""
    const redirectTo = searchParams.get("redirectTo")
    const flow = searchParams.get("flow")

    const [code, setCode] = useState(["", "", "", "", "", ""])
    const [pending, setPending] = useState(false)
    const [error, setError] = useState("")
    const [success, setSuccess] = useState(false)
    const [resendCooldown, setResendCooldown] = useState(30)
    const [resending, setResending] = useState(false)
    const inputsRef = useRef<(HTMLInputElement | null)[]>([])

    useEffect(() => {
        inputsRef.current[0]?.focus()
    }, [])

    useEffect(() => {
        if (resendCooldown <= 0) return
        const t = setTimeout(() => setResendCooldown((c) => c - 1), 1000)
        return () => clearTimeout(t)
    }, [resendCooldown])

    function handleChange(index: number, value: string) {
        if (!/^\d*$/.test(value)) return
        const next = [...code]
        next[index] = value.slice(-1)
        setCode(next)
        setError("")
        if (value && index < 5) {
            inputsRef.current[index + 1]?.focus()
        }
        if (index === 5 && value) {
            setTimeout(() => doVerify(next.join("")), 50)
        }
    }

    function handleKeyDown(index: number, e: React.KeyboardEvent) {
        if (e.key === "Backspace" && !code[index] && index > 0) {
            inputsRef.current[index - 1]?.focus()
        }
    }

    function handlePaste(e: React.ClipboardEvent) {
        e.preventDefault()
        const digits = e.clipboardData.getData("text").replace(/\D/g, "").slice(0, 6)
        const next = [...code]
        for (let i = 0; i < digits.length; i++) next[i] = digits[i]
        setCode(next)
        setError("")
        if (digits.length === 6) setTimeout(() => doVerify(digits), 50)
    }

    async function doVerify(otp: string) {
        setPending(true)
        setError("")
        try {
            if (flow === "signup") {
                const result = await verifySignupOtp({ email, otp })
                if (!result.success) {
                    setError(result.error || "Invalid code")
                    setCode(["", "", "", "", "", ""])
                    inputsRef.current[0]?.focus()
                    return
                }
            } else {
                const { error: err } = await authClient.emailOtp.verifyEmail({ email, otp })
                if (err) {
                    setError(err.message || "Invalid code")
                    setCode(["", "", "", "", "", ""])
                    inputsRef.current[0]?.focus()
                    return
                }
            }
            setSuccess(true)
            const safeRedirect = redirectTo?.startsWith("/") && !redirectTo.startsWith("//") ? redirectTo : null
            const target = safeRedirect || "/"
            setTimeout(() => {
                if (flow === "signup") {
                    window.location.replace(target)
                } else {
                    router.push(target)
                }
            }, 1200)
        } catch {
            setError("Something went wrong. Please try again.")
        } finally {
            setPending(false)
        }
    }

    async function handleResend() {
        setResending(true)
        try {
            if (flow === "signup") {
                const result = await resendSignupOtp({ email })
                if (!result.success) {
                    setError(result.error || "Failed to resend code")
                    return
                }
            } else {
                const { error: err } = await authClient.emailOtp.sendVerificationOtp({
                    email,
                    type: "email-verification",
                })
                if (err) {
                    setError(err.message || "Failed to resend code")
                    return
                }
            }
            setResendCooldown(30)
            setCode(["", "", "", "", "", ""])
            setError("")
            inputsRef.current[0]?.focus()
        } catch {
            setError("Something went wrong. Please try again.")
        } finally {
            setResending(false)
        }
    }

    if (!email) {
        return (
            <div className="mx-auto w-full max-w-7xl flex items-center justify-center min-h-screen p-4">
                <div className="rounded-[40px] border border-border bg-card p-10 text-center shadow-xl max-w-md">
                    <Mail className="mx-auto size-12 text-muted-foreground" />
                    <h2 className="mt-4 font-heading text-xl font-bold">Missing email</h2>
                    <p className="mt-2 text-sm text-muted-foreground">
                        No email address was provided. Please go back to{" "}
                        <Link href="/signup" className="text-primary underline-offset-4 hover:underline">
                            sign up
                        </Link>
                        .
                    </p>
                </div>
            </div>
        )
    }

    return (
        <div className="mx-auto w-full max-w-7xl flex items-center justify-center min-h-screen">
            <div className="grid min-h-[500px] grid-cols-1 overflow-hidden rounded-[40px] border border-border bg-card shadow-xl lg:grid-cols-[1fr_1.1fr]">
                <div className="relative flex flex-col justify-between bg-primary p-0 text-primary-foreground">
                    <div className="flex flex-col gap-6 p-8 md:p-10 lg:p-12">
                        <Logo />
                        <div className="space-y-4">
                            <h1 className="font-heading text-3xl font-bold leading-tight md:text-4xl">
                                Check Your Email
                            </h1>
                            <p className="max-w-xs text-sm leading-relaxed text-primary-foreground/85 md:text-base">
                                We sent a verification code to your email. Enter it below to activate your account.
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

                <div className="flex flex-col justify-center p-8 md:p-10 lg:p-12">
                    {success ? (
                        <div className="text-center">
                            <CheckCircle2 className="mx-auto size-14 text-primary" />
                            <h2 className="mt-4 font-heading text-2xl font-bold text-foreground">
                                Email Verified!
                            </h2>
                            <p className="mt-2 text-sm text-muted-foreground">
                                {redirectTo ? "Redirecting..." : "Redirecting to your dashboard..."}
                            </p>
                        </div>
                    ) : (
                        <>
                            <div>
                                <h2 className="font-heading text-2xl font-bold text-foreground">
                                    Verify Email Address
                                </h2>
                                <p className="mt-1 text-sm text-muted-foreground">
                                    Enter the 6-digit code sent to{" "}
                                    <span className="font-medium text-foreground">{email}</span>
                                </p>
                            </div>

                            <div className="mt-8">
                                <div className="flex items-center justify-center gap-2 sm:gap-3">
                                    {code.map((digit, i) => (
                                        <input
                                            key={i}
                                            ref={(el) => { inputsRef.current[i] = el }}
                                            type="text"
                                            inputMode="numeric"
                                            maxLength={1}
                                            value={digit}
                                            onChange={(e) => handleChange(i, e.target.value)}
                                            onKeyDown={(e) => handleKeyDown(i, e)}
                                            onPaste={i === 0 ? handlePaste : undefined}
                                            disabled={pending}
                                            className="size-11 sm:size-13 rounded-lg border border-input bg-transparent text-center font-heading text-xl font-bold text-foreground outline-none transition-colors focus:border-ring focus:ring-3 focus:ring-ring/50 disabled:opacity-50"
                                        />
                                    ))}
                                </div>

                                {error && (
                                    <p className="mt-4 text-center text-sm text-destructive">{error}</p>
                                )}

                                <Button
                                    onClick={() => doVerify(code.join(""))}
                                    disabled={pending || code.some((c) => !c)}
                                    className="mt-6 h-12 w-full rounded-full text-base font-semibold shadow-md cursor-pointer"
                                >
                                    {pending ? "Verifying..." : "Verify Email"}
                                </Button>
                            </div>

                            <div className="mt-6 text-center">
                                <button
                                    onClick={handleResend}
                                    disabled={resending || resendCooldown > 0}
                                    className="text-sm text-muted-foreground underline-offset-4 hover:text-foreground hover:underline disabled:cursor-not-allowed disabled:opacity-50 cursor-pointer"
                                >
                                    {resending
                                        ? "Sending..."
                                        : resendCooldown > 0
                                            ? `Resend code in ${resendCooldown}s`
                                            : "Resend code"}
                                </button>
                            </div>

                            <p className="mt-8 text-center text-sm text-muted-foreground">
                                Didn&apos;t sign up?{" "}
                                <Link
                                    href="/signup"
                                    className="font-semibold text-primary underline-offset-4 hover:underline"
                                >
                                    Create an account
                                </Link>
                            </p>
                        </>
                    )}
                </div>
            </div>
        </div>
    )
}

export default function VerifyEmailPage() {
    return (
        <Suspense>
            <VerifyEmailForm />
        </Suspense>
    )
}

import { betterAuth } from "better-auth";
import { drizzleAdapter } from "better-auth/adapters/drizzle";
import { eq } from "drizzle-orm";
import { db } from "@/db";
import { nextCookies } from "better-auth/next-js";
import { emailOTP } from "better-auth/plugins";
import * as schema from "@/db/schema";
import { sendEmail } from "./email";
import { cartMergePlugin } from "./auth-plugins/cart-merge";

function getSubject(type: string) {
    const labels: Record<string, string> = {
        "email-verification": "Verify your email",
        "sign-in": "Sign-in code",
        "forget-password": "Reset your password",
        "change-email": "Confirm your email change",
    };
    return `WhiskerCare - ${labels[type] || "Verification code"}`;
}

export const auth = betterAuth({
    database: drizzleAdapter(db, {
        provider: "pg",
        schema: schema
    }),
    rateLimit: {
        enabled: true,
    },
    emailVerification: {
        sendOnSignUp: true,
    },
    emailAndPassword: {
        enabled: true,
    },
    socialProviders: {
        google: {
            clientId: process.env.GOOGLE_CLIENT_ID as string,
            clientSecret: process.env.GOOGLE_CLIENT_SECRET as string,
            overrideUserInfoOnSignIn: true,
        },
    },
    session: {
        freshAge: 86400,
    },
    user: {
        additionalFields: {
            role: {
                type: "string",
                required: true,
                defaultValue: "user",
                input: false,
            },
        },
        deleteUser: {
            enabled: true,
            beforeDelete: async (user) => {
                try {
                    const accounts = await db
                        .select({ providerId: schema.account.providerId })
                        .from(schema.account)
                        .where(eq(schema.account.userId, user.id))
                    const hasPassword = accounts.some(
                        (a) => a.providerId === "credential"
                    )
                    if (!hasPassword) {
                        console.warn(
                            `[account-deletion] OAuth-fallback (session freshness only, no live re-auth): user=${user.id}, email=${user.email}`
                        )
                    }
                } catch (e) {
                    console.error(`[account-deletion] Failed to check accounts for user=${user.id}:`, e)
                }

                try {
                    await db
                        .update(schema.order)
                        .set({ guestName: user.name, guestEmail: user.email })
                        .where(eq(schema.order.userId, user.id))
                } catch (e) {
                    console.error(`[account-deletion] Failed to snapshot orders for user=${user.id}:`, e)
                }

                try {
                    await db
                        .update(schema.booking)
                        .set({ guestName: user.name, guestEmail: user.email })
                        .where(eq(schema.booking.userId, user.id))
                } catch (e) {
                    console.error(`[account-deletion] Failed to snapshot bookings for user=${user.id}:`, e)
                }
            },
        },
    },
    plugins: [
        emailOTP({
            overrideDefaultEmailVerification: true,
            sendVerificationOnSignUp: true,
            expiresIn: 300,
            async sendVerificationOTP({ email, otp, type }) {
                await sendEmail({
                    to: email,
                    subject: getSubject(type),
                    text: [
                        `Your verification code is: ${otp}`,
                        "",
                        "This code expires in 5 minutes.",
                        "",
                        "If you didn't request this, please ignore this email.",
                        "",
                        "Best regards",
                        "WhiskerCare Team",
                    ].join("\n"),
                });
            },
        }),
        cartMergePlugin,
        nextCookies(),
    ],
});

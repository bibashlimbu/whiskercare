import { betterAuth } from "better-auth";
import { drizzleAdapter } from "better-auth/adapters/drizzle";
import { db } from "@/db";
import { nextCookies } from "better-auth/next-js";
import { emailOTP } from "better-auth/plugins";
import * as schema from "@/db/schema";
import { sendEmail } from "./email";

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
    user: {
        additionalFields: {
            role: {
                type: "string",
                required: true,
                defaultValue: "user",
                input: false,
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
        nextCookies(),
    ],
});

import { Check, X } from "lucide-react"

const requirements = [
  { label: "At least 8 characters", test: (p: string) => p.length >= 8 },
  { label: "At least 1 uppercase letter", test: (p: string) => /[A-Z]/.test(p) },
  { label: "At least 1 lowercase letter", test: (p: string) => /[a-z]/.test(p) },
  { label: "At least 1 number", test: (p: string) => /\d/.test(p) },
  { label: "At least 1 special character", test: (p: string) => /[^A-Za-z0-9]/.test(p) },
] as const

const strengthMap = [
  { label: "Too weak", barColor: "bg-gray-300", textColor: "text-gray-500" },
  { label: "Weak", barColor: "bg-red-500", textColor: "text-red-500" },
  { label: "Fair", barColor: "bg-orange-500", textColor: "text-orange-500" },
  { label: "Good", barColor: "bg-yellow-500", textColor: "text-yellow-600" },
  { label: "Strong", barColor: "bg-lime-500", textColor: "text-lime-600" },
  { label: "Very strong", barColor: "bg-green-500", textColor: "text-green-600" },
] as const

export function PasswordStrength({ password }: { password: string }) {
  if (!password) return null

  const metCount = requirements.filter((r) => r.test(password)).length
  const { label, barColor, textColor } = strengthMap[metCount]

  return (
    <div className="space-y-2.5">
      <div className="h-1.5 w-full overflow-hidden rounded-full bg-muted">
        <div
          className={`h-full rounded-full transition-all duration-300 ${barColor}`}
          style={{ width: `${(metCount / requirements.length) * 100}%` }}
        />
      </div>

      <p className={`text-xs font-medium ${textColor}`}>{label}</p>

      <ul className="space-y-1">
        {requirements.map((req) => {
          const isMet = req.test(password)
          return (
            <li key={req.label} className="flex items-center gap-2 text-xs">
              {isMet ? (
                <Check className="size-3 shrink-0 text-green-500" />
              ) : (
                <X className="size-3 shrink-0 text-muted-foreground/40" />
              )}
              <span className={isMet ? "text-foreground" : "text-muted-foreground"}>
                {req.label}
              </span>
            </li>
          )
        })}
      </ul>
    </div>
  )
}

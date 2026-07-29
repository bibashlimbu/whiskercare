import { randomBytes, randomInt } from "crypto"

const CONFIRMATION_CODE_LENGTH = 6
const CONFIRMATION_CODE_CHARSET = "ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789"

export function generateManageToken(): string {
  return randomBytes(32).toString("hex")
}

export function generateConfirmationCode(): string {
  let code = ""
  for (let i = 0; i < CONFIRMATION_CODE_LENGTH; i++) {
    code += CONFIRMATION_CODE_CHARSET[randomInt(CONFIRMATION_CODE_CHARSET.length)]
  }
  return code
}

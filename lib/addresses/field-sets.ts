import { z } from "zod"

export type AddressFieldDefinition = {
  name: string
  label: string
  type: "text" | "email" | "textarea"
  required: boolean
}

export type AddressFieldSet = AddressFieldDefinition[]

export const ADDRESS_FIELD_SETS: Record<string, AddressFieldSet> = {
  NP: [
    { name: "fullName", label: "Full Name", type: "text", required: true },
    { name: "phone", label: "Phone", type: "text", required: true },
    { name: "email", label: "Email", type: "email", required: false },
    { name: "streetAddress", label: "Street Address", type: "text", required: true },
    { name: "city", label: "City", type: "text", required: true },
    { name: "district", label: "District", type: "text", required: true },
    { name: "state", label: "Province", type: "text", required: true },
    { name: "pinCode", label: "Postal Code", type: "text", required: false },
    { name: "notes", label: "Order Notes", type: "textarea", required: false },
  ],
}

const MAX_LENGTHS: Record<string, number> = {
  fullName: 200,
  phone: 30,
  email: 200,
  streetAddress: 500,
  city: 200,
  district: 200,
  state: 200,
  pinCode: 20,
  notes: 2000,
}

export function getActiveFieldSet(): AddressFieldSet {
  return ADDRESS_FIELD_SETS[process.env.STORE_COUNTRY ?? "NP"] ?? ADDRESS_FIELD_SETS.NP
}

export function generateAddressSchema(fieldSet: AddressFieldSet) {
  const shape: Record<string, z.ZodString> = {}
  for (const f of fieldSet) {
    const maxLen = MAX_LENGTHS[f.name] ?? 200
    let field = z.string().trim().max(maxLen)
    if (f.required) {
      field = field.min(1, `${f.label} is required`)
    }
    if (f.type === "email") {
      field = field.email("Invalid email address")
    }
    shape[f.name] = field
  }
  return z.object(shape)
}

export type GeneratedAddressFields = z.infer<ReturnType<typeof generateAddressSchema>>

"use client"

import { useEffect, useRef } from "react"

type Props = {
  action: string
  postData: Record<string, string>
}

export function EsewaRedirect({ action, postData }: Props) {
  const formRef = useRef<HTMLFormElement>(null)

  useEffect(() => {
    formRef.current?.submit()
  }, [])

  return (
    <form ref={formRef} method="POST" action={action} className="hidden">
      {Object.entries(postData).map(([key, value]) => (
        <input key={key} type="hidden" name={key} value={value} />
      ))}
    </form>
  )
}

import Link from "next/link";
import Image from "next/image";

function Logo() {
    return (
        <Link href="/" className="flex shrink-0 items-center gap-2.5">
            <Image
                src="/logo.svg"
                alt="WhiskerCare Hub"
                width={44}
                height={44}
                className="size-9 md:size-10"
            />
            <span className="hidden font-heading text-base font-bold tracking-tight md:block md:text-lg">
                WhiskerCare
            </span>
        </Link>
    )
}

export default Logo;
import { cn } from "@/lib/utils"

export function Logo({ className }: { className?: string }) {
  return (
    <span
      aria-hidden="true"
      className={cn(
        "grid size-[38px] shrink-0 place-items-center rounded-[11px] bg-gradient-to-br from-[#3B6CF6] to-[#6C8CFF] text-[17px] font-extrabold tracking-[-0.03em] text-white shadow-[0_4px_10px_rgba(59,108,246,0.28)]",
        className,
      )}
    >
      D
    </span>
  )
}

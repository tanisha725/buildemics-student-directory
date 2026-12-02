import { cn } from "@/lib/cn";

export function initials(name: string) {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  return ((parts[0]?.[0] ?? "") + (parts.length > 1 ? parts[parts.length - 1][0] : "")).toUpperCase() || "?";
}

export function Avatar({ name, size = "md" }: { name: string; size?: "md" | "lg" }) {
  return (
    <span
      aria-hidden
      className={cn(
        "grid shrink-0 place-items-center rounded-2xl brand-gradient font-bold text-white shadow-sm",
        size === "md" ? "size-12 text-base" : "size-20 text-2xl sm:size-24 sm:text-3xl",
      )}
    >
      {initials(name)}
    </span>
  );
}

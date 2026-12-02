import Link from "next/link";

export function Logo({ inverted = false }: { inverted?: boolean }) {
  return (
    <Link href="/" className="group inline-flex items-center gap-2.5" aria-label="Buildemics Student Directory — home">
      <span className="grid size-8 place-items-center rounded-xl brand-gradient text-sm font-black text-white shadow-sm">
        b
      </span>
      <span className="flex flex-col leading-none">
        <span className={`text-lg font-bold tracking-tight ${inverted ? "text-white" : "text-ink"}`}>buildemics</span>
        <span className={`text-[11px] font-medium ${inverted ? "text-white/70" : "text-muted"}`}>Student Directory</span>
      </span>
    </Link>
  );
}

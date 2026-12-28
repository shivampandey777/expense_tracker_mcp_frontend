const fmtCache = new Map<string, Intl.NumberFormat | null>();

function localeFor(currency: string): string {
  return currency === "INR" ? "en-IN" : "en-US";
}

function currencyFmt(currency: string, options?: Intl.NumberFormatOptions): Intl.NumberFormat | null {
  const key = `${currency}:${JSON.stringify(options ?? {})}`;
  if (!fmtCache.has(key)) {
    try {
      fmtCache.set(
        key,
        new Intl.NumberFormat(localeFor(currency), { style: "currency", currency, ...(options ?? {}) }),
      );
    } catch {
      fmtCache.set(key, null);
    }
  }
  return fmtCache.get(key) ?? null;
}

export function fmtMoney(value: number, currency: string): string {
  const num = Number(value) || 0;
  const fmt = currencyFmt(currency);
  if (fmt) return fmt.format(num);
  return `${currency} ${num.toFixed(2)}`;
}

export function fmtCompact(value: number, currency: string): string {
  const num = Number(value) || 0;
  const fmt = currencyFmt(currency, { notation: "compact", maximumFractionDigits: 1 });
  if (fmt) return fmt.format(num);
  return String(Math.round(num));
}

export function fmtDate(iso: string): string {
  if (!iso) return "";
  const parts = iso.split("-");
  if (parts.length !== 3) return iso;
  const date = new Date(Number(parts[0]), Number(parts[1]) - 1, Number(parts[2]));
  try {
    return new Intl.DateTimeFormat("en-US", { day: "numeric", month: "short", year: "numeric" }).format(date);
  } catch {
    return iso;
  }
}

export function titleCase(value: string): string {
  return String(value || "")
    .split(" ")
    .map((part) => (part ? part.charAt(0).toUpperCase() + part.slice(1) : ""))
    .join(" ");
}

export async function copyToClipboard(text: string): Promise<void> {
  if (navigator.clipboard && window.isSecureContext) {
    await navigator.clipboard.writeText(text);
    return;
  }
  const area = document.createElement("textarea");
  area.value = text;
  area.setAttribute("readonly", "");
  area.style.position = "fixed";
  area.style.opacity = "0";
  document.body.appendChild(area);
  area.select();
  try {
    document.execCommand("copy");
  } finally {
    document.body.removeChild(area);
  }
}

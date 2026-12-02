import Image from "next/image";

export function Logo({ className = "h-14 w-auto" }: { className?: string }) {
  return (
    <Image
      src="/logo.png"
      alt="Masjid Al-ameen, Home of Dawah"
      width={500}
      height={336}
      className={`rounded-xl ${className}`}
      priority
    />
  );
}

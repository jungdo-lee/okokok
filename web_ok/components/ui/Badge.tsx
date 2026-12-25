import { cn } from "@/lib/utils";

type BadgeVariant = "default" | "secondary" | "active" | "ended" | "pinned" | "upcoming";

const variantStyles: Record<BadgeVariant, string> = {
  default: "bg-muted text-muted-foreground",
  secondary: "bg-gray-100 text-gray-600 dark:bg-gray-800 dark:text-gray-300",
  active: "bg-emerald-100 text-emerald-700 dark:bg-emerald-900/30 dark:text-emerald-400",
  ended: "bg-gray-100 text-gray-500 dark:bg-gray-800 dark:text-gray-400",
  pinned: "bg-red-100 text-red-700 dark:bg-red-900/30 dark:text-red-400",
  upcoming: "bg-blue-100 text-blue-700 dark:bg-blue-900/30 dark:text-blue-400",
};

interface BadgeProps {
  variant?: BadgeVariant;
  children: React.ReactNode;
  className?: string;
}

export default function Badge({
  variant = "default",
  children,
  className,
}: BadgeProps) {
  return (
    <span
      className={cn(
        "inline-flex items-center rounded-full px-2 py-0.5 text-xs font-medium",
        variantStyles[variant],
        className
      )}
    >
      {children}
    </span>
  );
}

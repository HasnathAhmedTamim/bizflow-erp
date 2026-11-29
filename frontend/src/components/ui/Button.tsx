import Link from "next/link";
import type { ButtonHTMLAttributes, ComponentProps } from "react";

type Variant = "primary" | "secondary" | "link";
type Size = "sm" | "md";

const VARIANTS: Record<Variant, string> = {
  primary: "rounded bg-indigo-600 font-medium text-white hover:bg-indigo-700",
  secondary: "rounded border border-gray-300 bg-white hover:bg-gray-50",
  link: "text-indigo-600 hover:underline",
};

const SIZES: Record<Size, string> = {
  sm: "px-3 py-1",
  md: "px-4 py-2",
};

type StyleProps = { variant?: Variant; size?: Size; className?: string };

export function buttonClass({ variant = "primary", size = "md", className = "" }: StyleProps = {}) {
  const padding = variant === "link" ? "" : SIZES[size];
  return `inline-flex items-center text-sm disabled:cursor-not-allowed disabled:opacity-50 ${VARIANTS[variant]} ${padding} ${className}`;
}

type ButtonProps = ButtonHTMLAttributes<HTMLButtonElement> & StyleProps;

export function Button({ variant, size, className, type = "button", ...props }: ButtonProps) {
  return <button type={type} className={buttonClass({ variant, size, className })} {...props} />;
}

type ButtonLinkProps = ComponentProps<typeof Link> & StyleProps;

export function ButtonLink({ variant, size, className, ...props }: ButtonLinkProps) {
  return <Link className={buttonClass({ variant, size, className })} {...props} />;
}

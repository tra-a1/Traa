import React from "react";

interface TraLogoProps {
  size?: number;
  className?: string;
}

export function TraLogo({ size = 36, className = "" }: TraLogoProps) {
  return (
    <div
      className={`inline-flex items-center justify-center rounded-xl bg-white border border-neutral-200 shadow-xs shrink-0 ${className}`}
      style={{ width: size, height: size }}
      aria-label="TRA AI Logo"
    >
      <svg
        width={Math.round(size * 0.62)}
        height={Math.round(size * 0.62)}
        viewBox="0 0 100 100"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        aria-hidden="true"
      >
        <path
          d="M50 4C53.2 33.5 66.5 46.8 96 50C66.5 53.2 53.2 66.5 50 96C46.8 66.5 33.5 53.2 4 50C33.5 46.8 46.8 33.5 50 4Z"
          fill="#000000"
        />
      </svg>
    </div>
  );
}

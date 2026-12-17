import type { ReactNode } from "react";

const BASE =
  "rounded-md font-semibold transition duration-300 focus:outline-none focus:ring-2 focus:ring-black";

const VARIANT = {
  primary: "bg-black text-white hover:bg-gray-700 focus:bg-gray-700",
  secondary:
    "border-2 border-black bg-white hover:bg-gray-700 hover:text-white",
  quiet: "border border-black hover:bg-gray-400",
};

const SIZE = {
  small: "px-4 py-2 text-sm",
  medium: "px-6 py-2",
  large: "px-6 py-3",
};

type ButtonProps = {
  children: ReactNode;
  onClick: () => void;
  variant?: keyof typeof VARIANT;
  size?: keyof typeof SIZE;
  disabled?: boolean;
};

function Button({
  children,
  onClick,
  variant = "primary",
  size = "medium",
  disabled = false,
}: ButtonProps) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={`${BASE} ${VARIANT[variant]} ${SIZE[size]}${
        disabled ? "cursor-not-allowed opacity-50" : ""
      }`}
      disabled={disabled}
    >
      {children}
    </button>
  );
}

export default Button;

import { useEffect } from "react";
import type { ReactNode } from "react";

type DialogProps = {
  title: string;
  subtitle?: string;
  onClose: () => void;
  children: ReactNode;
  footer?: ReactNode;
};

function Dialog({ title, subtitle, onClose, children, footer }: DialogProps) {
  useEffect(() => {
    function onKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") onClose();
    }

    document.addEventListener("keydown", onKeyDown);
    return () => document.removeEventListener("keydown", onKeyDown);
  }, [onClose]);

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="dialog-title"
        className="w-full max-w-lg max-h-[90vh] overflow-y-auto rounded-xl bg-gray-300 shadow-md"
      >
        <div className="flex items-start justify-between gap-4 rounded-t-xl bg-gray-700 px-5 py-4 text-white">
          <div>
            <h2 id="dialog-title" className="text-2xl">
              {title}
            </h2>
            {subtitle && <p className="text-sm text-gray-200">{subtitle}</p>}
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close"
            className="rounded px-2 text-2xl font-bold hover:text-gray-300
            focus:outline-none focus:ring-2 focus:ring-white transition duration-300"
          >
            &times;
          </button>
        </div>

        <div className="p-5">{children}</div>

        {footer && (
          <div className="flex flex-wrap justify-end gap-3 px-5 pb-5">{footer}</div>
        )}
      </div>
    </div>
  );
}

export default Dialog;

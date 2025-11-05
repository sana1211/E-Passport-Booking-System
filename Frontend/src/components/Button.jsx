// src/components/Button.jsx
export default function Button({ children, className = "", ...props }) {
    return (
      <button
        className={
          "inline-flex items-center justify-center rounded-xl px-4 py-2 text-sm font-semibold shadow-sm " +
          "bg-indigo-600 text-white hover:bg-indigo-700 focus:outline-none focus:ring-2 focus:ring-indigo-500 " +
          "transition " +
          className
        }
        {...props}
      >
        {children}
      </button>
    );
  }
  
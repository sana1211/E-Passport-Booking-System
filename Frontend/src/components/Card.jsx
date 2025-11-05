// src/components/Card.jsx
export default function Card({ children, className = "" }) {
    return (
      <div
        className={
          "rounded-2xl bg-white shadow-md ring-1 ring-black/5 " +
          "p-5 " +
          className
        }
      >
        {children}
      </div>
    );
  }
  
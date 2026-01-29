import React from "react";

export default function Card({ title, action, children }) {
  return (
    <div className="stm-card p-3 p-md-4">
      <div className="d-flex justify-content-between align-items-baseline gap-2 mb-2">
        <div className="fw-bold">{title}</div>
        {action}
      </div>
      {children}
    </div>
  );
}
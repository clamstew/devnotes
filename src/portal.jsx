import { useEffect, useState } from "react";
import { createPortal } from "react-dom";

export function GenericPortal({ children }) {
  const [mountNode, setMountNode] = useState(null);

  useEffect(() => {
    const el = document.createElement("div");
    el.setAttribute("data-notes-build-portal", "true");
    document.body.appendChild(el);
    setMountNode(el);
    return () => {
      document.body.removeChild(el);
    };
  }, []);

  if (!mountNode) return null;
  return createPortal(children, mountNode);
}

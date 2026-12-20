import { useState, useRef, useEffect } from "react";

export function useHover() {
  const [value, setValue] = useState(false);
  const ref = useRef(null);

  useEffect(() => {
    const node = ref.current;
    if (!node) return undefined;

    const handleMouseOver = () => setValue(true);
    const handleMouseOut = () => setValue(false);

    node.addEventListener("mouseenter", handleMouseOver);
    node.addEventListener("mouseleave", handleMouseOut);

    return () => {
      node.removeEventListener("mouseenter", handleMouseOver);
      node.removeEventListener("mouseleave", handleMouseOut);
    };
  }, []);

  return [ref, value];
}

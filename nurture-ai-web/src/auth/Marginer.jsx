import React from "react";

function Marginer({ direction = "horizontal", margin }) {
  const marginValue = typeof margin === "string" ? margin : `${margin}px`;

  return (
    <span
      className={direction === "horizontal" ? `w-[${marginValue}]` : `h-[${marginValue}]`}
    />
  );
}

export { Marginer };
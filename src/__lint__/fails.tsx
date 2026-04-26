// Fixture: deliberately violates react-hooks/rules-of-hooks so that
// `npm run lint:fixtures` can confirm the rule actually fires.
// EXCLUDED from the regular lint run via eslint.config.js ignores.

import { useState } from "react";

export function BadComponent({ flag }: { flag: boolean }) {
  if (flag) {
    // Conditional hook call — rules-of-hooks must reject this.
    const [count] = useState(0);
    return <p>{count}</p>;
  }
  return null;
}

import { useEffect, useState } from "react";

import { API_BASE_URL } from "@/services/api";

/** KhaaoNow support, as set in admin settings. The built-in number is only used until that loads. */
let known = "+919875054898";

export function useSupportPhone(refresh?: unknown) {
  const [phone, setPhone] = useState(known);
  useEffect(() => {
    fetch(`${API_BASE_URL}/calls/support`)
      .then((res) => res.json())
      .then((json) => {
        const number = json?.data?.number;
        if (!number) return;
        known = number;
        setPhone(number);
      })
      .catch(() => {});
  }, [refresh]);
  return phone;
}

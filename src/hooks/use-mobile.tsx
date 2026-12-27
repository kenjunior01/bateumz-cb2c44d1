import * as React from "react";

const MOBILE_BREAKPOINT = 768;
const DESKTOP_BREAKPOINT = 1024;

export type DeviceKind = "mobile" | "tablet" | "desktop";

function readDevice(): DeviceKind {
  if (typeof window === "undefined") return "desktop";
  const w = window.innerWidth;
  if (w < MOBILE_BREAKPOINT) return "mobile";
  if (w < DESKTOP_BREAKPOINT) return "tablet";
  return "desktop";
}

export function useDevice(): DeviceKind {
  const [device, setDevice] = React.useState<DeviceKind>(readDevice);

  React.useEffect(() => {
    const onChange = () => setDevice(readDevice());
    const mobile = window.matchMedia(`(max-width: ${MOBILE_BREAKPOINT - 1}px)`);
    const desktop = window.matchMedia(`(min-width: ${DESKTOP_BREAKPOINT}px)`);
    mobile.addEventListener("change", onChange);
    desktop.addEventListener("change", onChange);
    onChange();
    return () => {
      mobile.removeEventListener("change", onChange);
      desktop.removeEventListener("change", onChange);
    };
  }, []);

  return device;
}

export function useIsMobile() {
  const device = useDevice();
  return device === "mobile";
}

export function useIsTablet() {
  return useDevice() === "tablet";
}

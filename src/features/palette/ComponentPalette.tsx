// Pemilih tampilan palet: HP dan PC punya file terpisah (`mobile/` dan `desktop/`).
import { DesktopPalette } from "./desktop/DesktopPalette";
import { MobilePalette } from "./mobile/MobilePalette";
import { useIsMobile } from "./useIsMobile";

export function ComponentPalette() {
  const isMobile = useIsMobile();
  return isMobile ? <MobilePalette /> : <DesktopPalette />;
}

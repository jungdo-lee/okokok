import { getActiveSplash } from "@/lib/api";
import SplashScreen from "./SplashScreen";

export default async function SplashProvider() {
  try {
    const res = await getActiveSplash();
    const splash = res.data.length > 0 ? res.data[0] : null;
    return <SplashScreen splash={splash} />;
  } catch {
    return null;
  }
}

/**
 * ╔═══════════════════════════════════════════════════════════════════╗
 * ║ 📄  app/ear/page.tsx                                               ║
 * ║ 🏷️  version:  3.1.0 (Ear Mode)                                     ║
 * ║                                                                    ║
 * ║ 🎯  Ear Mode route — /ear                                          ║
 * ║                                                                    ║
 * ║     URL: dashka-chat-sufler.vercel.app/ear                         ║
 * ║                                                                    ║
 * ║     Dashka Chat homepage = / (frozen v3.0-stable)                  ║
 * ║     Ear Mode             = /ear (new screen, separate UX)          ║
 * ╚═══════════════════════════════════════════════════════════════════╝
 */

import EarMode from "@/features/earMode/EarMode";

export const metadata = {
  title: "Dashka · Ear Mode",
  description: "Real-time translation in your ear",
};

export default function EarPage() {
  return <EarMode />;
}

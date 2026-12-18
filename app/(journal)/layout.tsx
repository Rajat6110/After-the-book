import Sidebar from "@/components/Sidebar";
import { MobileMasthead, MobileTabbar } from "@/components/MobileNav";
import CoverFinder from "@/components/CoverFinder";

export default function JournalLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="paper-grain min-h-screen md:flex md:items-stretch">
      <Sidebar />
      <div className="min-w-0 flex-1">
        <MobileMasthead />
        {/* Spacious reading column; bottom padding clears the mobile tab bar */}
        <main className="mx-auto w-full max-w-reading px-5 pb-28 pt-10 md:px-10 md:pb-20 md:pt-14">
          {children}
        </main>
        <MobileTabbar />
      </div>
      <CoverFinder />
    </div>
  );
}

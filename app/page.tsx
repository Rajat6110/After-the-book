import type { Metadata } from "next";
import IntroFilm from "@/components/IntroFilm";

export const metadata: Metadata = {
  title: "AfterTheBook · What stays after the last page.",
};

export default function IntroPage() {
  return <IntroFilm />;
}

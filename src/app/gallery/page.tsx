import { GalleryShowcase } from "@/components/gallery/GalleryShowcase";

export const metadata = {
  title: "Gallery | CYBER SPACE CLUB MUJ",
  description:
    "Explore scenes, events, hackathons, and moments captured at CYBER SPACE CLUB Manipal University Jaipur.",
};

export default function GalleryPage() {
  return (
    <main className="h-svh w-full overflow-hidden bg-transparent text-white">
      <GalleryShowcase />
    </main>
  );
}

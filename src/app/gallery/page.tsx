import { GalleryShowcase } from "@/components/gallery/GalleryShowcase";

export const metadata = {
  title: "Gallery | CYBER SPACE CLUB MUJ",
  description:
    "Explore scenes, events, hackathons, and moments captured at CYBER SPACE CLUB Manipal University Jaipur.",
  alternates: {
    canonical: "/gallery",
  },
};

export default function GalleryPage() {
  return (
    <main className="-mt-[62px] lg:-mt-[54px] h-svh w-full overflow-hidden bg-transparent text-white">
      <GalleryShowcase />
    </main>
  );
}

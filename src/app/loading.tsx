import { ScrollingLoader } from "@/components/ui/ScrollingLoader";

export default function Loading() {
  return (
    <div className="min-h-[calc(100vh-80px)] w-full bg-transparent flex items-center justify-center">
      <ScrollingLoader />
    </div>
  );
}

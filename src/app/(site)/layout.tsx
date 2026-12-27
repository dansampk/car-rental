import { SmoothScroll } from "@/components/motion/smooth-scroll";
import { Cursor } from "@/components/site/cursor";
import { Footer } from "@/components/site/footer";
import { Header } from "@/components/site/header";

export default function SiteLayout({ children }: LayoutProps<"/">) {
  return (
    <>
      <a href="#main" className="btn btn-solid fixed top-2 left-2 z-[60] -translate-y-20 focus:translate-y-0">Skip to content</a>
      <SmoothScroll />
      <Header />
      <main id="main" className="overflow-x-clip">{children}</main>
      <Footer />
      <Cursor />
    </>
  );
}

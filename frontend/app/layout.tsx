import "@fontsource-variable/dm-sans";
import "@fontsource-variable/newsreader";
import "@fontsource/noto-sans-tamil/400.css";
import "@fontsource/noto-sans-tamil/600.css";
import "./style.css";
export const metadata = {
  description: "Find and save auspicious times for your occasion.",
};
export default function Layout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}

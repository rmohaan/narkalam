import "@fontsource-variable/dm-sans";
import "@fontsource-variable/newsreader";
import "@fontsource/noto-sans-tamil/400.css";
import "./style.css";
export const metadata = {
  title: "Muhurtham · Tamil Panchangam 2027",
  description: "Find and save auspicious times for your occasion.",
};
export default function Layout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}

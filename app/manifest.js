export default function manifest() {
  return {
    name: "TCL Business Accounting Portal",
    short_name: "TCL Portal",
    description: "Business accounting, invoicing, receipts, and performance reports for Titobiloba Consults Limited.",
    start_url: "/",
    display: "standalone",
    background_color: "#080C14",
    theme_color: "#080C14",
    icons: [
      {
        src: "/icon-192.png",
        sizes: "192x192",
        type: "image/png",
      },
      {
        src: "/icon-512.png",
        sizes: "512x512",
        type: "image/png",
      },
    ],
  };
}

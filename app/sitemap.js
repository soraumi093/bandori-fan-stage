export default function sitemap() {
  const base = "https://bandori-fan-stage.vercel.app";
  return [
    { url: `${base}/`, changeFrequency: "daily", priority: 1 },
    { url: `${base}/rules`, changeFrequency: "monthly", priority: 0.5 },
    { url: `${base}/search`, changeFrequency: "weekly", priority: 0.5 },
  ];
}

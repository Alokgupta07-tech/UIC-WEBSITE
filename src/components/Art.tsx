import images from "@/content/images.json";
export default function Art({
  src,
  fallback,
  alt,
  className,
}: {
  src?: string;
  fallback: string;
  alt: string;
  className: string;
}) {
  const set = images[src];
  return (
    <img
      loading="lazy"
      srcSet={set}
      sizes="(max-width: 640px) 100vw, 540px"
      src={src || fallback}
      data-fallback={fallback}
      alt={alt}
      className={className}
    />
  );
}

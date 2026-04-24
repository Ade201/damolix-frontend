type BrandLogoProps = {
  src: string;
  alt?: string;
  size: number;
  className?: string;
  imageClassName?: string;
  label?: string;
  labelClassName?: string;
  subtitle?: string;
  subtitleClassName?: string;
  priority?: boolean;
};

export default function BrandLogo({
  src,
  alt = "Damolix logo",
  size,
  className = "",
  imageClassName = "",
  label,
  labelClassName = "",
  subtitle,
  subtitleClassName = "",
  priority = false,
}: BrandLogoProps) {
  return (
    <div className={`flex items-center gap-3 ${className}`.trim()}>
      <img
        src={src}
        alt={alt}
        width={size}
        height={size}
        loading={priority ? "eager" : "lazy"}
        decoding="async"
        className={`${imageClassName || "h-auto w-auto"} shrink-0 object-contain`.trim()}
      />
      {label || subtitle ? (
        <div className="min-w-0">
          {label ? <p className={labelClassName}>{label}</p> : null}
          {subtitle ? <p className={subtitleClassName}>{subtitle}</p> : null}
        </div>
      ) : null}
    </div>
  );
}

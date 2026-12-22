import type { ImgHTMLAttributes } from "react";

type ImageProps = ImgHTMLAttributes<HTMLImageElement> & {
  src: string;
  fill?: boolean;
  unoptimized?: boolean;
  priority?: boolean;
  preload?: boolean;
};

export default function Image({ fill, unoptimized: _unoptimized, priority, preload, style, ...props }: ImageProps) {
  return <img {...props} loading={priority || preload ? "eager" : props.loading}
    style={fill ? { position: "absolute", inset: 0, width: "100%", height: "100%", ...style } : style} />;
}

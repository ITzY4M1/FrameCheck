declare module "heic2any" {
  export default function heic2any(options: {
    blob: Blob;
    toType: string;
    quality?: number;
  }): Promise<Blob | Blob[]>;
}

declare module "utif" {
  export function decode(buffer: ArrayBuffer): Array<{
    width: number;
    height: number;
    [key: string]: unknown;
  }>;
  export function decodeImage(buffer: ArrayBuffer, page: object): void;
  export function toRGBA8(page: object): Uint8Array;
}

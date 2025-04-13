// Define types directly in this file to avoid import errors
export type FilterType = string;
export type AspectRatioType = string;
export type ImageAdjustments = {
  brightness: number;
  contrast: number;
  saturation: number;
  temperature: number;
  fade: number;
  highlights: number;
  shadows: number;
  vignette: number;
};

export interface DraftImage {
  uri: string;
  order: number;
  aspectRatio: AspectRatioType;
  scale: number;
  translateY: number;
  cropPosition?: number; // Normalized value between -1 and 1 for vertical alignment
  filter: FilterType;
  adjustments: ImageAdjustments;
  width?: number; // Added width
  height?: number; // Added height
  // Optional crop data from Pintura editor
  cropData?: {
    width: number;
    height: number;
    x: number;
    y: number;
  };
}

export interface Draft {
  id: string;
  images: DraftImage[];
  caption?: string;
  location?: string;
  hashtags?: string[]; // Added hashtags
  mentions?: string[]; // Added mentions
  createdAt: string;
  updatedAt: string;
}

export interface DraftPreview extends Omit<Draft, 'images'> {
  thumbnailUri: string;
  imageCount: number;
}

export interface DraftMetadata {
  id: string;
  caption?: string;
  location?: string;
  imageCount: number;
  createdAt: string;
  updatedAt: string;
}

export interface DraftUpdate {
  caption?: string;
  location?: string;
  images?: DraftImage[];
}

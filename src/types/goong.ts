export interface GoongStructuredFormatting {
  main_text?: string;
  secondary_text?: string;
  main_text_matched_substrings?: Array<{ offset: number; length: number }>;
  secondary_text_matched_substrings?: Array<{ offset: number; length: number }>;
}

export interface GoongCompound {
  commune?: string;
  district?: string;
  province?: string;
}

export interface GoongPlusCode {
  compound_code?: string;
  global_code?: string;
}

export interface GoongPrediction {
  place_id: string;
  description: string;
  structured_formatting?: GoongStructuredFormatting;
  compound?: GoongCompound;
  plus_code?: GoongPlusCode;
  types?: string[];
  has_children?: boolean;
}

export interface GoongLocation {
  lat: number;
  lng: number;
}

export interface GoongPlaceDetail {
  place_id: string;
  name?: string;
  formatted_address: string;
  geometry: {
    location: GoongLocation;
    boundary?: any;
  };
  compound?: GoongCompound;
  plus_code?: GoongPlusCode;
  types?: string[];
}

export interface GoongGeocodeResult {
  place_id: string;
  formatted_address: string;
  geometry: {
    location: GoongLocation;
    boundary?: any;
  };
  compound?: GoongCompound;
  plus_code?: GoongPlusCode;
  types?: string[];
}

/** A photo in the business's "Our work" catalog (owner view). */
export interface WorkPhoto {
    id: number;
    business: number;
    image_url: string;
    thumbnail_url: string;
    width: number;
    height: number;
    caption: string;
    service: number | null;
    service_name: string;
    is_visible: boolean;
    position: number;
    created_at: string;
    updated_at: string;
}

/** A photo as the public booking page gets it. */
export interface PublicWorkPhoto {
    id: number;
    image: string;
    thumbnail: string;
    width: number;
    height: number;
    caption: string;
    /** Set when the photo is linked to a service customers can book. */
    service: number | null;
    service_name: string;
}

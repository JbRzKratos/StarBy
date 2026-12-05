export interface Testimonial {
  id: string;
  name: string;
  handle: string;
  quote: string;
  product: string;
  rating: number;
}

// All hardcoded fake reviews removed. Reviews are dynamically loaded from authentic customer submissions.
export const testimonials: Testimonial[] = [];

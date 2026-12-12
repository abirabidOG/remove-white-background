export interface FaqItem {
  question: string;
  answer: string;
}

export const FAQS: FaqItem[] = [
  {
    question: "What is a transparent PNG?",
    answer:
      "A transparent PNG is an image file with an alpha channel that marks the background as invisible rather than white. That allows your logo, icon, or signature to sit seamlessly on top of colored sections, dark headers, slides, or textured packaging without an ugly white box.",
  },
  {
    question: "Will it work on a photo?",
    answer:
      "It can remove solid white studio backgrounds from product photos or portraits, though any bright white highlights, clouds, or white clothing brighter than your threshold may also become transparent. Always check the Before and After checkerboard preview before downloading.",
  },
  {
    question: "What if my background is off-white?",
    answer:
      "Lower the 'How white counts as white' threshold slider from 240 toward 200. That captures warmer creams, light greys, or uneven JPEG shadows while leaving darker artwork intact.",
  },
  {
    question: "Is there a file size limit?",
    answer:
      "You can upload PNG and JPG files up to 10 MB each, and process up to 10 images at once in a single batch—completely free, with zero watermarks.",
  },
  {
    question: "Is my image uploaded anywhere?",
    answer:
      "No. Everything happens 100% locally inside your web browser using the HTML5 Canvas API. Your files never leave your computer or phone and are never sent to any remote server.",
  },
];

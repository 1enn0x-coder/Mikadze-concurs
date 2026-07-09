import imageProduct1 from "../assets/images/abxaziaisgeorgiab2.jpg";
import imageProduct2 from "../assets/images/abxaziaisgeorgiablue.jpg";
import imageProduct3 from "../assets/images/abxaziaisgeorgiaw.jpg";
import imageProduct4 from "../assets/images/blackpicasso.jpg";

export const products = [
  {
    id: 1,
    name: "Abxaziais Georgia W",
    price: 150,
    colors: 4,
    colorsAvailable: ["white", "black", "red", "blue"],
    description: ["High-Quality Fabric", "Modern Fit"],
    slug: "abxaziais-georgia-w",
    image: imageProduct3,
    sizes: [
      { label: "XS", disabled: false },
      { label: "S", disabled: true },
      { label: "M", disabled: false },
      { label: "L", disabled: false },
      { label: "XL", disabled: false },
    ],
  },
  {
    id: 2,
    name: "Black Picasso",
    price: 200,
    colors: 1,
    colorsAvailable: ["black"],
    description: ["Luxurious Material", "Timeless Design"],
    slug: "black-picasso",
    image: imageProduct4,
    sizes: [
      { label: "XS", disabled: false },
      { label: "S", disabled: true },
      { label: "M", disabled: false },
      { label: "L", disabled: false },
      { label: "XL", disabled: false },
    ],
  },
];

// Temporary data source. Later, replace this array with a fetch to GET /paintings.
// Keep the same field names so only the data source changes.
// TODO: real titles, years, prices (integer rupees), dimensions, and true pixel width/height per image.
window.PAINTINGS = [
  {slug:"karbala-i",   title:"Karbala I",   medium:"Acrylic on canvas", year:2024, price:0, category:"Karbala", dimensions:"", image:"images/karbala1.jpeg", width:1200, height:1600, status:"available", description:""},
  {slug:"karbala-ii",  title:"Karbala II",  medium:"Acrylic on canvas", year:2024, price:0, category:"Karbala", dimensions:"", image:"images/karbala2.jpeg", width:1600, height:1200, status:"available", description:""},
  {slug:"karbala-iii", title:"Karbala III", medium:"Acrylic on canvas", year:2024, price:0, category:"Karbala", dimensions:"", image:"images/karbala3.jpeg", width:1200, height:1500, status:"available", description:""},
  {slug:"karbala-iv",  title:"Karbala IV",  medium:"Acrylic on canvas", year:2024, price:0, category:"Karbala", dimensions:"", image:"images/karbala4.jpeg", width:1500, height:1200, status:"available", description:""},
  ...[1,2,3,4,5,6,7].map(n => ({
    slug:`landscape-${n}`, title:`Landscape ${n}`, medium:"Watercolour on paper", year:2024, price:0,
    category:"Landscape", dimensions:"", image:`artworks/landscape ${n}.jpeg`, width:1600, height:1100,
    status:"available", description:""
  }))
];
window.CATEGORY_LABELS = {all:"All works", Karbala:"Karbala series", Landscape:"Watercolour landscapes"};
// Адууны тухай товч гарын авлагууд (cover: SVG хавтас, pdf: үзэх файл)
export function getBooks() {
  return [
    {
      cover: "./img/books/book-age-names.svg",
      alt: "Horse age and sex terms",
      pdf: "./pdf/horse-age-names.pdf",
      description: {
        en: "Mongolian herders have a separate word for a horse at every age: unaga (foal), daaga (yearling), shudlen, khyazaalan, soyolon and ikh nas (adult). This short guide lists the age and sex terms of the Mongolian horse and the age classes in which horses race at the Naadam festival.",
        mn: "Монгол малчид адууг нас бүрээр нь тусгайлан нэрлэдэг: унага, даага, шүдлэн, хязаалан, соёолон, их нас. Энэхүү товч гарын авлагад монгол адууны нас, хүйсний нэршил болон наадмын хурдан морины уралдааны насны ангиллыг багтаасан.",
      },
    },
    {
      cover: "./img/books/book-coat-colours.svg",
      alt: "Coat colours of the Mongolian horse",
      pdf: "./pdf/horse-coat-colours.pdf",
      description: {
        en: "The Mongolian language has a remarkably rich vocabulary for horse coat colours. This guide explains the most common ones — zeerd (chestnut), kheer (bay), khar (black), khul (dun), saaral (grey), sharga, buural (roan), alag (pinto), tsookhor (spotted) — with their closest English equivalents.",
        mn: "Монгол хэл адууны зүсийг нэрлэх маш баялаг үгийн сантай. Энэхүү гарын авлагад хамгийн түгээмэл зүс болох зээрд, хээр, хар, хул, саарал, шарга, буурал, алаг, цоохор зэргийг товч тайлбарлаж, англи хэл дээрх ойролцоо нэршлийг хавсаргасан.",
      },
    },
    {
      cover: "./img/books/book-feed-calculator.svg",
      alt: "Feed calculator guide",
      pdf: "./pdf/feed-calculator-guide.pdf",
      description: {
        en: "How the Feed Calculator on this site works: which feeds are included, how the totals are computed from the amount in kilograms, and how the daily requirement is derived from body weight and workload using the per-kilogram coefficients of the NRC (2007) Nutrient Requirements of Horses.",
        mn: "Энэ сайтын «Тэжээлийн тооцоолуур» хэрхэн ажилладаг тухай: ямар тэжээлүүд багтсан, килограммаар оруулсан хэмжээнээс нийлбэрийг хэрхэн тооцдог, мөн NRC (2007) «Адууны тэжээлийн хэрэгцээ» номын 1 кг амьдын жинд ногдох коэффициентоор биеийн жин, ажлын ачааллаас хамааруулан хоногийн хэрэгцээг хэрхэн гаргадаг талаар.",
      },
    },
  ];
}

// horses.json доторх давхардалгүй аймгийн нэрсийг хэвлэнэ.  Ажиллуулах: node src/tools/searchUniqueField.js
const fs = require("fs");
const data = JSON.parse(fs.readFileSync("./src/data/horses.json", "utf8"));
const uniqueFields = [...new Set(data.map((item) => item.province?.en).filter(Boolean))];
console.log(uniqueFields);

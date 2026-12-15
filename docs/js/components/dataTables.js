import { titleFromKey, escapeHtml } from "../fn/format.js";
import { renderTable } from "../layouts/tableLayout.js";
import { renderNotification } from "../layouts/notificationLayout.js";
import { getImagesByCode } from "../services/imageService.js";
import { getLocalizedValue, t } from "../i18n/i18n.js";

/* Хайлтын үр дүнгийн хүснэгтийг харуулах хэсэг
items = хайгаад олсон адууны json өгөгдөл
selectedTypes = ["body_measurements", "general_information", "adaptation" ...] */
export function renderDataTables(items, selectedTypes) {
  // Хайлтын үр дүн олдохгүй бол анхааруулах мессеж харуулна.
  if (!items.length) {
    return renderNotification(t("notification.noMatchFound"));
  }

  // Ямар нэгэн үзүүлэлтийн төрлийг сонгоогүй бол анхааруулах мессеж харуулна.
  if (!selectedTypes.length) {
    return renderNotification(t("notification.selectAtLeastOneCategory"));
  }

  // Сонгосон үзүүлэлтийн төрлүүдээр хүснэгт үүсгэнэ. body_measurements, general_information, adaptation ...
  return selectedTypes.map((type) => renderTableByType(type, items)).join("");
}

/* items = хайгаад олсон адууны (json) өгөгдлүүдийг
type = Сонгосон үзүүлэлтийн төрлүүдээр (body_measurements, general_information, adaptation ...) хүснэгт үүсгэнэ. */
function renderTableByType(type, items) {
  // description сонгосон бол тайлбар харуулах хүснэгт үүсгэнэ. Учир нь талбарууд өөр.
  if (type === "description") {
    return renderTable({
      title: t("table.description"),
      columns: [
        { key: "name", label: t("table.horseName") },
        { key: "group", label: t("table.horseGroup") },
        { key: "scientific_name", label: t("table.scientificName") },
        { key: "province", label: t("table.province") },
      ],
      rows: items.map((item) => ({
        ...item,
        name: getLocalizedValue(item.name),
        group: getLocalizedValue(item.group),
        province: getLocalizedValue(item.province, "-"),
      })),
    });
  }

  // images сонгосон бол зураг харуулах хүснэгт үүсгэнэ. Учир нь талбарууд өөр.
  if (type === "images") {
    return renderTable({
      title: t("table.images"),
      columns: [
        {
          key: "name",
          label: t("table.horseName"),
        },
        {
          key: "number_of_images",
          label: t("table.numberOfImages"),
          render: (item) => {
            const images = getImagesByCode(item.code);
            const count = images.length;

            return count > 0
              ? `
                <span
                  class="tag is-primary image-count-tag open-image-btn"
                  data-code="${escapeHtml(item.code)}"
                  data-name="${escapeHtml(getLocalizedValue(item.name))}"
                >
                  ${count}
                </span>
              `
              : "-";
          },
        },
      ],
      rows: items.map((item) => ({
        ...item,
        name: getLocalizedValue(item.name),
      })),
    });
  }

  // Тухайн type (body_measurements, general_information ...)-ийн бүх key-үүдийг давхардалгүй цуглуулна.
  const fieldKeys = Array.from(
    new Set(
      items.flatMap((item) => {
        const data = item?.[type];

        return data && typeof data === "object" && !Array.isArray(data) ? Object.keys(data) : [];
      }),
    ),
  );

  // Цуглуулсан key-үүдээр хүснэгтийн багана үүсгэнэ. Орчуулга байвал table.<key>-ээс авна.
  const columns = [
    { key: "name", label: t("table.horseName") },

    ...fieldKeys.map((key) => ({
      key,
      label:
        t(`table.${key}`) !== `table.${key}`
          ? t(`table.${key}`)
          : key,
    })),
  ];

  // Мөр (rows) үүсгэнэ. {en, mn} бүтэцтэй утгыг одоогийн хэл рүү хөрвүүлнэ.
  const rows = items.map((item) => {
    const rowData = getLocalizedValue(item?.[type] && typeof item[type] === "object" ? item[type] : {});

    return {
      name: getLocalizedValue(item.name),
      ...rowData,
    };
  });

  return renderTable({
    title: t(`sidebar.${type}`) !== `sidebar.${type}` ? t(`sidebar.${type}`) : titleFromKey(type),
    columns,
    rows,
  });
}


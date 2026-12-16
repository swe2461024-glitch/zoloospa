// localStorage хаалттай (private горим г.м.) үед алдаа гаргахгүй унших/бичих
export function loadSetting(key, fallback = null) {
  try {
    return localStorage.getItem(key) ?? fallback;
  } catch {
    return fallback;
  }
}

export function saveSetting(key, value) {
  try {
    if (value == null) localStorage.removeItem(key);
    else localStorage.setItem(key, value);
  } catch {
    /* хадгалж чадаагүй бол зүгээр өнгөрнө */
  }
}

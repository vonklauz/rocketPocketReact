// Safe-обёртки над localStorage: localStorage может быть недоступен
// (приватный режим, заполненная квота, нестандартные окружения).
// Все ошибки читаем/пишем в console.warn, наружу отдаём `null`/`false`.
export const readJson = (key: string): unknown => {
  try {
    const raw = localStorage.getItem(key);
    if (raw === null) {
      return null;
    }
    return JSON.parse(raw) as unknown;
  } catch (error) {
    console.warn(`[localStorage] Не удалось прочитать ключ «${key}»`, error);
    return null;
  }
};

export const writeJson = (key: string, value: unknown): boolean => {
  try {
    localStorage.setItem(key, JSON.stringify(value));
    return true;
  } catch (error) {
    console.warn(`[localStorage] Не удалось записать ключ «${key}»`, error);
    return false;
  }
};

export const readRaw = (key: string): string | null => {
  try {
    return localStorage.getItem(key);
  } catch (error) {
    console.warn(`[localStorage] Не удалось прочитать ключ «${key}»`, error);
    return null;
  }
};

export const writeRaw = (key: string, raw: string): boolean => {
  try {
    localStorage.setItem(key, raw);
    return true;
  } catch (error) {
    console.warn(`[localStorage] Не удалось записать ключ «${key}»`, error);
    return false;
  }
};

export const removeKey = (key: string): void => {
  try {
    localStorage.removeItem(key);
  } catch (error) {
    console.warn(`[localStorage] Не удалось удалить ключ «${key}»`, error);
  }
};

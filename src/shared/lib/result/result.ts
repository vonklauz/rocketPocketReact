// Типизированный Result вместо alert() внутри чистых функций legacy (квирк №5).
// Чистые расчётные функции возвращают Result; сообщение об ошибке показывает UI-слой
// (для точного паритета — window.alert тем же текстом, что в legacy).
export type Result<T, E = string> = { ok: true; value: T } | { ok: false; error: E };

export const success = <T>(value: T): { ok: true; value: T } => ({ ok: true, value });

export const failure = <E>(error: E): { ok: false; error: E } => ({ ok: false, error });

// Гварды без any.
export const isOk = <T, E>(result: Result<T, E>): result is { ok: true; value: T } =>
  result.ok;

export const isFail = <T, E>(result: Result<T, E>): result is { ok: false; error: E } =>
  !result.ok;

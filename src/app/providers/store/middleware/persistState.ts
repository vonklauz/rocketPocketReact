import type { Middleware } from '@reduxjs/toolkit';

// Заглушка персистентности (этап 2). Начиная с этапа 6 middleware подписывается
// на действия слайсов buildingObjects / financingVariants / workspace и делает
// debounced-запись сериализованного состояния в v2-ключи (`rp.savedState.v2`,
// `rp.chosen.v2`). Редьюсеры остаются чистыми: side-effect только здесь.
export const persistStateMiddleware: Middleware = () => next => action => next(action);

import { bossIndex, colors, LAST, stages, type Save } from "./data";

export type Achievement = {
  id: string;
  name: string;
  desc: string;
  target: number;
  value: (s: Save) => number;
};

const secretCount = (s: Save) =>
  Array.from({ length: bossIndex }, (_, i) => i).filter((i) =>
    s.items.includes(i + "S"),
  ).length;

export const achievements: Achievement[] = [
  {
    id: "first",
    name: "Первый нейрон",
    desc: "Пройти первый этап. ОРАКУЛ-9000 уже добавил вас в базу подозрительных.",
    target: 1,
    value: (s) => (s.stars[0] > 0 ? 1 : 0),
  },
  {
    id: "secret",
    name: "Секретный ингредиент",
    desc: "Найти все секретные кристаллы. Шаурма 2.0 одобряет.",
    target: bossIndex,
    value: secretCount,
  },
  {
    id: "clean",
    name: "Без единого списания",
    desc: "Пройти обычный этап, не потеряв ни одного сердца.",
    target: 1,
    value: (s) => (s.clean ? 1 : 0),
  },
  {
    id: "perfect",
    name: "Идеальный нейрон",
    desc: "Получить три звезды на любом этапе.",
    target: 1,
    value: (s) => (s.stars.some((n) => n >= 3) ? 1 : 0),
  },
  {
    id: "allstars",
    name: "Коллекционер звёзд",
    desc: "Собрать все звёзды. ОРАКУЛ считает это подозрительно эффективным.",
    target: stages.length * 3,
    value: (s) => s.stars.reduce((a, b) => a + b, 0),
  },
  {
    id: "speed",
    name: "Скорость света",
    desc: "Пройти обычный этап быстрее чем за 60 секунд.",
    target: 1,
    value: (s) =>
      s.times.some((t, i) => i < bossIndex && t > 0 && t < 60) ? 1 : 0,
  },
  {
    id: "vacuum",
    name: "Служба клининга",
    desc: "Победить 25 пылесосов. Теперь они убирают только за вами.",
    target: 25,
    value: (s) => s.vac,
  },
  {
    id: "comment",
    name: "Комментатор года",
    desc: "Победить 25 комментаторов. Наконец-то тишина в чате.",
    target: 25,
    value: (s) => s.comm,
  },
  {
    id: "rich",
    name: "Золотой запас",
    desc: "Накопить 300 нейронов. На подписку домофона хватит, но не отдавайте.",
    target: 300,
    value: (s) => s.coins,
  },
  {
    id: "fashion",
    name: "Модник",
    desc: "Купить все скины.",
    target: colors.length,
    value: (s) => s.owned.length,
  },
  {
    id: "itsok",
    name: "И так сойдёт",
    desc: "Пройти обычный этап ровно на одну звезду. ООО «И так сойдёт» уже готово взять вас на работу.",
    target: 1,
    value: (s) => (s.oneStar ? 1 : 0),
  },
  {
    id: "oracle",
    name: "Статистика для ОРАКУЛА",
    desc: "Проиграть 10 раз. Он всё равно всё предсказал.",
    target: 10,
    value: (s) => s.deaths,
  },
  {
    id: "boss",
    name: "Ключ приложили",
    desc: "Победить Умный домофон. Ключ всё-таки подошёл.",
    target: 1,
    value: (s) => (s.done || s.stars[bossIndex] > 0 ? 1 : 0),
  },
  {
    id: "subscribe",
    name: "Отписаться от подписки",
    desc: "Пройти игру полностью. Подписка отменена, но вы не отменили подписку на подписку.",
    target: 1,
    value: (s) => (s.done && s.stars.every((n) => n > 0) ? 1 : 0),
  },
  {
    id: "nightwatch",
    name: "Ночной дозор",
    desc: "Открыть все этапы.",
    target: LAST,
    value: (s) => Math.min(s.max, LAST),
  },
];

// Отмечает выполненные достижения в сохранении и возвращает только новые.
export function checkAchievements(s: Save): Achievement[] {
  const ids = new Set(s.ach);
  const gained = achievements.filter(
    (a) => !ids.has(a.id) && a.value(s) >= a.target,
  );
  for (const a of gained) s.ach.push(a.id);
  return gained;
}

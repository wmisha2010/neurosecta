import { useEffect, useRef, useState, type PointerEvent } from "react";
import {
  Play,
  UserRound,
  Settings,
  ShoppingCart,
  Layers,
  Trophy,
  ChartNoAxesColumn,
  Info,
  Volume2,
  VolumeX,
  Maximize,
  Minimize,
  ChevronRight,
  ChevronLeft,
  ChevronDown,
  ChevronUp,
  ChevronsRight,
  X,
  Pause,
  Lock,
  Star,
  ArrowUp,
  Hand,
  Crosshair,
  Swords,
  Heart,
  Diamond,
  RotateCcw,
  Gamepad2,
  ArrowLeft,
  Check,
  Download,
  Upload,
} from "lucide-react";
import {
  audio,
  tone,
  mute,
  muted,
  load,
  save,
  parseSave,
  saveSettings,
  fresh,
  stages,
  colors,
  skins,
  musicTracks,
  settings,
  starsFor,
  bossIndex,
  LAST,
} from "./data";
import { run, type Controller, type Hud } from "./game";
import {
  achievements,
  checkAchievements,
  type Achievement,
} from "./achievements";
import { levelJokes, winLines } from "./humor";
const glyphs: Record<string, string> = {
  Н: "M0 0H22V26H52V0H74V72H52V44H22V72H0Z",
  Е: "M0 0H74V17H22V27H66V44H22V55H74V72H0Z",
  Й: "M0 0H21V40L52 0H74V72H53V33L22 72H0ZM13 -17H61L54 -5H20Z",
  Р: "M0 0H63L74 11V39L62 51H22V72H0ZM22 17V34H52V17Z",
  О: "M11 0H63L74 11V61L63 72H11L0 61V11ZM22 18V54H52V18Z",
  С: "M11 0H74V18H22V54H74V72H11L0 61V11Z",
  К: "M0 0H22V27H33L50 0H76L51 35L76 72H50L33 45H22V72H0Z",
  Т: "M0 0H74V18H48V72H26V18H0Z",
  А: "M0 72L20 0H55L76 72H53L50 59H25L22 72ZM29 43H46L38 14Z",
};
function Logo() {
  return (
    <svg
      className="logo"
      role="img"
      aria-label="НЕЙРОСЕКТА"
      viewBox="-4 -20 442 188"
    >
      <defs>
        {["НЕЙРО", "СЕКТА"].map((r, i) => (
          <g id={"r" + i} key={r}>
            {[...r].map((l, j) => (
              <path
                key={j}
                fillRule="evenodd"
                transform={`translate(${j * 80})`}
                d={glyphs[l]}
              />
            ))}
          </g>
        ))}
      </defs>
      <g transform="translate(36 0) skewX(-12)">
        {[0, 1].map((i) => (
          <g key={i} transform={`translate(0 ${i * 78})`}>
            {[11, 8, 5, 2, 0].map((y) => (
              <use
                key={y}
                href={"#r" + i}
                y={y}
                x={-y * 0.22}
                fill={
                  y
                    ? y === 11
                      ? "#12092d"
                      : i
                        ? "#629110"
                        : "#8454fc"
                    : i
                      ? "#baff00"
                      : "white"
                }
                stroke={y === 11 ? "#12092d" : "none"}
                strokeWidth="9"
              />
            ))}
          </g>
        ))}
        <path
          fill="#baff00"
          d="M-24 91h53v4h-53zM-10 140h41v3h-41zM370 115h42v5h-42zM398 108h19v3h-19zM-9 153h75v2h-75z"
        />
        <path
          fill="white"
          d="M-18 53H8v4h-26zM380 14h38v4h-38zM400 22h10v2h-10z"
        />
        <path
          fill="#170f32"
          d="M-1 61h18v3H-1zM360 136h47v3h-47zM69 14h25v2H69z"
        />
      </g>
    </svg>
  );
}
function Coin() {
  return <span className="coin">N</span>;
}
const asset = (name: string) => import.meta.env.BASE_URL + name;
function Portrait() {
  return <img className="avatar" src={asset("avatar.jpg")} alt="Нейрон" />;
}
const blank: Hud = {
  hp: 5,
  boss: 0,
  time: 0,
  coins: 0,
  hint: "",
  secret: false,
  left: 0,
  energy: 100,
  goal: 0,
};
const clock = (t: number) =>
  String(Math.floor(t / 60)).padStart(2, "0") +
  ":" +
  String(Math.floor(t % 60)).padStart(2, "0");
const loadingTips = [
  "Согласовываем прыжок с начальством…",
  "Загружаем облако. Оно пока не говорит, какое.",
  "ОРАКУЛ-9000 проверяет, не передумали ли вы.",
  "Подключаемся к серверной. Ключ приложите позже.",
];
const defeatLines = [
  "Всё по плану. План плохой.",
  "ОРАКУЛ-9000 уже записал это в историю болезни.",
  "Гравитация — единственный сервис, который работает без подписки.",
  "Ничего страшного. Нейрон у вас не последний.",
];
type Toast = { key: number; title: string; text: string };
function Loading() {
  const [i, setI] = useState(() => Math.floor(Math.random() * loadingTips.length));
  useEffect(() => {
    const id = setInterval(
      () => setI((x) => (x + 1) % loadingTips.length),
      2600,
    );
    return () => clearInterval(id);
  }, []);
  return <div className="loading">{loadingTips[i]}</div>;
}
function App() {
  const [s] = useState(load),
    [panel, open] = useState(""),
    [session, setSession] = useState(0),
    [hud, setHud] = useState(blank),
    [result, setResult] = useState<Hud>(),
    [error, fail] = useState(""),
    [preview, look] = useState(s.skin),
    [, tick] = useState(0),
    [ready, setReady] = useState(false),
    [toasts, setToasts] = useState<Toast[]>([]);
  const canvas = useRef<HTMLCanvasElement>(null),
    ctl = useRef<Controller | null>(null),
    level = useRef(s.level),
    serial = useRef(0),
    bg = useRef<HTMLDivElement>(null),
    upload = useRef<HTMLInputElement>(null),
    toastSeq = useRef(0);
  const refresh = () => tick((x) => x + 1),
    stars = s.stars.reduce((a, b) => a + b, 0),
    go = (i: number, reset = false) => {
      if (i < 0 || i > LAST || (i > s.max && !reset)) return;
      if (reset) {
        Object.assign(s, fresh());
        look(0);
      }
      if (s.level !== i || reset) s.cp = 0;
      s.level = i;
      level.current = i;
      s.started = true;
      save(s);
      fail("");
      setReady(false);
      setResult(undefined);
      setHud({ ...blank, coins: s.coins });
      open("");
      setSession(++serial.current);
    };
  const menu = () => {
    setSession(0);
    open("");
    look(s.skin);
    setResult(undefined);
  };
  const exportSave = () => {
    save(s);
    const url = URL.createObjectURL(
        new Blob([JSON.stringify(s)], { type: "application/json" }),
      ),
      a = document.createElement("a");
    a.href = url;
    a.download = "neurosecta-save.json";
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  };
  const importSave = async (file: File) => {
    const next = parseSave(await file.text());
    if (!next) {
      fail(
        "Не удалось прочитать файл. Нужен файл сохранения neurosecta-save.json, скачанный кнопкой «Скачать сохранение».",
      );
      open("Ошибка");
      return;
    }
    Object.assign(s, next);
    level.current = s.level;
    save(s);
    look(s.skin);
    menu();
    const gained = checkAchievements(s);
    if (gained.length) {
      save(s);
      pushToasts(gained);
    }
    refresh();
  };
  const back = () => {
    if (session) {
      if (result) {
        menu();
        return;
      }
      open(panel === "Пауза" ? "" : "Пауза");
    } else open("");
  };
  const pushToasts = (list: Achievement[]) => {
    if (!list.length) return;
    const items =
      list.length > 3
        ? [
            {
              key: ++toastSeq.current,
              title: `Открыто достижений: ${list.length}`,
              text:
                list
                  .slice(0, 3)
                  .map((a) => a.name)
                  .join(" • ") + ` и ещё ${list.length - 3}`,
            },
          ]
        : list.map((a) => ({
            key: ++toastSeq.current,
            title: a.name,
            text: a.desc,
          }));
    setToasts((t) => [...t, ...items]);
    tone(720, 0.28, 1180);
    for (const it of items)
      setTimeout(
        () => setToasts((t) => t.filter((x) => x.key !== it.key)),
        5200,
      );
  };
  useEffect(() => {
    const gained = checkAchievements(s);
    if (gained.length) {
      save(s);
      pushToasts(gained);
    }
  }, []);
  useEffect(() => {
    const start = () => audio(),
      fs = () => refresh();
    window.addEventListener("pointerdown", start);
    window.addEventListener("keydown", start);
    document.addEventListener("fullscreenchange", fs);
    return () => {
      window.removeEventListener("pointerdown", start);
      window.removeEventListener("keydown", start);
      document.removeEventListener("fullscreenchange", fs);
    };
  }, []);
  useEffect(() => {
    if (!session) return;
    let dead = false;
    run(
      canvas.current!,
      s,
      setHud,
      (ok, h) => {
        setResult(h);
        open(ok ? "Победа!" : "Поражение");
      },
      () => open("Пауза"),
      pushToasts,
    )
      .then((c) => {
        if (dead) c.dispose();
        else {
          ctl.current = c;
          setReady(true);
        }
      })
      .catch((e) => {
        console.error(e);
        fail("Не удалось запустить 3D. Проверьте поддержку WebGL 2.");
        open("Ошибка");
      });
    return () => {
      dead = true;
      ctl.current?.dispose();
      ctl.current = null;
    };
  }, [session]);
  useEffect(() => {
    ctl.current?.pause(!!panel);
    const hide = () => {
        if (document.hidden && session && !panel) open("Пауза");
      },
      esc = (e: KeyboardEvent) => {
        if (e.code === "Escape" && panel && !e.repeat) back();
        if (e.code === "Enter" && !panel && !session) go(s.level);
      };
    document.addEventListener("visibilitychange", hide);
    window.addEventListener("keydown", esc);
    return () => {
      document.removeEventListener("visibilitychange", hide);
      window.removeEventListener("keydown", esc);
    };
  }, [panel, session, ready]);
  const btn = (
    title: string,
    Icon: typeof Play,
    click: () => void,
    primary = false,
  ) => (
    <button
      key={title}
      className={"row " + (primary ? "primary" : "")}
      onClick={click}
      onPointerEnter={() => tone(410, 0.055)}
    >
      <Icon className="lead" fill={Icon === Play ? "currentColor" : "none"} />
      <b>{title}</b>
      {primary ? <ChevronsRight /> : <ChevronRight />}
    </button>
  );
  const config = () => {
    saveSettings();
    refresh();
  };
  const range = (
    label: string,
    k: "fx" | "music" | "size" | "opacity" | "sens",
    min = 0,
    max = 100,
  ) => (
    <label>
      {label}
      <input
        type="range"
        min={min}
        max={max}
        value={settings[k]}
        onChange={(e) => {
          settings[k] = +e.target.value;
          config();
          if (k === "fx") tone();
        }}
      />
      {settings[k]}%
    </label>
  );
  const pad = (e: PointerEvent<HTMLDivElement>) => {
    const el = e.currentTarget;
    if (!el.hasPointerCapture(e.pointerId)) return;
    const r = el.getBoundingClientRect(),
      x = Math.max(
        -1,
        Math.min(1, Math.floor(((e.clientX - r.left) / r.width) * 3) - 1),
      ),
      y = Math.max(
        -1,
        Math.min(1, Math.floor(((e.clientY - r.top) / r.height) * 3) - 1),
      );
    el.dataset.x = String(x);
    el.dataset.y = String(y);
    ctl.current?.stick(x, y);
  };
  const action = (code: string, Icon: typeof Play) => (
    <button
      className={code}
      onPointerDown={(e) => {
        e.currentTarget.setPointerCapture(e.pointerId);
        ctl.current?.key(code, true);
      }}
      onLostPointerCapture={() => ctl.current?.key(code, false)}
    >
      <Icon />
    </button>
  );
  const prev = level.current,
    unlockedCount = achievements.filter((a) => s.ach.includes(a.id)).length;
  return (
    <main
      onClickCapture={(e) => {
        if ((e.target as HTMLElement).closest("button")) tone(560, 0.09);
      }}
      onPointerMove={(e) => {
        if (!session && bg.current)
          bg.current.style.transform = `translate(${(e.clientX / innerWidth - 0.5) * -10}px,${(e.clientY / innerHeight - 0.5) * -7}px)`;
      }}
    >
      {!session ? (
        <>
          <div ref={bg} className="bg" />
          <div className="shade" />
          <div className="particles">
            {Array.from({ length: 38 }, (_, i) => (
              <i
                key={i}
                style={{
                  left: ((i * 37) % 100) + "%",
                  top: ((i * 79) % 100) + "%",
                  animationDelay: -(i % 13) + "s",
                }}
              />
            ))}
          </div>
          <header>
            <button className="profile" onClick={() => open("Персонаж")}>
              <Portrait />
              <div>
                <strong>Нейрон</strong>
                <small>
                  УР. {1 + Math.floor(stars / 3)}
                  <em>
                    <i style={{ width: 25 + (stars % 3) * 33 + "%" }} />
                  </em>
                </small>
              </div>
            </button>
            <div className="tools">
              <span className="money">
                <Coin />
                {s.coins}
              </span>
              <button
                aria-label="Звук"
                onClick={() => {
                  mute();
                  refresh();
                }}
              >
                {muted ? <VolumeX /> : <Volume2 />}
              </button>
              {document.fullscreenEnabled && (
                <button
                  aria-label="Полный экран"
                  onClick={() =>
                    document.fullscreenElement
                      ? document.exitFullscreen()
                      : document.documentElement
                          .requestFullscreen()
                          .catch(() => {})
                  }
                >
                  {document.fullscreenElement ? <Minimize /> : <Maximize />}
                </button>
              )}
            </div>
          </header>
          <section className="home">
            <Logo />
            {s.done && (
              <div className="clear">
                <Trophy /> Двор спасён · подписка отменена
              </div>
            )}
            <nav>
              {btn(
                !s.started
                  ? "Новая игра"
                  : s.done && s.level === bossIndex
                    ? "Пройти заново"
                    : "Продолжить",
                Play,
                () => go(s.done && s.level === bossIndex ? 0 : s.level),
                true,
              )}
              {btn("Выбор уровня", Layers, () => open("Выбор уровня"))}
              {btn("Персонаж", UserRound, () => {
                look(s.skin);
                open("Персонаж");
              })}
              {btn("Магазин", ShoppingCart, () => {
                look(s.skin);
                open("Магазин");
              })}
              {btn("Настройки", Settings, () => open("Настройки"))}
            </nav>
          </section>
          <footer>
            <button onClick={() => open("Достижения")}>
              <Trophy />
              Достижения
            </button>
            <button onClick={() => open("Рекорды")}>
              <ChartNoAxesColumn />
              Рекорды
            </button>
            <button onClick={() => open("Об игре")}>
              <Info />
              Об игре
            </button>
            <span>v. 1.3.1</span>
          </footer>
        </>
      ) : (
        <>
          <canvas key={session} ref={canvas} />
          {!ready && !error && <Loading />}
          <header className="hud">
            <div className="profile">
              <Portrait />
              <div>
                <div className="hearts">
                  {[1, 2, 3, 4, 5].map((n) => (
                    <Heart key={n} fill={hud.hp >= n ? "#ff447a" : "#231f41"} />
                  ))}
                </div>
                <em>
                  <i style={{ width: hud.energy + "%" }} />
                </em>
              </div>
            </div>
            <div className="tools">
              <span className="money">
                <Coin />
                {hud.coins}
                {prev !== bossIndex && (
                  <Diamond fill={hud.secret ? "#fa4cff" : "none"} />
                )}
              </span>
              <button onClick={() => open("Пауза")}>
                <Pause />
              </button>
            </div>
          </header>
          {prev !== bossIndex && (
            <div className="objective">
              До портала: {hud.goal} м　•　{clock(hud.time)}
            </div>
          )}
          {hud.boss > 0 && (
            <div className="boss">
              Домофон • Фаза {hud.boss > 16 ? 1 : hud.boss > 8 ? 2 : 3}
              <em>
                <i style={{ width: (hud.boss / 24) * 100 + "%" }} />
              </em>
            </div>
          )}
          <div className="hint">{hud.hint}</div>
          <div className="keys">
            WASD / ↑↓←→ — бег　 Пробел ×2 — прыжок　 Q — рывок　 F — выстрел　 G
            — удар　 Z / C — камера　 R / V — наклон
          </div>
          <div
            className="mobile"
            style={{
              fontSize: settings.size / 100 + "em",
              opacity: settings.opacity / 100,
            }}
          >
            <div
              className="dpad"
              data-x="0"
              data-y="0"
              onPointerDown={(e) => {
                e.currentTarget.setPointerCapture(e.pointerId);
                pad(e);
              }}
              onPointerMove={pad}
              onLostPointerCapture={(e) => {
                ctl.current?.stick(0, 0);
                e.currentTarget.dataset.x = "0";
                e.currentTarget.dataset.y = "0";
              }}
            >
              <i className="d-u">
                <ChevronUp />
              </i>
              <i className="d-l">
                <ChevronLeft />
              </i>
              <i className="d-c" />
              <i className="d-r">
                <ChevronRight />
              </i>
              <i className="d-d">
                <ChevronDown />
              </i>
            </div>
            {action("Space", ArrowUp)}
            {action("Mouse0", Swords)}
            {action("Mouse2", Crosshair)}
            {action("KeyQ", ChevronsRight)}
            {action("KeyE", Hand)}
          </div>
        </>
      )}
      {panel && (
        <div
          className="veil"
          onPointerDown={(e) => {
            if (e.target === e.currentTarget) back();
          }}
        >
          <article key={panel}>
            <div className="title">
              <h1>{panel}</h1>
              <button onClick={back}>
                <X />
              </button>
            </div>
            {panel === "Ошибка" && (
              <>
                <p>{error}</p>
                {btn("В меню", ArrowLeft, menu)}
              </>
            )}
            {panel === "Выбор уровня" && (
              <>
                <p>МИР 01　/　НЕЙРОДВОР</p>
                {stages.map((a, i) => (
                  <button
                    className="card level"
                    key={i}
                    disabled={i > s.max}
                    onClick={() => go(i)}
                  >
                    <div>
                      {i === bossIndex ? "⚡" : "0" + (i + 1)}　{a.name}
                      <small>{levelJokes[i]}</small>
                    </div>
                    <span>
                      {i > s.max ? (
                        <Lock />
                      ) : (
                        [1, 2, 3].map((n) => (
                          <Star
                            key={n}
                            fill={s.stars[i] >= n ? "gold" : "none"}
                          />
                        ))
                      )}
                    </span>
                  </button>
                ))}
                <p>
                  ★ Пройти　★ Победить всех　★ Найти кристалл
                  <br />У босса — ★ Пройти　★ Без урона　★ Сохранить 3
                  сердца.
                </p>
                {s.started &&
                  btn("Новая игра", RotateCcw, () => open("Сброс прогресса"))}
              </>
            )}
            {panel === "Сброс прогресса" && (
              <>
                <p>Удалить прохождение, нейроны и образы?</p>
                {btn("Да, начать заново", Check, () => go(0, true), true)}
                {btn("Отмена", ArrowLeft, () => open("Выбор уровня"))}
              </>
            )}
            {(panel === "Магазин" || panel === "Персонаж") && (
              <>
                <p>
                  Нейрон　•　Уровень {1 + Math.floor(stars / 3)}　•　
                  <Coin /> {s.coins}
                </p>
                {skins.map((a, i) => (
                  <button
                    key={a}
                    className={"card " + (preview === i ? "sel" : "")}
                    onClick={() => look(i)}
                  >
                    <UserRound color={colors[i]} fill={colors[i]} />
                    {a}
                    <span>
                      {s.skin === i ? (
                        "Надет"
                      ) : s.owned.includes(i) ? (
                        "Получен"
                      ) : (
                        <>
                          {i * 10} <Coin />
                        </>
                      )}
                    </span>
                  </button>
                ))}
                {s.owned.includes(preview) ? (
                  s.skin !== preview &&
                  btn(
                    "Надеть",
                    UserRound,
                    () => {
                      s.skin = preview;
                      save(s);
                      refresh();
                    },
                    true,
                  )
                ) : s.coins < preview * 10 ? (
                  <p>
                    Не хватает {preview * 10 - s.coins} нейронов. Собирай их во
                    дворе!
                  </p>
                ) : (
                  btn(
                    "Купить и надеть",
                    ShoppingCart,
                    () => {
                      s.coins -= preview * 10;
                      s.owned.push(preview);
                      s.skin = preview;
                      save(s);
                      const gained = checkAchievements(s);
                      if (gained.length) {
                        save(s);
                        pushToasts(gained);
                      }
                      refresh();
                    },
                    true,
                  )
                )}
              </>
            )}
            {panel === "Достижения" && (
              <>
                <p>
                  Открыто {unlockedCount} из {achievements.length}. Прогресс
                  хранится в сохранении и переносится файлом.
                </p>
                {achievements.map((a) => {
                  const done = s.ach.includes(a.id),
                    v = Math.min(a.target, a.value(s));
                  return (
                    <div
                      className={"card ach" + (done ? " got" : "")}
                      key={a.id}
                    >
                      <div>
                        {a.name}
                        <small>{a.desc}</small>
                        {!done && a.target > 1 && (
                          <div className="achbar">
                            <i style={{ width: (v / a.target) * 100 + "%" }} />
                          </div>
                        )}
                      </div>
                      <span>
                        {!done && a.target > 1 && `${v}/${a.target}`}
                        {done ? <Trophy color="#beff16" /> : <Lock />}
                      </span>
                    </div>
                  );
                })}
              </>
            )}
            {panel === "Рекорды" && (
              <>
                <p>
                  Лучшее время • Звёзды {stars}/{stages.length * 3}
                </p>
                {stages.map((a, i) => (
                  <div key={i} className="card">
                    {a.name}
                    <span>{s.times[i] ? clock(s.times[i]) : "— : —"}</span>
                  </div>
                ))}
                <p>Роботов уничтожено: {s.kills}</p>
              </>
            )}
            {panel === "Об игре" && (
              <>
                <p>
                  2027 год. ОРАКУЛ-9000 избавил людей от необходимости думать.
                  Холодильники требуют подписку, а коты отвечают в семейных
                  чатах.
                </p>
                <p>
                  Ты — Нейрон. Единственный, кто не принял пользовательское
                  соглашение. Отыщи фрагменты разума в Нейродворе и взломай
                  умный домофон!
                </p>
                <p>
                  В Метро поезда ходят без машиниста, в ТЦ скидки до конца
                  света, а твои файлы давно живут в облаке и не спрашивают
                  разрешения.
                </p>
                {btn("Управление", Gamepad2, () => open("Управление"))}
              </>
            )}
            {panel === "Настройки" && (
              <>
                {range("Музыка", "music")}
                <label>
                  Трек
                  <select
                    value={settings.track}
                    onChange={(e) => {
                      settings.track = +e.target.value;
                      config();
                    }}
                  >
                    {musicTracks.map((v, i) => (
                      <option key={i} value={i}>
                        {v}
                      </option>
                    ))}
                  </select>
                </label>
                {range("Эффекты", "fx")}
                {range("Камера", "sens", 10)}
                <label>
                  Графика
                  <select
                    value={settings.quality}
                    onChange={(e) => {
                      settings.quality = +e.target.value;
                      config();
                    }}
                  >
                    {["Авто", "Низкая", "Средняя", "Высокая", "Ультра"].map(
                      (v, i) => (
                        <option key={i} value={i}>
                          {v}
                        </option>
                      ),
                    )}
                  </select>
                </label>
                {range("Размер кнопок", "size", 70, 125)}
                {range("Видимость кнопок", "opacity", 20)}
                <label>
                  Вибрация
                  <input
                    type="checkbox"
                    checked={settings.vibrate}
                    onChange={() => {
                      settings.vibrate = !settings.vibrate;
                      config();
                    }}
                  />
                </label>
                {btn("Скачать сохранение", Download, exportSave)}
                {btn("Загрузить сохранение", Upload, () =>
                  upload.current?.click(),
                )}
                <input
                  ref={upload}
                  type="file"
                  accept=".json,application/json"
                  hidden
                  onChange={(e) => {
                    const f = e.target.files?.[0];
                    e.target.value = "";
                    if (f) importSave(f);
                  }}
                />
                {btn("Управление", Gamepad2, () => open("Управление"))}
              </>
            )}
            {panel === "Управление" && (
              <>
                <p>
                  WASD или стрелки — движение, Shift — ускорение
                  <br />
                  Z / C — поворот камеры, R / V — наклон
                  <br />
                  Зажми и веди мышью — обзор (тоже работает)
                  <br />
                  Пробел — прыжок, дважды — двойной
                  <br />Q — рывок по направлению движения
                  <br />
                  F — выстрел с автонаведением, G — удар
                  <br />
                  ЛКМ — удар, ПКМ — выстрел (мышью тоже можно)
                  <br />E — лечение на чекпоинте (портал включается сам)
                  <br />
                  Esc — пауза
                </p>
                <p>
                  На телефоне веди пальцем по сцене для обзора. Слева — стрелки
                  движения, справа — кнопки действий.
                </p>
                {btn("Настройки", Settings, () => open("Настройки"))}
              </>
            )}
            {panel === "Пауза" && (
              <>
                <p>
                  {stages[prev].name}　/　{clock(hud.time)}
                </p>
                {btn("Продолжить", Play, back, true)}
                {btn("С начала уровня", RotateCcw, () => {
                  s.cp = 0;
                  go(prev);
                })}
                {btn("Настройки", Settings, () => open("Настройки"))}
                {btn("В меню", ArrowLeft, menu)}
              </>
            )}
            {result && (
              <>
                <p>
                  {stages[prev].name}　/　{clock(result.time)}
                </p>
                {panel === "Победа!" ? (
                  <>
                    <div className="reward">
                      {[1, 2, 3].map((n) => (
                        <Star
                          key={n}
                          fill={
                            n <= starsFor(prev, result) ? "gold" : "none"
                          }
                        />
                      ))}
                    </div>
                    <p>
                      {prev === bossIndex
                        ? result.hp >= 5
                          ? "Нейродвор спасён! Домофон отключён, ни одного потерянного сердца."
                          : `Нейродвор спасён! Подписка домофона отменена. Сердец осталось: ${result.hp}/5.`
                        : `Секреты: ${+result.secret}/1　•　Осталось врагов: ${result.left}`}
                    </p>
                    <p className="quip">{winLines[prev]}</p>
                    {prev === bossIndex
                      ? btn("Пройти заново", RotateCcw, () => go(0), true)
                      : btn("Дальше", Play, () => go(prev + 1), true)}
                  </>
                ) : (
                  <p>
                    {
                      defeatLines[
                        (Math.max(1, s.deaths) - 1) % defeatLines.length
                      ]
                    }
                  </p>
                )}
                {btn("Повторить", RotateCcw, () => go(prev))}
                {btn("В меню", ArrowLeft, menu)}
              </>
            )}
          </article>
        </div>
      )}
      {toasts.length > 0 && (
        <div className={panel ? "toasts low" : "toasts"} aria-live="polite">
          {toasts.map((t) => (
            <div className="toast" key={t.key}>
              <Trophy />
              <div>
                <b>{t.title}</b>
                <small>{t.text}</small>
              </div>
            </div>
          ))}
        </div>
      )}
    </main>
  );
}
export default App;

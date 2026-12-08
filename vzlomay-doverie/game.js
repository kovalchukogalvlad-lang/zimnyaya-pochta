const stage = document.querySelector("#stage");
const assetUrl = name => window.courseAssets?.[name] || "art/"+name;

const people = {
  lena: {
    first: "Лена", name: "Лена Морозова", role: "Бухгалтер",
    work: "Ждёт исправленный акт к встрече.", clarification: "Лена узнала документ, который ждала, и уточнила у коллеги, готов ли он.",
    quote: "В прошлый раз мы уже сели за стол, а в акте оказалась старая сумма. Сегодня хочу сверить цифры до встречи.",
    check: "Лена сверила данные с рабочей перепиской и связалась с коллегой по привычному каналу."
  },
  ilya: {
    first: "Илья", name: "Илья Орлов", role: "Офис-менеджер",
    work: "Сверяет документы на утреннюю поставку.", clarification: "Илья узнал поставку и сверил уведомление с записью о заказе.",
    quote: "По списку должно быть три коробки. Пока не сверю накладную с заказом, поставку не закрою.",
    check: "Илья открыл карточку поставки в рабочей системе и уточнил детали по контакту из заказа."
  }
};

const cards = [
  { id: "time", name: "Срочность", short: "Письмо торопит с решением.", clue: "Из письма следует, что действовать нужно прямо сейчас.", advice: "Остановись и уточни срок в рабочем чате или системе, где ведётся задача.", signal: false },
  { id: "detail", name: "Знакомая деталь", short: "В письме упомянута знакомая задача.", clue: "Знакомый документ привязывает письмо к реальной работе.", advice: "Открой исходную задачу или предыдущую переписку и проверь, ждали ли это сообщение.", signal: false },
  { id: "login", name: "Повторный вход", short: "Для просмотра просят войти снова.", clue: "Письмо ведёт к запросу пароля перед просмотром документа.", advice: "Открой рабочий сервис привычным способом и проверь, доступен ли документ там.", signal: true },
  { id: "from", name: "Подмена имени", short: "Имя знакомое, адрес отличается.", clue: "Имя в строке «От кого» знакомое, а полный адрес не совпадает с рабочим контактом.", advice: "Раскрой адрес отправителя и сверь его с рабочим справочником.", signal: true },
  { id: "link", name: "Подмена ссылки", short: "Подпись ссылки и её адрес расходятся.", clue: "Подпись обещает знакомый сервис, но адрес ссылки указывает на другой сайт.", advice: "Открой сервис из закладок или рабочего кабинета, чтобы проверить уведомление.", signal: true },
  { id: "file", name: "Неожиданный файл", short: "К письму приложили файл, которого не ждали.", clue: "Письмо содержит вложение, о котором не договаривались.", advice: "Уточни, действительно ли отправитель прислал файл, через известный тебе контакт.", signal: false }
];

const marks = {
  time: ["M22 15 Q48 14 74 15 M24 81 Q49 83 74 81 M29 17 Q31 35 47 47 Q58 54 68 80 M67 18 Q65 38 49 49 Q34 60 29 80", "M35 76 L48 62 L61 76 Z"],
  detail: ["M16 17 Q43 15 70 17 L70 43 L29 44 L18 53 L19 44 L16 44 Z M42 53 L80 51 L81 75 L77 76 L79 84 L67 76 L42 76 Z", "M30 35 L50 34 M52 67 L71 66"],
  login: ["M15 28 L75 27 L76 51 L15 52 Z M28 39 L30 40 M43 39 L45 40 M58 39 L60 40", "M75 61 Q70 77 49 76 Q34 75 28 65 M30 74 L27 65 L37 64"],
  from: ["M18 26 L76 24 L78 72 L18 74 Z M53 38 L68 37 M53 49 L69 48 M53 60 L66 59 M39 42 A6 6 0 1 1 27 42 A6 6 0 1 1 39 42 M25 61 Q32 50 42 60", "M53 66 L71 65"],
  link: ["M52 28 L59 20 Q67 13 76 20 L80 24 Q86 32 79 40 L65 54 Q60 59 53 56 M40 40 Q34 38 29 44 L17 56 Q9 65 17 74 L21 78 Q29 85 38 77 L46 68", "M39 57 L57 39 M65 79 L77 79 L77 67"],
  file: ["M29 15 L55 15 L70 32 L70 81 L29 82 Z M55 15 L55 32 L70 32 M40 48 L56 47 M40 58 L50 58", "M74 58 Q87 50 89 64 L86 81 Q85 88 78 85 Q73 84 76 76 L79 64"],
  mail: ["M14 24 L82 24 L82 70 L15 72 Z M15 25 L48 52 L81 25", "M18 67 L38 47 M77 67 L58 47"],
  finish: ["M48 12 Q30 18 18 30 L19 53 Q22 74 48 86 Q73 75 78 53 L78 28 Z", "M31 47 L43 58 L65 35"]
};

let active = "lena";
let screen = "cover";
let hand = [];
let played = [];
let dealIds = [];


let history = [];
let outcome;
function scormApi(start) {
  let frame = start;
  for (let depth = 0; frame && depth < 12; depth += 1) {
    try {
      if (frame.API && typeof frame.API.LMSInitialize === "function") return frame.API;
      if (frame.parent === frame) return null;
      frame = frame.parent;
    } catch {
      return null;
    }
  }
  return null;
}
const lms = scormApi(window) ?? scormApi(window.opener);
let lmsReady = false;
try {
  lmsReady = String(lms?.LMSInitialize("")) === "true";
  if (lmsReady && ["", "not attempted"].includes(lms.LMSGetValue("cmi.core.lesson_status"))) {
    lms.LMSSetValue("cmi.core.lesson_status", "incomplete");
    lms.LMSCommit("");
  }
} catch {
  lmsReady = false;
}
function completeCourse() {
  if (!lmsReady) return;
  try {
    lms.LMSSetValue("cmi.core.lesson_status", "completed");
    lms.LMSCommit("");
  } catch {
    // Standalone completion remains available when the LMS window closes.
  }
}
window.addEventListener("pagehide", (event) => {
  if (!lmsReady || event.persisted) return;
  try { lms.LMSFinish(""); } catch {}
  lmsReady = false;
});

function icon(name) {
  return '<canvas class="icon" data-icon="' + name + '" width="192" height="192" aria-hidden="true"></canvas>';
}
function paintIcons() {
  for (const canvas of stage.querySelectorAll("[data-icon]")) {
    const ctx = canvas.getContext("2d");
    const [ink, accent] = marks[canvas.dataset.icon];
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    ctx.scale(2, 2);
    ctx.lineJoin = "round";
    ctx.lineCap = "round";
    ctx.lineWidth = 4;
    ctx.strokeStyle = getComputedStyle(stage).getPropertyValue("--paper").trim();
    ctx.stroke(new Path2D(ink));
    ctx.strokeStyle = getComputedStyle(stage).getPropertyValue("--icon-accent").trim();
    const line = new Path2D(accent);
    if (canvas.dataset.icon === "time") {
      ctx.fillStyle = ctx.strokeStyle;
      ctx.fill(line);
    } else {
      ctx.stroke(line);
    }
  }
}
function button(action, label, kind = "action", disabled = false) {
  return '<button type="button" class="' + kind + '" data-action="' + action + '"' +
    (disabled ? " disabled" : "") + ">" + label + "</button>";
}
function decorativeArrow() {
  return '<span aria-hidden="true">→</span>';
}
function frame(title, type, contents, back = "") {
  const toolbar = back ? button(back, "← Назад", "ghost") : '<span>Курсомания</span>';
  return '<div class="screen laptop"><div class="desktop"><header class="bar">' +
    toolbar + '<span>' + title + '</span></header><section class="workspace ' +
    type + '">' + contents + '</section></div></div>';
}

const screens = {
  cover: () => `<section class="screen scene intro-cover"><div class="figure-layer"></div><div class="poster-copy"><h1 tabindex="-1"><img src="${assetUrl("lettering.png")}" alt="Взломай доверие"></h1><p>Карточная игра о фишинге</p>${button("brief","Начать "+decorativeArrow())}</div></section>`,
  brief: () => `<section class="screen scene"><div class="figure-layer"></div><article class="story-copy"><span class="kicker">Новая партия</span><h1 tabindex="-1">Ты за ноутбуком.</h1><p>Ты играешь за хакера. В офисе начинается обычный рабочий день. Бухгалтер ждёт акт, офис-менеджер — поставку.</p><p>Выбери, кому придёт учебное письмо. На руках будут три карты. Реши, какие разыграть. После хода увидишь, что заметил адресат.</p>${button("roster","Открыть досье "+decorativeArrow())}</article></section>`,
  roster: () => {
    const person = people[active];
    return frame("Досье сотрудников", "roster",
      '<article class="dossier"><img class="dossier-art" src="' + assetUrl(active + ".jpg") + '" alt="">' +
      '<div class="dossier-copy"><h1 tabindex="-1">' + person.name + '</h1><p class="role">' + person.role +
      '</p><p>' + person.work + '</p><blockquote>«' + person.quote + '»</blockquote>' +
      button("start-round", "Выбрать адресата " + decorativeArrow()) + '</div></article>' +
      '<aside class="people" aria-label="Досье"><h2>Адресаты</h2>' +
      Object.entries(people).map(([id, candidate]) => '<button type="button" class="person" data-person="' +
        id + '" aria-pressed="' + (active === id) + '" aria-label="Досье: ' + candidate.name + '"><img src="' +
        assetUrl(id + "-avatar.jpg") + '" alt=""><span>' + candidate.first + '</span></button>').join("") + "</aside>",
      history.length ? "journal" : "brief");
  },
  board: () => {
    const person = people[active];
    const slots = Array.from({ length: 3 }, (_, index) => {
      const card = hand[index];
      if (!card) return '<div class="slot" aria-hidden="true"><span class="card-back">✉</span></div>';
      const inPlay = played.includes(card.id);
      return '<button type="button" class="card' + (inPlay ? ' is-played' : '') + '" data-card="' +
        card.id + '" aria-controls="card-reader" aria-expanded="false">' + icon(card.id) + '<strong>' + card.name + '</strong><small>' +
        (inPlay ? "✓ В ходе" : "Рассмотреть") + "</small></button>";
    }).join("");
    return `<section class="screen table-scene"><div class="table-area"><header class="table-nav">${button("roster","← К досье","ghost")}<span>Ход ${history.length+1} · ${person.first}</span></header><h1 tabindex="-1">Карты в руке</h1><p class="table-rule">Рассмотри карты и выбери от одной до трёх.</p><div class="deal-count" aria-live="polite">На руках 3 <i>·</i> Выбрано ${played.length}</div><div class="hand">${slots}</div><div class="table-actions">${button("submit","Завершить ход "+decorativeArrow(),"action",!played.length)}</div></div><aside id="card-reader" class="card-reader" aria-labelledby="card-title" hidden></aside></section>`;
  },
  report: () => {
    const person = people[outcome.person];
    const answers = {
      time: "Сверить срок в календаре или рабочем чате.",
      detail: "Уточнить у коллеги по рабочему контакту, отправлял ли он документ.",
      login: "Открыть сервис из закладок и проверить документ там.",
      from: "Сравнить полный адрес со справочником компании.",
      link: "Открыть рабочий сервис привычным способом.",
      file: "Уточнить по знакомому каналу, ждали ли это вложение."
    };
    return frame("Результат хода","receipt",
      `<div class="outcome-person"><img src="${assetUrl(outcome.person+".jpg")}" alt=""><div><span class="kicker">${person.role}</span><h2>${person.name}</h2></div></div><article class="outcome-copy"><span class="kicker">Ход ${history.length} · сыграно ${outcome.ids.length} из 3</span><h1 tabindex="-1">${outcome.title}</h1><p class="reaction">Ты разыграл ${outcome.ids.map(id=>"«"+lookup(id).name+"»").join(", ")}.</p><p class="verdict">${outcome.reason}</p><div class="observed">${outcome.ids.map(id=>`<div class="observation">${icon(id)}<span><strong>${lookup(id).name}</strong><small>${answers[id]}</small></span></div>`).join("")}</div><div class="actions">${button("journal","Открыть журнал "+decorativeArrow())}</div></article>`);
  },
  journal: () => frame("Разбор партии", "journal",
    '<h1 tabindex="-1">Журнал отправок</h1><p class="subtle">Здесь остаются сыгранные карты и реакция адресата.</p>' +
    '<div class="journal-list" role="list" aria-label="Ходы"><div class="record head" aria-hidden="true"><span>Адресат</span>' +
    '<span>Карты</span><span>Результат</span></div>' +
    history.slice(-4).reverse().map(entry => '<article class="record" role="listitem"><b>' + people[entry.person].name +
      '</b><span>' + entry.ids.map(id => lookup(id).name).join(" · ") + '</span><span><b>' + entry.title +
      '</b><br><span class="subtle">' + entry.reason + '</span></span></article>').join("") +
    '</div><div class="actions">' + button("restart", "На обложку", "ghost") + "</div>", "report")
};

function lookup(id) {
  return cards.find(card => card.id === id);
}
function drawOrder() {
  // Shuffle the whole deck before dealing three different cards.
  const pool = cards.map(card => card.id);
  for (let i = pool.length - 1; i > 0; i -= 1) {
    const j = Math.floor(Math.random() * (i + 1));
    [pool[i], pool[j]] = [pool[j], pool[i]];
  }
  return pool;
}
function show(next = screen, refocus) {
  screen = next;
  stage.dataset.screen = screen;
  stage.innerHTML = screens[screen]();
  stage.style.setProperty("--person-art",'url("'+assetUrl((screen==="report"?outcome.person:active)+".jpg")+'")');
  paintIcons();
  stage.querySelector(refocus || "h1")?.focus({ preventScroll: true });
}
function closeCardReader() {
  const reader = stage.querySelector("#card-reader");
  if (!reader || reader.hidden) return;
  const opener = stage.querySelector('.card[aria-expanded="true"]');
  reader.hidden = true;
  reader.replaceChildren();
  opener?.setAttribute("aria-expanded", "false");
  opener?.focus({ preventScroll: true });
}

function readCard(id) {
  const reader = stage.querySelector("#card-reader");
  if (!reader) return;
  document.querySelectorAll(".flight").forEach(face => face.remove());
  const source = stage.querySelector('[data-card="' + id + '"]');
  const start = source.getBoundingClientRect();
  const card = lookup(id);
  const selected = played.includes(id);
  for (const option of stage.querySelectorAll(".card")) {
    option.setAttribute("aria-expanded", String(option.dataset.card === id));
  }
  reader.innerHTML = button("close-reader", "Закрыть ×", "reader-close") +
    '<div class="reader-head">' + icon(id) +
    '<h2 id="card-title" tabindex="-1">' + card.name + '</h2></div>' +
    '<div class="reader-text"><p>' + card.clue + '</p><h3>Как проверить</h3><p>' + card.advice + '</p></div>' +
    button((selected ? "unplay-" : "play-") + id, selected ? "Убрать из хода" : "Разыграть карту");
  reader.hidden = false;
  paintIcons();
  reader.querySelector("h2").focus({ preventScroll: true });
  turnCard(source, reader, start);
}
function turnCard(source, back, start) {
  back.getAnimations().forEach(a=>a.cancel());
  if(matchMedia('(prefers-reduced-motion: reduce)').matches)return;
  const goal=back.getBoundingClientRect();
  const face=document.createElement('div');face.className='flight';face.setAttribute('aria-hidden','true');
  Object.assign(face.style,{left:start.left+'px',top:start.top+'px',width:start.width+'px',height:start.height+'px'});
  const pic=document.createElement('canvas');pic.width=192;pic.height=192;pic.getContext('2d').drawImage(source.querySelector('canvas'),0,0);face.append(pic,source.querySelector('strong').textContent);document.body.append(face);
  const dx=goal.left+goal.width/2-start.left-start.width/2,dy=goal.top+goal.height/2-start.top-start.height/2;
  const fly=face.animate([{transform:'translate(0,0) scale(.95)'},{transform:'translate('+dx+'px,'+dy+'px) perspective(750px) rotateY(87deg) scale(1.35)'}],{duration:230,easing:'cubic-bezier(.38,.03,.82,.62)',fill:'forwards'});
  fly.onfinish=()=>face.remove();
  back.animate([{opacity:0,transform:'translateY(-48%) perspective(1000px) rotateY(-84deg)'},{opacity:1,transform:'translateY(-48%) perspective(1000px) rotateY(0)'}],{delay:210,duration:240,easing:'ease-out',fill:'backwards'});
}

stage.addEventListener("keydown", event => {
  if (event.key === "Escape" && stage.querySelector("#card-reader:not([hidden])")) {
    event.preventDefault();
    closeCardReader();
  }
});
function submit() {
  if (hand.length !== 3 || !played.length) return;
  const signs = played.filter(id => lookup(id).signal);
  let title = "Потребовалось уточнение";
  let reason = played[0]==="time" ? "Адресат решил проверить, действительно ли документ нужен так срочно." : people[active].clarification;
  if (signs.length) {
    title = "Письмо вызвало подозрение";
    reason = signs.map(id => lookup(id).clue).join(" ");
  } else if (played.length > 1) {
    title = "Детали потребовали проверки";
    reason = played.map(id => lookup(id).short).join(" ");
  }
  outcome = { person: active, ids: [...played], title, reason };
  history.push(outcome);
  show("report");
}
const actions = {
  brief: () => show("brief"), roster: () => show("roster"),
  journal: () => { show("journal"); completeCourse(); }, report: () => show("report"),
  restart: () => {
    history = []; active = "lena"; outcome = null;
    show("cover", "button");
  },
  "start-round": () => {
    dealIds = drawOrder(); hand = dealIds.slice(0,3).map(lookup); played = [];
    show("board");
  },
  submit,
  "close-reader": closeCardReader
};

stage.addEventListener("click", event => {
  const control = event.target.closest("button");
  if (!control || control.disabled) return;
  const { person, card, remove, action } = control.dataset;
  if (person) {
    active = person;
    show("roster", '[data-person="' + person + '"]');
  } else if (card) {
    readCard(card);
  } else if (remove || action?.startsWith("unplay-")) {
    const id = remove ?? action.slice(7);
    played = played.filter(item => item !== id);
    show("board", '[data-card="' + id + '"]');
  } else if (action?.startsWith("play-")) {
    const id = action.slice(5);
    if (!played.includes(id) && hand.some(item => item.id === id)) played.push(id);
    show("board", '[data-card="' + id + '"]');
  } else {
    actions[action]?.();
  }
});

function enterFromLink() {
  if (location.hash === "#practice-round") actions["start-round"]();
  else if (location.hash === "#roster") show("roster");
  else show("cover");
}
window.addEventListener("hashchange", enterFromLink);
enterFromLink();

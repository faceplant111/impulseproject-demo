(function () {
  'use strict';

  var KEY = 'obekt_v1';
  var CURKEY = 'obekt_cur';
  function lsGet(k) { try { return localStorage.getItem(k); } catch (e) { return null; } }
  function lsSet(k, v) { try { localStorage.setItem(k, v); return true; } catch (e) { return false; } }
  var CUR = lsGet(CURKEY) || 'Br';
  var lightTheme = lsGet('impulse_theme') === 'light';
  var AUTO_KEY = 'impulse_autologin';
  var API_BASE = '';
  try { API_BASE = String(window.IMPULSE_API_BASE || localStorage.getItem('impulse_api_base') || '').replace(/\/+$/, ''); } catch (e) {}
  function apiUrl(u) { return /^https?:/i.test(u) ? u : API_BASE + u; }
  var SITE_URL = String(window.IMPULSE_SITE_URL || '').trim() || (API_BASE ? 'https://impulseproject.by/' : '../site/index.html');
  function authHeader(h) { try { var at = localStorage.getItem(AUTO_KEY); if (at) h['Authorization'] = 'Bearer ' + at; } catch (e) {} return h; }
  var state = { view: 'list', id: null, tab: 'money' };
  var navHist = [], lastViewKey = '', skipHistory = false;
  var mode = 'demo';           // demo — файл без сервера; server — вход, общие данные
  var me = null, company = null;
  var data = { objects: [] };
  var team = null;
  var myPlan = null;
  var plansData = null;
  var staffData = null;
var toolsData = null, templatesData = null, notifData = null, notifUnread = 0;
var auditData = null, objHistory = null, objHistoryFor = null;
var offline = false, clientAcceptance = false;
var members = [], clientNotifs = [], weeklyReport = null, paymentNotice = null;
var assistantQuery = '', assistantAnswer = '';
var APP_VERSION = 'v76';
var APP_UPDATES = [
  { v: 'v76', title: 'Имя, фамилия, должность и история изменений', items: ['При регистрации теперь указываются имя, фамилия и должность; их можно изменить в профиле. В шапке и в команде видно ФИО и должность.', 'В материалах, оплатах, работах бригады, этапах, фото, задачах и инструментах показывается, кто добавил запись и его должность.', 'В карточке объекта появилась вкладка «История»: кто и что добавил или изменил по объекту. В меню — общая «История изменений» с понятными действиями и автором.', 'Демо-режим тоже показывает автора изменений и ведёт историю действий в браузере.'] },
  { v: 'v75', title: 'В карточке объекта — все бригады компании', items: ['В разделе объекта «Бригада» теперь показываются не только закреплённые за объектом бригады, но и все остальные бригады компании в блоке «Другие бригады компании».', 'У каждой бригады сразу виден весь состав (имена), а нажатие на бригаду открывает карточку с должностями, телефонами и допусками.', 'Если у объекта нет закреплённой бригады, его состав всё равно можно посмотреть здесь же.'] },
  { v: 'v74', title: 'Обмен с 1С через API и заявки сайта в 1С', items: ['API для 1С расширен: полная карточка объекта с этапами, материалами, работами и оплатами; добавление оплат и материалов из 1С с защитой от дублей по externalId; справочник цен и номенклатуры из 1С.', 'Новые заявки с сайта можно автоматически отправлять в 1С или CRM: задайте LEADS_WEBHOOK_URL (и при желании LEADS_WEBHOOK_SECRET) в .env — заявка уйдёт JSON-запросом с событием lead.created.', 'В разделах «Интеграции» и «API» описаны адреса, примеры и заголовок X-API-Key; подробная инструкция — в docs/1C_INTEGRATION.md.'] },
  { v: 'v73', title: 'Бригады: полный состав и перевод сотрудников', items: ['В «Персонале» у каждой бригады теперь виден весь состав: имена, должности и квалификация. Кнопка «Состав и телефоны →» открывает карточку с контактами и допусками.', 'В карточке объекта у закреплённой бригады под названием показываются все люди, которые в неё входят.', 'Сотрудника можно перевести в другую бригаду прямо из таблицы «Люди» — выберите бригаду в списке.', 'Исправлено: в демо-аккаунте добавление и удаление бригад, сотрудников и изменение штата теперь сохраняются, а не пропадают после перезагрузки.'] },
  { v: 'v72', title: 'Евро, возврат на главную и короткая страница о продукте', items: ['В выбор валюты добавлен евро (€) — суммы в приложении можно показывать в €. Переключатель валюты теперь виден и в демо-аккаунте, если войти в него с экрана входа.', 'Нажмите на логотип «IMPULSE PROJECT» в шапке, на надпись в меню или в футере — приложение вернётся на главную, к списку объектов, и сбросит фильтры.', 'Страница «О продукте» стала короче: главное — на первом экране, остальные разделы открываются во вкладках «Возможности», «Что это даёт», «Как работает», «Как выглядит», «Расчёт выгоды», «Тарифы», «Вопросы» и «Заявка».'] },
  { v: 'v71', title: 'Обзор объекта, быстрые действия и чек-лист демо', items: ['Объект теперь открывается на вкладке «Обзор»: маржа, долг заказчика, этапы, бригады, инструменты, просрочки и последние фото — всё на одном экране. Кнопки «+ Этап», «+ Материал», «+ Оплата», «+ Фото» сразу открывают нужную форму.', 'В шапке и в начале меню появилось «+ Быстрое действие»: новый объект, задача, приход материала или инструмент — без поиска по разделам.', 'В демо-аккаунте есть чек-лист первых шагов с прогрессом: откройте объект, посмотрите бригаду, добавьте фото, проверьте задачи, склад и инструменты.', 'На телефоне увеличены кнопки, в офлайн-плашке видно количество фото в очереди. События приложения сохраняются локально для аналитики.'] },
  { v: 'v70', title: 'Меню по группам и нижняя навигация', items: ['Разделы в боковом меню сгруппированы: «Объекты и отчёты», «Работа и помощь», «Деньги», «Люди и ресурсы», «Настройки».', 'На телефоне появилась нижняя панель навигации: Объекты, Задачи, Склад, Меню. Плавающая кнопка меню остаётся на десктопе.'] },
  { v: 'v69', title: 'Демо-аккаунт и бригады внутри объекта', items: ['На экране входа появился «Демо-аккаунт»: без регистрации открывается компания с 5 объектами, 20 строительными инструментами, 5 бригадами, складом, задачами и фотоотчётами.', 'Демо-данные можно менять — это локальная копия в браузере; выйти можно кнопкой «Выйти из демо».', 'Во вкладке объекта «Бригада» показываются закреплённые за объектом бригады; нажмите на бригаду — откроется её состав: сотрудники, должности, телефоны и допуски.'] },
  { v: 'v68', title: 'Фото пачкой и просмотр крупно', items: ['В фотоотчёте объекта можно выбрать или перетащить сразу несколько фото — они сжимаются и сохраняются одним нажатием.', 'Комментарий применяется ко всем выбранным фото, перед сохранением виден счётчик и миниатюры.', 'Нажмите на любое фото в отчёте, чтобы открыть его крупно: листайте стрелками или кнопками ← →, закрытие по Esc или клику мимо.'] },
  { v: 'v67', title: 'Светлая небесно-синяя тема', items: ['В шапке появился переключатель темы: тёмный чертёж ↔ светлый небесно-синий вариант из нашего макета.', 'Выбор темы запоминается на устройстве и сохраняется после перезагрузки и повторного входа.', 'В светлой теме перекрашены шапка, панели, карточки, таблицы, формы, модалки, выдвижное меню, обучение и плавающая кнопка «Меню».'] },
  { v: 'v66', title: 'Обучение — только при первом входе', items: ['Тур автоматически запускается один раз и сразу запоминается для текущего пользователя.', 'Повторно при входе или после перезагрузки он не показывается; запустить вручную можно через Меню → «Обучение».'] },
  { v: 'v65', title: 'Меню всегда под рукой', items: ['Кнопка «Меню» стала яркой и заметной в шапке.', 'На любом экране и в любой вкладке доступна плавающая кнопка «Меню» — она остаётся на виду при прокрутке и открывает те же разделы.'] },
  { v: 'v64', title: 'Инструменты прямо в объекте', items: ['Во вкладке объекта «Инструменты» появилась кнопка «+ Добавить инструмент»: название, серийный номер, категория, поверка и ответственный.', 'У каждого инструмента на объекте есть кнопка «Переместить» — можно выбрать другой объект и нового ответственного.'] },
  { v: 'v63', title: 'Текущий объект — в начале меню', items: ['В выдвижном меню текущий объект и его разделы теперь показываются сверху, а не в конце списка.', 'В других разделах активный пункт автоматически прокручивается к началу меню.'] },
  { v: 'v62', title: 'Обучение для новых пользователей', items: ['После регистрации запускается короткий тур по сайту с подсветкой нужных кнопок и разделов.', 'Тур можно пропустить с любого шага; позже его можно запустить заново: Меню → «Обучение».'] },
  { v: 'v61', title: 'Разделы объекта — в выдвижном меню', items: ['У объекта больше нет горизонтальной полосы вкладок.', 'Деньги, Этапы, Материалы, Бригада, Фотоотчёт, Инструменты, Документы и Комментарии переключаются из бокового меню.', 'В карточке объекта осталась компактная строка с текущим разделом и кнопкой «Разделы объекта», открывающей то же меню.'] },
  { v: 'v60', title: 'Убраны светлая тема и голосовой ввод', items: ['Светлая тема удалена — приложение снова только в тёмном оформлении.', 'Голосовой ввод удалён; помощник отвечает на текстовые вопросы, задачи создаются вручную.', 'Дополнительно проверены Telegram-уведомления, офлайн-фото, офлайн бригады, шаблоны через интерфейс и weekly-дайджест.'] },
  { v: 'v58', title: 'Поиск, архив и быстрый старт', items: ['Поиск и фильтры объектов: статус, долг, маржа, филиал, период.', 'Архив сданных объектов и быстрый фильтр «Прошлый месяц».', 'Плашка «Что нового» после обновлений.', 'Прогресс онбординга: объект → этапы → бригада.'] },
  { v: 'v57', title: 'Помощник и аномалии', items: ['Текстовые вопросы: что просрочено, сколько заработал объект, где перерасход.', 'Предупреждения о резком росте материалов и падении маржи.'] },
  { v: 'v56', title: 'Чат, уведомления заказчику, фотоотчёт, меню', items: ['Комментарии к объекту с @упоминаниями.', 'Уведомления заказчику: этап сдан, добавлены фото, напоминание об оплате.', 'Еженедельный фотоотчёт и выезжающее боковое меню разделов.'] },
  { v: 'v52', title: 'Пять новых функций', items: ['Центр уведомлений и Telegram-напоминания.', 'Контроль бюджета, лимиты материалов и этапов.', 'Приёмка этапов заказчиком (включается владельцем).', 'Офлайн-режим и очередь изменений.', 'Шаблоны объектов.'] }
];
var onboarding = null;
var listFilter = { q: '', status: 'all', debt: 'all', margin: 'all', branch: 'all', period: 'all' };
  var tasksData = null;
  var stockData = null;
  var docsData = null;
var cashData = null, payrollData = null, priceData = null;
var trashData = null;
var demoStore = null;
var pendingPhotos = [];
  var chromeReady = false;
  var clientObjId = null;

  var ROLE_LABEL = { owner: 'Владелец', foreman: 'Прораб', brigade: 'Бригада', viewer: 'Только чтение', client: 'Заказчик' };
  var STATUS = { work: { label: 'В работе', cls: 'amber' }, done: { label: 'Сдан', cls: 'green' }, pause: { label: 'Пауза', cls: 'gray' } };

  function $(s, r) { return (r || document).querySelector(s); }
  function $$(s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); }
  function uid() { return Math.random().toString(36).slice(2, 9); }
  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }
  function n(v) { var x = parseFloat(v); return isFinite(x) ? x : 0; }
  function money(v) { return n(v).toLocaleString('ru-RU', { maximumFractionDigits: 0 }) + '\u00A0' + CUR; }
  function byLine(by, byPosition) { return by ? '<span class="by-line">Добавил: ' + esc(by) + (byPosition ? ' · ' + esc(byPosition) : '') + '</span>' : ''; }
  function pct(v) { return (isFinite(v) ? v.toFixed(0) : '0') + '%'; }
  function isBrigade() { return me && me.role === 'brigade'; }
  function isOwner() { return !me || me.role === 'owner'; }
  function hasMod(m) { if (mode !== 'server') return true; if (!myPlan || !Array.isArray(myPlan.modules)) return true; return myPlan.modules.indexOf(m) >= 0; }

  /* ---------------- API ---------------- */
  async function api(method, url, body) {
    if (mode !== 'server') return demoApi(method, url, body);
    var res;
    try {
      res = await fetch(apiUrl(url), {
        method: method, credentials: 'same-origin',
        headers: authHeader(body ? { 'Content-Type': 'application/json' } : {}),
        body: body ? JSON.stringify(body) : undefined
      });
    } catch (netErr) { var ne = new Error('Нет связи с сервером'); ne.offline = true; throw ne; }
    var out = {};
    try { out = await res.json(); } catch (e) {}
    if (!res.ok) throw new Error(out.error || ('Ошибка ' + res.status));
    return out;
  }
  var OFFLINE_CACHE = 'impulse_offline_cache', OFFLINE_QUEUE = 'impulse_offline_queue';
  function offlineCacheRead() { try { return JSON.parse(localStorage.getItem(OFFLINE_CACHE) || 'null'); } catch (e) { return null; } }
  function writeOfflineCache() {
    if (mode !== 'server' || !me) return;
    try {
      var prev = offlineCacheRead() || {};
      localStorage.setItem(OFFLINE_CACHE, JSON.stringify({ user: me, company: company, objects: data.objects, plan: myPlan, clientAcceptance: clientAcceptance, members: members, clientNotifs: clientNotifs, weeklyReport: weeklyReport, paymentNotice: paymentNotice, onboarding: onboarding, tasks: (tasksData && tasksData.tasks) || prev.tasks || [], savedAt: new Date().toISOString() }));
    } catch (e) {}
  }
  function offlineQueueRead() { try { return JSON.parse(localStorage.getItem(OFFLINE_QUEUE) || '[]') || []; } catch (e) { return []; } }
  function queueOffline(method, url, body, label, key) {
    var q = offlineQueueRead(), found = false, wantKey = key || '';
    for (var i = 0; i < q.length; i++) {
      if (q[i].method === method && q[i].url === url && (!wantKey || (q[i].body && q[i].body.clientId === wantKey))) {
        q[i].body = body; q[i].label = label || q[i].label; q[i].at = new Date().toISOString(); found = true; break;
      }
    }
    if (!found) q.push({ id: Date.now().toString(36) + Math.random().toString(36).slice(2, 7), method: method, url: url, body: body, label: label || 'Изменение', at: new Date().toISOString() });
    try { localStorage.setItem(OFFLINE_QUEUE, JSON.stringify(q)); } catch (e) {}
    offline = true;
  }
  function offlineBanner() {
    var q = offlineQueueRead(), qn = q.length;
    var qp = q.filter(function (x) { return /\/photos$/.test(x.url || ''); }).length;
    return '<div class="offline-bar" role="status"><b>Нет сети</b><span>Показаны сохранённые данные' + (qn ? ' · в очереди: ' + qn + (qp ? ' (фото: ' + qp + ')' : '') : '') + '. Изменения отправятся автоматически, когда появится сеть.</span><button type="button" class="btn small ghost-dark" id="offlineRetry">Повторить</button></div>';
  }
  var offlineFlushing = false;
  async function flushOfflineQueue() {
    if (offlineFlushing) return;
    if (mode !== 'server' || !me) return;
    var q = offlineQueueRead(); if (!q.length) { offline = false; return; }
    offlineFlushing = true;
    try {
      var sent = 0;
      for (var i = 0; i < q.length; i++) {
        try {
          var res = await fetch(apiUrl(q[i].url), { method: q[i].method, credentials: 'same-origin', headers: authHeader(q[i].body ? { 'Content-Type': 'application/json' } : {}), body: q[i].body ? JSON.stringify(q[i].body) : undefined });
          var d = {}; try { d = await res.json(); } catch (e) {}
          if (!res.ok) { if (res.status >= 400 && res.status < 500) { q.splice(i, 1); i--; continue; } throw new Error(d.error || res.status); }
          q.splice(i, 1); i--; sent++;
        } catch (e) { break; }
      }
      try { localStorage.setItem(OFFLINE_QUEUE, JSON.stringify(q)); } catch (e) {}
      if (!q.length) offline = false;
      if (sent) {
        try { await loadState(); } catch (e) {}
        render(); toast('Отправлено из офлайна: ' + sent);
        return;
      }
      render();
    } finally { offlineFlushing = false; }
  }
  async function loadState() {
    try {
      var d = await api('GET', '/api/state');
      me = d.user; company = d.company; data.objects = d.objects || []; myPlan = d.plan || null; notifUnread = d.notifUnread || 0; clientAcceptance = !!d.clientAcceptance; members = d.members || []; clientNotifs = d.clientNotifications || []; weeklyReport = d.weekly || null; paymentNotice = d.paymentNotice || null; onboarding = d.onboarding || null;
      normalizeObjects(); offline = false; writeOfflineCache();
      if (me && me.role !== 'client') { try { tasksData = await api('GET', '/api/tasks'); writeOfflineCache(); } catch (e) {} }
    } catch (e) {
      if (!e.offline) throw e;
      var c = offlineCacheRead();
      if (!c || !c.user) throw e;
      me = c.user; company = c.company; data.objects = c.objects || []; myPlan = c.plan || null; tasksData = { tasks: c.tasks || [] }; clientAcceptance = !!c.clientAcceptance; members = c.members || []; clientNotifs = c.clientNotifs || []; weeklyReport = c.weeklyReport || null; paymentNotice = c.paymentNotice || null; onboarding = c.onboarding || null;
      normalizeObjects(); offline = true; notifUnread = 0;
    }
  }
  function normalizeObjects() {
    data.objects.forEach(function (o) {
      ['materials', 'labor', 'payments', 'photos', 'stages'].forEach(function (k) { if (!Array.isArray(o[k])) o[k] = []; });
    });
  }

  /* ---------------- демо-данные ---------------- */
  function seed() {
    var d = new Date();
    function ago(days) { return new Date(d.getTime() - days * 86400000).toLocaleDateString('ru-RU'); }
    function day(offset) { return new Date(Date.now() + offset * 86400000).toISOString().slice(0, 10); }
    function demoPhoto(file, comment, date) { return { id: uid(), src: 'assets/demo-photos/' + file, comment: comment, date: date, author: 'Демо-прораб' }; }
    return { demoVersion: 2, objects: [
      { id: uid(), name: 'ЖК «Северный», корпус 2 — электрика', client: 'ООО «СтройМонтаж»', contract: 420000, status: 'work', created: ago(48),
        materials: [ { id: uid(), name: 'Кабель ВВГнг 3×2,5', qty: 1200, price: 25 }, { id: uid(), name: 'Щиты распределительные', qty: 6, price: 4200 }, { id: uid(), name: 'Автоматы и УЗО', qty: 1, price: 30800 } ],
        labor: [ { id: uid(), name: 'Бригада №1, этажи 1–4', amount: 62000 }, { id: uid(), name: 'Бригада №2, этажи 5–8', amount: 31000 } ],
        payments: [ { id: uid(), amount: 135000, date: ago(20) } ], photos: [ demoPhoto('panel.svg', 'Щитовая · 3 этаж', ago(2)), demoPhoto('cable-trays.svg', 'Кабельные трассы · 5 этаж', ago(1)) ],
        stages: [ { id: uid(), name: 'Демонтаж и разметка', status: 'done' }, { id: uid(), name: 'Черновая электрика', status: 'doing', due: day(-2) }, { id: uid(), name: 'Чистовая и приёмка', status: 'todo', due: day(12) } ] },
      { id: uid(), name: 'ТЦ «Галерея» — вентиляция', client: 'ИП Ковалёв', contract: 280000, status: 'work', created: ago(21),
        materials: [ { id: uid(), name: 'Воздуховоды оцинк.', qty: 140, price: 600 } ],
        labor: [ { id: uid(), name: 'Монтаж, 2 недели', amount: 46000 } ],
        payments: [ { id: uid(), amount: 100000, date: ago(10) } ], photos: [ demoPhoto('ventilation.svg', 'Венткамера · воздуховоды', ago(3)) ],
        stages: [ { id: uid(), name: 'Разметка', status: 'done' }, { id: uid(), name: 'Монтаж воздуховодов', status: 'doing' }, { id: uid(), name: 'Пусконаладка', status: 'todo', due: day(9) } ] },
      { id: uid(), name: 'Коттедж в Боровлянах — отделка', client: 'Петров И.И.', contract: 180000, status: 'work', created: ago(35),
        materials: [ { id: uid(), name: 'Гипсокартонные листы', qty: 180, price: 350 }, { id: uid(), name: 'Профиль для ГКЛ', qty: 250, price: 120 }, { id: uid(), name: 'Шпаклёвка', qty: 40, price: 420 } ],
        labor: [ { id: uid(), name: 'Бригада отделочников — черновые работы', amount: 32000 }, { id: uid(), name: 'Укладка плитки', amount: 14000 } ],
        payments: [ { id: uid(), amount: 60000, date: ago(14) } ], photos: [ demoPhoto('interior.svg', 'Чистовая отделка · коттедж', ago(4)) ],
        stages: [ { id: uid(), name: 'Демонтаж', status: 'done' }, { id: uid(), name: 'Черновая отделка', status: 'doing', due: day(5) }, { id: uid(), name: 'Чистовая отделка', status: 'todo', due: day(18) } ] },
      { id: uid(), name: 'Офис на Немиге — слаботочка', client: 'ООО «Альфа»', contract: 95000, status: 'work', created: ago(28),
        materials: [ { id: uid(), name: 'Кабель UTP cat.6', qty: 1200, price: 18 }, { id: uid(), name: 'Кабель-канал 40×25', qty: 120, price: 70 }, { id: uid(), name: 'Серверный шкаф 12U', qty: 1, price: 18500 } ],
        labor: [ { id: uid(), name: 'Монтаж СКС', amount: 22000 } ],
        payments: [ { id: uid(), amount: 45000, date: ago(12) } ], photos: [],
        stages: [ { id: uid(), name: 'Проектирование', status: 'done' }, { id: uid(), name: 'Прокладка СКС', status: 'doing', due: day(3) }, { id: uid(), name: 'Настройка оборудования', status: 'todo', due: day(10) } ] },
      { id: uid(), name: 'Дом культуры в Заславле — отопление', client: 'ГУ «ДК Заславль»', contract: 240000, status: 'pause', created: ago(60),
        materials: [ { id: uid(), name: 'Труба PEX 16 мм', qty: 600, price: 120 }, { id: uid(), name: 'Радиаторы отопления', qty: 24, price: 3800 }, { id: uid(), name: 'Газовый котёл', qty: 1, price: 26000 } ],
        labor: [ { id: uid(), name: 'Монтаж магистралей', amount: 30000 } ],
        payments: [ { id: uid(), amount: 80000, date: ago(30) } ], photos: [],
        stages: [ { id: uid(), name: 'Закупка оборудования', status: 'done' }, { id: uid(), name: 'Монтаж магистралей', status: 'doing' }, { id: uid(), name: 'Пусконаладка', status: 'todo' } ] }
    ] };
  }
  function loadDemo() {
    try { data = JSON.parse(lsGet(KEY)); } catch (e) { data = null; }
    if (!data || !Array.isArray(data.objects) || Number(data.demoVersion || 0) < 2) { data = seed(); lsSet(KEY, JSON.stringify(data)); }
    normalizeObjects();
    me = { id: 'demo', name: 'Демо Владелец', firstName: 'Демо', lastName: 'Владелец', position: 'Директор', role: 'owner', phone: '' }; company = { id: 'demo', name: 'Демо-компания' };
    (data.objects || []).forEach(function (o) {
      if (!o.createdByName) { o.createdByName = me.name; o.createdByPosition = me.position; }
      ['materials', 'labor', 'payments', 'stages'].forEach(function (k) { (o[k] || []).forEach(function (it) { if (it && !it.by) { it.by = me.name; it.byPosition = me.position; } }); });
      (o.photos || []).forEach(function (p) { if (p && !p.author) p.author = me.name; if (p && !p.authorPosition) p.authorPosition = me.position; });
    });
  }
  function demoStoreSave() { try { localStorage.setItem('impulse_demo_store_v1', JSON.stringify(demoStore)); } catch (e) {} }
  function demoStoreInit() {
    if (demoStore) return demoStore;
    try { var saved = JSON.parse(localStorage.getItem('impulse_demo_store_v1') || 'null'); if (saved && saved.version === 2 && Array.isArray(saved.tools) && saved.stock && Array.isArray(saved.stock.items)) { demoStore = saved; return demoStore; } } catch (e) {}
    var oo = data.objects, o1 = oo[0] || null, o2 = oo[1] || o1, o3 = oo[2] || o1, o4 = oo[3] || o1, o5 = oo[4] || o1;
    var o1id = o1 && o1.id ? o1.id : '', o2id = o2 && o2.id ? o2.id : '', o3id = o3 && o3.id ? o3.id : '', o4id = o4 && o4.id ? o4.id : '', o5id = o5 && o5.id ? o5.id : '';
    var o1name = o1 && o1.name ? o1.name : '', o2name = o2 && o2.name ? o2.name : '', o3name = o3 && o3.name ? o3.name : '', o4name = o4 && o4.name ? o4.name : '', o5name = o5 && o5.name ? o5.name : '';
    var now = new Date().toISOString(), ago = function (d) { return new Date(Date.now() - d * 86400000).toISOString(); }, day = function (off) { return new Date(Date.now() + off * 86400000).toISOString().slice(0, 10); };
    demoStore = {
      version: 2,
      tools: [
        { id: 'dt01', name: 'Перфоратор Makita HR2470', serial: 'MK-2470', category: 'Электроинструмент', locationId: o1id, status: 'issued', holder: 'Сергей Ковальчук', dueCheck: '2027-04-12', note: '', history: [{ at: now, text: 'Выдан на объект «' + o1name + '» · Сергей Ковальчук', by: 'Демо' }] },
        { id: 'dt02', name: 'Лазерный уровень Bosch GLL 3-80', serial: 'BG-380', category: 'Измерительный', locationId: o2id, status: 'issued', holder: 'Игорь Петров', dueCheck: '2027-02-20', note: '', history: [{ at: now, text: 'Выдан на объект «' + o2name + '» · Игорь Петров', by: 'Демо' }] },
        { id: 'dt03', name: 'Шуруповёрт DeWALT DCD796', serial: 'DW-18', category: 'Электроинструмент', locationId: '', status: 'stock', holder: '', dueCheck: '2027-06-01', note: '', history: [{ at: now, text: 'В наличии на складе', by: 'Демо' }] },
        { id: 'dt04', name: 'Сварочный инвертор Ресанта САИ-220', serial: 'RS-220', category: 'Сварка', locationId: '', status: 'repair', holder: '', dueCheck: '', note: '', history: [{ at: now, text: 'В ремонте', by: 'Демо' }] },
        { id: 'dt05', name: 'Отбойный молоток Makita HM1812', serial: 'HM-1812', category: 'Электроинструмент', locationId: o1id, status: 'issued', holder: 'Дмитрий Орлов', dueCheck: '2027-03-15', note: '', history: [{ at: now, text: 'Выдан на объект «' + o1name + '» · Дмитрий Орлов', by: 'Демо' }] },
        { id: 'dt06', name: 'Углошлифовальная машина Bosch GWS 22-230', serial: 'GWS-230', category: 'Электроинструмент', locationId: o3id, status: 'issued', holder: 'Николай Жук', dueCheck: '2027-05-10', note: '', history: [{ at: now, text: 'Выдан на объект «' + o3name + '» · Николай Жук', by: 'Демо' }] },
        { id: 'dt07', name: 'Лобзик Makita 4350FCT', serial: 'MK-4350', category: 'Электроинструмент', locationId: '', status: 'stock', holder: '', dueCheck: '2027-07-01', note: '', history: [{ at: now, text: 'В наличии на складе', by: 'Демо' }] },
        { id: 'dt08', name: 'Пылесос строительный Karcher WD 6', serial: 'WD6-8842', category: 'Машины и оборудование', locationId: o2id, status: 'issued', holder: 'Роман Ковалёв', dueCheck: '2026-11-15', note: '', history: [{ at: now, text: 'Выдан на объект «' + o2name + '» · Роман Ковалёв', by: 'Демо' }] },
        { id: 'dt09', name: 'Компрессор масляный Remeza СБ 4/Ф 500', serial: 'RM-500', category: 'Машины и оборудование', locationId: '', status: 'stock', holder: '', dueCheck: '2027-09-01', note: '', history: [{ at: now, text: 'В наличии на складе', by: 'Демо' }] },
        { id: 'dt10', name: 'Тепловая пушка Ballu BHP-P-3', serial: 'BL-3', category: 'Машины и оборудование', locationId: o3id, status: 'issued', holder: 'Павел Сидорчук', dueCheck: '2027-02-01', note: '', history: [{ at: now, text: 'Выдана на объект «' + o3name + '» · Павел Сидорчук', by: 'Демо' }] },
        { id: 'dt11', name: 'Генератор бензиновый Huter DY6500L', serial: 'HT-6500', category: 'Машины и оборудование', locationId: o4id, status: 'issued', holder: 'Алексей Мельник', dueCheck: '2027-08-12', note: '', history: [{ at: now, text: 'Выдан на объект «' + o4name + '» · Алексей Мельник', by: 'Демо' }] },
        { id: 'dt12', name: 'Леса строительные рамные, 20 секций', serial: 'LS-20', category: 'Леса и оснастка', locationId: o1id, status: 'issued', holder: 'Сергей Ковальчук', dueCheck: '', note: '', history: [{ at: now, text: 'Переданы на объект «' + o1name + '»', by: 'Демо' }] },
        { id: 'dt13', name: 'Стремянка алюминиевая 3×9', serial: 'ST-39', category: 'Леса и оснастка', locationId: '', status: 'stock', holder: '', dueCheck: '', note: '', history: [{ at: now, text: 'В наличии на складе', by: 'Демо' }] },
        { id: 'dt14', name: 'Нивелир оптический ADA 2S', serial: 'ADA-2S', category: 'Измерительный', locationId: o2id, status: 'issued', holder: 'Игорь Петров', dueCheck: '2027-02-20', note: '', history: [{ at: now, text: 'Выдан на объект «' + o2name + '» · Игорь Петров', by: 'Демо' }] },
        { id: 'dt15', name: 'Дальномер лазерный Bosch GLM 50-27 CG', serial: 'GLM-5027', category: 'Измерительный', locationId: o1id, status: 'issued', holder: 'Дмитрий Орлов', dueCheck: '', note: '', history: [{ at: now, text: 'Выдан на объект «' + o1name + '» · Дмитрий Орлов', by: 'Демо' }] },
        { id: 'dt16', name: 'Штроборез стеновой Makita SG1251J', serial: 'SG-1251', category: 'Электроинструмент', locationId: o3id, status: 'issued', holder: 'Николай Жук', dueCheck: '2027-05-10', note: '', history: [{ at: now, text: 'Выдан на объект «' + o3name + '» · Николай Жук', by: 'Демо' }] },
        { id: 'dt17', name: 'Пистолет для монтажной пены', serial: 'PG-01', category: 'Ручной инструмент', locationId: '', status: 'stock', holder: '', dueCheck: '', note: '', history: [{ at: now, text: 'В наличии на складе', by: 'Демо' }] },
        { id: 'dt18', name: 'Строительный фен Makita HG6531', serial: 'HG-6531', category: 'Электроинструмент', locationId: '', status: 'repair', holder: '', dueCheck: '', note: '', history: [{ at: now, text: 'В ремонте', by: 'Демо' }] },
        { id: 'dt19', name: 'Бетономешалка Kraton BM-160', serial: 'KR-160', category: 'Машины и оборудование', locationId: o5id, status: 'issued', holder: 'Виктор Савич', dueCheck: '', note: '', history: [{ at: now, text: 'Выдана на объект «' + o5name + '» · Виктор Савич', by: 'Демо' }] },
        { id: 'dt20', name: 'Виброплита Masalta MS-90', serial: 'MS-90', category: 'Машины и оборудование', locationId: '', status: 'stock', holder: '', dueCheck: '2027-07-15', note: '', history: [{ at: now, text: 'В наличии на складе', by: 'Демо' }] }
      ],
      stock: {
        items: [
          { id: 'ds01', name: 'Кабель ВВГнг 3×2,5', unit: 'м', qty: 850, price: 2.85 },
          { id: 'ds02', name: 'Щиты распределительные', unit: 'шт', qty: 6, price: 4200 },
          { id: 'ds03', name: 'Автоматы и УЗО', unit: 'компл', qty: 4, price: 30800 },
          { id: 'ds04', name: 'Грунтовка глубокого проникновения', unit: 'л', qty: 60, price: 8.5 },
          { id: 'ds05', name: 'Гипсокартон 12,5 мм', unit: 'лист', qty: 120, price: 350 },
          { id: 'ds06', name: 'Профиль для ГКЛ ПС 50×50', unit: 'шт', qty: 180, price: 120 },
          { id: 'ds07', name: 'Саморезы по металлу 3,5×35', unit: 'уп', qty: 35, price: 9.5 },
          { id: 'ds08', name: 'Пена монтажная профессиональная', unit: 'бал', qty: 24, price: 18.5 },
          { id: 'ds09', name: 'Шпаклёвка готовая', unit: 'меш', qty: 40, price: 420 }
        ],
        movements: [
          { id: 'dsm01', at: ago(2), type: 'in', itemId: 'ds01', itemName: 'Кабель ВВГнг 3×2,5', qty: 1000, unit: 'м', amount: 2850, objectName: '', objectId: '', by: 'Демо' },
          { id: 'dsm02', at: ago(1), type: 'writeoff', itemId: 'ds01', itemName: 'Кабель ВВГнг 3×2,5', qty: 150, unit: 'м', amount: 427.5, objectName: o1name, objectId: o1id, by: 'Демо' },
          { id: 'dsm03', at: ago(1), type: 'in', itemId: 'ds02', itemName: 'Щиты распределительные', qty: 6, unit: 'шт', amount: 25200, objectName: '', objectId: '', by: 'Демо' }
        ]
      },
      tasks: [
        { id: 'dk01', title: 'Проверить щитовую на 3 этаже', objectId: o1id, assignee: 'Сергей Ковальчук', due: '', status: 'doing', note: 'Демо-задача' },
        { id: 'dk02', title: 'Заказать воздуховоды', objectId: o2id, assignee: 'Игорь Петров', due: '', status: 'new', note: '' },
        { id: 'dk03', title: 'Закупить гипсокартон и профиль', objectId: o3id, assignee: 'Николай Жук', due: day(2), status: 'doing', note: '' },
        { id: 'dk04', title: 'Согласовать прокладку СКС с заказчиком', objectId: o4id, assignee: 'Алексей Мельник', due: day(1), status: 'new', note: '' },
        { id: 'dk05', title: 'Подготовить исполнительную схему отопления', objectId: o5id, assignee: 'Виктор Савич', due: day(5), status: 'new', note: '' },
        { id: 'dk06', title: 'Проверить крепление лесов', objectId: o1id, assignee: 'Дмитрий Орлов', due: '', status: 'done', note: 'Проверено, замечаний нет' }
      ],
      brigades: [
        { id: 'db01', name: 'Бригада №1 «Электромонтаж»', leader: 'Сергей Ковальчук', headcount: 4, objectId: o1id },
        { id: 'db02', name: 'Бригада №2 «Вентиляция»', leader: 'Игорь Петров', headcount: 3, objectId: o2id },
        { id: 'db03', name: 'Бригада №3 «Отделка»', leader: 'Николай Жук', headcount: 3, objectId: o3id },
        { id: 'db04', name: 'Бригада №4 «Слаботочка»', leader: 'Алексей Мельник', headcount: 2, objectId: o4id },
        { id: 'db05', name: 'Бригада №5 «Отопление»', leader: 'Виктор Савич', headcount: 3, objectId: o5id }
      ],
      workers: [
        { id: 'dw01', name: 'Сергей Ковальчук', role: 'Электромонтажник', phone: '+375 (29) 000-00-01', brigadeId: 'db01', qualification: '5 разряд' },
        { id: 'dw02', name: 'Дмитрий Орлов', role: 'Электромонтажник', phone: '+375 (29) 000-00-02', brigadeId: 'db01', qualification: '4 разряд' },
        { id: 'dw03', name: 'Юрий Лебедев', role: 'Электромонтажник', phone: '+375 (29) 000-00-03', brigadeId: 'db01', qualification: '3 разряд' },
        { id: 'dw04', name: 'Антон Борисов', role: 'Помощник электромонтажника', phone: '+375 (29) 000-00-04', brigadeId: 'db01', qualification: '2 разряд' },
        { id: 'dw05', name: 'Игорь Петров', role: 'Монтажник вентиляции', phone: '+375 (29) 000-00-05', brigadeId: 'db02', qualification: '5 разряд' },
        { id: 'dw06', name: 'Роман Ковалёв', role: 'Монтажник вентиляции', phone: '+375 (29) 000-00-06', brigadeId: 'db02', qualification: '4 разряд' },
        { id: 'dw07', name: 'Станислав Гончар', role: 'Сварщик-монтажник', phone: '+375 (29) 000-00-07', brigadeId: 'db02', qualification: '4 разряд, допуск на высоту' },
        { id: 'dw08', name: 'Николай Жук', role: 'Отделочник', phone: '+375 (29) 000-00-08', brigadeId: 'db03', qualification: '5 разряд' },
        { id: 'dw09', name: 'Павел Сидорчук', role: 'Отделочник', phone: '+375 (29) 000-00-09', brigadeId: 'db03', qualification: '4 разряд' },
        { id: 'dw10', name: 'Елена Коваль', role: 'Плиточник', phone: '+375 (29) 000-00-10', brigadeId: 'db03', qualification: '4 разряд' },
        { id: 'dw11', name: 'Алексей Мельник', role: 'Монтажник слаботочных систем', phone: '+375 (29) 000-00-11', brigadeId: 'db04', qualification: '5 разряд' },
        { id: 'dw12', name: 'Артём Рудь', role: 'Монтажник СКС', phone: '+375 (29) 000-00-12', brigadeId: 'db04', qualification: '3 разряд' },
        { id: 'dw13', name: 'Виктор Савич', role: 'Инженер-теплотехник', phone: '+375 (29) 000-00-13', brigadeId: 'db05', qualification: '5 разряд' },
        { id: 'dw14', name: 'Олег Литвин', role: 'Монтажник отопления', phone: '+375 (29) 000-00-14', brigadeId: 'db05', qualification: '4 разряд' },
        { id: 'dw15', name: 'Максим Ермак', role: 'Сварщик', phone: '+375 (29) 000-00-15', brigadeId: 'db05', qualification: '4 разряд' }
      ],
      docs: [
        { id: 'dd01', title: 'Инструкция по охране труда на объекте', tag: 'Охрана труда', body: 'Перед началом работ проверьте инструмент и СИЗ. Работы на высоте — только со страховкой.', at: now, acks: [] },
        { id: 'dd02', title: 'Регламент приёмки скрытых работ', tag: 'Регламент', body: 'Фотофиксация до закрытия конструкций, подпись прораба и заказчика. Замечания — в чат объекта.', at: now, acks: [] }
      ],
      cashEntries: [
        { id: 'dc01', type: 'in', category: 'Оплата заказчика', amount: 135000, date: ago(20).slice(0, 10), supplier: '', objectId: o1id, note: 'Аванс по договору' },
        { id: 'dc02', type: 'out', category: 'Материалы', amount: 86000, date: ago(10).slice(0, 10), supplier: 'ЭлектроСнаб', objectId: o1id, note: 'Закупка материалов' },
        { id: 'dc03', type: 'in', category: 'Оплата заказчика', amount: 60000, date: ago(14).slice(0, 10), supplier: '', objectId: o3id, note: 'Аванс по коттеджу' },
        { id: 'dc04', type: 'out', category: 'Материалы', amount: 54000, date: ago(7).slice(0, 10), supplier: 'СтройБаза', objectId: o3id, note: 'Гипсокартон и профиль' }
      ],
      shifts: [], advances: [],
      prices: [
        { id: 'dp01', date: ago(12).slice(0, 10), name: 'Кабель ВВГнг 3×2,5', unit: 'м', price: 2.85, supplier: 'ЭлектроСнаб', note: 'Демо-цена' },
        { id: 'dp02', date: ago(8).slice(0, 10), name: 'Щит распределительный', unit: 'шт', price: 4200, supplier: 'ЭлектроСнаб', note: '' }
      ],
      templates: [{ id: 'dtpl01', name: 'Электрика квартиры (демо)', builtin: true, contract: 0, stages: [{ name: 'Демонтаж и разметка' }, { name: 'Черновая электрика' }, { name: 'Чистовая и приёмка' }], materials: [{ name: 'Кабель ВВГнг 3×2,5', unit: 'м', qty: 300, price: 2.85 }], labor: [{ name: 'Бригада электриков', amount: 30000 }], tasks: [{ title: 'Проверить щитовую' }] }],
      invites: [], apiKeys: []
    };
    demoStoreSave(); return demoStore;
  }
  function demoCashData() {
    var entries = (demoStore.cashEntries || []).slice().sort(function (a, b2) { return String(b2.date || '').localeCompare(String(a.date || '')); });
    var income = entries.filter(function (e) { return e.type === 'in'; }).reduce(function (s, e) { return s + n(e.amount); }, 0);
    var expense = entries.filter(function (e) { return e.type !== 'in'; }).reduce(function (s, e) { return s + n(e.amount); }, 0);
    return { entries: entries, income: income, expense: expense, balance: income - expense };
  }
  function demoApi(method, url, body) {
    demoStoreInit();
    var m = String(method || 'GET').toUpperCase(), path = String(url || '').split('?')[0], b = body || {};
    if (m === 'GET') {
      if (path === '/api/state') return { user: me, company: company, objects: data.objects, plan: null, notifUnread: 0, clientAcceptance: false, members: [], clientNotifications: [], weekly: null, paymentNotice: null, onboarding: onboarding || null };
      if (path === '/api/tools') return { tools: demoStore.tools };
      if (path === '/api/stock') return { items: demoStore.stock.items, movements: demoStore.stock.movements };
      if (path === '/api/tasks') return { tasks: demoStore.tasks };
      if (path === '/api/staff') return { brigades: demoStore.brigades, workers: demoStore.workers };
      if (path === '/api/docs') return { docs: demoStore.docs };
      if (path === '/api/cash') return demoCashData();
      if (path === '/api/payroll') return { shifts: demoStore.shifts, advances: demoStore.advances, workers: demoStore.workers.map(function (w) { return { name: w.name }; }) };
      if (path === '/api/prices') return { prices: demoStore.prices };
      if (path === '/api/notifications') return { reminders: getReminders().map(function (r) { return (r.title ? r.title + ': ' : '') + (r.text || ''); }), events: [] };
      if (path === '/api/templates') return { templates: demoStore.templates };
      if (path === '/api/team') return { users: [{ id: 'demo', name: 'Демо Владелец', firstName: 'Демо', lastName: 'Владелец', position: 'Директор', phone: '', role: 'owner' }], invites: demoStore.invites };
      if (path === '/api/plan') return { current: { code: 'network', name: 'Сеть — демо', used: data.objects.length, limit: 100000, usersUsed: 1, users: 100000, until: '', expired: false, expiredPlan: '', daysLeft: null, refCode: 'DEMO', discountPct: 0 }, plans: [{ code: 'free', name: 'Бесплатный', limit: 1, users: 1, priceM: 0, priceY: 0, modules: ['core'] }, { code: 'brigade', name: 'Бригада', limit: 5, users: 10, priceM: 39, priceY: 31.2, perUser: true, modules: ['core', 'team', 'tasks', 'docs'] }, { code: 'company', name: 'Компания', limit: 15, users: 25, priceM: 690, priceY: 552, modules: ['core', 'team', 'tasks', 'docs', 'stock', 'tools'] }, { code: 'network', name: 'Сеть', limit: 100000, users: 100000, priceM: 1290, priceY: 1032, modules: ['core', 'team', 'tasks', 'docs', 'stock', 'tools', 'api'] }] };
      if (path === '/api/invoices') return { invoices: [] };
      if (path === '/api/apikeys') return { keys: demoStore.apiKeys };
      if (path === '/api/audit') return { entries: [] };
      if (path === '/api/trash') return { items: [] };
      if (path === '/api/export') return { exportedAt: new Date().toISOString(), objects: data.objects };
      return {};
    }
    if (m === 'POST') {
      if (path === '/api/brigades') {
        var dbName = String(b.name || '').trim(); if (!dbName) throw new Error('Укажите название бригады');
        var dbr = { id: uid(), name: dbName, leader: String(b.leader || '').trim(), headcount: Math.max(0, Math.min(999, Number(b.headcount) || 0)), objectId: String(b.objectId || ''), note: String(b.note || '').slice(0, 300), createdAt: new Date().toISOString() };
        demoStore.brigades.push(dbr); demoStoreSave(); return { brigade: dbr };
      }
      var dbhc = /^\/api\/brigades\/([^/]+)\/headcount$/.exec(path);
      if (dbhc) {
        var dbr2 = demoStore.brigades.filter(function (x) { return x.id === dbhc[1]; })[0]; if (!dbr2) throw new Error('Бригада не найдена');
        dbr2.headcount = Math.max(0, Math.min(999, Number(b.headcount) || 0)); demoStoreSave(); return { brigade: dbr2 };
      }
      if (path === '/api/workers') {
        var dwName = String(b.name || '').trim(); if (!dwName) throw new Error('Укажите имя работника');
        var dw = { id: uid(), name: dwName, role: String(b.role || '').trim(), phone: String(b.phone || '').trim(), brigadeId: String(b.brigadeId || ''), qualification: String(b.qualification || '').slice(0, 300), active: true, createdAt: new Date().toISOString() };
        demoStore.workers.push(dw); demoStoreSave(); return { worker: dw };
      }
      if (path === '/api/tools') {
        if (!String(b.name || '').trim()) throw new Error('Укажите название инструмента');
        var nt = { id: uid(), name: String(b.name).trim(), serial: String(b.serial || '').trim(), category: String(b.category || '').trim(), locationId: String(b.locationId || ''), status: 'stock', holder: '', dueCheck: String(b.dueCheck || ''), note: String(b.note || ''), createdByName: me.name, createdByPosition: me.position || '', history: [{ at: new Date().toISOString(), text: 'Добавлен на учёт', by: me.name, byPosition: me.position || '' }] };
        demoStore.tools.push(nt); demoStoreSave(); return { tool: nt };
      }
      var tm = /^\/api\/tools\/([^/]+)\/action$/.exec(path);
      if (tm) {
        var tool = demoStore.tools.filter(function (x) { return x.id === tm[1]; })[0]; if (!tool) throw new Error('Инструмент не найден');
        var act = String(b.action || ''), msg = '';
        if (act === 'issue') { var target = data.objects.filter(function (o) { return o.id === String(b.objectId || b.locationId || ''); })[0]; if (!target) throw new Error('Укажите объект, на который выдан инструмент'); tool.status = 'issued'; tool.holder = String(b.holder || '').trim(); tool.locationId = target.id; msg = 'Выдан на объект «' + target.name + '»' + (tool.holder ? ' · ' + tool.holder : ''); }
        else if (act === 'return') { tool.status = 'stock'; tool.holder = ''; tool.locationId = ''; msg = 'Возвращён на склад'; }
        else if (act === 'repair') { tool.status = 'repair'; tool.holder = ''; tool.locationId = ''; msg = 'Отправлен в ремонт'; }
        else if (act === 'writeoff') { tool.status = 'written'; tool.holder = ''; tool.locationId = ''; msg = 'Списан'; }
        else if (act === 'restore') { tool.status = 'stock'; tool.holder = ''; tool.locationId = ''; msg = 'Возвращён в работу'; }
        else throw new Error('Неизвестное действие');
        tool.history = tool.history || []; tool.history.push({ at: new Date().toISOString(), text: msg, by: me.name }); demoStoreSave(); return { tool: tool };
      }
      if (path === '/api/tasks') { var task = { id: uid(), title: String(b.title || '').trim(), objectId: String(b.objectId || ''), assignee: String(b.assignee || ''), due: String(b.due || ''), status: 'new', note: '', createdAt: new Date().toISOString(), createdBy: me.name, createdByPosition: me.position || '' }; if (!task.title) throw new Error('Укажите задачу'); demoStore.tasks.push(task); demoStoreSave(); return { task: task }; }
      var tsm = /^\/api\/tasks\/([^/]+)\/status$/.exec(path);
      if (tsm) { var et = demoStore.tasks.filter(function (x) { return x.id === tsm[1]; })[0]; if (et) { et.status = String(b.status || 'new'); demoStoreSave(); return { task: et }; } return { ok: true }; }
      if (path === '/api/stock/in') {
        var qty = n(b.qty), price = n(b.price), unit = String(b.unit || 'шт'), iname = String(b.name || '').trim(); if (!iname || qty <= 0) throw new Error('Укажите материал и количество');
        var item = demoStore.stock.items.filter(function (x) { return String(x.name).toLowerCase() === iname.toLowerCase(); })[0];
        if (item) { item.qty = n(item.qty) + qty; if (price) item.price = price; item.unit = unit; }
        else { item = { id: uid(), name: iname, unit: unit, qty: qty, price: price }; demoStore.stock.items.push(item); }
        demoStore.stock.movements.unshift({ id: uid(), at: new Date().toISOString(), type: 'in', itemId: item.id, itemName: item.name, qty: qty, unit: unit, amount: qty * item.price, objectName: '', objectId: '', by: me.name });
        demoStoreSave(); return { item: item };
      }
      if (path === '/api/stock/writeoff') {
        var si = demoStore.stock.items.filter(function (x) { return x.id === String(b.itemId || ''); })[0]; var so = data.objects.filter(function (o) { return o.id === String(b.objectId || ''); })[0]; var sq = n(b.qty);
        if (!si || sq <= 0) throw new Error('Выберите материал и количество'); if (!so) throw new Error('Выберите объект'); if (sq > n(si.qty)) throw new Error('На складе недостаточно материала');
        si.qty = n(si.qty) - sq; demoStore.stock.movements.unshift({ id: uid(), at: new Date().toISOString(), type: 'writeoff', itemId: si.id, itemName: si.name, qty: sq, unit: si.unit || '', amount: sq * n(si.price), objectName: so.name, objectId: so.id, by: me.name });
        so.materials = so.materials || []; so.materials.push({ id: uid(), name: si.name, qty: sq, price: n(si.price), stageId: '' }); try { localStorage.setItem(KEY, JSON.stringify(data)); } catch (e) {} demoStoreSave(); return { item: si, object: so };
      }
      if (path === '/api/stock/defect') {
        var df = demoStore.stock.items.filter(function (x) { return x.id === String(b.itemId || ''); })[0]; var dq = n(b.qty); if (!df || dq <= 0) throw new Error('Укажите количество'); if (dq > n(df.qty)) throw new Error('На складе недостаточно материала');
        df.qty = n(df.qty) - dq; demoStore.stock.movements.unshift({ id: uid(), at: new Date().toISOString(), type: 'defect', itemId: df.id, itemName: df.name, qty: dq, unit: df.unit || '', amount: dq * n(df.price), objectName: '', objectId: '', by: me.name }); demoStoreSave(); return { item: df };
      }
      if (path === '/api/docs') { var doc = { id: uid(), title: String(b.title || '').trim(), tag: String(b.tag || 'Прочее'), body: String(b.body || ''), at: new Date().toISOString(), acks: [] }; if (!doc.title) throw new Error('Укажите название'); demoStore.docs.push(doc); demoStoreSave(); return { doc: doc }; }
      var dack = /^\/api\/docs\/([^/]+)\/ack$/.exec(path);
      if (dack) { var dd = demoStore.docs.filter(function (x) { return x.id === dack[1]; })[0]; if (dd) { dd.acks = dd.acks || []; if (!dd.acks.some(function (a) { return a.userId === me.id; })) dd.acks.push({ userId: me.id, at: new Date().toISOString() }); demoStoreSave(); } return { ok: true }; }
      if (path === '/api/cash') { var ce = { id: uid(), type: String(b.type || 'out'), category: String(b.category || '').trim(), amount: n(b.amount), date: String(b.date || new Date().toISOString().slice(0, 10)), supplier: String(b.supplier || ''), objectId: String(b.objectId || ''), note: String(b.note || ''), by: me.name, byPosition: me.position || '' }; if (!ce.category || ce.amount <= 0) throw new Error('Укажите статью и сумму'); demoStore.cashEntries.push(ce); demoStoreSave(); return { entry: ce }; }
      if (path === '/api/payroll/shifts') { var sh = { id: uid(), date: String(b.date || ''), workerName: String(b.workerName || ''), kind: String(b.kind || 'hour'), hours: n(b.hours), rate: n(b.rate), amount: n(b.amount) || n(b.hours) * n(b.rate), note: String(b.note || ''), by: me.name, byPosition: me.position || '' }; demoStore.shifts.push(sh); demoStoreSave(); return { shift: sh }; }
      if (path === '/api/payroll/advances') { var ad = { id: uid(), date: String(b.date || ''), workerName: String(b.workerName || ''), amount: n(b.amount), note: String(b.note || ''), by: me.name, byPosition: me.position || '' }; demoStore.advances.push(ad); demoStoreSave(); return { advance: ad }; }
      if (path === '/api/prices') { var pr = { id: uid(), date: String(b.date || ''), name: String(b.name || ''), unit: String(b.unit || 'шт'), price: n(b.price), supplier: String(b.supplier || ''), note: String(b.note || ''), by: me.name, byPosition: me.position || '' }; demoStore.prices.push(pr); demoStoreSave(); return { price: pr }; }
      if (path === '/api/apikeys') { var ak = { id: uid(), name: String(b.name || ''), key: 'imp_demo_' + uid(), createdAt: new Date().toISOString(), lastUsed: null }; demoStore.apiKeys.push(ak); demoStoreSave(); return { key: ak }; }
      if (path === '/api/templates/use') { var tt = demoStore.templates.filter(function (x) { return x.id === b.templateId; })[0]; if (!tt) throw new Error('Шаблон не найден'); var no = { id: uid(), name: String(b.name || tt.name), client: String(b.client || ''), contract: n(b.contract), status: 'work', created: new Date().toLocaleDateString('ru-RU'), materials: (tt.materials || []).map(function (m) { return { id: uid(), name: m.name, qty: n(m.qty), price: n(m.price), stageId: '' }; }), labor: (tt.labor || []).map(function (l) { return { id: uid(), name: l.name, amount: n(l.amount), stageId: '' }; }), payments: [], photos: [], stages: (tt.stages || []).map(function (s) { return { id: uid(), name: s.name, status: 'todo', budget: 0 }; }) }; data.objects.unshift(no); var tc = (tt.tasks || []).length; (tt.tasks || []).forEach(function (x) { demoStore.tasks.push({ id: uid(), title: x.title || 'Задача из шаблона', objectId: no.id, assignee: '', due: '', status: 'new', note: '' }); }); try { localStorage.setItem(KEY, JSON.stringify(data)); } catch (e) {} demoStoreSave(); return { object: no, tasksCreated: tc }; }
      if (path === '/api/templates') { var ntpl = { id: uid(), name: String(b.name || 'Шаблон'), contract: n(b.contract), stages: b.stages || [], materials: b.materials || [], labor: b.labor || [], tasks: b.tasks || [] }; demoStore.templates.push(ntpl); demoStoreSave(); return { template: ntpl }; }
      if (path === '/api/invites') { var code = 'DEMO' + String(Math.floor(Math.random() * 9000) + 1000); demoStore.invites.push({ code: code, role: String(b.role || 'foreman') }); demoStoreSave(); return { invite: { code: code } }; }
      if (path === '/api/notifications/read') return { ok: true };
      return { ok: true };
    }
    if (m === 'PUT') {
      var wm = /^\/api\/workers\/([^/]+)$/.exec(path);
      if (wm) {
        var dw2 = demoStore.workers.filter(function (x) { return x.id === wm[1]; })[0]; if (!dw2) throw new Error('Сотрудник не найден');
        if (b.name !== undefined) dw2.name = String(b.name || '').trim() || dw2.name;
        if (b.role !== undefined) dw2.role = String(b.role || '').trim();
        if (b.phone !== undefined) dw2.phone = String(b.phone || '').trim();
        if (b.qualification !== undefined) dw2.qualification = String(b.qualification || '').slice(0, 300);
        if (b.brigadeId !== undefined) {
          var dbid = String(b.brigadeId || '');
          if (dbid && !demoStore.brigades.some(function (x) { return x.id === dbid; })) throw new Error('Бригада не найдена');
          dw2.brigadeId = dbid;
        }
        demoStoreSave(); return { worker: dw2 };
      }
      return { ok: true };
    }
    if (m === 'DELETE') {
      var elim = function (arr, id) { return arr.filter(function (x) { return x.id !== id; }); };
      var dbd = /^\/api\/brigades\/([^/]+)$/.exec(path);
      if (dbd) { demoStore.brigades = elim(demoStore.brigades, dbd[1]); demoStore.workers.forEach(function (w) { if (w.brigadeId === dbd[1]) w.brigadeId = ''; }); demoStoreSave(); return { ok: true }; }
      var dwd = /^\/api\/workers\/([^/]+)$/.exec(path);
      if (dwd) { demoStore.workers = elim(demoStore.workers, dwd[1]); demoStoreSave(); return { ok: true }; }
      var dm; if ((dm = /^\/api\/tools\/([^/]+)$/.exec(path))) { demoStore.tools = elim(demoStore.tools, dm[1]); demoStoreSave(); return { ok: true }; }
      if ((dm = /^\/api\/docs\/([^/]+)$/.exec(path))) { demoStore.docs = elim(demoStore.docs, dm[1]); demoStoreSave(); return { ok: true }; }
      if ((dm = /^\/api\/cash\/([^/]+)$/.exec(path))) { demoStore.cashEntries = elim(demoStore.cashEntries, dm[1]); demoStoreSave(); return { ok: true }; }
      if ((dm = /^\/api\/payroll\/shifts\/([^/]+)$/.exec(path))) { demoStore.shifts = elim(demoStore.shifts, dm[1]); demoStoreSave(); return { ok: true }; }
      if ((dm = /^\/api\/payroll\/advances\/([^/]+)$/.exec(path))) { demoStore.advances = elim(demoStore.advances, dm[1]); demoStoreSave(); return { ok: true }; }
      if ((dm = /^\/api\/prices\/([^/]+)$/.exec(path))) { demoStore.prices = elim(demoStore.prices, dm[1]); demoStoreSave(); return { ok: true }; }
      if ((dm = /^\/api\/apikeys\/([^/]+)$/.exec(path))) { demoStore.apiKeys = elim(demoStore.apiKeys, dm[1]); demoStoreSave(); return { ok: true }; }
      if ((dm = /^\/api\/templates\/([^/]+)$/.exec(path))) { demoStore.templates = elim(demoStore.templates, dm[1]); demoStoreSave(); return { ok: true }; }
      if ((dm = /^\/api\/tasks\/([^/]+)$/.exec(path))) { demoStore.tasks = elim(demoStore.tasks, dm[1]); demoStoreSave(); return { ok: true }; }
      if ((dm = /^\/api\/invites\/([^/]+)$/.exec(path))) { demoStore.invites = demoStore.invites.filter(function (x) { return x.code !== dm[1]; }); demoStoreSave(); return { ok: true }; }
      return { ok: true };
    }
    return { ok: true };
  }
  function stagesDone(o) { return (o.stages || []).filter(function (s) { return s.status === 'done'; }).length; }
  function today0() { var d = new Date(); d.setHours(0, 0, 0, 0); return d; }
  function fmtDate(iso) { try { return new Date(String(iso).length <= 10 ? iso + 'T00:00:00' : iso).toLocaleDateString('ru-RU'); } catch (e) { return iso || ''; } }
  function getReminders() {
    var out = [], today = today0();
    data.objects.forEach(function (o) {
      var t = totals(o);
      if (t.margin < 0) out.push({ id: o.id, rank: 0, title: o.name, text: 'Объект в минусе: ' + money(t.margin), sub: 'Смета ' + money(o.contract) + ' · затраты ' + money(t.cost) });
      if (t.debt > 0) {
        if (o.payDue) {
          var pd = new Date(o.payDue + 'T00:00:00');
          if (pd < today) out.push({ id: o.id, rank: 0, title: o.name, text: 'Заказчик должен ' + money(t.debt) + ' — срок оплаты прошёл', sub: 'Срок был ' + fmtDate(o.payDue) + ' · просрочено на ' + Math.round((today - pd) / 864e5) + ' дн.' });
          else out.push({ id: o.id, rank: 3, title: o.name, text: 'Заказчик должен ' + money(t.debt), sub: 'Срок оплаты — ' + fmtDate(o.payDue) });
        } else {
          out.push({ id: o.id, rank: 2, title: o.name, text: 'Заказчик должен ' + money(t.debt), sub: 'Срок оплаты не указан — укажите в «Изменить»' });
        }
      }
      (o.stages || []).forEach(function (s) {
        if (s.due && s.status !== 'done') {
          var sd = new Date(s.due + 'T00:00:00');
          if (sd < today) out.push({ id: o.id, rank: 0, title: o.name, text: 'Этап «' + s.name + '» просрочен', sub: 'Срок был ' + fmtDate(s.due) });
          else if ((sd - today) / 864e5 <= 3) out.push({ id: o.id, rank: 1, title: o.name, text: 'Скоро срок этапа «' + s.name + '»', sub: 'Осталось ' + Math.max(0, Math.round((sd - today) / 864e5)) + ' дн. · до ' + fmtDate(s.due) });
        }
      });
    });
    out.sort(function (a, b) { return a.rank - b.rank; });
    return out;
  }

  function obj(id) { for (var i = 0; i < data.objects.length; i++) if (data.objects[i].id === id) return data.objects[i]; return null; }

  function totals(o) {
    var mat = (o.materials || []).reduce(function (s, m) { return s + n(m.qty) * n(m.price); }, 0);
    var lab = (o.labor || []).reduce(function (s, l) { return s + n(l.amount); }, 0);
    var cost = mat + lab, contract = n(o.contract), margin = contract - cost;
    var paid = (o.payments || []).reduce(function (s, x) { return s + n(x.amount); }, 0);
    return { mat: mat, lab: lab, cost: cost, margin: margin, pct: contract ? margin / contract * 100 : 0, paid: paid, debt: contract - paid };
  }

  function toast(msg) {
    var t = $('#toast');
    if (!t) { t = document.createElement('div'); t.id = 'toast'; t.className = 'toast'; document.body.appendChild(t); }
    t.textContent = msg; t.classList.add('show');
    clearTimeout(t._tm); t._tm = setTimeout(function () { t.classList.remove('show'); }, 2400);
  }

  /* ---------------- header / chrome ---------------- */
  function goHome() {
    closeDrawer();
    if (mode === 'server' && !me) { window.scrollTo(0, 0); return; }
    listFilter = { q: '', status: 'all', debt: 'all', margin: 'all', branch: 'all', period: 'all' };
    state = { view: 'list', id: null, tab: 'overview' };
    render();
    trackEvent('home_click', { mode: mode });
  }
  function initChrome() {
    if (chromeReady) { syncHeader(); return; }
    chromeReady = true;
    var sl = $('#siteLink'); if (sl) sl.setAttribute('href', SITE_URL);
    var slf = $('#siteLinkFoot'); if (slf) slf.setAttribute('href', SITE_URL);
    var bh = $('#brandHome'); if (bh) bh.addEventListener('click', goHome);
    var fh = $('#footHome'); if (fh) fh.addEventListener('click', function (e) { e.preventDefault(); goHome(); });
    var sel = $('#cur'); if (sel) { sel.value = CUR; sel.addEventListener('change', function () { CUR = sel.value; lsSet(CURKEY, CUR); render(); }); }
    var exp = $('#exportBtn'); if (exp) exp.addEventListener('click', function () {
      trackEvent('export_backup');
      var text = JSON.stringify(data.objects, null, 2);
      var fn = 'impulse-backup-' + new Date().toISOString().slice(0, 10) + '.json';
      var nativeFS = window.Capacitor && window.Capacitor.isNativePlatform && window.Capacitor.isNativePlatform() && window.Capacitor.Plugins && window.Capacitor.Plugins.Filesystem;
      if (nativeFS) {
        nativeFS.writeFile({ path: fn, data: text, directory: 'DOCUMENTS', encoding: 'utf8' }).then(function () {
          toast('Файл сохранён: Документы/' + fn);
        }).catch(function (e2) { toast('Не удалось сохранить файл: ' + (e2 && e2.message ? e2.message : e2)); });
        return;
      }
      var blob = new Blob([text], { type: 'application/json' });
      var a = document.createElement('a'); a.href = URL.createObjectURL(blob);
      a.download = fn; a.click();
      setTimeout(function () { URL.revokeObjectURL(a.href); }, 1000); toast('Файл выгружен');
    });
    var tb = $('#teamBtn'); if (tb) tb.addEventListener('click', openTeam);
    var qab = $('#quickAddBtn'); if (qab) qab.addEventListener('click', quickActionsModal);
    var tbb = $('#topBackBtn'); if (tbb) tbb.addEventListener('click', goBackNav);
    var chipEl = $('#userChip'); if (chipEl) { chipEl.style.cursor = 'pointer'; chipEl.title = 'Профиль и пароль'; chipEl.addEventListener('click', openProfile); }
    var lb = $('#logoutBtn'); if (lb) lb.addEventListener('click', async function () {
      if (mode === 'demo') {
        mode = 'server'; me = null; company = null; data = { objects: [] }; state = { view: 'list', id: null, tab: 'money' };
        try { var du = new URL(location.href); du.searchParams.delete('demo'); history.replaceState(null, '', du.pathname + du.search + du.hash); } catch (e) {}
        renderAuth('login'); return;
      }
      try { await api('POST', '/api/logout'); } catch (e) {}
      try { localStorage.removeItem(AUTO_KEY); } catch (e) {}
      me = null; company = null; data = { objects: [] }; state = { view: 'list', id: null, tab: 'money' };
      renderAuth('login');
    });
    syncHeader();
  }
  function applyTheme(theme, persist) {
    lightTheme = theme === 'light';
    if (document.body) document.body.classList.toggle('light', lightTheme);
    var btn = $('#themeBtn');
    if (btn) {
      btn.setAttribute('aria-checked', lightTheme ? 'true' : 'false');
      btn.setAttribute('aria-label', 'Светлая тема');
      btn.title = 'Переключить тему';
      var lab = btn.querySelector('.theme-label'); if (lab) lab.textContent = 'Светлая тема';
    }
    var meta = document.querySelector('meta[name="theme-color"]'); if (meta) meta.setAttribute('content', lightTheme ? '#2c84b0' : '#06182A');
    if (persist) lsSet('impulse_theme', lightTheme ? 'light' : 'dark');
  }
  function toggleTheme() {
    applyTheme(lightTheme ? 'dark' : 'light', true);
    toast(lightTheme ? 'Светлая тема включена' : 'Тёмная тема включена');
  }
  function syncHeader() {
    var chip = $('#userChip'), tb = $('#teamBtn'), lb = $('#logoutBtn'), badge = $('#modeBadge');
    if (mode === 'server') {
      if (chip) { chip.hidden = !me; if (me) chip.textContent = me.name + ' · ' + (me.position || ROLE_LABEL[me.role] || me.role); }
      if (tb) tb.hidden = !(me && me.role === 'owner' && (hasMod('team') || (myPlan && ((myPlan.clientsUsed || 0) + (myPlan.clientsPending || 0) > 0))));
      if (lb) { lb.hidden = !me; lb.textContent = 'Выйти'; }
      if (badge) badge.textContent = me && company ? company.name : 'вход';
      var exb = $('#exportBtn'); if (exb) exb.hidden = !me || me.role === 'client';
      var curb = $('#cur'); if (curb) curb.hidden = !me || me.role === 'client';
    } else {
      if (chip) chip.hidden = true;
      if (tb) tb.hidden = true;
      if (lb) { lb.hidden = false; lb.textContent = 'Выйти из демо'; }
      if (badge) badge.textContent = 'демо';
      var curbDemo = $('#cur'); if (curbDemo) curbDemo.hidden = false;
    }
    var tbb2 = $('#topBackBtn'); if (tbb2) tbb2.hidden = !(state && state.view !== 'list' && (mode !== 'server' || !!me));
    var canMenu = mode === 'demo' || (mode === 'server' && me && me.role !== 'client');
    var menub = $('#menuBtn'); if (menub) menub.hidden = !canMenu;
    var fmb = $('#floatMenuBtn'); if (fmb) fmb.hidden = !canMenu;
    var qab = $('#quickAddBtn'); if (qab) qab.hidden = !canQuickActions();
    var thb = $('#themeBtn'); if (thb) thb.hidden = !(mode === 'demo' || (mode === 'server' && me));
    var bnav = $('#bottomNav');
    if (bnav) {
      bnav.hidden = !canMenu;
      var bTasks = $('[data-bottom-nav="tasks"]', bnav), bStock = $('[data-bottom-nav="stock"]', bnav);
      var hasTasks = mode === 'demo' || (mode === 'server' && me && me.role !== 'client' && hasMod('tasks'));
      var hasStock = mode === 'demo' || (mode === 'server' && me && me.role !== 'client' && hasMod('stock'));
      if (bTasks) bTasks.hidden = !hasTasks;
      if (bStock) bStock.hidden = !hasStock;
      $$('[data-bottom-nav]', bnav).forEach(function (b) {
        var k = b.getAttribute('data-bottom-nav');
        var on = (k === 'objects' && (state.view === 'list' || state.view === 'obj')) || (k === 'tasks' && state.view === 'tasks') || (k === 'stock' && state.view === 'stock');
        b.classList.toggle('active', on);
      });
    }
  }

  /* ---------------- аналитика событий и чек-лист демо ---------------- */
  var ANALYTICS_KEY = 'impulse_events_v1';
  function trackEvent(name, meta) {
    try {
      var list = JSON.parse(localStorage.getItem(ANALYTICS_KEY) || '[]');
      if (!Array.isArray(list)) list = [];
      list.push({ n: name, t: new Date().toISOString(), mode: mode, m: meta || null });
      if (list.length > 400) list = list.slice(list.length - 400);
      localStorage.setItem(ANALYTICS_KEY, JSON.stringify(list));
    } catch (e) {}
  }
  window.impulseEvents = function () { try { return JSON.parse(localStorage.getItem(ANALYTICS_KEY) || '[]'); } catch (e) { return []; } };
  window.impulseEventsClear = function () { try { localStorage.removeItem(ANALYTICS_KEY); } catch (e) {} };
  var DEMO_PROGRESS_KEY = 'impulse_demo_progress_v1';
  var DEMO_STEPS = [
    ['object', 'Открыть объект', 'обзор, маржа и быстрые действия'],
    ['brigade', 'Посмотреть бригаду', 'состав, должности и допуски'],
    ['photo', 'Добавить фото', 'фотоотчёт объекта пачкой'],
    ['tasks', 'Открыть задачи', 'кто отвечает и сроки'],
    ['stock', 'Заглянуть на склад', 'приход и списание на объект'],
    ['tools', 'Открыть инструменты', '20 позиций и выдача на объект']
  ];
  function demoProgress() { try { var p = JSON.parse(localStorage.getItem(DEMO_PROGRESS_KEY) || '{}'); return p && typeof p === 'object' ? p : {}; } catch (e) { return {}; } }
  function demoMarkStep(k) {
    if (mode !== 'demo') return;
    var p = demoProgress();
    if (p[k]) return;
    p[k] = new Date().toISOString();
    try { localStorage.setItem(DEMO_PROGRESS_KEY, JSON.stringify(p)); } catch (e) {}
    refreshDemoChecklist();
    trackEvent('demo_step', { step: k });
  }
  function demoChecklistBody() {
    var p = demoProgress();
    var done = DEMO_STEPS.filter(function (s) { return !!p[s[0]]; }).length;
    var allDone = done === DEMO_STEPS.length;
    var rows = DEMO_STEPS.map(function (s) {
      var on = !!p[s[0]];
      return '<button type="button" class="demo-step' + (on ? ' done' : '') + '" data-demo-step="' + s[0] + '"><span class="demo-step-ico" aria-hidden="true">' + (on ? '✓' : '') + '</span><span class="demo-step-txt"><b>' + s[1] + '</b><small>' + s[2] + '</small></span><span class="demo-step-go">' + (on ? 'Готово' : 'Открыть →') + '</span></button>';
    }).join('');
    return '<div class="demo-cl-head"><div class="demo-cl-title"><b>Первые шаги в демо</b><span>' + done + ' из ' + DEMO_STEPS.length + ' · данные можно менять</span></div>' +
      '<div class="demo-cl-progress" aria-hidden="true"><i style="width:' + Math.round(done / DEMO_STEPS.length * 100) + '%"></i></div>' +
      (allDone ? '<span class="pill green">Готово</span>' : '') + '</div>' +
      '<div class="demo-cl-steps">' + rows + '</div>' +
      (allDone ? '<div class="demo-all-done">Все шаги пройдены. Откройте «Меню → Тарифы», чтобы посмотреть тарифы, или «Выйти из демо» для экрана входа.</div>' : '');
  }
  function refreshDemoChecklist() { var box = $('#demoChecklist'); if (box) box.innerHTML = demoChecklistBody(); }
  function demoChecklistBlock() {
    if (mode !== 'demo') return '';
    return '<section class="demo-checklist" id="demoChecklist" aria-label="Первые шаги в демо">' + demoChecklistBody() + '</section>';
  }
  async function demoGo(k) {
    closeDrawer();
    var o = (data.objects || [])[0];
    if (k === 'object') { if (o) { state.view = 'obj'; state.id = o.id; state.tab = 'overview'; render(); trackEvent('demo_step_click', { step: k }); } return; }
    if (k === 'brigade') {
      if (!o) return;
      try { if (!staffData) staffData = await api('GET', '/api/staff'); } catch (e) {}
      state.view = 'obj'; state.id = o.id; state.tab = 'lab'; render();
      var bs = (staffData && staffData.brigades) || [];
      var b = bs.filter(function (x) { return x.objectId === o.id; })[0] || bs[0];
      if (b) openBrigadeCard(b.id);
      return;
    }
    if (k === 'photo') { if (!o) return; state.view = 'obj'; state.id = o.id; state.tab = 'photo'; render(); var pb = $('#photoBtn'); if (pb) { try { pb.scrollIntoView({ block: 'center' }); } catch (e) {} pb.focus(); } return; }
    if (k === 'tasks') return openTasks();
    if (k === 'stock') return openStock();
    if (k === 'tools') return openTools();
  }

  /* ---------------- auth ---------------- */
  function enterDemoMode() {
    trackEvent('demo_enter', { via: 'button' });
    mode = 'demo'; offline = false; me = null; company = null;
    try { var u = new URL(location.href); u.searchParams.delete('demo'); history.replaceState(null, '', u.pathname + u.search + u.hash); } catch (e) {}
    loadDemo(); state = { view: 'list', id: null, tab: 'money' };
    initChrome(); render();
    toast('Демо-аккаунт: 5 объектов, 20 инструментов, 5 бригад и склад уже внутри');
  }
  function renderAuth(tab) {
    syncHeader();
    document.body.classList.add("auth-mode");
    var root = $('#app');
    root.innerHTML = '<div class="auth"><div class="auth-card">' +
      '<div class="auth-logo"><img src="assets/logo-mark.svg" alt=""><span>Impulse <b>Project</b></span></div>' +
      '<h1 class="auth-title">Рабочее место</h1>' +
      '<p class="auth-sub">Общие объекты, материалы, бригада и деньги. Войдите, чтобы продолжить.</p>' +
      '<div class="auth-tabs">' +
        '<button type="button" data-auth-tab="login" class="' + (tab === 'login' ? 'active' : '') + '">Вход</button>' +
        '<button type="button" data-auth-tab="register" class="' + (tab === 'register' ? 'active' : '') + '">Регистрация</button>' +
      '</div><div id="authBody"></div>' +
      '<div class="auth-demo"><button type="button" id="demoEntryBtn" class="btn btn-full ghost-dark">Демо-аккаунт</button><div class="auth-hint">Без регистрации: 5 объектов, склад, 20 инструментов, 5 бригад и фотоотчёты уже заполнены. Данные — ваша локальная копия в браузере.</div></div></div></div>';
    $$('[data-auth-tab]').forEach(function (b) { b.addEventListener('click', function () { renderAuth(authTab = b.getAttribute('data-auth-tab')); }); });
    if (tab === 'register') authRegisterForm(); else authLoginForm();
    var demoEntry = $('#demoEntryBtn'); if (demoEntry) demoEntry.addEventListener('click', enterDemoMode);
  }
  var authTab = 'login';
  function setupPhoneInputs() {
    $$('input[name="phone"]').forEach(function (inp) {
      if (inp.disabled) return;
      if (!inp.value) inp.value = '+375 ';
      inp.addEventListener('focus', function () { if (!inp.value) inp.value = '+375 '; });
      inp.addEventListener('input', function () {
        var digits = inp.value.replace(/\D/g, '');
        if (digits.indexOf('375') === 0) digits = digits.slice(3);
        digits = digits.slice(0, 9);
        var out = '+375';
        if (digits.length >= 1) out += ' (' + digits.slice(0, 2);
        if (digits.length >= 3) out += ') ' + digits.slice(2, 5);
        if (digits.length >= 6) out += '-' + digits.slice(5, 7);
        if (digits.length >= 8) out += '-' + digits.slice(7, 9);
        inp.value = out;
      });
    });
  }

  function authLoginForm() {
    $('#authBody').innerHTML = '<form id="loginForm" class="auth-form">' +
      '<label>Телефон<input name="phone" required placeholder="+375 29 000-00-00" autocomplete="username"></label>' +
      '<label>Пароль<input name="password" type="password" required autocomplete="current-password"></label>' +
      '<label class="auth-check"><input type="checkbox" name="remember" checked> Запомнить меня — автовход</label>' +
      '<div class="auth-err" id="authErr"></div>' +
      '<button class="btn btn-cta btn-full" type="submit">Войти</button>' +
      '<div class="auth-hint">Нет аккаунта? Нажмите «Регистрация».</div>' +
      '<button type="button" class="auth-link" id="forgotBtn">Забыли пароль? Восстановить по коду</button>' +
      '<div class="auth-hint" style="margin-top:10px">Сервер: <button type="button" class="auth-link" id="apiBaseBtn" style="display:inline;padding:0">' + esc(API_BASE || location.origin) + '</button></div></form>';
    setupPhoneInputs();
    $('#forgotBtn').addEventListener('click', function () { renderRecoverForm(); });
    var ab = $('#apiBaseBtn'); if (ab) ab.addEventListener('click', function () {
      var cur = API_BASE || location.origin;
      var v = prompt('Адрес сервера Impulse (например https://app.impulseproject.by). Пусто — по умолчанию:', cur);
      if (v === null) return;
      v = v.trim().replace(/\/+$/, '');
      try { if (!v || v === location.origin) localStorage.removeItem('impulse_api_base'); else localStorage.setItem('impulse_api_base', v); } catch (e) {}
      location.reload();
    });
    $('#loginForm').addEventListener('submit', async function (e) {
      e.preventDefault(); var fd = new FormData(e.target);
      try {
        var lr = await api('POST', '/api/login', { phone: fd.get('phone'), password: fd.get('password') });
        if (lr.twofa) {
          var code2 = prompt('Двухфакторный вход. Введите код из Telegram' + (lr.demoCode ? ' (демо-код: ' + lr.demoCode + ')' : ''));
          if (!code2) return;
          lr = await api('POST', '/api/login/2fa', { phone: fd.get('phone'), code: code2 });
        }
        if (lr.token) { if (fd.get('remember')) lsSet(AUTO_KEY, lr.token); else { try { localStorage.removeItem(AUTO_KEY); } catch (err) {} } }
        await loadState(); state = { view: 'list', id: null, tab: 'overview' }; initChrome(); render(); trackEvent('login'); toast('С возвращением, ' + me.name);
      } catch (err) { $('#authErr').textContent = err.message; }
    });
  }
  function renderRecoverForm() {
    $('#authBody').innerHTML = '<form id="recoverForm" class="auth-form">' +
      '<div class="auth-hint">Введите телефон, один из кодов восстановления (их можно получить в профиле, пока помните пароль) и новый пароль.</div>' +
      '<label>Телефон<input name="phone" required placeholder="+375 29 000-00-00" autocomplete="username"></label>' +
      '<label>Код восстановления<input name="code" required placeholder="XXXX-XXXX" style="text-transform:uppercase"></label>' +
      '<label>Новый пароль<input name="newPassword" type="password" required minlength="6"></label>' +
      '<div class="auth-err" id="authErr"></div>' +
      '<button class="btn btn-full" type="submit">Сменить пароль</button>' +
      '<button type="button" class="auth-link" id="backToLogin">← Назад ко входу</button></form>';
    setupPhoneInputs();
    $('#recoverForm').addEventListener('submit', async function (e) {
      e.preventDefault();
      var fd = new FormData(e.target);
      try {
        await api('POST', '/api/recover', { phone: fd.get('phone'), code: fd.get('code'), newPassword: fd.get('newPassword') });
        toast('Пароль изменён — войдите с новым паролем');
        renderAuth('login');
      } catch (err) { $('#authErr').textContent = err.message; }
    });
    $('#backToLogin').addEventListener('click', function () { renderAuth('login'); });
  }

  function authRegisterForm() {
    $('#authBody').innerHTML = '<form id="regForm" class="auth-form">' +
      '<label>Имя<input name="firstName" required placeholder="Иван" autocomplete="given-name"></label>' +
      '<label>Фамилия<input name="lastName" required placeholder="Петров" autocomplete="family-name"></label>' +
      '<label>Должность<input name="position" required placeholder="Прораб, директор, менеджер" autocomplete="organization-title"></label>' +
      '<label>Телефон<input name="phone" required placeholder="+375 29 000-00-00" autocomplete="username"></label>' +
      '<label>Пароль<input name="password" type="password" required minlength="6" placeholder="минимум 8 символов" autocomplete="new-password"></label>' +
      '<label>Название компании<input name="company" placeholder="ООО «СтройМонтаж»"></label>' +
      '<label>Код приглашения <span class="opt">если вас пригласили</span><input name="invite" placeholder="Например, 5F3A9C" style="text-transform:uppercase"></label>' +
      '<label>Промокод / реф. код <span class="opt">если есть</span><input name="promo" placeholder="Например, IMP-A1B2" style="text-transform:uppercase"></label>' +
      '<div class="auth-hint" style="margin-top:-4px">Новая компания — оставьте поле кода пустым и укажите название. Если есть код — название компании не нужно.</div>' +
      '<div class="auth-err" id="authErr"></div>' +
      '<button class="btn btn-cta btn-full" type="submit">Создать аккаунт</button></form>';
    setupPhoneInputs();
    $('#regForm').addEventListener('submit', async function (e) {
      e.preventDefault(); var fd = new FormData(e.target);
      try {
        var rr = await api('POST', '/api/register', { firstName: fd.get('firstName'), lastName: fd.get('lastName'), position: fd.get('position'), phone: fd.get('phone'), password: fd.get('password'), company: fd.get('company'), invite: fd.get('invite'), promo: fd.get('promo') });
        if (rr.token) lsSet(AUTO_KEY, rr.token);
        await loadState(); state = { view: 'list', id: null, tab: 'overview' }; initChrome(); render(); trackEvent('register'); toast('Готово! Вы вошли как ' + me.name);
        if (me && me.role !== 'client') setTimeout(function () { startTour(false); }, 350);
      } catch (err) { $('#authErr').textContent = err.message; }
    });
  }

  /* ---------------- сохранение ---------------- */
  async function persist(o) {
    if (mode === 'demo') { o.updatedBy = me.name; o.updatedByPosition = me.position || ''; o.updatedAt = new Date().toISOString(); lsSet(KEY, JSON.stringify(data)); return; }
    if (offline) { queueOffline('PUT', '/api/objects/' + o.id, o, 'Изменения объекта'); writeOfflineCache(); return; }
    try { await api('PUT', '/api/objects/' + o.id, o); writeOfflineCache(); }
    catch (e) { if (!e.offline) throw e; offline = true; queueOffline('PUT', '/api/objects/' + o.id, o, 'Изменения объекта'); writeOfflineCache(); }
  }
  async function removeItem(kind, id) {
    var o = obj(state.id); if (!o) return;
    var map = { mat: 'materials', lab: 'labor', pay: 'payments', photo: 'photos' };
    var key = map[kind]; if (!key) return;
    if (!confirm('Удалить запись? Владелец сможет вернуть её из «Корзины».')) return;
    try {
      if (kind === 'photo' && mode === 'server') {
        await api('DELETE', '/api/objects/' + o.id + '/photos/' + id);
        o.photos = o.photos.filter(function (x) { return x.id !== id; });
      } else {
        o[key] = o[key].filter(function (x) { return x.id !== id; });
        await persist(o);
      }
      render();
    } catch (e) { toast(e.message); }
  }

  /* ---------------- views ---------------- */
  function commentHtmlText(text) {
    var out = esc(text || '');
    return out.replace(/@[\w\u0400-\u04FF-]+/g, function (m) {
      var name = m.slice(1).toLowerCase();
      var found = (members || []).some(function (u) { var n = String(u.name || '').toLowerCase(); return n === name || n.split(/\s+/)[0] === name || n.replace(/\s+/g, '') === name; });
      return found ? '<span class="mention">' + m + '</span>' : m;
    });
  }
  function commentsBlock(o) {
    var cs = o.comments || [];
    var canPost = me && me.role !== 'viewer';
    var items = cs.slice(-200).map(function (c) {
      var role = ROLE_LABEL[c.authorRole] || c.authorRole || '';
      var dt = c.at ? new Date(c.at).toLocaleString('ru-RU') : '';
      return '<div class="comment-item"><div class="comment-head"><b>' + esc(c.authorName) + '</b> <span class="muted">' + esc(role) + (c.authorPosition ? ' · ' + esc(c.authorPosition) : '') + (dt ? ' · ' + esc(dt) : '') + '</span></div><div class="comment-text">' + commentHtmlText(c.text) + '</div></div>';
    }).join('');
    var mnames = (members || []).map(function (u) { return '@' + String(u.name || '').split(' ')[0]; }).slice(0, 6).join(', ');
    var form = canPost ? '<form class="comment-form" data-comment-form="' + esc(o.id) + '"><textarea name="text" rows="2" placeholder="Сообщение… упомяните @" required></textarea><div class="comment-actions"><span class="comment-hint">Можно упомянуть: ' + esc(mnames || '@Имя') + '</span><button class="btn small" type="submit">Отправить</button></div></form>' : '<div class="auth-hint">Только просмотр.</div>';
    return '<div class="comments-box"><h2>Комментарии к объекту</h2>' + (items ? '<div class="comments-list">' + items + '</div>' : '<div class="empty">Сообщений пока нет — начните обсуждение.</div>') + form + '</div>';
  }
  function bindCommentForms() {
    $$('[data-comment-form]').forEach(function (f) {
      f.addEventListener('submit', async function (e) {
        e.preventDefault();
        var ta = f.querySelector('textarea[name="text"]'); var text = String(ta ? ta.value : '').trim(); if (!text) return;
        var oid = f.getAttribute('data-comment-form');
        try { await api('POST', '/api/objects/' + oid + '/comments', { text: text }); if (ta) ta.value = ''; await loadState(); render(); toast('Комментарий отправлен'); } catch (err) { toast(err.message); }
      });
    });
  }

  function clientView() {
    var list = data.objects || [];
    var stLabel = function (s) { return s === 'done' ? 'Сдан' : s === 'pause' ? 'Приостановлен' : 'В работе'; };
    var stCls = function (s) { return s === 'done' ? 'green' : s === 'pause' ? 'gray' : 'amber'; };
    var o = clientObjId ? list.filter(function (x) { return x.id === clientObjId; })[0] : null;
    if (o) {
      var stages = o.stages || [], done = stages.filter(function (s) { return s.status === 'done'; }).length;
      var pc = stages.length ? Math.round(done / stages.length * 100) : 0;
      var stagesHtml = stages.length ? stages.map(function (s) {
        var isDone = s.status === 'done';
        var rv = s.review || null;
        var review = '';
        if (rv) {
          if (rv.status === 'accepted') review = '<div class="client-review ok">✓ Принято вами' + (rv.at ? ' · ' + esc(new Date(rv.at).toLocaleDateString('ru-RU')) : '') + '</div>';
          else review = '<div class="client-review bad"><b>Замечание:</b> ' + esc(rv.comment || '') + (rv.at ? '<div class="muted">' + esc(new Date(rv.at).toLocaleDateString('ru-RU')) + (rv.by ? ' · ' + esc(rv.by) : '') + '</div>' : '') + (rv.photo ? '<img src="' + esc(rv.photo) + '" alt="Фото к замечанию" class="client-review-photo">' : '') + '</div>';
        }
        var actions = (isDone && clientAcceptance) ? '<div class="client-review-actions">' + ((!rv || rv.status !== 'accepted') ? '<button type="button" class="btn small" data-client-accept="' + esc(s.id) + '">Принять</button>' : '') + '<button type="button" class="btn small ghost-dark" data-client-remark="' + esc(s.id) + '">' + (rv && rv.status === 'remark' ? 'Изменить замечание' : 'Есть замечания') + '</button></div>' : '';
        return '<div style="padding:9px 0;border-bottom:1px solid var(--line)"><div style="display:flex;gap:10px;align-items:flex-start">' +
          '<span style="width:20px;height:20px;border:1px solid var(--line);border-radius:50%;display:flex;align-items:center;justify-content:center;flex:none;color:' + (isDone ? 'var(--green)' : 'var(--muted)') + '">' + (isDone ? '✓' : '') + '</span>' +
          '<div style="flex:1"><div style="font-weight:600">' + esc(s.name) + '</div>' + (s.status === 'doing' ? '<div class="muted">В работе</div>' : '') + '</div>' +
          (s.due ? '<span class="muted" style="white-space:nowrap;font-size:12px">до ' + esc(new Date(s.due + 'T00:00:00').toLocaleDateString('ru-RU')) + '</span>' : '') + '</div>' + review + actions + '</div>';
      }).join('') : '<div class="empty">Этапы ещё не добавлены.</div>';
      var photos = o.photos || [];
      var photosHtml = photos.length ? '<div class="photos">' + photos.map(function (p) {
        return '<div class="photo"><img src="' + esc(p.src) + '" alt="' + esc(p.comment || 'Фото объекта') + '" loading="lazy"><div class="cap"><b>' + esc(p.comment || 'Фото объекта') + '</b><span>' + esc(p.date || '') + '</span></div></div>';
      }).join('') + '</div>' : '<div class="empty">Фотографий пока нет.</div>';
      var notices = [];
      if (paymentNotice) notices.push(paymentNotice);
      (clientNotifs || []).forEach(function (n) { notices.push(n); });
      var noticesHtml = notices.length ? '<div class="panel" style="margin-top:14px"><h2>Уведомления</h2>' + notices.slice(0, 8).map(function (n) { return '<div class="notif-item"><b>' + esc(n.text) + '</b><div class="muted">' + esc(n.at ? new Date(n.at).toLocaleString('ru-RU') : '') + '</div></div>'; }).join('') + '</div>' : '';
      var weekly = weeklyReport || { photos: [], done: done, total: stages.length, from: '', to: '' };
      var wp = weekly.photos || [];
      var weeklyHtml = '<div class="panel" style="margin-top:14px"><h2>Фотоотчёт за неделю</h2><div class="muted">' + esc((weekly.from || '') + ' — ' + (weekly.to || '')) + ' · новых фото: ' + wp.length + ' · готово этапов: ' + (weekly.done || 0) + ' из ' + (weekly.total || stages.length) + '</div>' + (wp.length ? '<div class="photos" style="margin-top:10px">' + wp.map(function (p) { return '<div class="photo"><img src="' + esc(p.src) + '" alt="' + esc(p.comment || 'Фото объекта') + '" loading="lazy"><div class="cap"><b>' + esc(p.comment || 'Фото объекта') + '</b><span>' + esc(p.date || '') + '</span></div></div>'; }).join('') + '</div>' : '<div class="empty">За последние 7 дней новых фото нет.</div>') + '</div>';
      return '<button class="back" data-client-back>← Мои объекты</button>' +
        '<div class="page-head"><div><h1>' + esc(o.name) + '</h1><p class="sub">' + esc(o.client || '') + '</p></div><div class="head-right"><span class="pill ' + stCls(o.status) + '">' + stLabel(o.status) + '</span></div></div>' +
        '<div class="panel"><h2>Ход работ</h2>' +
        '<div style="height:10px;background:rgba(98,217,255,.12);border-radius:4px;overflow:hidden;margin:6px 0 6px"><div style="height:100%;width:' + pc + '%;background:linear-gradient(90deg,#2a97bd,var(--cyan))"></div></div>' +
        '<div class="muted">Готово ' + done + ' из ' + stages.length + ' этапов · ' + pc + '%</div>' +
        '<div style="margin-top:12px">' + stagesHtml + '</div></div>' +
        noticesHtml + weeklyHtml +
        '<div class="panel" style="margin-top:14px"><h2>Все фото</h2>' + photosHtml + '</div>' +
        '<div class="panel" style="margin-top:14px">' + commentsBlock(o) + '</div>';
    }
    if (!list.length) return '<div class="page-head"><div><h1>Мои объекты</h1></div></div><div class="panel"><div class="empty">Вам пока не назначен ни один объект. Обратитесь к подрядчику.</div></div>';
    var cards = list.map(function (o) {
      var stages = o.stages || [], done = stages.filter(function (s) { return s.status === 'done'; }).length;
      var pc = stages.length ? Math.round(done / stages.length * 100) : 0;
      return '<div class="card" data-client-open="' + esc(o.id) + '" style="cursor:pointer"><div class="card-top"><div><div class="card-title">' + esc(o.name) + '</div><div class="card-sub">' + esc(o.client || '') + '</div></div><span class="pill ' + stCls(o.status) + '">' + stLabel(o.status) + '</span></div><div class="muted" style="margin-top:10px">Этапы: ' + done + ' из ' + stages.length + ' · ' + pc + '%</div></div>';
    }).join('');
    return '<div class="page-head"><div><h1>Мои объекты</h1><p class="sub">Ход работ, фотоотчёт, комментарии и приёмка этапов.</p></div></div>' + cards;
  }

  function clientRemarkModal(stageId) {
    var o = (data.objects || []).filter(function (x) { return x.id === clientObjId; })[0];
    var st = o && (o.stages || []).filter(function (x) { return x.id === stageId; })[0];
    if (!st) return;
    var m = document.createElement('div'); m.className = 'modal';
    m.innerHTML = '<div class="sheet"><h2>Замечание по этапу</h2><p class="muted">' + esc(st.name) + '</p><form id="clientRemarkForm"><div class="field-row"><label class="lbl">Что нужно доработать</label><textarea name="comment" rows="3" required>' + esc(st.review && st.review.status === 'remark' ? st.review.comment || '' : '') + '</textarea></div><div class="field-row"><label class="lbl">Фото (необязательно)</label><input name="photo" type="file" accept="image/*" capture="environment"></div><div class="auth-err" id="clientRemarkErr"></div><div class="actions"><button class="btn ghost-dark" type="button" id="clientRemarkCancel">Отмена</button><button class="btn" type="submit">Отправить замечание</button></div></form></div>';
    document.body.appendChild(m);
    var close = function () { m.remove(); };
    m.addEventListener('click', function (e) { if (e.target === m) close(); });
    $('#clientRemarkCancel', m).addEventListener('click', close);
    $('#clientRemarkForm', m).addEventListener('submit', function (e) {
      e.preventDefault(); var fd = new FormData(e.target); var comment = String(fd.get('comment') || '').trim(); if (!comment) { $('#clientRemarkErr', m).textContent = 'Опишите замечание'; return; }
      var inp = e.target.querySelector('input[name="photo"]');
      var send = async function (photo) { try { await api('POST', '/api/client/stage-review', { stageId: stageId, action: 'remark', comment: comment, photo: photo || '' }); close(); await loadState(); render(); toast('Замечание отправлено'); } catch (err) { $('#clientRemarkErr', m).textContent = err.message; } };
      if (inp && inp.files && inp.files[0]) { if (inp.files[0].size > 12 * 1024 * 1024) { $('#clientRemarkErr', m).textContent = 'Файл слишком большой'; return; } shrink(inp.files[0], function (src) { send(src); }); } else send('');
    });
  }

  function parseAnyDate(v) {
    if (!v) return 0;
    var s = String(v);
    if (/^\d{4}-\d{2}-\d{2}/.test(s)) { var t = new Date(s.length === 10 ? s + 'T00:00:00' : s).getTime(); return isFinite(t) ? t : 0; }
    var m = /^(\d{2})\.(\d{2})\.(\d{4})$/.exec(s); if (m) return new Date(m[3] + '-' + m[2] + '-' + m[1] + 'T00:00:00').getTime();
    var tt = new Date(s).getTime(); return isFinite(tt) ? tt : 0;
  }
  function objectFilterDate(o) { return o.status === 'done' ? parseAnyDate(o.closedAt || o.payDue || o.created) : parseAnyDate(o.created); }
  function filterObjects(list) {
    var arr = (list || []).slice(), q = String(listFilter.q || '').trim().toLowerCase().replace(/ё/g, 'е');
    var now = new Date(), today = today0();
    var curStart = new Date(now.getFullYear(), now.getMonth(), 1).getTime(), nextStart = new Date(now.getFullYear(), now.getMonth() + 1, 1).getTime(), prevStart = new Date(now.getFullYear(), now.getMonth() - 1, 1).getTime();
    return arr.filter(function (o) {
      if (q) { var hay = (String(o.name || '') + ' ' + String(o.client || '') + ' ' + String(o.branch || '')).toLowerCase().replace(/ё/g, 'е'); if (hay.indexOf(q) < 0) return false; }
      if (listFilter.status !== 'all' && o.status !== listFilter.status) return false;
      var t = totals(o);
      if (listFilter.debt === 'yes' && !(t.debt > 0)) return false;
      if (listFilter.debt === 'no' && t.debt > 0) return false;
      if (listFilter.debt === 'overdue' && !(t.debt > 0 && o.payDue && new Date(o.payDue + 'T00:00:00') < today)) return false;
      if (listFilter.margin === 'loss' && !(t.margin < 0)) return false;
      if (listFilter.margin === 'low' && !(t.margin >= 0 && t.pct < 10)) return false;
      if (listFilter.margin === 'mid' && !(t.pct >= 10 && t.pct < 30)) return false;
      if (listFilter.margin === 'high' && !(t.pct >= 30)) return false;
      if (listFilter.branch !== 'all' && String(o.branch || '').trim() !== listFilter.branch) return false;
      if (listFilter.period !== 'all') { var d = objectFilterDate(o); if (listFilter.period === 'current' && !(d >= curStart && d < nextStart)) return false; if (listFilter.period === 'last_month' && !(d >= prevStart && d < curStart)) return false; }
      return true;
    });
  }
  function listFiltersHtml(allCount, shownCount) {
    var branchSet = {}; (data.objects || []).forEach(function (o) { branchSet[String(o.branch || '').trim()] = 1; });
    var opt = function (v, cur, label) { return '<option value="' + v + '"' + (cur === v ? ' selected' : '') + '>' + label + '</option>'; };
    var branchOpts = '<option value="all">Все филиалы</option>' + Object.keys(branchSet).sort().map(function (b) { return '<option value="' + esc(b) + '"' + (listFilter.branch === b ? ' selected' : '') + '>' + esc(b || 'Без филиала') + '</option>'; }).join('');
    return '<div class="list-filters"><input type="search" id="objSearch" placeholder="Поиск по названию или заказчику" value="' + esc(listFilter.q) + '" aria-label="Поиск объектов">' +
      '<select id="fltStatus" aria-label="Статус">' + opt('all', listFilter.status, 'Все статусы') + opt('work', listFilter.status, 'В работе') + opt('pause', listFilter.status, 'Пауза') + opt('done', listFilter.status, 'Сдан — архив') + '</select>' +
      '<select id="fltDebt" aria-label="Долг">' + opt('all', listFilter.debt, 'Любой долг') + opt('yes', listFilter.debt, 'Есть долг') + opt('overdue', listFilter.debt, 'Долг просрочен') + opt('no', listFilter.debt, 'Без долга') + '</select>' +
      '<select id="fltMargin" aria-label="Маржа">' + opt('all', listFilter.margin, 'Любая маржа') + opt('loss', listFilter.margin, 'Убыток (<0%)') + opt('low', listFilter.margin, '0–10%') + opt('mid', listFilter.margin, '10–30%') + opt('high', listFilter.margin, '≥30%') + '</select>' +
      '<select id="fltBranch" aria-label="Филиал">' + branchOpts + '</select>' +
      '<select id="fltPeriod" aria-label="Период">' + opt('all', listFilter.period, 'Всё время') + opt('current', listFilter.period, 'Этот месяц') + opt('last_month', listFilter.period, 'Прошлый месяц') + '</select>' +
      '<div class="filter-quick"><button type="button" class="btn small ghost-dark" data-quick-filter="archive">Архив сданных</button><button type="button" class="btn small ghost-dark" data-quick-filter="last_month">Прошлый месяц</button><button type="button" class="btn small ghost-dark" data-quick-filter="reset">Сбросить</button><span class="muted">Показано ' + shownCount + ' из ' + allCount + '</span></div></div>';
  }
  function applyQuickFilter(kind) {
    listFilter = { q: '', status: 'all', debt: 'all', margin: 'all', branch: 'all', period: 'all' };
    if (kind === 'archive') listFilter.status = 'done'; else if (kind === 'last_month') listFilter.period = 'last_month';
    state.view = 'list'; state.id = null; render();
  }
  function whatsNewSeen() { try { return localStorage.getItem('impulse_seen_version') === APP_VERSION; } catch (e) { return false; } }
  function whatsNewBanner() {
    if (whatsNewSeen()) return '';
    var u = APP_UPDATES[0];
    return '<div class="whats-new"><div class="wn-tag">Что нового · ' + esc(u.v) + '</div><div class="wn-body"><b>' + esc(u.title) + '</b><div class="muted">' + esc(u.items.slice(0, 2).join(' · ')) + '</div></div><button type="button" class="btn small ghost-dark" data-act="whats-new-open">Подробнее</button><button type="button" class="del" data-act="whats-new-dismiss" aria-label="Скрыть">×</button></div>';
  }
  function dismissWhatsNew() { try { localStorage.setItem('impulse_seen_version', APP_VERSION); } catch (e) {} render(); }
  function showWhatsNew() {
    if ($('#whatsNewModal')) return;
    var m = document.createElement('div'); m.id = 'whatsNewModal'; m.className = 'modal';
    m.innerHTML = '<div class="sheet wn-sheet"><h2>Что нового</h2><div class="wn-list">' + APP_UPDATES.map(function (u) { return '<div class="wn-entry"><div class="wn-ver">' + esc(u.v) + '</div><h2>' + esc(u.title) + '</h2><ul>' + u.items.map(function (x) { return '<li>' + esc(x) + '</li>'; }).join('') + '</ul></div>'; }).join('') + '</div><div class="actions"><button type="button" class="btn" id="wnClose">Понятно</button></div></div>';
    document.body.appendChild(m);
    var close = function () { m.remove(); };
    m.addEventListener('click', function (e) { if (e.target === m) close(); });
    $('#wnClose', m).addEventListener('click', function () { try { localStorage.setItem('impulse_seen_version', APP_VERSION); } catch (e) {} close(); render(); });
  }
  function onboardingBlock() {
    if (!isOwner()) return '';
    var hasObjects = (data.objects || []).length > 0, hasStages = (data.objects || []).some(function (o) { return (o.stages || []).length > 0; }), teamCount = (onboarding && onboarding.team) || 0;
    var steps = [{ k: 'objects', t: 'Заведите объект', done: hasObjects }, { k: 'stages', t: 'Добавьте этапы', done: hasStages }, { k: 'team', t: 'Пригласите бригаду', done: teamCount > 0 }];
    var done = steps.filter(function (s) { return s.done; }).length; if (done === 3) return '';
    return '<div class="onboarding"><div class="onb-head"><b>Быстрый старт</b><span>' + done + ' из 3</span></div><div class="card-progress"><i style="width:' + Math.round(done / 3 * 100) + '%"></i></div><div class="onb-steps">' + steps.map(function (s, i) { return '<button type="button" class="onb-step' + (s.done ? ' done' : '') + '" data-onboard-step="' + s.k + '"><span class="onb-num">' + (s.done ? '✓' : (i + 1)) + '</span><span>' + esc(s.t) + '</span></button>'; }).join('') + '</div></div>';
  }

  function listView() {
    var modBtns = '', modSmall = '';
    [['team', 'staff', 'Персонал'], ['tools', 'tools', 'Инструменты'], ['tasks', 'tasks', 'Задачи'], ['stock', 'stock', 'Склад'], ['docs', 'docs', 'База знаний'], ['api', 'api', 'API']].forEach(function (d) {
      if (!hasMod(d[0])) return;
      modBtns += '<button type="button" class="btn ghost-dark" data-act="' + d[1] + '">' + d[2] + '</button>';
      modSmall += '<button type="button" class="btn ghost-dark small" data-act="' + d[1] + '">' + d[2] + '</button>';
    });
    [['dashboard', 'Дашборд'], ['cash', 'ДДС'], ['payroll', 'Табель'], ['prices', 'Справочник']].forEach(function (d) {
      modBtns += '<button type="button" class="btn ghost-dark" data-act="' + d[0] + '">' + d[1] + '</button>';
    });
    if (isOwner()) modBtns += '<button type="button" class="btn ghost-dark" data-act="trash">Корзина</button>';
    if (me && me.role !== 'client') modBtns += '<button type="button" class="btn ghost-dark" data-act="notifications">Уведомления' + (notifUnread ? ' · ' + notifUnread : '') + '</button>';
    if (isBrigade()) {
      var cardsB = data.objects.map(function (o) {
        var st = STATUS[o.status] || STATUS.work;
        return '<div class="card" data-open="' + o.id + '"><div class="card-top"><div><div class="card-title">' + esc(o.name) + '</div>' +
          '<div class="card-sub">' + esc(o.client) + ' · с ' + esc(o.created) + '</div></div><span class="pill ' + st.cls + '">' + st.label + '</span></div>' +
          '<div class="card-row"><div class="kv"><div class="k">Фотоотчётов</div><div class="v">' + (o.photos ? o.photos.length : 0) + '</div></div></div></div>';
      }).join('');
      return '<div class="page-head"><div><h1>Объекты</h1><p class="sub">Вы вошли как бригада. Откройте объект и добавьте фото этапа.</p></div><div class="head-right">' + modSmall + '</div></div>' +
        (data.objects.length ? '<div class="cards">' + cardsB + '</div>' : '<div class="panel"><div class="empty">Пока нет объектов. Их заведёт владелец или прораб.</div></div>');
    }

    var totalContract = 0, totalMargin = 0;
    data.objects.forEach(function (o) { var t = totals(o); totalContract += n(o.contract); totalMargin += t.margin; });
    var filtered = filterObjects(data.objects);
    var cards = filtered.map(function (o) {
      var t = totals(o), st = STATUS[o.status] || STATUS.work;
      var color = t.margin >= 0 ? 'var(--green)' : 'var(--red)';
      var sd = stagesDone(o), sl = (o.stages || []).length, sp = sl ? Math.round(sd / sl * 100) : 0;
      return '<div class="card" data-open="' + o.id + '">' +
        '<div class="card-top"><div><div class="card-title">' + esc(o.name) + '</div><div class="card-sub">' + esc(o.client) + ' · с ' + esc(o.created) + '</div></div><span class="pill ' + st.cls + '">' + st.label + '</span></div>' +
        '<div class="card-row">' +
          '<div class="kv"><div class="k">Смета</div><div class="v">' + money(o.contract) + '</div></div>' +
          '<div class="kv"><div class="k">Затраты</div><div class="v">' + money(t.cost) + '</div></div>' +
          '<div class="kv"><div class="k">Маржа</div><div class="v" style="color:' + color + '">' + money(t.margin) + ' · ' + pct(t.pct) + '</div></div>' +
          ((o.stages || []).length ? '<div class="kv"><div class="k">Этапы</div><div class="v">' + stagesDone(o) + ' из ' + o.stages.length + ' готово</div></div>' : '') +
          (t.debt > 0 ? '<div class="kv"><div class="k">Долг заказчика</div><div class="v" style="color:var(--red)">' + money(t.debt) + '</div></div>' : '') +
        '</div>' + (sl ? '<div class="card-progress' + (sd === sl ? ' done' : '') + '" aria-hidden="true"><i style="width:' + sp + '%"></i></div>' : '') +
        '</div>';
    }).join('');
    var filtersHtml = data.objects.length ? listFiltersHtml(data.objects.length, filtered.length) : '';
    var who = company ? 'Компания «' + esc(company.name) + '»' : '';
    var reml = getReminders();
    var remStrip = reml.length ? '<div class="rem-bar" role="button" tabindex="0" data-act="reminders"><b>Напоминания: ' + reml.length + '</b><span>' + esc(reml[0].text) + (reml.length > 1 ? ' и ещё ' + (reml.length - 1) : '') + '</span><i>Открыть →</i></div>' : '';
    var planStrip = '';
    if (myPlan) {
      var untilTxt = myPlan.until ? ' · до ' + new Date(myPlan.until).toLocaleDateString('ru-RU') : '';
      planStrip = '<div class="plan-strip"><span class="pill ' + (myPlan.code === 'free' ? 'amber' : 'green') + '">' + esc(myPlan.name) + '</span>' +
        '<span class="muted">Объектов: ' + myPlan.used + ' из ' + String(myPlan.limit).replace(/\B(?=(\d{3})+(?!\d))/g, ' ') + untilTxt + '</span>' +
        (me.role === 'owner' ? '<button type="button" class="btn small ghost-dark" data-act="plan">Тарифы</button>' : '') + '</div>';
      if (myPlan.expired) {
        planStrip += '<div class="plan-warning red"><b>Тариф «' + esc(myPlan.expiredPlan || '') + '» закончился.</b> ' +
          (me.role === 'owner' ? 'Вы перешли на «Бесплатный» — 1 объект, 1 пользователь. Продлите тариф, чтобы вернуть лимиты и модули.' : 'Попросите владельца продлить тариф.') + '</div>';
      } else if (myPlan.code !== 'free' && myPlan.daysLeft !== null && myPlan.daysLeft <= 3) {
        planStrip += '<div class="plan-warning amber"><b>Тариф заканчивается ' + (myPlan.daysLeft <= 0 ? 'сегодня' : 'через ' + myPlan.daysLeft + ' дн.') + '</b> Продлите заранее, чтобы не потерять лимиты и модули.' +
          (me.role === 'owner' ? ' <button type="button" class="btn small" data-act="plan">Продлить</button>' : '') + '</div>';
      }
    }
    return '<div class="page-head"><div><h1>Объекты</h1><p class="sub">' + (who ? who + ' · ' : '') + 'сколько заработал каждый объект — до того, как он сдан</p></div>' +
      '<div class="head-right"><button type="button" class="btn ghost-dark" data-act="templates">Шаблоны</button><button type="button" class="btn ghost-dark" data-act="report">Отчёт</button><button type="button" class="btn" data-act="new">+ Объект</button></div></div>' +
      demoChecklistBlock() + onboardingBlock() + whatsNewBanner() +
      '<div class="stats">' +
        '<div class="stat"><div class="lbl">Объектов</div><div class="val">' + data.objects.length + '</div></div>' +
        '<div class="stat"><div class="lbl">Сумма смет</div><div class="val">' + money(totalContract) + '</div></div>' +
        '<div class="stat"><div class="lbl">Маржа</div><div class="val ' + (totalMargin >= 0 ? 'green' : 'red') + '">' + money(totalMargin) + '</div></div>' +
      '</div>' + planStrip + remStrip + filtersHtml +
      (data.objects.length ? (filtered.length ? '<div class="cards">' + cards + '</div>' : '<div class="panel"><div class="empty">По выбранным фильтрам объектов нет.<br><button type="button" class="btn small" data-quick-filter="reset" style="margin-top:12px">Сбросить фильтры</button></div></div>') : '<div class="panel"><div class="empty">Пока нет объектов.<br>Добавьте первый — это займёт минуту.<br><button type="button" class="btn small" data-act="demo-object" style="margin-top:12px">Загрузить демо-объект</button></div></div>');
  }

  function remindersView() {
    var rem = getReminders();
    var cards = rem.map(function (r) {
      return '<div class="rem-item" data-open="' + r.id + '"><div><div class="rem-title">' + esc(r.text) + '</div><div class="muted">' + esc(r.title) + ' · ' + esc(r.sub) + '</div></div>' +
        '<span class="pill ' + (r.rank === 0 ? 'red' : r.rank === 1 ? 'amber' : 'gray') + '">' + (r.rank === 0 ? 'Срочно' : r.rank === 1 ? 'Скоро' : 'Долг') + '</span></div>';
    }).join('');
    return '<button class="back" data-act="reminders-back">← Все объекты</button>' +
      '<div class="page-head"><div><h1>Напоминания</h1><p class="sub">Долги заказчиков, сроки этапов и объекты в минусе — считаются по вашим данным.</p></div></div>' +
      (rem.length ? '<div class="rem-list">' + cards + '</div>' : '<div class="panel"><div class="empty">Всё под контролем: долгов и просрочек нет.</div></div>');
  }

  async function openPlan() {
    try {
      var res = await Promise.all([api('GET', '/api/plan'), api('GET', '/api/invoices')]);
      plansData = res[0]; plansData.invoices = res[1].invoices || [];
      state.view = 'plan'; render();
    } catch (e) { toast(e.message); }
  }
  function invoiceModal(inv) {
    var m = document.createElement('div'); m.className = 'modal';
    m.innerHTML = '<div class="sheet"><h2>Счёт ' + esc(inv.number) + '</h2>' +
      '<div class="invoice-box"><div><b>' + esc(inv.planName) + '</b> — ' + (inv.period === 'year' ? '12 месяцев' : '1 месяц') + '</div>' +
      '<div class="invoice-amount">' + money(inv.amount) + '</div>' +
      (inv.firstFree ? '<div class="pill green" style="margin-bottom:6px">Первый месяц бесплатно</div>' : '') +
      '<div class="muted" style="font-size:13px">Плательщик: ' + esc(inv.companyName) + (inv.usersCount ? ' · ' + inv.usersCount + ' чел.' : '') + '</div></div>' +
      '<p class="muted" style="font-size:13px">Оплата по счёту: реквизиты ООО «Импульс проект» (заглушка — замените на свои), назначение — «Оплата по счёту ' + esc(inv.number) + '». После оплаты администратор подтверждает её в админке — тариф включается автоматически. Онлайн-эквайринг bePaid пока не подключён.</p>' +
      '<div class="actions"><button class="btn" type="button" id="invOk">Понятно</button></div></div>';
    document.body.appendChild(m);
    var close = function () { m.remove(); };
    m.addEventListener('click', function (e) { if (e.target === m) close(); });
    $('#invOk', m).addEventListener('click', close);
  }
  function planView() {
    var cur = plansData.current;
    var invs = plansData.invoices || [];
    var invoicesHtml = invs.length ? invs.map(function (iv) {
      var stLbl = iv.status === 'paid' ? 'Оплачен' : iv.status === 'cancelled' ? 'Отменён' : 'Ожидает оплаты';
      var stCls = iv.status === 'paid' ? 'green' : iv.status === 'cancelled' ? 'gray' : 'amber';
      return '<div class="invoice-row"><div><b>Счёт ' + esc(iv.number) + '</b> · ' + esc(iv.planName) + ' · ' + (iv.period === 'year' ? 'год' : 'месяц') + ' · ' + money(iv.amount) + '<div class="muted">от ' + new Date(iv.createdAt).toLocaleDateString('ru-RU') + '</div></div><span class="pill ' + stCls + '">' + stLbl + '</span></div>';
    }).join('') : '<div class="empty">Счетов пока нет.</div>';
    function planFeatures(p) {
      var f = ['Объекты, смета, маржа', 'Материалы, бригада, фото', 'Этапы и отчёты (CSV, печать)', '1 бесплатный доступ заказчика (только просмотр)'];
      var m = p.modules || [];
      if (m.indexOf('team') >= 0) f.push('Персонал, бригады, приглашения');
      if (m.indexOf('tasks') >= 0) f.push('Задачи');
      if (m.indexOf('docs') >= 0) f.push('База знаний, охрана труда');
      if (m.indexOf('stock') >= 0) f.push('Склад материалов');
      if (m.indexOf('tools') >= 0) f.push('Инструменты');
      if (p.code === 'network') f.push('Без лимита, филиалы, API, личный менеджер');
      return f;
    }
    var cards = plansData.plans.map(function (p) {
      var isCur = cur.code === p.code;
      var limited = p.limit >= 100000;
      var priceHtml;
      if (p.code === 'free') priceHtml = '<div class="plan-price">0 <small>BYN</small></div><div class="plan-year">бесплатно, без срока</div>';
      else if (p.perUser) priceHtml = '<div class="plan-price">' + p.priceM + ' <small>BYN / человек в месяц</small></div><div class="plan-year">' + String(p.priceY).replace('.', ',') + ' BYN / человек при оплате за год (−20%)</div>';
      else priceHtml = '<div class="plan-price">' + p.priceM + ' <small>BYN/мес</small></div><div class="plan-year">' + p.priceY + ' BYN/мес при оплате за год (−20%)</div>';
      return '<div class="plan-card' + (p.code === 'company' ? ' featured' : '') + '"><div class="plan-name">' + esc(p.name) + '</div>' +
        (p.code !== 'free' ? '<div class="plan-free">Первый месяц бесплатно</div>' : '') +
        priceHtml +
        '<div class="plan-limit">' + (limited ? 'без лимита объектов' : (p.limit === 1 ? '1 объект' : 'до ' + p.limit + ' объектов')) + ' · ' + (p.users >= 100000 ? 'без лимита пользователей' : (p.users === 1 ? '1 пользователь' : 'до ' + p.users + ' пользователей')) + ' · 1 заказчик' + '</div>' +
        '<ul class="plan-feat">' + planFeatures(p).map(function (x) { return '<li>' + esc(x) + '</li>'; }).join('') + '</ul>' +
        (isCur ? '<span class="pill green">Ваш тариф</span>' : (p.code === 'free' ? '<span class="muted" style="font-size:12px">Доступен новым компаниям</span>' : '<div class="plan-actions"><button type="button" class="btn small" data-plan="' + p.code + '" data-period="month">На месяц</button><button type="button" class="btn small ghost-dark" data-plan="' + p.code + '" data-period="year">На год</button></div>')) +
        '</div>';
    }).join('');
    return '<button class="back" data-act="plan-back">← Все объекты</button>' +
      '<div class="page-head"><div><h1>Тарифы</h1><p class="sub">Сейчас: «' + esc(cur.name) + '» · объектов ' + cur.used + ' из ' + (cur.limit >= 100000 ? '∞' : cur.limit) + ' · пользователей ' + cur.usersUsed + ' из ' + (cur.users >= 100000 ? '∞' : cur.users) + (cur.until ? ' · действует до ' + new Date(cur.until).toLocaleDateString('ru-RU') : '') + '</p></div></div>' +
      (cur.expired ? '<div class="plan-warning red"><b>Тариф «' + esc(cur.expiredPlan || '') + '» истёк</b> — вы на «Бесплатном»: 1 объект, 1 пользователь. Выберите тариф ниже, чтобы вернуть лимиты и модули.</div>' : (cur.daysLeft !== null && cur.daysLeft <= 3 && cur.code !== 'free' ? '<div class="plan-warning amber"><b>Осталось ' + cur.daysLeft + ' дн.</b> Продлите тариф, чтобы не потерять доступ.</div>' : '')) +
      '<div class="free-month-banner">Первый месяц бесплатно на любом платном тарифе · на месяц — счёт 0 BYN · на год — минус один месяц</div>' +
      '<div class="plan-grid">' + cards + '</div>' +
      '<div class="auth-hint" style="margin:12px 0 0">«На месяц» / «На год» у тарифа — выставить счёт. Цена «Бригады» — 39 BYN за человека в месяц, счёт считается по числу пользователей компании. Оплата по счёту (банк / ЕРИП), после оплаты администратор подтверждает её в админке — тариф включается автоматически.</div>' +
      '<div class="plan-warning" style="margin-top:12px"><b>Реферальная программа.</b> Ваш код: <b>' + esc(cur.refCode || '—') + '</b> — передайте его коллеге при регистрации: оба получите скидку 10% на следующий счёт.' + (cur.discountPct ? ' <b>У вас активна скидка ' + cur.discountPct + '% на следующий счёт.</b>' : '') + '</div>' +
      '<h2 style="margin-top:22px">Мои счета</h2>' +
      '<div id="myInvoices">' + invoicesHtml + '</div>';
  }

  function objView(o) {
    if (!o) return '<div class="panel"><div class="empty">Объект не найден</div></div>';
    var st = STATUS[o.status] || STATUS.work;

    if (isBrigade()) {
      return '<button class="back" data-act="back">← Все объекты</button>' +
        '<div class="page-head"><div><h1>' + esc(o.name) + '</h1><p class="sub">' + esc(o.client) + '</p></div><span class="pill ' + st.cls + '">' + st.label + '</span></div>' +
        '<div class="panel">' + tabPhoto(o) + '</div>' +
        '<div class="panel" style="margin-top:14px">' + commentsBlock(o) + '</div>';
    }

    var t = totals(o);
    var tabLabels = { overview: 'Обзор', money: 'Деньги', stages: 'Этапы', mat: 'Материалы', lab: 'Бригада', photo: 'Фотоотчёт', tools: 'Инструменты', docs: 'Документы', chat: 'Комментарии', history: 'История' };
    var sectionLabel = tabLabels[state.tab] || tabLabels.overview;
    var body = state.tab === 'overview' ? tabOverview(o, t) : state.tab === 'money' ? tabMoney(o, t) : state.tab === 'stages' ? tabStages(o) : state.tab === 'mat' ? tabMat(o, t) : state.tab === 'lab' ? tabLab(o, t) : state.tab === 'docs' ? tabDocs(o, t) : state.tab === 'tools' ? tabObjectTools(o) : state.tab === 'chat' ? commentsBlock(o) : state.tab === 'history' ? tabHistory(o) : tabPhoto(o);
    var headRight = '<div class="head-right"><span class="pill ' + st.cls + '">' + st.label + '</span>' +
      '<button type="button" class="btn small ghost-dark" data-act="share-obj">Ссылка клиенту</button>' +
      ((!me || me.role === 'owner' || me.role === 'foreman') ? '<button type="button" class="btn small ghost-dark" data-act="client-invite">Доступ заказчика</button>' : '') +
      '<button type="button" class="btn small ghost-dark" data-act="edit-obj">Изменить</button>' +
      ((!me || me.role === 'owner' || me.role === 'foreman') ? '<button type="button" class="btn small ghost-dark" data-act="save-template">В шаблон</button>' : '') +
      '<button type="button" class="btn small ghost-dark" data-act="print-obj">Печать</button>' +
      (isOwner() ? '<button type="button" class="btn small danger" data-act="del-obj">Удалить</button>' : '') + '</div>';
    return '<button class="back" data-act="back">← Все объекты</button>' +
      '<div class="page-head"><div><h1>' + esc(o.name) + '</h1><p class="sub">' + esc(o.client) + (o.createdByName ? ' · создал: ' + esc(o.createdByName) + (o.createdByPosition ? ' (' + esc(o.createdByPosition) + ')' : '') : '') + (o.updatedByName ? ' · изменил: ' + esc(o.updatedByName) : '') + '</p></div>' + headRight + '</div>' +
      '<div class="kpis">' +
        '<div class="kpi"><div class="k">Смета</div><div class="v">' + money(o.contract) + '</div></div>' +
        '<div class="kpi"><div class="k">Затраты</div><div class="v">' + money(t.cost) + '</div></div>' +
        '<div class="kpi"><div class="k">Маржа</div><div class="v" style="color:' + (t.margin >= 0 ? 'var(--green)' : 'var(--red)') + '">' + money(t.margin) + '</div></div>' +
        '<div class="kpi"><div class="k">Маржинальность</div><div class="v">' + pct(t.pct) + '</div></div>' +
      '</div>' +
      '<div class="obj-section-bar"><div class="obj-section-current"><span class="muted">Раздел объекта</span><b>' + esc(sectionLabel) + '</b></div><button type="button" class="btn small ghost-dark" data-act="open-object-menu">Разделы объекта</button></div>' +
      '<div class="panel">' + body + '</div>';
  }

  function tabStages(o) {
    var list = o.stages || [];
    var rows = list.map(function (s) {
      var lbl = s.status === 'done' ? 'Готово' : s.status === 'doing' ? 'В работе' : 'Не начат';
      var cls = s.status === 'done' ? 'green' : s.status === 'doing' ? 'amber' : 'gray';
      var dueHtml = '';
      if (s.due) {
        var odue = s.status !== 'done' && new Date(s.due + 'T00:00:00') < today0();
        dueHtml = '<span class="stage-due' + (odue ? ' over' : '') + '">' + (odue ? 'просрочен · ' : 'до ') + fmtDate(s.due) + '</span>';
      }
      var reviewHtml = '';
      if (s.review) {
        var rvAt = s.review.at ? new Date(s.review.at).toLocaleString('ru-RU') : '';
        var rvBy = s.review.by ? ' · ' + esc(s.review.by) : '';
        if (s.review.status === 'accepted') reviewHtml = '<div class="stage-review ok">✓ Принято заказчиком' + (rvAt ? ' · ' + esc(rvAt) : '') + rvBy + '</div>';
        else reviewHtml = '<div class="stage-review bad"><b>Замечание заказчика:</b> ' + esc(s.review.comment || '') + (rvAt ? ' · ' + esc(rvAt) : '') + rvBy + (s.review.photo ? ' <a href="' + esc(s.review.photo) + '" target="_blank" rel="noopener">фото</a>' : '') + '</div>';
      }
      return '<div class="stage-row"><button type="button" class="stage-check ' + (s.status || 'todo') + '" data-stage-toggle="' + s.id + '" title="Нажмите, чтобы сменить статус">' + (s.status === 'done' ? '✓' : s.status === 'doing' ? '…' : '') + '</button>' +
        '<div class="stage-name">' + esc(s.name) + dueHtml + reviewHtml + byLine(s.by, s.byPosition) + '</div><span class="pill ' + cls + '">' + lbl + '</span>' +
        '<button type="button" class="del" data-del-stage="' + s.id + '" title="Удалить этап">×</button></div>';
    }).join('');
    var acceptanceHint = clientAcceptance
      ? '<div class="auth-hint" style="margin-top:10px">Приёмка заказчиком включена: после перевода этапа в «Готово» заказчик может принять его или оставить замечание.</div>'
      : '<div class="auth-hint" style="margin-top:10px">Приёмка этапов заказчиком выключена. ' + (me && me.role === 'owner' ? 'Включите её в разделе «Безопасность».' : 'Включить может владелец в разделе «Безопасность».') + '</div>';
    return '<div class="stage-top"><b>Этапы объекта</b><span class="muted">' + stagesDone(o) + ' из ' + list.length + ' готово</span></div>' +
      (list.length ? rows : '<div class="empty">Этапов пока нет. Добавьте первый — например, «Демонтаж».</div>') +
      acceptanceHint +
      '<form class="inline stages-form" data-form="stage"><input name="name" placeholder="Новый этап: демонтаж, стяжка, электрика…" required><input name="due" type="date" title="Срок выполнения — необязательно"><input name="budget" type="number" min="0" step="0.01" placeholder="Лимит этапа, BYN"><button class="btn small" type="submit">Добавить этап</button></form>' +
      '<div class="auth-hint" style="margin-top:10px">Нажмите на кружок слева от этапа: не начат → в работе → готово.</div>';
  }

  function stageFact(o, sid) {
    var m = (o.materials || []).filter(function (x) { return x.stageId === sid; }).reduce(function (s, x) { return s + n(x.qty) * n(x.price); }, 0);
    var l = (o.labor || []).filter(function (x) { return x.stageId === sid; }).reduce(function (s, x) { return s + n(x.amount); }, 0);
    return { mat: m, lab: l, total: m + l };
  }
  function budgetBlock(o, t) {
    var mb = Number(o.matBudget) || 0, mm = Number(o.marginMin) || 0;
    var alerts = '';
    if (mb > 0 && t.mat > mb) alerts += '<div class="budget-alert red"><b>Перерасход материалов:</b> ' + money(t.mat - mb) + ' сверх лимита ' + money(mb) + '.</div>';
    if (mm > 0 && t.pct < mm) alerts += '<div class="budget-alert amber"><b>Маржа ниже минимальной:</b> ' + pct(t.pct) + ' при пороге ' + mm + '%.</div>';
    var matTxt = mb > 0 ? money(t.mat) + ' из ' + money(mb) : 'лимит не задан';
    var matPct = mb > 0 ? Math.min(100, Math.round(t.mat / mb * 100)) : 0;
    var rows = (o.stages || []).filter(function (s) { return Number(s.budget) > 0 || (o.materials || []).some(function (x) { return x.stageId === s.id; }) || (o.labor || []).some(function (x) { return x.stageId === s.id; }); }).map(function (s) {
      var f = stageFact(o, s.id), b = Number(s.budget) || 0;
      var over = b > 0 && f.total > b;
      return '<tr><td>' + esc(s.name) + '</td><td class="num">' + (b > 0 ? money(b) : '—') + '</td><td class="num">' + money(f.total) + '</td><td>' + (b > 0 ? '<span class="pill ' + (over ? 'red' : 'green') + '">' + (over ? 'перерасход ' + money(f.total - b) : 'в лимите') + '</span>' : '<span class="muted">—</span>') + '</td></tr>';
    }).join('');
    var stagesHtml = rows ? '<div class="table-scroll" style="margin-top:10px"><table><tr><th>Этап</th><th class="num">Лимит</th><th class="num">Факт</th><th>Статус</th></tr>' + rows + '</table></div>' : '';
    var btn = (me && (me.role === 'owner' || me.role === 'foreman')) ? '<button type="button" class="btn small ghost-dark" data-act="budget-edit">Настроить</button>' : '';
    return '<div class="budget-box" style="margin-top:18px"><div class="stage-top"><b>Бюджет и лимиты</b>' + btn + '</div>' + alerts +
      '<div class="budget-lines"><span>Материалы: <b>' + matTxt + '</b></span><span>Минимальная маржа: <b>' + (mm > 0 ? mm + '%' : 'не задан') + '</b></span></div>' +
      (mb > 0 ? '<div class="card-progress' + (t.mat > mb ? '' : ' done') + '" style="margin-top:6px"><i style="width:' + matPct + '%"></i></div>' : '') +
      stagesHtml + '<div class="auth-hint" style="margin-top:8px">Факт по этапам считается по материалам и бригаде, где выбран этап.</div></div>';
  }
  function budgetEditModal(o) {
    if (!o) return;
    var m = document.createElement('div'); m.className = 'modal';
    var stHtml = (o.stages || []).map(function (s) { return '<label class="bgt-stage"><span>' + esc(s.name) + '</span><input type="number" min="0" step="0.01" data-stage-budget="' + s.id + '" value="' + (Number(s.budget) || 0) + '"></label>'; }).join('');
    m.innerHTML = '<div class="sheet"><h2>Бюджет объекта</h2><p class="muted">Лимит материалов и минимальная маржа дают предупреждения на этой вкладке и в напоминаниях. Лимиты этапов сравниваются с материалами и работой бригады, где выбран этап.</p><form id="budgetForm"><div class="grid2"><div class="field-row"><label class="lbl">Лимит материалов, BYN</label><input name="matBudget" type="number" min="0" step="0.01" value="' + (Number(o.matBudget) || 0) + '"></div><div class="field-row"><label class="lbl">Минимальная маржа, %</label><input name="marginMin" type="number" min="0" max="100" step="0.1" value="' + (Number(o.marginMin) || 0) + '"></div></div>' +
      (stHtml ? '<div class="field-row"><label class="lbl">Лимиты этапов, BYN</label><div class="budget-stage-grid">' + stHtml + '</div></div>' : '<p class="muted">Этапов пока нет — добавьте их на вкладке «Этапы».</p>') +
      '<div class="auth-hint">0 = лимит не задан.</div><div class="actions"><button class="btn ghost-dark" type="button" id="budgetCancel">Отмена</button><button class="btn" type="submit">Сохранить</button></div></form></div>';
    document.body.appendChild(m);
    var close = function () { m.remove(); };
    m.addEventListener('click', function (e) { if (e.target === m) close(); });
    $('#budgetCancel', m).addEventListener('click', close);
    $('#budgetForm', m).addEventListener('submit', async function (e) {
      e.preventDefault(); var fd = new FormData(e.target); o.matBudget = Math.max(0, n(fd.get('matBudget'))); o.marginMin = Math.max(0, Math.min(100, n(fd.get('marginMin'))));
      $$('[data-stage-budget]', m).forEach(function (inp) { var st = (o.stages || []).filter(function (x) { return x.id === inp.getAttribute('data-stage-budget'); })[0]; if (st) st.budget = Math.max(0, n(inp.value)); });
      close(); try { await persist(o); render(); toast('Бюджет обновлён'); } catch (err) { toast(err.message); }
    });
  }

  function tabOverview(o, t) {
    var sd = stagesDone(o), sl = (o.stages || []).length, sp = sl ? Math.round(sd / sl * 100) : 0;
    var overdue = (o.stages || []).filter(function (s) { return s.status !== 'done' && s.due && new Date(s.due + 'T00:00:00') < today0(); }).length;
    var photos = o.photos || [];
    var teamOn = mode !== 'server' || hasMod('team');
    var toolsOn = mode !== 'server' || hasMod('tools');
    var brigadeCount = teamOn ? (staffData ? (staffData.brigades || []).filter(function (b) { return b.objectId === o.id; }).length : null) : 0;
    var toolCount = toolsOn ? (toolsData ? (toolsData.tools || []).filter(function (x) { return x.status === 'issued' && x.locationId === o.id; }).length : null) : 0;
    var alerts = [];
    if (overdue) alerts.push('Просрочено этапов: ' + overdue);
    if (t.debt > 0) alerts.push('Долг заказчика: ' + money(t.debt));
    if (o.payDue && t.debt > 0 && new Date(o.payDue + 'T00:00:00') < today0()) alerts.push('Срок оплаты по договору прошёл: ' + fmtDate(o.payDue));
    if (t.margin < 0) alerts.push('Объект в минусе: ' + money(t.margin));
    if (toolsData) { var lateTools = (toolsData.tools || []).filter(function (x) { return x.status === 'issued' && x.locationId === o.id && x.dueCheck && new Date(x.dueCheck + 'T00:00:00') < today0(); }).length; if (lateTools) alerts.push('Просрочена поверка инструментов: ' + lateTools); }
    var alertsHtml = alerts.length
      ? '<div class="obj-alert-list">' + alerts.map(function (x) { return '<div class="obj-alert">' + esc(x) + '</div>'; }).join('') + '</div>'
      : '<div class="obj-all-ok">Критичных замечаний нет — работайте по плану.</div>';
    var quick = '<div class="obj-quick">' +
      '<button type="button" class="btn small" data-obj-quick="stage">+ Этап</button>' +
      '<button type="button" class="btn small ghost-dark" data-obj-quick="mat">+ Материал</button>' +
      '<button type="button" class="btn small ghost-dark" data-obj-quick="payment">+ Оплата</button>' +
      '<button type="button" class="btn small ghost-dark" data-obj-quick="photo">+ Фото</button>' +
      '<button type="button" class="btn small ghost-dark" data-obj-quick="brigade">Бригада</button>' +
      (hasMod('tools') ? '<button type="button" class="btn small ghost-dark" data-obj-quick="tools">Инструменты</button>' : '') +
      '</div>';
    var cards = '<div class="obj-overview-grid">' +
      '<div class="obj-ov-card"><span>Маржа</span><b style="color:' + (t.margin >= 0 ? 'var(--green)' : 'var(--red)') + '">' + money(t.margin) + '</b><small>' + pct(t.pct) + ' от сметы</small></div>' +
      '<div class="obj-ov-card"><span>Долг заказчика</span><b style="color:' + (t.debt > 0 ? 'var(--red)' : 'var(--green)') + '">' + money(t.debt) + '</b><small>Оплачено: ' + money(t.paid) + '</small></div>' +
      '<div class="obj-ov-card"><span>Этапы</span><b>' + sd + ' из ' + sl + '</b><div class="card-progress" aria-hidden="true"><i style="width:' + sp + '%"></i></div></div>' +
      '<div class="obj-ov-card"><span>Команда и инструменты</span><b>' + (brigadeCount === null ? '…' : brigadeCount) + ' бригад · ' + (toolCount === null ? '…' : toolCount) + ' инстр.</b><small>Фото: ' + photos.length + '</small></div>' +
      '</div>';
    var recentPhotos = photos.length
      ? '<div class="photos">' + photos.slice(-3).map(function (p) {
          return '<div class="photo"><img src="' + esc(p.src) + '" alt="' + esc(p.comment || 'Фото объекта') + '" title="Открыть фото" tabindex="0" role="button" loading="lazy"><div class="cap"><b>' + esc(p.comment || 'Фото объекта') + '</b><span>' + esc(p.date || '') + '</span></div></div>';
        }).join('') + '</div>'
      : '<div class="empty">Фото ещё не добавлены</div>';
    return quick + cards +
      '<div class="obj-ov-section"><h2>Что требует внимания</h2>' + alertsHtml + '</div>' +
      '<div class="obj-ov-section"><h2>Последние фото</h2>' + recentPhotos + '</div>';
  }
  function tabMoney(o, t) {
    var rows = (o.payments || []).map(function (p) {
      return '<tr><td>' + esc(p.date) + byLine(p.by, p.byPosition) + '</td><td class="num">' + money(p.amount) + '</td><td class="num"><button class="del" data-del="pay:' + p.id + '" title="Удалить">×</button></td></tr>';
    }).join('');
    return '<table>' +
      '<tr><td>Смета объекта</td><td class="num">' + money(o.contract) + '</td><td></td></tr>' +
      '<tr><td>Материалы</td><td class="num">−' + money(t.mat) + '</td><td></td></tr>' +
      '<tr><td>Бригада</td><td class="num">−' + money(t.lab) + '</td><td></td></tr>' +
      '<tr class="total"><td>Маржа</td><td class="num" style="color:' + (t.margin >= 0 ? 'var(--green)' : 'var(--red)') + '">' + money(t.margin) + '</td><td></td></tr>' +
      '<tr><td>Оплачено заказчиком</td><td class="num">' + money(t.paid) + '</td><td></td></tr>' +
      '<tr><td>Долг заказчика</td><td class="num" style="color:' + (t.debt > 0 ? 'var(--red)' : 'var(--green)') + '">' + money(t.debt) + '</td><td></td></tr>' +
      '</table>' + budgetBlock(o, t) +
      '<h2 style="margin-top:22px">Оплаты</h2>' +
      ((o.payments || []).length ? '<table><tr><th>Дата</th><th class="num">Сумма</th><th></th></tr>' + rows + '</table>' : '<div class="empty">Оплат ещё не было</div>') +
      '<form class="inline wide" data-form="pay"><input name="amount" type="number" min="0" step="0.01" placeholder="Сумма оплаты" required><button class="btn small" type="submit">Добавить оплату</button></form>';
  }

  function tabMat(o, t) {
    var rows = (o.materials || []).map(function (m) {
      return '<tr><td><b>' + esc(m.name) + '</b>' + byLine(m.by, m.byPosition) + '</td><td class="num">' + n(m.qty) + '</td><td class="num">' + money(m.price) + '</td><td class="num">' + money(n(m.qty) * n(m.price)) + '</td><td class="num"><button class="del" data-del="mat:' + m.id + '" title="Удалить">×</button></td></tr>';
    }).join('');
    return ((o.materials || []).length
      ? '<table><tr><th>Материал</th><th class="num">Кол-во</th><th class="num">Цена</th><th class="num">Сумма</th><th></th></tr>' + rows + '<tr class="total"><td colspan="3">Итого материалов</td><td class="num">' + money(t.mat) + '</td><td></td></tr></table>'
      : '<div class="empty">Материалы не внесены</div>') +
      '<form class="inline" data-form="mat"><input name="name" placeholder="Название материала" required><input name="qty" type="number" min="0" step="0.01" placeholder="Кол-во" required><input name="price" type="number" min="0" step="0.01" placeholder="Цена за ед." required><select class="field" name="stageId"><option value="">Без этапа</option>' + (o.stages || []).map(function (s) { return '<option value="' + s.id + '">' + esc(s.name) + '</option>'; }).join('') + '</select><button class="btn small" type="submit">Добавить</button></form>' +
      '<div class="mat-import"><label class="muted" for="matImport">Импорт сметы из Excel / CSV:</label> <input type="file" id="matImport" accept=".xlsx,.csv"><span class="muted">Колонки: Наименование, Кол-во, Цена; Ед. — необязательно</span></div>';
  }

  function tabLab(o, t) {
    var br = (staffData && staffData.brigades) || [], ws = (staffData && staffData.workers) || [];
    var assigned = br.filter(function (b) { return b.objectId === o.id; });
    var others = br.filter(function (b) { return b.objectId !== o.id; });
    var brigadeCard = function (b, showObject) {
      var members = ws.filter(function (w) { return w.brigadeId === b.id; });
      var names = members.map(function (w) { return esc(w.name); }).join(', ');
      var where = '';
      if (showObject) {
        var bo = b.objectId ? obj(b.objectId) : null;
        where = ' · ' + (bo ? 'объект: ' + esc(bo.name) : 'объект не назначен');
      }
      return '<button type="button" class="brigade-link" data-open-brigade="' + b.id + '"><span><b>' + esc(b.name) + '</b><span class="bl-meta">Бригадир: ' + esc(b.leader || 'не указан') + ' · ' + members.length + ' чел. в списке' + where + '</span>' + (names ? '<span class="bl-members">' + names + '</span>' : '<span class="bl-members bl-empty">В составе пока никого нет</span>') + '</span><span class="bl-arrow">Состав →</span></button>';
    };
    var brigadesHtml = '';
    if (!staffData) {
      brigadesHtml = '<div class="empty">Загрузка бригад…</div>';
    } else if (!assigned.length) {
      brigadesHtml = '<div class="empty">За этим объектом бригада пока не закреплена. Назначить можно в разделе «Персонал».</div>';
    } else {
      brigadesHtml = '<div class="obj-brigades">' + assigned.map(function (b) {
        return brigadeCard(b, false);
      }).join('') + '</div>';
    }
    var othersHtml = '';
    if (staffData && others.length) {
      othersHtml = '<div class="obj-brigades-block obj-brigades-other"><h2 class="obj-lab-h">Другие бригады компании</h2>' +
        '<p class="muted" style="font-size:12.5px;margin:-4px 0 10px">Состав любой бригады можно посмотреть здесь же — нажмите на неё.</p>' +
        '<div class="obj-brigades">' + others.map(function (b) { return brigadeCard(b, true); }).join('') + '</div></div>';
    }
    var rows = (o.labor || []).map(function (l) {
      return '<tr><td>' + esc(l.name) + byLine(l.by, l.byPosition) + '</td><td class="num">' + money(l.amount) + '</td><td class="num"><button class="del" data-del="lab:' + l.id + '" title="Удалить">×</button></td></tr>';
    }).join('');
    return '<div class="obj-brigades-block"><h2 class="obj-lab-h">Бригады на объекте</h2>' + brigadesHtml + '</div>' + othersHtml +
      '<h2 class="obj-lab-h">Работы и выплаты</h2>' +
      ((o.labor || []).length
      ? '<table><tr><th>Работа</th><th class="num">Сумма</th><th></th></tr>' + rows + '<tr class="total"><td>Итого бригада</td><td class="num">' + money(t.lab) + '</td><td></td></tr></table>'
      : '<div class="empty">Работы не внесены</div>') +
      '<form class="inline wide" data-form="lab"><input name="name" placeholder="Что сделали (бригада, этап)" required><input name="amount" type="number" min="0" step="0.01" placeholder="Сумма" required><select class="field" name="stageId"><option value="">Без этапа</option>' + (o.stages || []).map(function (s) { return '<option value="' + s.id + '">' + esc(s.name) + '</option>'; }).join('') + '</select><button class="btn small" type="submit">Добавить</button></form>';
  }
  function openBrigadeCard(id) {
    if (!staffData) return;
    if (mode === 'demo') demoMarkStep('brigade');
    trackEvent('brigade_open');
    var b = (staffData.brigades || []).filter(function (x) { return x.id === id; })[0]; if (!b) return;
    var members = (staffData.workers || []).filter(function (w) { return w.brigadeId === id; });
    var rows = members.map(function (w) {
      return '<tr><td><b>' + esc(w.name) + '</b></td><td>' + esc(w.role || '—') + '</td><td class="muted">' + esc(w.phone || '—') + '</td><td>' + esc(w.qualification || '—') + '</td></tr>';
    }).join('');
    var where = b.objectId && obj(b.objectId) ? esc(obj(b.objectId).name) : 'объект не назначен';
    var m = document.createElement('div'); m.className = 'modal';
    m.innerHTML = '<div class="sheet"><h2>' + esc(b.name) + '</h2>' +
      '<div class="muted" style="margin-bottom:10px">Бригадир: ' + esc(b.leader || 'не указан') + ' · ' + where + ' · в составе: ' + members.length + ' чел.' + (Number(b.headcount) && Number(b.headcount) !== members.length ? ' · по штату: ' + Number(b.headcount) : '') + '</div>' +
      (members.length
        ? '<div class="table-scroll"><table><tr><th>Сотрудник</th><th>Должность</th><th>Телефон</th><th>Допуск</th></tr>' + rows + '</table></div>'
        : '<div class="empty">В составе бригады пока нет людей.</div>') +
      '<div class="actions"><button class="btn" type="button" id="brigadeCardOk">Закрыть</button></div></div>';
    document.body.appendChild(m);
    var close = function () { m.remove(); };
    m.addEventListener('click', function (e) { if (e.target === m) close(); });
    $('#brigadeCardOk', m).addEventListener('click', close);
  }

  function tabDocs(o, t) {
    var defs = [
      ['ks2', 'КС-2', 'Акт о приёмке выполненных работ — по этапам/смете'],
      ['ks3', 'КС-3', 'Справка о стоимости выполненных работ и затрат'],
      ['act', 'Акт', 'Акт сдачи-приёмки выполненных работ'],
      ['invoice', 'Счёт', 'Счёт на оплату заказчику — остаток к оплате'],
      ['contract', 'Договор', 'Договор подряда по объекту']
    ];
    return '<p class="muted" style="font-size:13.5px;margin-top:0">Документы формируются по данным объекта. Кнопка открывает готовый документ — в окне печати выберите «Сохранить в PDF». Суммы по этапам для КС-2 делятся поровну от сметы, если этапов несколько.</p>' +
      '<div class="doc-buttons">' + defs.map(function (d) {
        return '<button type="button" class="doc-btn" data-doc="' + d[0] + '"><b>' + d[1] + '</b><span>' + d[2] + '</span></button>';
      }).join('') + '</div>';
  }

  function openDocPrint(oid, type) {
    var o = obj(oid); if (!o) return;
    var t = totals(o), total = n(o.contract), paid = t.paid, debt = Math.max(0, t.debt);
    var today = new Date().toLocaleDateString('ru-RU');
    var comp = company ? company.name : 'Исполнитель';
    var stages = (o.stages || []);
    var lines = stages.length ? stages.map(function (s, i) { var share = Math.round(total / stages.length * 100) / 100; return { name: s.name, amount: i === stages.length - 1 ? Math.round((total - share * (stages.length - 1)) * 100) / 100 : share, done: s.status === 'done' }; })
      : ((o.labor || []).length ? o.labor.map(function (l) { return { name: l.name, amount: n(l.amount), done: true }; }) : [{ name: o.name, amount: total, done: true }]);
    var money = function (v) { return (Math.round((Number(v) || 0) * 100) / 100).toLocaleString('ru-RU') + ' BYN'; };
    var esc = function (s) { return String(s === undefined || s === null ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;'); };
    var titles = { ks2: 'КС-2. Акт о приёмке выполненных работ', ks3: 'КС-3. Справка о стоимости выполненных работ и затрат', act: 'Акт сдачи-приёмки выполненных работ', invoice: 'Счёт на оплату', contract: 'Договор подряда' };
    var body = '';
    var sign = '<div class="sign"><div><b>Исполнитель:</b> ' + esc(comp) + '<div class="line"></div><span>подпись, ФИО</span></div><div><b>Заказчик:</b> ' + esc(o.client || '________________') + '<div class="line"></div><span>подпись, ФИО</span></div></div>';
    if (type === 'ks2' || type === 'act') {
      var rows = lines.map(function (l, i) { return '<tr><td>' + (i + 1) + '</td><td>' + esc(l.name) + (l.done ? '' : ' <i>(в работе)</i>') + '</td><td>—</td><td>1</td><td>' + money(l.amount) + '</td><td>' + money(l.amount) + '</td></tr>'; }).join('');
      body = '<table><tr><th>№</th><th>Наименование работ</th><th>Ед.</th><th>Кол-во</th><th>Цена</th><th>Стоимость</th></tr>' + rows + '<tr class="tot"><td colspan="5">Итого по акту</td><td>' + money(total) + '</td></tr></table>' + '<p>Работы выполнены в полном объёме, замечаний по качеству нет.</p>';
    } else if (type === 'ks3') {
      body = '<p><b>Объект:</b> ' + esc(o.name) + ' · <b>Заказчик:</b> ' + esc(o.client || '—') + ' · <b>Период:</b> ' + esc(o.created || today) + ' — ' + today + '</p>' +
        '<table><tr><th>№</th><th>Наименование объекта</th><th>Сумма выполненных работ, BYN</th></tr><tr><td>1</td><td>' + esc(o.name) + '</td><td>' + money(total) + '</td></tr><tr class="tot"><td colspan="2">Итого</td><td>' + money(total) + '</td></tr></table>' +
        '<p>НДС не облагается. Стоимость выполненных работ и затрат на дату составления справки: ' + money(total) + '.</p>';
    } else if (type === 'invoice') {
      var sum = debt > 0 ? debt : total;
      body = '<p><b>Исполнитель:</b> ' + esc(comp) + '<br><b>Заказчик:</b> ' + esc(o.client || '—') + '<br><b>Объект:</b> ' + esc(o.name) + '</p>' +
        '<table><tr><th>№</th><th>Наименование</th><th>Сумма</th></tr><tr><td>1</td><td>Работы по объекту «' + esc(o.name) + '»</td><td>' + money(total) + '</td></tr>' +
        (paid > 0 ? '<tr><td></td><td>Оплачено ранее</td><td>− ' + money(paid) + '</td></tr>' : '') +
        '<tr class="tot"><td colspan="2">К оплате</td><td>' + money(sum) + '</td></tr></table>' +
        '<p>Оплатить до: ' + (o.payDue ? fmtDate(o.payDue) : 'не позднее ' + today) + '. Назначение платежа: «Оплата работ по объекту ' + esc(o.name) + '».</p>';
    } else {
      body = '<p>г. Минск · ' + today + '</p>' +
        '<p><b>Исполнитель:</b> ' + esc(comp) + ' &nbsp; <b>Заказчик:</b> ' + esc(o.client || '________________') + '</p>' +
        '<p>1. Исполнитель обязуется выполнить работы на объекте «' + esc(o.name) + '» по этапам: ' + esc(lines.map(function (l) { return l.name; }).join(', ')) + '.</p>' +
        '<p>2. Стоимость работ составляет ' + money(total) + '. Порядок оплаты: аванс/оплата по акту выполненных работ.</p>' +
        '<p>3. Сроки: ' + (stages.some(function (s) { return s.due; }) ? esc(stages.map(function (s) { return s.name + (s.due ? ' — до ' + fmtDate(s.due) : ''); }).join('; ')) : 'согласно графику работ') + '.</p>' +
        '<p>4. Работы считаются принятыми после подписания акта сдачи-приёмки.</p>';
    }
    var html = '<!doctype html><html lang="ru"><head><meta charset="utf-8"><title>' + esc(titles[type] || 'Документ') + '</title><style>' +
      '@page{size:A4;margin:14mm}body{font-family:"Times New Roman",serif;font-size:13px;line-height:1.45;color:#000;margin:0}' +
      'h1{font-size:16px;text-align:center;margin:0 0 4px}.sub{text-align:center;font-size:12px;margin-bottom:16px}' +
      'table{width:100%;border-collapse:collapse;margin:10px 0}th,td{border:1px solid #333;padding:5px 6px;text-align:left;font-size:12px}th{background:#eee;font-weight:700;text-align:center}.tot td{font-weight:700}' +
      '.sign{display:flex;gap:30px;margin-top:36px}.sign>div{flex:1}.line{border-bottom:1px solid #000;height:26px;margin-bottom:3px}.sign span{font-size:11px;color:#444}' +
      '.printbtn{position:fixed;top:10px;right:10px;padding:8px 14px;font-size:13px;cursor:pointer}' +
      '.printback{position:fixed;top:10px;left:10px;padding:8px 14px;font-size:13px;cursor:pointer}' +
      '@media screen{body{padding:54px 14px 24px}}' +
      '@media print{.printbtn,.printback{display:none}}' +
      '</style></head><body><button class="printback" type="button">← В приложение</button><button class="printbtn" type="button">Печать / сохранить в PDF</button>' +
      '<h1>' + esc(titles[type] || '') + '</h1><div class="sub">Объект: ' + esc(o.name) + ' · ' + today + '</div>' + body + sign + '</body></html>';
    var nativePrint = !!(window.ImpulseNative && window.ImpulseNative.printPage);
    // Android WebView turns window.open(_blank) into an external browser intent, so on native we render the print view in-place.
    var w = nativePrint ? window : window.open('', '_blank');
    if (!w) { toast('Разрешите всплывающие окна, чтобы открыть документ'); return; }
    w.document.open(); w.document.write(html); w.document.close();
    try { var pb = w.document.querySelector('.printbtn'); if (pb) pb.addEventListener('click', function () { if (nativePrint) window.ImpulseNative.printPage(); else w.print(); }); } catch (e) {}
    try { var bb = w.document.querySelector('.printback'); if (bb) bb.addEventListener('click', function () {
      var nativeApp = !!(window.Capacitor && window.Capacitor.isNativePlatform && window.Capacitor.isNativePlatform());
      if (nativeApp) { w.location.href = '/'; return; }
      try { w.close(); } catch (e) {}
      setTimeout(function () { try { if (w && !w.closed) w.location.href = '/app/index.html'; } catch (e) {} }, 120);
    }); } catch (e) {}
    try { w.focus(); if (!nativePrint) setTimeout(function () { w.print(); }, 500); } catch (e) {}
  }

  function tabObjectTools(o) {
    var link = isBrigade() ? '' : '<div style="margin-top:14px"><button type="button" class="btn small ghost-dark" data-act="tools">Открыть журнал инструментов</button></div>';
    if (!toolsData) return '<div class="stage-top"><b>Инструменты на объекте</b></div><div class="empty">Загрузка…</div>';
    var canEdit = me && (me.role === 'owner' || me.role === 'foreman');
    var ts = (toolsData.tools || []).filter(function (t) { return t.status === 'issued' && t.locationId === o.id; });
    var top = '<div class="stage-top obj-tools-top"><b>Инструменты на объекте</b><span class="obj-tools-meta"><span class="muted">' + ts.length + ' шт.</span>' + (canEdit ? '<button type="button" class="btn small" data-object-add-tool="' + esc(o.id) + '">+ Добавить инструмент</button>' : '') + '</span></div>';
    var tb = ts.length ? '<div class="obj-tool-list">' + ts.map(function (t) {
      var dueLate = t.dueCheck && new Date(t.dueCheck + 'T00:00:00') < today0();
      var due = t.dueCheck ? '<span class="stage-due' + (dueLate ? ' over' : '') + '">' + fmtDate(t.dueCheck) + (dueLate ? ' — просрочена' : '') + '</span>' : '—';
      return '<div class="obj-tool-card"><div class="obj-tool-head"><div><b>' + esc(t.name) + '</b>' + ((t.serial || t.category) ? '<div class="obj-tool-sub">' + [t.serial ? 'S/N ' + esc(t.serial) : '', t.category ? esc(t.category) : ''].filter(Boolean).join(' · ') + '</div>' : '') + '</div>' +
        (canEdit ? '<button type="button" class="btn small ghost-dark" data-object-move-tool="' + t.id + '">Переместить</button>' : '') + '</div>' +
        '<div class="obj-tool-fields"><span><em>У кого</em>' + (t.holder ? esc(t.holder) : '—') + '</span><span><em>Поверка</em>' + due + '</span></div></div>';
    }).join('') + '</div>' : '<div class="empty">На этом объекте инструментов нет.</div>';
    return top + tb + link;
  }

  function tabPhoto(o) {
    var canDel = !isBrigade();
    var grid = (o.photos || []).map(function (p) {
      return '<div class="photo"><img src="' + esc(p.src) + '" alt="' + esc(p.comment || 'Фото объекта') + '" title="Открыть фото" tabindex="0" role="button">' +
        '<div class="cap"><b>' + esc(p.comment || 'Без комментария') + '</b><span>' + esc(p.date) + (p.author ? ' · ' + esc(p.author) : '') + (p.authorPosition ? ' · ' + esc(p.authorPosition) : '') + '</span>' +
        (canDel ? '<button class="del" style="float:right" data-del="photo:' + p.id + '" title="Удалить">×</button>' : '') + '</div></div>';
    }).join('');
    return ((o.photos || []).length ? '<div class="photo-hint">Нажмите на фото, чтобы открыть его крупно</div><div class="photos">' + grid + '</div>' : '<div class="empty">Фотоотчётов пока нет</div>') +
      '<div class="drop" id="drop"><div style="font-weight:700;color:var(--text);margin-bottom:4px">Добавить фото с объекта</div>' +
      '<div>Снимите на телефон или выберите сразу несколько фото — они сожмутся автоматически</div>' +
      '<input id="photoInput" type="file" accept="image/*" multiple style="display:none">' +
      '<div style="margin-top:12px"><button class="btn small" type="button" id="photoBtn">Выбрать фото</button><span id="photoSelectedCount" class="photo-selected-count"></span></div>' +
      '<div id="photoPending" class="photo-pending" hidden></div></div>' +
      '<form class="inline wide" data-form="photocomment" id="pcForm" style="display:none"><input name="comment" placeholder="Комментарий к фото (для всех выбранных)"><button class="btn small" type="submit">Сохранить фото</button></form>';
  }

  function reportView() {
    var tot = { contract: 0, mat: 0, lab: 0, margin: 0, paid: 0, debt: 0 };
    var rows = data.objects.map(function (o) {
      var t = totals(o), st = STATUS[o.status] || STATUS.work;
      tot.contract += n(o.contract); tot.mat += t.mat; tot.lab += t.lab; tot.margin += t.margin; tot.paid += t.paid; tot.debt += t.debt;
      return '<tr><td>' + esc(o.name) + '</td><td>' + esc(o.client) + '</td><td><span class="pill ' + st.cls + '">' + st.label + '</span></td>' +
        '<td class="num">' + money(o.contract) + '</td><td class="num">' + money(t.mat) + '</td><td class="num">' + money(t.lab) + '</td>' +
        '<td class="num"><b>' + money(t.margin) + '</b></td><td class="num">' + pct(t.pct) + '</td>' +
        '<td class="num">' + money(t.paid) + '</td><td class="num">' + money(t.debt) + '</td>' +
        '<td class="num">' + stagesDone(o) + ' / ' + (o.stages || []).length + '</td></tr>';
    }).join('');
    var totalRow = data.objects.length ? '<tr class="total"><td colspan="3">Итого</td><td class="num">' + money(tot.contract) + '</td><td class="num">' + money(tot.mat) + '</td><td class="num">' + money(tot.lab) + '</td><td class="num">' + money(tot.margin) + '</td><td></td><td class="num">' + money(tot.paid) + '</td><td class="num">' + money(tot.debt) + '</td><td></td></tr>' : '';
    return '<button class="back" data-act="report-back">← Все объекты</button>' +
      '<div class="page-head"><div><h1>Отчёт по объектам</h1><p class="sub">' + esc(company ? company.name : '') + ' · ' + new Date().toLocaleDateString('ru-RU') + '</p></div>' +
      '<div class="head-right"><button type="button" class="btn small ghost-dark" data-act="print-report">Печать</button><button type="button" class="btn small" data-act="csv">Скачать CSV</button></div></div>' +
      (data.objects.length ? '<div class="panel"><div class="table-scroll"><table><tr><th>Объект</th><th>Заказчик</th><th>Статус</th><th class="num">Смета</th><th class="num">Материалы</th><th class="num">Бригада</th><th class="num">Маржа</th><th class="num">Маржа %</th><th class="num">Оплачено</th><th class="num">Долг</th><th class="num">Этапы</th></tr>' + rows + totalRow + '</table></div></div>'
        : '<div class="panel"><div class="empty">Пока нет объектов — отчёт пустой.</div></div>') +
      '<div class="panel" style="margin-top:14px"><h2>Импорт объектов из CSV</h2>' +
      '<p class="muted" style="margin:0 0 10px">Файл с колонками <b>Название;Заказчик;Смета;Статус</b> (разделитель ; или ,). Статус: в работе / сдан / пауза — можно не указывать. Материалы, бригада и оплаты в импорт не входят.</p>' +
      '<input type="file" id="csvInput" accept=".csv,text/csv" style="display:none">' +
      '<button type="button" class="btn small ghost-dark" data-act="import-csv">Выбрать CSV-файл</button> ' +
      '<button type="button" class="btn small ghost-dark" data-act="csv-template">Скачать шаблон</button></div>';
  }

  function parseCsv(text) {
    var lines = String(text).replace(/^\uFEFF/, '').split(/\r?\n/).filter(function (l) { return l.trim(); });
    if (!lines.length) return [];
    var delim = lines[0].split(';').length > lines[0].split(',').length ? ';' : ',';
    function splitLine(line) {
      var out = [], cur = '', q = false;
      for (var i = 0; i < line.length; i++) {
        var c = line[i];
        if (c === '"') { if (q && line[i + 1] === '"') { cur += '"'; i++; } else q = !q; }
        else if (c === delim && !q) { out.push(cur.trim()); cur = ''; }
        else cur += c;
      }
      out.push(cur.trim());
      return out;
    }
    var rows = lines.map(splitLine);
    var head = rows[0].map(function (h) { return h.toLowerCase(); });
    function find(re) { for (var i = 0; i < head.length; i++) if (re.test(head[i])) return i; return -1; }
    var iName = find(/назван|объект|name/), iClient = find(/заказчик|client/), iContract = find(/смет|сумм|contract/), iStatus = find(/статус|status/);
    var hasHead = iName >= 0 || iClient >= 0 || iContract >= 0;
    if (iName < 0) iName = 0; if (iClient < 0) iClient = 1; if (iContract < 0) iContract = 2; if (iStatus < 0) iStatus = 3;
    var res = [];
    for (var r = hasHead ? 1 : 0; r < rows.length; r++) {
      var c = rows[r]; if (!c[iName]) continue;
      var sv = (c[iStatus] || '').toLowerCase(), st = 'work';
      if (/сдан|done|заверш/.test(sv)) st = 'done'; else if (/пауз|pause/.test(sv)) st = 'pause';
      res.push({ name: c[iName], client: c[iClient] || '', contract: n(String(c[iContract] || '').replace(/\s/g, '').replace(',', '.')), status: st });
    }
    return res;
  }

  async function importCsv(text) {
    var rows = parseCsv(text);
    if (!rows.length) { toast('В CSV не найдено объектов'); return; }
    var ok = 0, errs = [];
    for (var i = 0; i < rows.length; i++) {
      var p = rows[i];
      try {
        if (mode === 'server') { var r = await api('POST', '/api/objects', p); data.objects.unshift(r.object); }
        else {
          data.objects.unshift({ id: uid(), name: p.name, client: p.client, contract: p.contract, status: p.status, created: new Date().toLocaleDateString('ru-RU'), materials: [], labor: [], payments: [], photos: [], stages: [], createdByName: me.name, createdByPosition: me.position || '' });
        }
        ok++;
      } catch (e) { errs.push(e.message); }
    }
    if (mode === 'demo') lsSet(KEY, JSON.stringify(data));
    render();
    toast('Импортировано: ' + ok + (errs.length ? ' · ошибок: ' + errs.length + ' (' + errs[0] + ')' : ''));
  }

  function downloadCsv() {
    var head = ['Название', 'Заказчик', 'Смета', 'Материалы', 'Бригада', 'Маржа', 'Маржа %', 'Оплачено', 'Долг', 'Этапов готово', 'Этапов всего', 'Статус'];
    var lines = [head.join(';')];
    data.objects.forEach(function (o) {
      var t = totals(o);
      lines.push([o.name, o.client, n(o.contract), Math.round(t.mat), Math.round(t.lab), Math.round(t.margin), t.pct.toFixed(1), Math.round(t.paid), Math.round(t.debt), stagesDone(o), (o.stages || []).length, (STATUS[o.status] || STATUS.work).label]
        .map(function (v) { return '"' + String(v == null ? '' : v).replace(/"/g, '""') + '"'; }).join(';'));
    });
    var blob = new Blob(['\uFEFF' + lines.join('\r\n')], { type: 'text/csv;charset=utf-8' });
    var a = document.createElement('a'); a.href = URL.createObjectURL(blob);
    a.download = 'impulse-otchet-' + new Date().toISOString().slice(0, 10) + '.csv'; a.click();
    setTimeout(function () { URL.revokeObjectURL(a.href); }, 1000);
    toast('Отчёт скачан (CSV)');
  }

  function csvTemplate() {
    var text = '\uFEFFНазвание;Заказчик;Смета;Статус\r\n' +
      'ЖК «Северный», корпус 2 — электрика;ООО «СтройМонтаж»;420000;в работе\r\n' +
      'ТЦ «Галерея» — вентиляция;ИП Ковалёв;280000;в работе\r\n';
    var blob = new Blob([text], { type: 'text/csv;charset=utf-8' });
    var a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = 'impulse-import-shablon.csv'; a.click();
    setTimeout(function () { URL.revokeObjectURL(a.href); }, 1000);
  }

  async function openStaff() {
    try { staffData = await api('GET', '/api/staff'); state.view = 'staff'; render(); }
    catch (e) { toast(e.message); }
  }
  function staffView() {
    var br = (staffData && staffData.brigades) || [], ws = (staffData && staffData.workers) || [];
    var canEdit = me && (me.role === 'owner' || me.role === 'foreman');
    var objName = function (id) { var o = obj(id); return o ? o.name : ''; };
    var opts = '<option value="">Без объекта</option>' + data.objects.map(function (o) { return '<option value="' + o.id + '">' + esc(o.name) + '</option>'; }).join('');
    var membersOf = function (b) { return ws.filter(function (w) { return w.brigadeId === b.id; }); };
    var totalPeople = ws.filter(function (w) { return w.brigadeId && br.some(function (b) { return b.id === w.brigadeId; }); }).length;
    var cards = br.map(function (b) {
      var members = membersOf(b);
      var roster = members.length
        ? '<div class="brigade-roster">' + members.map(function (w) {
            return '<button type="button" class="brigade-member" data-open-brigade="' + b.id + '" title="Открыть состав и контакты"><b>' + esc(w.name) + '</b><small>' + esc(w.role || '—') + (w.qualification ? ' · ' + esc(w.qualification) : '') + '</small></button>';
          }).join('') + '</div>'
        : '<div class="brigade-roster-empty">В составе пока никого нет — добавьте человека в разделе «Люди» и выберите эту бригаду.</div>';
      return '<div class="brigade-card"><div class="brigade-main"><div class="brigade-name">' + esc(b.name) + '</div>' +
        '<div class="muted" style="font-size:12.5px">Бригадир: ' + (b.leader ? esc(b.leader) : 'не указан') + ' · ' + (b.objectId ? esc(objName(b.objectId)) : 'объект не назначен') + '</div></div>' +
        '<div class="brigade-roster-count">В составе: <b>' + members.length + '</b> чел.' + (Number(b.headcount) && Number(b.headcount) !== members.length ? ' · по штату: ' + Number(b.headcount) : '') + '</div>' +
        '<div class="hc"><span class="hc-lbl">По штату</span><button type="button" class="hc-btn" data-hc="-1" data-id="' + b.id + '" title="Убрать одного">−</button><span class="hc-num">' + (Number(b.headcount) || 0) + '</span><button type="button" class="hc-btn" data-hc="1" data-id="' + b.id + '" title="Добавить одного">+</button></div>' +
        (canEdit ? '<button type="button" class="del" data-del-brigade="' + b.id + '" title="Удалить бригаду">×</button>' : '') +
        '<div class="brigade-card-actions"><button type="button" class="btn small ghost-dark" data-open-brigade="' + b.id + '">Состав и телефоны →</button></div>' +
        roster +
        (b.note ? '<div class="muted" style="flex-basis:100%;font-size:12px">' + esc(b.note) + '</div>' : '') + '</div>';
    }).join('') || '<div class="empty">Бригад пока нет.' + (canEdit ? ' Добавьте первую.' : '') + '</div>';

    var rows = ws.map(function (w) {
      var b = br.filter(function (x) { return x.id === w.brigadeId; })[0];
      var brigadeCell = canEdit
        ? '<select class="field brigade-select" data-worker-brigade="' + w.id + '" aria-label="Бригада сотрудника ' + esc(w.name) + '"><option value="">Без бригады</option>' + br.map(function (x) { return '<option value="' + x.id + '"' + (x.id === w.brigadeId ? ' selected' : '') + '>' + esc(x.name) + '</option>'; }).join('') + '</select>'
        : (b ? esc(b.name) : '—');
      return '<tr><td>' + esc(w.name) + '</td><td>' + esc(w.role || '—') + '</td><td class="muted">' + esc(w.phone || '—') + '</td><td>' + brigadeCell + '</td><td>' + esc(w.qualification || '—') + '</td>' +
        (canEdit ? '<td class="num"><button type="button" class="del" data-del-worker="' + w.id + '" title="Удалить">×</button></td>' : '') + '</tr>';
    }).join('');

    return '<button class="back" data-act="staff-back">← Все объекты</button>' +
      '<div class="page-head"><div><h1>Персонал</h1><p class="sub">Бригады и люди компании. Видно полный состав каждой бригады; людей можно переводить между бригадами.</p></div></div>' +
      '<div class="stats"><div class="stat"><div class="lbl">Бригад</div><div class="val">' + br.length + '</div></div><div class="stat"><div class="lbl">Людей в бригадах</div><div class="val">' + totalPeople + '</div></div><div class="stat"><div class="lbl">В списке людей</div><div class="val">' + ws.length + '</div></div></div>' +
      '<h2>Бригады</h2><div class="brigades">' + cards + '</div>' +
      (canEdit ? '<form class="inline staff-form" id="brigadeForm"><input name="name" placeholder="Название бригады" required><input name="leader" placeholder="Бригадир (ФИО)"><input name="headcount" type="number" min="0" max="999" placeholder="Человек"><select class="field" name="objectId">' + opts + '</select><button class="btn small" type="submit">+ Бригада</button></form>' : '') +
      '<h2 style="margin-top:24px">Люди</h2>' +
      (ws.length ? '<div class="panel"><div class="table-scroll"><table><tr><th>Имя</th><th>Должность</th><th>Телефон</th><th>Бригада</th><th>Допуск / квалификация</th>' + (canEdit ? '<th></th>' : '') + '</tr>' + rows + '</table></div></div>' : '<div class="panel"><div class="empty">Список людей пуст.</div></div>') +
      (canEdit ? '<form class="inline worker-form" id="workerForm"><input name="name" placeholder="ФИО работника" required><input name="role" placeholder="Должность (электромонтажник)"><input name="phone" placeholder="Телефон"><select class="field" name="brigadeId"><option value="">Без бригады</option>' + br.map(function (b) { return '<option value="' + b.id + '">' + esc(b.name) + '</option>'; }).join('') + '</select><input name="qualification" placeholder="Допуск, квалификация"><button class="btn small" type="submit">+ Человек</button></form>' : '');
  }

  async function openTools() {
    try { toolsData = await api('GET', '/api/tools'); state.view = 'tools'; render(); if (mode === 'demo') demoMarkStep('tools'); trackEvent('tools_open'); }
    catch (e) { toast(e.message); }
  }
  function toolIssueModal(id) {
    var t = ((toolsData && toolsData.tools) || []).filter(function (x) { return x.id === id; })[0];
    if (!t) return;
    var opts = data.objects.map(function (o) { return '<option value="' + o.id + '"' + (t.locationId === o.id ? ' selected' : '') + '>' + esc(o.name) + '</option>'; }).join('');
    var issued = t.status === 'issued';
    var m = document.createElement('div'); m.className = 'modal';
    m.innerHTML = '<div class="sheet"><h2>' + (issued ? 'Переместить инструмент' : 'Выдать инструмент') + '</h2>' +
      '<div class="muted" style="margin-bottom:10px">' + esc(t.name) + (t.serial ? ' · ' + esc(t.serial) : '') + '</div>' +
      '<form id="toolIssueForm"><div class="field-row"><label class="lbl">На какой объект</label><select class="field" name="objectId" required>' + opts + '</select></div>' +
      '<div class="field-row"><label class="lbl">У кого / бригада (необязательно)</label><input name="holder" value="' + esc(t.holder || '') + '" placeholder="Например, Сергей Ковальчук"></div>' +
      '<div class="actions"><button class="btn ghost-dark" type="button" id="cancelIssue">Отмена</button><button class="btn" type="submit">' + (issued ? 'Переместить' : 'Выдать') + '</button></div></form></div>';
    document.body.appendChild(m);
    var close = function () { m.remove(); };
    m.addEventListener('click', function (e) { if (e.target === m) close(); });
    $('#cancelIssue', m).addEventListener('click', close);
    $('#toolIssueForm', m).addEventListener('submit', async function (e) {
      e.preventDefault(); var fd = new FormData(e.target);
      try {
        await api('POST', '/api/tools/' + id + '/action', { action: 'issue', objectId: fd.get('objectId'), holder: fd.get('holder') });
        close();
        if (state.view === 'obj') { toolsData = await api('GET', '/api/tools'); render(); toast('Инструмент перемещён'); }
        else { await openTools(); toast('Инструмент передан на объект'); }
      }
      catch (err) { toast(err.message); }
    });
  }
  function objectToolAddModal(o) {
    if (!o) return;
    var candidates = ((toolsData && toolsData.tools) || []).filter(function (t) { return t.status === 'stock' || (t.status === 'issued' && t.locationId !== o.id); });
    var existingOpts = candidates.map(function (t) {
      var where = t.status === 'stock' ? 'склад' : (obj(t.locationId) ? obj(t.locationId).name : 'объект не указан');
      return '<option value="' + esc(t.id) + '">' + esc(t.name) + (t.serial ? ' · ' + esc(t.serial) : '') + ' — ' + esc(where) + '</option>';
    }).join('');
    var m = document.createElement('div'); m.className = 'modal';
    m.innerHTML = '<div class="sheet"><h2>Добавить инструмент на объект</h2>' +
      '<div class="muted" style="margin-bottom:10px">' + esc(o.name) + '</div>' +
      '<form id="objectToolAddForm">' +
      (candidates.length ? '<div class="field-row"><label class="lbl">Из журнала инструментов</label><select class="field" name="existingId" id="objectToolExisting"><option value="">— Новый инструмент —</option>' + existingOpts + '</select></div>' : '') +
      '<div id="objectToolNewFields">' +
      '<div class="field-row"><label class="lbl">Название инструмента</label><input name="name" required placeholder="Например, перфоратор"></div>' +
      '<div class="field-row"><label class="lbl">Серийный номер</label><input name="serial" placeholder="Необязательно"></div>' +
      '<div class="field-row"><label class="lbl">Категория</label><input name="category" placeholder="Перфоратор, лазерный уровень…"></div>' +
      '<div class="field-row"><label class="lbl">Следующая поверка</label><input name="dueCheck" type="date"></div></div>' +
      '<div class="field-row"><label class="lbl">У кого / бригада (необязательно)</label><input name="holder" placeholder="Например, Сергей Ковальчук"></div>' +
      '<div class="actions"><button class="btn ghost-dark" type="button" id="cancelObjectToolAdd">Отмена</button><button class="btn" type="submit">Добавить на объект</button></div></form></div>';
    document.body.appendChild(m);
    var close = function () { m.remove(); };
    m.addEventListener('click', function (e) { if (e.target === m) close(); });
    $('#cancelObjectToolAdd', m).addEventListener('click', close);
    var sel = $('#objectToolExisting', m), newFields = $('#objectToolNewFields', m);
    if (sel) sel.addEventListener('change', function () {
      var ex = !!sel.value;
      if (newFields) newFields.style.display = ex ? 'none' : '';
      var ni = newFields && newFields.querySelector('[name="name"]'); if (ni) ni.required = !ex;
    });
    $('#objectToolAddForm', m).addEventListener('submit', async function (e) {
      e.preventDefault(); var fd = new FormData(e.target), btn = e.target.querySelector('button[type="submit"]');
      if (btn) btn.disabled = true;
      try {
        var exId = fd.get('existingId') || '';
        if (exId) {
          await api('POST', '/api/tools/' + exId + '/action', { action: 'issue', objectId: o.id, holder: fd.get('holder') || '' });
        } else {
          var r = await api('POST', '/api/tools', { name: fd.get('name'), serial: fd.get('serial') || '', category: fd.get('category') || '', dueCheck: fd.get('dueCheck') || '' });
          await api('POST', '/api/tools/' + r.tool.id + '/action', { action: 'issue', objectId: o.id, holder: fd.get('holder') || '' });
        }
        close(); toolsData = await api('GET', '/api/tools'); render(); toast('Инструмент добавлен на объект');
      } catch (err) { if (btn) btn.disabled = false; toast(err.message); }
    });
  }

  function toolsView() {
    var ts = (toolsData && toolsData.tools) || [];
    var canEdit = me && (me.role === 'owner' || me.role === 'foreman');
    var stMap = { stock: ['В наличии', 'green'], issued: ['Выдан', 'amber'], repair: ['В ремонте', 'amber'], written: ['Списан', 'gray'] };
    var objOpts = '<option value="">Склад</option>' + data.objects.map(function (o) { return '<option value="' + o.id + '">' + esc(o.name) + '</option>'; }).join('');
    var atStock = ts.filter(function (t) { return t.status === 'stock'; }).length;
    var issued = ts.filter(function (t) { return t.status === 'issued'; }).length;
    var overdue = ts.filter(function (t) { return t.dueCheck && t.status !== 'written' && new Date(t.dueCheck + 'T00:00:00') < today0(); }).length;

    var rows = ts.map(function (t) {
      var sm = stMap[t.status] || stMap.stock;
      var loc = t.locationId ? (obj(t.locationId) ? esc(obj(t.locationId).name) : '—') : (t.status === 'issued' ? '— не указан' : 'Склад');
      var dueLate = t.dueCheck && t.status !== 'written' && new Date(t.dueCheck + 'T00:00:00') < today0();
      var due = t.dueCheck ? '<span class="stage-due' + (dueLate ? ' over' : '') + '">' + fmtDate(t.dueCheck) + (dueLate ? ' — просрочена поверка' : '') + '</span>' : '—';
      var acts = '';
      if (canEdit) {
        if (t.status === 'stock') acts += '<button type="button" class="btn small ghost-dark" data-tool-act="' + t.id + '|issue">Выдать</button><button type="button" class="btn small ghost-dark" data-tool-act="' + t.id + '|repair">В ремонт</button>';
        if (t.status === 'issued') acts += '<button type="button" class="btn small ghost-dark" data-tool-act="' + t.id + '|issue">Переместить</button><button type="button" class="btn small ghost-dark" data-tool-act="' + t.id + '|return">Вернуть</button>';
        if (t.status === 'repair' || t.status === 'written') acts += '<button type="button" class="btn small ghost-dark" data-tool-act="' + t.id + '|restore">В работу</button>';
        if (t.status !== 'written') acts += '<button type="button" class="btn small danger" data-tool-act="' + t.id + '|writeoff">Списать</button>';
        acts += '<button type="button" class="del" data-del-tool="' + t.id + '" title="Удалить">×</button>';
      }
      return '<tr><td><b>' + esc(t.name) + '</b>' + ((t.serial || t.category) ? '<div class="muted" style="font-size:12px">' + [t.serial ? 'S/N ' + esc(t.serial) : '', t.category ? esc(t.category) : ''].filter(Boolean).join(' · ') + '</div>' : '') + byLine(t.createdByName || (t.history && t.history[0] && t.history[0].by), t.createdByPosition || (t.history && t.history[0] && t.history[0].byPosition)) + '</td>' +
        '<td>' + loc + (t.holder ? '<div class="muted" style="font-size:12px">у ' + esc(t.holder) + '</div>' : '') + '</td>' +
        '<td><span class="pill ' + sm[1] + '">' + sm[0] + '</span></td><td>' + due + '</td>' +
        (canEdit ? '<td><div class="tool-actions">' + acts + '</div></td>' : '') + '</tr>';
    }).join('');

    return '<button class="back" data-act="tools-back">← Все объекты</button>' +
      '<div class="page-head"><div><h1>Инструменты</h1><p class="sub">Кто взял, где лежит, когда следующая поверка и что списано.</p></div></div>' +
      '<div class="stats"><div class="stat"><div class="lbl">Всего</div><div class="val">' + ts.length + '</div></div><div class="stat"><div class="lbl">На складе</div><div class="val">' + atStock + '</div></div><div class="stat"><div class="lbl">На объектах</div><div class="val">' + issued + (overdue ? ' · поверка: ' + overdue : '') + '</div></div></div>' +
      (function () {
        var g = data.objects.map(function (o) { var it = ts.filter(function (t) { return t.status === 'issued' && t.locationId === o.id; }); if (!it.length) return ''; return '<div class="invoice-row"><div><b>' + esc(o.name) + '</b><div class="muted">' + it.map(function (t) { return esc(t.name) + (t.holder ? ' — ' + esc(t.holder) : ''); }).join('; ') + '</div></div><span class="pill amber">' + it.length + ' инстр.</span></div>'; }).filter(Boolean).join('');
        return g ? '<h2 style="margin-top:16px">Инструменты на объектах</h2><div class="panel">' + g + '</div>' : '';
      })() +
      (ts.length ? '<div class="panel"><div class="table-scroll"><table><tr><th>Инструмент</th><th>Где / у кого</th><th>Статус</th><th>Поверка</th>' + (canEdit ? '<th></th>' : '') + '</tr>' + rows + '</table></div></div>' : '<div class="panel"><div class="empty">Инструментов пока нет.</div></div>') +
      (canEdit ? '<form class="inline tools-form" id="toolForm"><input name="name" placeholder="Название инструмента" required><input name="serial" placeholder="Серийный номер"><input name="category" placeholder="Категория (перфоратор, лазерный уровень…)"><input name="dueCheck" type="date" title="Следующая поверка"><button class="btn small" type="submit">+ Инструмент</button></form>' : '');
  }

  async function openTasks() {
    try { tasksData = await api('GET', '/api/tasks'); writeOfflineCache(); state.view = 'tasks'; render(); if (mode === 'demo') demoMarkStep('tasks'); trackEvent('tasks_open'); }
    catch (e) {
      if (e.offline && tasksData && tasksData.tasks) { offline = true; state.view = 'tasks'; render(); }
      else toast(e.message);
    }
  }
  function tasksView() {
    var ts = (tasksData && tasksData.tasks) || [];
    var canEdit = me && (me.role === 'owner' || me.role === 'foreman');
    var stMap = { new: ['Новая', 'gray'], doing: ['В работе', 'amber'], done: ['Готово', 'green'] };
    var rank = { new: 0, doing: 1, done: 2 };
    var sorted = ts.slice().sort(function (x, y) {
      if ((rank[x.status] || 0) !== (rank[y.status] || 0)) return (rank[x.status] || 0) - (rank[y.status] || 0);
      return String(x.due || '9999').localeCompare(String(y.due || '9999'));
    });
    var overdue = ts.filter(function (t) { return t.status !== 'done' && t.due && new Date(t.due + 'T00:00:00') < today0(); }).length;
    var objOpts = '<option value="">Без объекта</option>' + data.objects.map(function (o) { return '<option value="' + o.id + '">' + esc(o.name) + '</option>'; }).join('');
    var cards = sorted.map(function (t) {
      var sm = stMap[t.status] || stMap.new;
      var isOver = t.status !== 'done' && t.due && new Date(t.due + 'T00:00:00') < today0();
      var next = t.status === 'new' ? ['doing', 'Взять в работу'] : t.status === 'doing' ? ['done', 'Готово'] : ['new', 'Вернуть в новые'];
      return '<div class="task-row"><div class="task-main"><div class="task-title">' + esc(t.title) + '</div>' +
        '<div class="muted" style="font-size:12.5px">' + (t.objectId && obj(t.objectId) ? esc(obj(t.objectId).name) : 'без объекта') + (t.assignee ? ' · ' + esc(t.assignee) : ' · исполнитель не указан') + (t.due ? ' · до <span class="' + (isOver ? 'stage-due over' : 'stage-due') + '">' + fmtDate(t.due) + (isOver ? ' — просрочено' : '') + '</span>' : '') + '</div>' +
        (t.createdBy ? '<div class="muted" style="font-size:12px">Добавил: ' + esc(t.createdBy) + (t.createdByPosition ? ' · ' + esc(t.createdByPosition) : '') + (t.statusBy ? ' · статус: ' + esc(t.statusBy) : '') + '</div>' : '') +
        (t.note ? '<div class="muted" style="font-size:12px">' + esc(t.note) + '</div>' : '') + '</div>' +
        '<span class="pill ' + sm[1] + '">' + sm[0] + '</span>' +
        '<div class="task-actions"><button type="button" class="btn small ghost-dark" data-task-next="' + t.id + '|' + next[0] + '">' + next[1] + '</button>' +
        (canEdit ? '<button type="button" class="del" data-del-task="' + t.id + '" title="Удалить">×</button>' : '') + '</div></div>';
    }).join('') || '<div class="empty">Задач пока нет.' + (canEdit ? ' Поставьте первую.' : '') + '</div>';

    return '<button class="back" data-act="tasks-back">← Все объекты</button>' +
      '<div class="page-head"><div><h1>Задачи</h1><p class="sub">Что сделать, на каком объекте, кто отвечает и до какого срока.</p></div></div>' +
      '<div class="stats"><div class="stat"><div class="lbl">Всего</div><div class="val">' + ts.length + '</div></div><div class="stat"><div class="lbl">В работе</div><div class="val">' + ts.filter(function (t) { return t.status === 'doing'; }).length + '</div></div><div class="stat"><div class="lbl">Просрочено</div><div class="val' + (overdue ? ' red' : '') + '">' + overdue + '</div></div></div>' +
      '<div class="tasks">' + cards + '</div>' +
      (canEdit ? '<form class="inline tasks-form" id="taskForm"><input name="title" placeholder="Что нужно сделать" required><select class="field" name="objectId">' + objOpts + '</select><input name="assignee" placeholder="Кто отвечает (имя / бригада)"><input name="due" type="date" title="Срок"><button class="btn small" type="submit">+ Задача</button></form>' : '');
  }

  async function openStock() {
    try { stockData = await api('GET', '/api/stock'); state.view = 'stock'; render(); if (mode === 'demo') demoMarkStep('stock'); trackEvent('stock_open'); }
    catch (e) { toast(e.message); }
  }
  function stockView() {
    var items = (stockData && stockData.items) || [], mov = (stockData && stockData.movements) || [];
    var canEdit = me && (me.role === 'owner' || me.role === 'foreman');
    var total = items.reduce(function (s, i) { return s + (Number(i.qty) || 0) * (Number(i.price) || 0); }, 0);
    var mtype = { in: ['Приход', 'green'], writeoff: ['Списание на объект', 'amber'], defect: ['Брак', 'red'] };
    var itemOpts = '<option value="">Материал со склада</option>' + items.filter(function (i) { return Number(i.qty) > 0; }).map(function (i) { return '<option value="' + i.id + '">' + esc(i.name) + ' — ' + i.qty + ' ' + esc(i.unit || '') + '</option>'; }).join('');
    var objOpts = '<option value="">Объект</option>' + data.objects.map(function (o) { return '<option value="' + o.id + '">' + esc(o.name) + '</option>'; }).join('');
    var unitOpts = ['шт', 'м', 'кг', 'л', 'компл', 'уп'].map(function (u) { return '<option value="' + u + '">' + u + '</option>'; }).join('');

    var rows = items.map(function (i) {
      return '<tr><td><b>' + esc(i.name) + '</b></td><td>' + esc(i.unit || 'шт') + '</td><td class="num">' + (Number(i.qty) || 0) + '</td><td class="num">' + money(i.price) + '</td><td class="num">' + money((Number(i.qty) || 0) * (Number(i.price) || 0)) + '</td>' +
        (canEdit ? '<td class="num">' + (Number(i.qty) > 0 ? '<button type="button" class="btn small ghost-dark" data-stock-defect="' + i.id + '">В брак</button>' : '') + '</td>' : '') + '</tr>';
    }).join('');
    var mrows = mov.slice(0, 30).map(function (m) {
      var mt = mtype[m.type] || [m.type, 'gray'];
      return '<tr><td>' + new Date(m.at).toLocaleString('ru-RU') + '</td><td><span class="pill ' + mt[1] + '">' + mt[0] + '</span></td><td>' + esc(m.itemName) + '</td><td class="num">' + m.qty + ' ' + esc(m.unit || '') + '</td><td class="num">' + money(m.amount || 0) + '</td><td>' + (m.objectName ? esc(m.objectName) : '—') + '</td><td>' + esc(m.by || '') + '</td></tr>';
    }).join('');

    return '<button class="back" data-act="stock-back">← Все объекты</button>' +
      '<div class="page-head"><div><h1>Склад материалов</h1><p class="sub">Приход, остаток, списание на объект. Списание сразу попадает в затраты объекта.</p></div></div>' +
      '<div class="stats"><div class="stat"><div class="lbl">Позиций</div><div class="val">' + items.length + '</div></div><div class="stat"><div class="lbl">Остаток на складе</div><div class="val">' + money(total) + '</div></div><div class="stat"><div class="lbl">Движений</div><div class="val">' + mov.length + '</div></div></div>' +
      (items.length ? '<div class="panel"><div class="table-scroll"><table><tr><th>Материал</th><th>Ед.</th><th class="num">Остаток</th><th class="num">Цена</th><th class="num">Сумма</th>' + (canEdit ? '<th></th>' : '') + '</tr>' + rows + '</table></div></div>' : '<div class="panel"><div class="empty">Склад пуст. Оформите приход первым.</div></div>') +
      (canEdit ? '<h2 style="margin-top:20px">Приход на склад</h2><form class="inline stock-in-form" id="stockInForm"><input name="name" placeholder="Материал: кабель, щиток, грунтовка…" required><select class="field" name="unit">' + unitOpts + '</select><input name="qty" type="number" min="0" step="0.001" placeholder="Кол-во" required><input name="price" type="number" min="0" step="0.01" placeholder="Цена за ед."><button class="btn small" type="submit">+ Приход</button></form>' +
      '<h2 style="margin-top:20px">Списание на объект</h2><form class="inline stock-out-form" id="stockOutForm"><select class="field" name="itemId" required>' + itemOpts + '</select><select class="field" name="objectId" required>' + objOpts + '</select><input name="qty" type="number" min="0" step="0.001" placeholder="Сколько списать" required><button class="btn small" type="submit">Списать</button></form>' : '') +
      '<h2 style="margin-top:24px">Журнал движений</h2>' +
      (mov.length ? '<div class="panel"><div class="table-scroll"><table><tr><th>Когда</th><th>Операция</th><th>Материал</th><th class="num">Кол-во</th><th class="num">Сумма</th><th>Объект</th><th>Кто</th></tr>' + mrows + '</table></div></div>' : '<div class="panel"><div class="empty">Движений пока нет.</div></div>');
  }

  async function openDocs() {
    try { docsData = await api('GET', '/api/docs'); state.view = 'docs'; render(); }
    catch (e) { toast(e.message); }
  }
  function docsView() {
    var ds = (docsData && docsData.docs) || [];
    var canEdit = me && (me.role === 'owner' || me.role === 'foreman');
    var ot = ds.filter(function (d) { return d.tag === 'Охрана труда'; });
    var unread = ot.filter(function (d) { return !(d.acks || []).some(function (a) { return a.userId === me.id; }); }).length;
    var tagOpts = ['Охрана труда', 'Регламент', 'Смета', 'Прочее'].map(function (t) { return '<option value="' + t + '">' + t + '</option>'; }).join('');
    var cards = ds.map(function (d) {
      var acked = (d.acks || []).some(function (a) { return a.userId === me.id; });
      var myAck = (d.acks || []).filter(function (a) { return a.userId === me.id; })[0];
      var tagCls = d.tag === 'Охрана труда' ? 'amber' : 'gray';
      return '<div class="doc-card"><div class="doc-head"><span class="pill ' + tagCls + '">' + esc(d.tag || 'Прочее') + '</span><span class="doc-title">' + esc(d.title) + '</span>' +
        (canEdit ? '<button type="button" class="del" data-del-doc="' + d.id + '" title="Удалить документ">×</button>' : '') + '</div>' +
        '<div class="doc-body">' + esc(d.body || '').replace(/\n/g, '<br>') + '</div>' +
        '<div class="doc-foot">' + (acked ? '<span class="pill green">Вы ознакомлены · ' + new Date(myAck.at).toLocaleDateString('ru-RU') + '</span>' : '<button type="button" class="btn small" data-ack="' + d.id + '">Ознакомлен</button>') +
        '<span class="muted">Ознакомились: ' + (d.acks || []).length + '</span></div></div>';
    }).join('') || '<div class="empty">Документов пока нет.' + (canEdit ? ' Добавьте первый — например, инструкцию по охране труда.' : '') + '</div>';

    return '<button class="back" data-act="docs-back">← Все объекты</button>' +
      '<div class="page-head"><div><h1>База знаний</h1><p class="sub">Инструкции по охране труда, регламенты и документы. Отмечайте ознакомление — это фиксируется по каждому сотруднику.</p></div></div>' +
      '<div class="stats"><div class="stat"><div class="lbl">Документов</div><div class="val">' + ds.length + '</div></div><div class="stat"><div class="lbl">Охрана труда</div><div class="val">' + ot.length + '</div></div><div class="stat"><div class="lbl">Вы не ознакомлены</div><div class="val' + (unread ? ' red' : '') + '">' + unread + '</div></div></div>' +
      '<input id="docsSearch" type="search" placeholder="Поиск по названию, тегу или тексту…" style="max-width:420px;margin-bottom:12px">' +
      '<div class="docs" id="docsList">' + cards + '</div>' +
      (canEdit ? '<form class="docs-form" id="docForm"><input name="title" placeholder="Название документа" required><select class="field" name="tag">' + tagOpts + '</select><button class="btn small" type="submit">+ Документ</button><textarea name="body" placeholder="Текст инструкции, регламента или ссылка…"></textarea></form>' : '');
  }

  async function openApi() { try { priceData = await api('GET', '/api/apikeys'); state.view = 'api'; render(); } catch (e) { toast(e.message); } }
  function apiView() {
    var keys = (priceData && priceData.keys) || [];
    var rows = keys.map(function (k) {
      return '<tr><td>' + esc(k.name) + '</td><td><code style="font-family:var(--m);font-size:11px">' + esc(k.key) + '</code></td><td>' + new Date(k.createdAt).toLocaleDateString('ru-RU') + '</td><td>' + (k.lastUsed ? new Date(k.lastUsed).toLocaleString('ru-RU') : '—') + '</td><td><button type="button" class="del" data-api-del="' + k.id + '">×</button></td></tr>';
    }).join('');
    return '<button class="back" data-act="api-back">← Все объекты</button>' +
      '<div class="page-head"><div><h1>API для интеграций</h1><p class="sub">Тариф «Сеть». Передайте ключ в заголовке <code>X-API-Key</code> — получите объекты и сводку в JSON.</p></div></div>' +
      '<div class="panel"><div class="muted" style="font-size:13px">Примеры для 1С и других систем:<br><code>GET /api/v1/objects</code> — объекты с суммой сметы, затратами, маржой, оплатами и долгом.<br><code>GET /api/v1/summary</code> — сводка по компании и филиалам.<br><code>GET /api/v1/objects/:id</code> — полная карточка объекта: этапы, материалы, работы, оплаты.<br><code>POST /api/v1/objects/:id/payments</code> — добавить оплату из 1С (с <code>externalId</code> — без дублей).<br><code>POST /api/v1/objects/:id/materials</code> — добавить материал из 1С (с <code>externalId</code> — без дублей).<br><code>GET /api/v1/prices</code> и <code>POST /api/v1/prices</code> — номенклатура и цены из 1С в справочник.</div></div>' +
      '<form class="inline" id="apiKeyForm"><input name="name" placeholder="Название ключа, напр. «1С»" required><button class="btn small" type="submit">+ Создать ключ</button></form>' +
      (rows ? '<div class="panel"><div class="table-scroll"><table><tr><th>Название</th><th>Ключ</th><th>Создан</th><th>Последний запрос</th><th></th></tr>' + rows + '</table></div></div>' : '<div class="panel"><div class="empty">Ключей пока нет.</div></div>');
  }

  function integrationsView() {
    return '<button class="back" data-act="integrations-back">← Все объекты</button>' +
      '<div class="page-head"><div><h1>Интеграции и обмен</h1><p class="sub">Выгрузка для 1С и МойСклад, импорт банковской выписки. Для двустороннего обмена — API на тарифе «Сеть».</p></div></div>' +
      '<div class="panel"><h2 style="margin-top:0">1С</h2><p class="muted">Экспорт объектов и затрат в CSV — открывается в Excel и загружается в 1С.</p><button type="button" class="btn small" data-act="export-1c">Скачать CSV для 1С</button>' +
      '<div class="auth-hint" style="margin-top:12px"><b>Двусторонний обмен через API (тариф «Сеть»).</b> 1С может читать объекты (<code>GET /api/v1/objects</code>, <code>GET /api/v1/objects/:id</code>), передавать оплаты и материалы (<code>POST /api/v1/objects/:id/payments</code>, <code>POST /api/v1/objects/:id/materials</code>) и обновлять номенклатуру/цены (<code>GET/POST /api/v1/prices</code>). Ключ создаётся в разделе «API», передаётся в заголовке <code>X-API-Key</code>; для защиты от дублей используйте <code>externalId</code>.</div>' +
      '<div class="auth-hint" style="margin-top:8px"><b>Заявки сайта → 1С/CRM.</b> Задайте на сервере <code>LEADS_WEBHOOK_URL</code> (и при желании <code>LEADS_WEBHOOK_SECRET</code>) — каждая новая заявка с лендинга отправится POST-запросом с JSON <code>{ event: "lead.created", lead }</code>; секрет придёт в заголовке <code>X-Impulse-Secret</code>.</div></div>' +
      '<div class="panel"><h2 style="margin-top:0">МойСклад</h2><p class="muted">Номенклатура из материалов объектов: наименование, единица, последняя цена.</p><button type="button" class="btn small" data-act="export-ms">Скачать CSV номенклатуры</button></div>' +
      '<div class="panel"><h2 style="margin-top:0">Банк</h2><p class="muted">Импорт банковской выписки CSV: колонки с датой, суммой и назначением. Отрицательная сумма — расход, положительная — поступление. Записи попадут в ДДС.</p><input type="file" id="bankImport" accept=".csv"><div class="muted" id="bankImportMsg" style="margin-top:6px"></div></div>';
  }

  function downloadText(name, text, mime) {
    var blob = new Blob(['\uFEFF' + text], { type: (mime || 'text/csv') + ';charset=utf-8' });
    var link = document.createElement('a'); link.href = URL.createObjectURL(blob); link.download = name; document.body.appendChild(link); link.click(); link.remove();
    setTimeout(function () { URL.revokeObjectURL(link.href); }, 2000);
  }

  async function openAudit() { try { auditData = await api('GET', '/api/audit'); state.view = 'audit'; render(); } catch (e) { toast(e.message); } }
  function auditView() {
    var ents = (auditData && auditData.entries) || [];
    var rows = ents.map(function (x) { return '<tr><td>' + new Date(x.at).toLocaleString('ru-RU') + '</td><td>' + esc(x.userName || '—') + (x.userPosition ? '<div class="muted" style="font-size:11.5px">' + esc(x.userPosition) + '</div>' : '') + '</td><td>' + esc(ROLE_LABEL[x.role] || x.role || '') + '</td><td>' + esc(x.title || ((x.method || '') + ' ' + (x.path || ''))) + '</td></tr>'; }).join('');
    var tfa = me && me.telegramChatId ? (me.twofa ? 'Двухфакторный вход включён' : 'Двухфакторный вход выключен') : 'Чтобы включить 2FA, укажите Telegram chat ID в профиле.';
    return '<button class="back" data-act="audit-back">← Все объекты</button>' +
      '<div class="page-head"><div><h1>Безопасность и журнал действий</h1><p class="sub">Кто и что менял в компании. Вход ограничен: 5 неверных паролей — блокировка на 10 минут.</p></div></div>' +
      '<div class="panel" style="margin-bottom:14px"><h2>Приёмка этапов заказчиком</h2><p class="muted" style="margin:0 0 10px">Если включено, заказчик в своём кабинете может принять выполненный этап или оставить замечание с фото. По умолчанию выключено.</p><span class="pill ' + (clientAcceptance ? 'green' : 'gray') + '">' + (clientAcceptance ? 'Включена' : 'Выключена') + '</span> <button type="button" class="btn small ' + (clientAcceptance ? 'danger' : '') + '" data-act="client-acceptance-toggle">' + (clientAcceptance ? 'Выключить приёмку' : 'Включить приёмку') + '</button></div>' +
      '<div class="panel"><div class="muted" style="font-size:13px;margin-bottom:8px">' + esc(tfa) + '</div><button type="button" class="btn small" data-act="twofa-toggle">' + (me && me.twofa ? 'Выключить 2FA' : 'Включить 2FA') + '</button>' +
      ' <button type="button" class="btn small ghost-dark" data-act="export-data">Скачать данные (JSON)</button> <button type="button" class="btn small danger" data-act="delete-company">Удалить компанию</button></div>' +
      (rows ? '<div class="panel"><div class="table-scroll"><table><tr><th>Когда</th><th>Кто</th><th>Роль</th><th>Действие</th></tr>' + rows + '</table></div></div>' : '<div class="panel"><div class="empty">Записей пока нет.</div></div>');
  }

  var CHANGE_LABELS = {
    material_add: 'Добавлен материал', labor_add: 'Добавлена работа бригады', payment_add: 'Добавлена оплата', stage_add: 'Добавлен этап',
    photo_add: 'Добавлены фото', task_add: 'Создана задача', task_status: 'Изменён статус задачи', tool_add: 'Добавлен инструмент',
    tool_action: 'Действие с инструментом', stock_in: 'Приход на склад', stock_writeoff: 'Списание на объект', stock_defect: 'Списание в брак',
    object_create: 'Создан объект', object_edit: 'Изменён объект'
  };
  function demoHistoryEntries(objectId) {
    var all = (window.impulseEvents ? window.impulseEvents() : []), out = [];
    all.forEach(function (e) {
      if (e.mode !== 'demo' || !CHANGE_LABELS[e.n]) return;
      var m = e.m || {};
      if (objectId && m.objectId !== objectId) return;
      var title = CHANGE_LABELS[e.n], parts = [];
      if (m.name) parts.push('«' + m.name + '»');
      if (m.title) parts.push('«' + m.title + '»');
      if (m.amount !== undefined && m.amount !== null) parts.push(String(m.amount));
      if (m.count) parts.push(m.count + ' шт.');
      if (m.status) parts.push('статус: ' + m.status);
      if (parts.length) title += ' ' + parts.join(' · ');
      out.push({ at: e.t, title: title, userName: me ? me.name : 'Демо-пользователь', userPosition: me ? (me.position || '') : '', role: me ? me.role : 'owner', objectId: m.objectId || '' });
    });
    return out.reverse();
  }
  function historyRow(x) {
    var who = x.userName || '—'; if (x.userPosition) who += ' · ' + x.userPosition;
    var role = ROLE_LABEL[x.role] || x.role || '';
    var title = x.title || (((x.method || '') + ' ' + (x.path || '')).trim() || 'Действие');
    var dt = x.at ? new Date(x.at).toLocaleString('ru-RU') : '';
    return '<div class="history-row"><div class="history-when">' + esc(dt) + '</div><div class="history-main"><b>' + esc(title) + '</b><div class="muted">Кто: ' + esc(who) + (role && !x.userPosition ? ' · ' + esc(role) : '') + '</div></div></div>';
  }
  async function openHistory() {
    closeDrawer();
    if (mode === 'demo') { state.view = 'history'; render(); return; }
    try { auditData = await api('GET', '/api/audit'); state.view = 'history'; render(); } catch (e) { toast(e.message); }
  }
  function historyView() {
    var entries = mode === 'demo' ? demoHistoryEntries() : ((auditData && auditData.entries) || []);
    var rows = entries.map(historyRow).join('');
    return '<button class="back" data-act="history-back">← Все объекты</button>' +
      '<div class="page-head"><div><h1>История изменений</h1><p class="sub">Кто добавлял и менял данные. ' + (mode === 'demo' ? 'В демо-режиме история хранится в этом браузере.' : 'Последние 300 действий компании.') + '</p></div></div>' +
      (rows ? '<div class="panel"><div class="history-list">' + rows + '</div></div>' : '<div class="panel"><div class="empty">Изменений пока нет. Добавьте материал, оплату, этап, задачу или фото — здесь появится автор и время.</div></div>');
  }
  async function loadObjectHistory(oid) {
    objHistoryFor = oid;
    if (mode === 'demo') { objHistory = demoHistoryEntries(oid); if (state.view === 'obj' && state.tab === 'history') render(); return; }
    try { var d = await api('GET', '/api/audit?objectId=' + encodeURIComponent(oid)); objHistory = d.entries || []; }
    catch (e) { objHistory = []; toast(e.message); }
    if (state.view === 'obj' && state.tab === 'history') render();
  }
  function tabHistory(o) {
    var entries = (objHistoryFor === o.id && Array.isArray(objHistory)) ? objHistory : [];
    var hint = mode === 'demo'
      ? 'В демо-аккаунте автор изменений — ' + esc(me ? me.name : 'Демо') + (me && me.position ? ' (' + esc(me.position) + ')' : '') + '.'
      : 'Здесь отображаются добавления и изменения по этому объекту.';
    return '<div class="obj-history"><p class="muted" style="margin-top:0;font-size:13px">' + hint + '</p>' +
      (entries.length ? '<div class="history-list">' + entries.map(historyRow).join('') + '</div>' : '<div class="empty">По этому объекту ещё нет записей. Добавьте материал, оплату, этап или фото — здесь появится, кто это сделал.</div>') + '</div>';
  }

  async function openTrash() { try { trashData = await api('GET', '/api/trash'); state.view = 'trash'; render(); } catch (e) { toast(e.message); } }
  function trashView() {
    var items = (trashData && trashData.items) || [];
    var labels = { object: 'Объект', task: 'Задача', doc: 'Документ', tool: 'Инструмент', brigade: 'Бригада', worker: 'Сотрудник', cash: 'Операция ДДС', shift: 'Смена', advance: 'Аванс', price: 'Цена', photo: 'Фото', subitem: 'Строка объекта' };
    var rows = items.map(function (x) {
      return '<div class="invoice-row"><div><b>' + esc(x.label) + '</b><div class="muted">' + (labels[x.kind] || x.kind) + ' · удалено ' + new Date(x.at).toLocaleString('ru-RU') + ' · ' + esc(x.by || '') + '</div></div><div class="head-right"><button type="button" class="btn small" data-trash-restore="' + x.id + '">Вернуть</button><button type="button" class="btn small danger" data-trash-del="' + x.id + '">Удалить навсегда</button></div></div>';
    }).join('');
    return '<button class="back" data-act="trash-back">← Все объекты</button>' +
      '<div class="page-head"><div><h1>Корзина</h1><p class="sub">Удалённые записи можно вернуть. Удалять и восстанавливать может только владелец.</p></div></div>' +
      (items.length ? rows : '<div class="panel"><div class="empty">Корзина пуста.</div></div>');
  }

  async function openCash() { try { cashData = await api('GET', '/api/cash'); state.view = 'cash'; render(); } catch (e) { toast(e.message); } }
  function cashView() {
    var d = cashData || { entries: [], balance: 0, income: 0, expense: 0 };
    var entries = d.entries || [];
    var rows = entries.map(function (e) {
      var on = e.objectName || (e.objectId && obj(e.objectId) ? obj(e.objectId).name : '');
      return '<tr><td>' + esc(e.date || '') + '</td><td><span class="pill ' + (e.type === 'in' ? 'green' : 'red') + '">' + (e.type === 'in' ? 'Поступление' : 'Расход') + '</span></td><td>' + esc(e.category || '') + '</td><td>' + (on ? esc(on) : '—') + (e.supplier ? ' · ' + esc(e.supplier) : '') + '</td><td>' + esc(e.note || '') + '</td><td class="num">' + money(e.amount) + '</td><td>' + (e.derived ? '' : '<button type="button" class="del" data-cash-del="' + e.id + '" title="Удалить">×</button>') + '</td></tr>';
    }).join('');
    var objOpts = '<option value="">Без объекта</option>' + data.objects.map(function (o) { return '<option value="' + o.id + '">' + esc(o.name) + '</option>'; }).join('');
    return '<button class="back" data-act="cash-back">← Все объекты</button>' +
      '<div class="page-head"><div><h1>ДДС — движение денег</h1><p class="sub">Поступления от заказчиков и ручные операции: оплаты поставщикам, зарплаты, прочее. Остаток — по всем операциям.</p></div></div>' +
      '<div class="stats"><div class="stat"><div class="lbl">Остаток на счету</div><div class="val' + (d.balance < 0 ? ' red' : '') + '">' + money(d.balance) + '</div></div><div class="stat"><div class="lbl">Поступления</div><div class="val green">' + money(d.income) + '</div></div><div class="stat"><div class="lbl">Расходы</div><div class="val red">' + money(d.expense) + '</div></div></div>' +
      '<form class="inline cash-form" id="cashForm"><select class="field" name="type"><option value="in">Поступление</option><option value="out">Расход</option></select><input name="category" placeholder="Статья: поставщик, зарплата…" required><input name="amount" type="number" min="0.01" step="0.01" placeholder="Сумма" required><input name="date" type="date" value="' + new Date().toISOString().slice(0, 10) + '"><input name="supplier" placeholder="Поставщик / кому"><select class="field" name="objectId">' + objOpts + '</select><input name="note" placeholder="Комментарий"><button class="btn small" type="submit">+ Операция</button></form>' +
      (rows ? '<div class="panel"><div class="table-scroll"><table><tr><th>Дата</th><th>Тип</th><th>Статья</th><th>Объект / контрагент</th><th>Комментарий</th><th class="num">Сумма</th><th></th></tr>' + rows + '</table></div></div>' : '<div class="panel"><div class="empty">Операций пока нет.</div></div>');
  }

  async function openDashboard() { try { cashData = await api('GET', '/api/cash'); } catch (e) {} state.view = 'dashboard'; render(); }
  function dashboardView() {
    var today = new Date().toISOString().slice(0, 10);
    var plan = 0, fact = 0, paid = 0, debt = 0, overdue = 0;
    var list = data.objects.map(function (o) {
      var t = totals(o), contract = n(o.contract);
      plan += contract; fact += t.cost; paid += t.paid; debt += t.debt;
      if (o.payDue && o.payDue < today && t.debt > 0) overdue += t.debt;
      return { o: o, t: t, contract: contract };
    }).sort(function (x, y) { return (y.contract - y.t.cost) - (x.contract - x.t.cost); });
    var rows = list.map(function (x) {
      var t = x.t;
      return '<tr><td><b>' + esc(x.o.name) + '</b><div class="muted">' + esc(x.o.client || '') + '</div></td><td class="num">' + money(x.contract) + '</td><td class="num">' + money(t.cost) + '</td><td class="num" style="color:' + (t.margin >= 0 ? 'var(--green)' : 'var(--red)') + '">' + money(t.margin) + ' <span class="muted">' + pct(t.pct) + '</span></td><td class="num">' + money(t.paid) + '</td><td class="num"' + (t.debt > 0 ? ' style="color:var(--red)"' : '') + '>' + money(t.debt) + '</td></tr>';
    }).join('');
    var debtors = list.filter(function (x) { return x.t.debt > 0; }).sort(function (x, y) { return y.t.debt - x.t.debt; }).map(function (x) {
      var late = x.o.payDue && x.o.payDue < today;
      return '<div class="invoice-row"><div><b>' + esc(x.o.client || '—') + '</b> · ' + esc(x.o.name) + '<div class="muted">' + (x.o.payDue ? 'срок оплаты ' + fmtDate(x.o.payDue) : 'срок оплаты не указан') + '</div></div><span class="pill ' + (late ? 'red' : 'amber') + '">' + money(x.t.debt) + '</span></div>';
    }).join('');
    var bal = cashData ? cashData.balance : 0;
    var brs = {}; list.forEach(function (x) { var bn = x.o.branch || 'Без филиала'; brs[bn] = brs[bn] || { n: 0, plan: 0, fact: 0, debt: 0 }; brs[bn].n++; brs[bn].plan += x.contract; brs[bn].fact += x.t.cost; brs[bn].debt += x.t.debt; });
    var branchRows = Object.keys(brs).map(function (bn) { var b = brs[bn]; return '<tr><td><b>' + esc(bn) + '</b></td><td class="num">' + b.n + '</td><td class="num">' + money(b.plan) + '</td><td class="num">' + money(b.fact) + '</td><td class="num" style="color:' + (b.plan - b.fact >= 0 ? 'var(--green)' : 'var(--red)') + '">' + money(b.plan - b.fact) + '</td><td class="num">' + money(b.debt) + '</td></tr>'; }).join('');
    return '<button class="back" data-act="dashboard-back">← Все объекты</button>' +
      '<div class="page-head"><div><h1>Дашборд прибыльности</h1><p class="sub">План — сметы. Факт — материалы и бригада. Кто платит, кто должен и где деньги.</p></div>' +
      (me.role === 'owner' ? '<div class="head-right"><button type="button" class="btn small ghost-dark" data-act="cash">ДДС →</button><button type="button" class="btn small ghost-dark" data-act="audit">Безопасность</button><button type="button" class="btn small ghost-dark" data-act="integrations">Интеграции</button></div>' : '') + '</div>' +
      '<div class="stats"><div class="stat"><div class="lbl">План (сметы)</div><div class="val">' + money(plan) + '</div></div>' +
      '<div class="stat"><div class="lbl">Факт затрат</div><div class="val">' + money(fact) + '</div></div>' +
      '<div class="stat"><div class="lbl">Маржа</div><div class="val ' + (plan - fact >= 0 ? 'green' : 'red') + '">' + money(plan - fact) + '</div></div>' +
      '<div class="stat"><div class="lbl">Оплачено</div><div class="val">' + money(paid) + '</div></div>' +
      '<div class="stat"><div class="lbl">Должны нам</div><div class="val ' + (debt > 0 ? 'amber' : 'green') + '">' + money(debt) + '</div></div>' +
      '<div class="stat"><div class="lbl">Остаток на счету</div><div class="val' + (bal < 0 ? ' red' : '') + '">' + money(bal) + '</div></div></div>' +
      '<div class="plan-warning' + (overdue > 0 ? ' red' : '') + '"><b>Кассовый разрыв (просроченная дебиторка): ' + money(overdue) + '</b><span> — долги заказчиков, у которых срок оплаты уже прошёл. Дебиторка всего: ' + money(debt) + '.</span></div>' +
      '<h2 style="margin-top:18px">План / факт по объектам</h2>' +
      (rows ? '<div class="panel"><div class="table-scroll"><table><tr><th>Объект</th><th class="num">Смета</th><th class="num">Факт</th><th class="num">Маржа</th><th class="num">Оплачено</th><th class="num">Долг</th></tr>' + rows + '</table></div></div>' : '<div class="panel"><div class="empty">Нет объектов.</div></div>') +
      '<h2 style="margin-top:20px">Сводка по филиалам</h2>' + (Object.keys(brs).length > 1 || (Object.keys(brs).length === 1 && Object.keys(brs)[0] !== 'Без филиала') ? '<div class="panel"><div class="table-scroll"><table><tr><th>Филиал</th><th class="num">Объектов</th><th class="num">План</th><th class="num">Факт</th><th class="num">Маржа</th><th class="num">Долг</th></tr>' + branchRows + '</table></div></div>' : '<div class="panel"><div class="empty">Укажите филиал в карточке объекта — здесь появится сводка по филиалам.</div></div>') +
      '<h2 style="margin-top:20px">Кто должен</h2>' +
      (debtors ? '<div class="panel">' + debtors + '</div>' : '<div class="panel"><div class="empty">Долгов нет — все заказчики оплатили.</div></div>');
  }

  async function openPayroll() { try { payrollData = await api('GET', '/api/payroll'); state.view = 'payroll'; render(); } catch (e) { toast(e.message); } }
  function payrollView() {
    var sh = (payrollData && payrollData.shifts) || [], ad = (payrollData && payrollData.advances) || [], workers = (payrollData && payrollData.workers) || [];
    var summary = {};
    function S(nm) { if (!summary[nm]) summary[nm] = { acc: 0, adv: 0, hours: 0 }; return summary[nm]; }
    sh.forEach(function (x) { var s = S(x.workerName); s.acc += n(x.amount); s.hours += n(x.hours); });
    ad.forEach(function (x) { var s = S(x.workerName); s.adv += n(x.amount); });
    var sumRows = Object.keys(summary).sort().map(function (nm) {
      var s = summary[nm], rest = s.acc - s.adv;
      return '<tr><td><b>' + esc(nm) + '</b></td><td class="num">' + s.hours + '</td><td class="num">' + money(s.acc) + '</td><td class="num">' + money(s.adv) + '</td><td class="num" style="color:' + (rest > 0 ? 'var(--amber)' : 'var(--muted)') + '">' + money(rest) + '</td></tr>';
    }).join('');
    var shiftRows = sh.slice().sort(function (x, y) { return String(y.date).localeCompare(String(x.date)); }).map(function (x) {
      return '<tr><td>' + esc(x.date || '') + '</td><td>' + esc(x.workerName) + '</td><td>' + (x.kind === 'piece' ? 'Сдельно' : 'Почасово') + '</td><td class="num">' + (x.kind === 'piece' ? '—' : (n(x.hours) + ' ч × ' + money(x.rate))) + '</td><td class="num">' + money(x.amount) + '</td><td>' + esc(x.note || '') + '</td><td><button type="button" class="del" data-shift-del="' + x.id + '">×</button></td></tr>';
    }).join('');
    var advRows = ad.slice().sort(function (x, y) { return String(y.date).localeCompare(String(x.date)); }).map(function (x) {
      return '<tr><td>' + esc(x.date || '') + '</td><td>' + esc(x.workerName) + '</td><td class="num">' + money(x.amount) + '</td><td>' + esc(x.note || '') + '</td><td><button type="button" class="del" data-adv-del="' + x.id + '">×</button></td></tr>';
    }).join('');
    var names = workers.map(function (w) { return w.name; });
    Object.keys(summary).forEach(function (nm) { if (names.indexOf(nm) < 0) names.push(nm); });
    var dl = '<datalist id="workersList">' + names.map(function (nm) { return '<option value="' + esc(nm) + '">'; }).join('') + '</datalist>';
    var today = new Date().toISOString().slice(0, 10);
    return '<button class="back" data-act="payroll-back">← Все объекты</button>' + dl +
      '<div class="page-head"><div><h1>Табель и зарплаты</h1><p class="sub">Смены по часам или сдельно, авансы и расчёт «к выплате» по каждому сотруднику.</p></div></div>' +
      '<h2>Итоги по сотрудникам</h2>' +
      (sumRows ? '<div class="panel"><div class="table-scroll"><table><tr><th>Сотрудник</th><th class="num">Часы</th><th class="num">Начислено</th><th class="num">Авансы</th><th class="num">К выплате</th></tr>' + sumRows + '</table></div></div>' : '<div class="panel"><div class="empty">Смен пока нет — добавьте первую ниже.</div></div>') +
      '<h2 style="margin-top:18px">Смена</h2>' +
      '<form class="inline shift-form" id="shiftForm"><input name="date" type="date" value="' + today + '" required><input name="workerName" list="workersList" placeholder="Сотрудник" required><select class="field" name="kind"><option value="hour">Почасово</option><option value="piece">Сдельно</option></select><input name="hours" type="number" min="0" step="0.01" placeholder="Часы"><input name="rate" type="number" min="0" step="0.01" placeholder="Ставка/час"><input name="amount" type="number" min="0" step="0.01" placeholder="Сдельно, BYN"><input name="note" placeholder="Комментарий"><button class="btn small" type="submit">+ Смена</button></form>' +
      (shiftRows ? '<div class="panel"><div class="table-scroll"><table><tr><th>Дата</th><th>Сотрудник</th><th>Вид</th><th class="num">Расчёт</th><th class="num">Сумма</th><th>Комментарий</th><th></th></tr>' + shiftRows + '</table></div></div>' : '') +
      '<h2 style="margin-top:18px">Аванс</h2>' +
      '<form class="inline advance-form" id="advanceForm"><input name="date" type="date" value="' + today + '" required><input name="workerName" list="workersList" placeholder="Сотрудник" required><input name="amount" type="number" min="0.01" step="0.01" placeholder="Сумма аванса" required><input name="note" placeholder="Комментарий"><button class="btn small" type="submit">+ Аванс</button></form>' +
      (advRows ? '<div class="panel"><div class="table-scroll"><table><tr><th>Дата</th><th>Сотрудник</th><th class="num">Сумма</th><th>Комментарий</th><th></th></tr>' + advRows + '</table></div></div>' : '');
  }

  async function openPrices() { try { priceData = await api('GET', '/api/prices'); state.view = 'prices'; render(); } catch (e) { toast(e.message); } }
  function pricesView() {
    var list = (priceData && priceData.prices) || [];
    var sorted = list.slice().sort(function (x, y) { return String(y.date).localeCompare(String(x.date)); });
    var names = {}; list.forEach(function (x) { names[(x.name || '').toLowerCase()] = 1; });
    var rows = sorted.map(function (x) {
      return '<tr><td>' + esc(x.date || '') + '</td><td><b>' + esc(x.name) + '</b></td><td>' + esc(x.unit || '') + '</td><td class="num">' + money(x.price) + '</td><td>' + esc(x.supplier || '—') + '</td><td>' + esc(x.note || '') + '</td><td><button type="button" class="del" data-price-del="' + x.id + '">×</button></td></tr>';
    }).join('');
    return '<button class="back" data-act="prices-back">← Все объекты</button>' +
      '<div class="page-head"><div><h1>Справочник материалов</h1><p class="sub">История цен поставщиков: кто, когда и по какой цене предлагал материал.</p></div></div>' +
      '<div class="stats"><div class="stat"><div class="lbl">Позиций</div><div class="val">' + Object.keys(names).length + '</div></div><div class="stat"><div class="lbl">Записей истории</div><div class="val">' + list.length + '</div></div></div>' +
      '<form class="inline price-form" id="priceForm"><input name="name" placeholder="Материал" required><input name="unit" value="шт" placeholder="Ед."><input name="price" type="number" min="0.01" step="0.01" placeholder="Цена" required><input name="supplier" placeholder="Поставщик"><input name="date" type="date" value="' + new Date().toISOString().slice(0, 10) + '"><input name="note" placeholder="Комментарий"><button class="btn small" type="submit">+ Цена</button></form>' +
      (rows ? '<div class="panel"><div class="table-scroll"><table><tr><th>Дата</th><th>Материал</th><th>Ед.</th><th class="num">Цена</th><th>Поставщик</th><th>Комментарий</th><th></th></tr>' + rows + '</table></div></div>' : '<div class="panel"><div class="empty">Записей нет — добавьте первую цену.</div></div>');
  }

  function openProfile() {
    if (mode !== 'server' || !me) return;
    var pfn = me.firstName || String(me.name || '').split(' ')[0] || '';
    var pln = me.lastName || String(me.name || '').split(' ').slice(1).join(' ') || '';
    var m = document.createElement('div'); m.className = 'modal';
    m.innerHTML = '<div class="sheet"><h2>Профиль</h2><form id="profileForm">' +
      '<div class="field-row"><label class="lbl">Имя</label><input name="firstName" value="' + esc(pfn) + '" required autocomplete="given-name"></div>' +
      '<div class="field-row"><label class="lbl">Фамилия</label><input name="lastName" value="' + esc(pln) + '" required autocomplete="family-name"></div>' +
      '<div class="field-row"><label class="lbl">Должность</label><input name="position" value="' + esc(me.position || '') + '" required placeholder="Прораб, директор, менеджер" autocomplete="organization-title"></div>' +
      '<div class="field-row"><label class="lbl">Телефон (логин) — ' + (me.phoneVerified ? 'подтверждён' : 'не подтверждён') + '</label><input value="' + esc(me.phone) + '" disabled></div>' +
      '<div class="field-row"><label class="lbl">Telegram chat ID для уведомлений</label><input name="telegramChatId" inputmode="numeric" value="' + esc(me.telegramChatId || '') + '" placeholder="например, 123456789">' +
      '<div class="auth-hint" style="margin-top:4px">Напишите @userinfobot в Telegram — он пришлёт ваш числовой ID. Пустое поле — уведомления выключены.</div>' +
      '<button type="button" class="btn small ghost-dark" id="tgTest" style="margin-top:8px">Отправить тестовое сообщение</button></div>' +
      '<div class="auth-hint" style="margin-bottom:10px">Роль: ' + (ROLE_LABEL[me.role] || me.role) + '. Чтобы сменить пароль, заполните оба поля ниже. Иначе оставьте пустыми.</div>' +
      '<div class="field-row"><label class="lbl">Текущий пароль</label><input name="currentPassword" type="password" autocomplete="current-password"></div>' +
      '<div class="field-row"><label class="lbl">Новый пароль</label><input name="newPassword" type="password" minlength="6" placeholder="минимум 8 символов" autocomplete="new-password"></div>' +
      '<div class="field-row" style="border-top:1px solid var(--line);padding-top:12px"><label class="lbl">Коды восстановления</label>' +
      '<div class="auth-hint" style="margin-bottom:8px">Нужны, если забудете пароль. Каждый код одноразовый; новые коды заменяют старые.</div>' +
      '<button type="button" class="btn small ghost-dark" id="genRecovery">Сгенерировать 5 кодов</button>' +
      '<div id="recoveryOut" style="margin-top:10px"></div></div>' +
      '<div class="actions"><button class="btn ghost-dark" type="button" id="cancelProfile">Отмена</button><button class="btn" type="submit">Сохранить</button></div></form></div>';
    document.body.appendChild(m);
    var close = function () { m.remove(); };
    m.addEventListener('click', function (e) { if (e.target === m) close(); });
    $('#cancelProfile', m).addEventListener('click', close);
    $('#tgTest', m).addEventListener('click', async function () {
      var cid = String($('[name="telegramChatId"]', m).value || '').trim();
      try { await api('POST', '/api/telegram/test', { chatId: cid }); toast('Сообщение отправлено в Telegram'); }
      catch (err) { toast(err.message); }
    });
    $('#genRecovery', m).addEventListener('click', async function () {
      try {
        var rr = await api('POST', '/api/recovery-codes');
        $('#recoveryOut', m).innerHTML = '<div class="recovery-codes">' + rr.codes.map(function (c) { return '<code>' + c + '</code>'; }).join('') + '</div>' +
          '<div class="auth-hint" style="margin:8px 0">Сохраните коды в надёжном месте. Показываются один раз.</div>' +
          '<button type="button" class="btn small ghost-dark" id="copyRecovery">Скопировать коды</button>';
        $('#copyRecovery', m).addEventListener('click', function () {
          if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(rr.codes.join('\n')).then(function () { toast('Коды скопированы'); });
          else prompt('Скопируйте коды', rr.codes.join(', '));
        });
      } catch (err) { toast(err.message); }
    });
    $('#profileForm', m).addEventListener('submit', async function (e) {
      e.preventDefault();
      var fd = new FormData(e.target);
      var payload = { firstName: fd.get('firstName'), lastName: fd.get('lastName'), position: fd.get('position'), telegramChatId: String(fd.get('telegramChatId') || '').trim() };
      if (fd.get('newPassword')) { payload.currentPassword = fd.get('currentPassword') || ''; payload.newPassword = fd.get('newPassword'); }
      try {
        var r = await api('POST', '/api/account', payload);
        me = r.user; close(); syncHeader(); toast('Профиль сохранён');
      } catch (err) { toast(err.message); }
    });
  }

  /* ---------------- команда (владелец) ---------------- */
  async function openTeam() {
    try { team = await api('GET', '/api/team'); state.view = 'team'; render(); }
    catch (e) { toast(e.message); }
  }
  function teamView() {
    var users = (team.users || []).map(function (u) {
      return '<tr><td>' + esc(u.name) + (u.id === me.id ? ' <span class="muted">(вы)</span>' : '') + '</td><td>' + esc(u.position || '—') + '</td><td class="muted">' + esc(u.phone) + '</td><td>' + (ROLE_LABEL[u.role] || u.role) + '</td>' +
        '<td class="num">' + (u.id === me.id ? '' : '<button type="button" class="del" data-remove-user="' + u.id + '" title="Удалить сотрудника">×</button>') + '</td></tr>';
    }).join('');
    var inv = (team.invites || []).map(function (i) {
      return '<div class="invite-row"><span class="invite-code">' + esc(i.code) + '</span><span class="pill ' + (i.role === 'foreman' ? 'amber' : 'gray') + '">' + (ROLE_LABEL[i.role] || i.role) + '</span>' +
        '<button type="button" class="btn small ghost-dark" data-copy="' + esc(i.code) + '">Скопировать</button>' +
        '<button type="button" class="btn small ghost-dark" data-revoke="' + esc(i.code) + '">Отозвать</button></div>';
    }).join('');
    var invitePanel = hasMod('team')
      ? '<div class="panel" style="margin-top:14px"><h2>Пригласить сотрудника</h2>' +
        '<p class="muted" style="margin:0 0 12px">Создайте код и отправьте его сотруднику. Он зарегистрируется по коду и попадёт в вашу компанию.</p>' +
        '<form id="teamForm" class="inline wide"><select class="field" name="role"><option value="foreman">Прораб — видит деньги и ведёт объекты</option><option value="brigade">Бригада — только фотоотчёты</option><option value="viewer">Только чтение — смотрит, но не меняет (тариф «Сеть»)</option></select><button class="btn small" type="submit">Создать код</button></form>' +
        '<div id="inviteList" style="margin-top:14px">' + (inv || '<div class="empty">Активных кодов нет</div>') + '</div></div>'
      : '<div class="panel" style="margin-top:14px"><h2>Доступ заказчика</h2><p class="muted">На любом тарифе — 1 бесплатный аккаунт заказчика (только просмотр). Приглашение создаётся в карточке объекта кнопкой «Доступ заказчика».</p><div id="inviteList" style="margin-top:14px">' + (inv || '<div class="empty">Активных кодов нет</div>') + '</div></div>';
    return '<button class="back" data-act="team-back">← Все объекты</button>' +
      '<div class="page-head"><div><h1>Команда</h1><p class="sub">Сотрудники компании «' + esc(company ? company.name : '') + '»</p></div></div>' +
      '<div class="panel"><table><tr><th>Имя</th><th>Должность</th><th>Телефон</th><th>Роль</th><th></th></tr>' + users + '</table></div>' + invitePanel;
  }

  function assistantNorm(v) { return String(v || '').toLowerCase().replace(/ё/g, 'е').replace(/[^a-zа-я0-9]+/g, ' ').trim(); }
  function assistantObjectLink(o) { return '<button type="button" class="assist-link" data-assist-open="' + esc(o.id) + '">Открыть «' + esc(o.name) + '» →</button>'; }
  function assistantFindObject(q) {
    var stop = { 'сколько': 1, 'заработал': 1, 'заработала': 1, 'заработали': 1, 'заработать': 1, 'прибыль': 1, 'прибыли': 1, 'маржа': 1, 'маржи': 1, 'маржальность': 1, 'объект': 1, 'объекте': 1, 'объекту': 1, 'по': 1, 'на': 1, 'где': 1, 'какой': 1, 'какая': 1, 'какие': 1, 'у': 1, 'в': 1, 'для': 1 };
    var words = assistantNorm(q).split(/\s+/).filter(function (w) { return w.length >= 2 && !stop[w]; });
    var best = null, bestScore = 0;
    (data.objects || []).forEach(function (o) {
      var n = assistantNorm(o.name), toks = n.split(/\s+/), sc = 0;
      words.forEach(function (w) {
        if (toks.indexOf(w) >= 0) { sc += 3; return; }
        var stem = w.length >= 5 ? w.slice(0, 5) : (w.length >= 4 ? w.slice(0, 4) : w);
        if (stem.length >= 4 && n.indexOf(stem) >= 0) { sc += 2; return; }
        if (w.length >= 4 && toks.some(function (t) { return t.indexOf(w) === 0 || w.indexOf(t) === 0; })) sc += 1;
      });
      if (sc > bestScore) { best = o; bestScore = sc; }
    });
    return best;
  }
  function assistantAnomalyEvents() {
    var ev = (notifData && notifData.events) || [];
    return ev.filter(function (e) { return String(e.kind || '').indexOf('anomaly_') === 0; });
  }
  function assistantOverdue() {
    var t0 = today0(), out = [];
    (data.objects || []).forEach(function (o) {
      var parts = [];
      (o.stages || []).forEach(function (s) { if (s.status !== 'done' && s.due && new Date(s.due + 'T00:00:00') < t0) parts.push('этап «' + esc(s.name) + '» — до ' + esc(fmtDate(s.due))); });
      var tt = totals(o);
      if (tt.debt > 0 && o.payDue && new Date(o.payDue + 'T00:00:00') < t0) parts.push('долг заказчика ' + money(tt.debt) + ' — срок ' + esc(fmtDate(o.payDue)) + ' прошёл');
      ((tasksData && tasksData.tasks) || []).forEach(function (t) { if (t.objectId === o.id && t.status !== 'done' && t.due && new Date(t.due + 'T00:00:00') < t0) parts.push('задача «' + esc(t.title) + '» — до ' + esc(fmtDate(t.due))); });
      if (parts.length) out.push('<div class="assist-item"><b>' + esc(o.name) + '</b><ul>' + parts.map(function (x) { return '<li>' + x + '</li>'; }).join('') + '</ul>' + assistantObjectLink(o) + '</div>');
    });
    var toolsOver = ((toolsData && toolsData.tools) || []).filter(function (t) { return t.status !== 'written' && t.dueCheck && new Date(t.dueCheck + 'T00:00:00') < t0; });
    var extra = toolsOver.length ? '<div class="assist-item"><b>Инструменты</b><ul>' + toolsOver.map(function (t) { return '<li>' + esc(t.name) + ' — поверка ' + esc(fmtDate(t.dueCheck)) + '</li>'; }).join('') + '</ul></div>' : '';
    if (!out.length && !extra) return '<div class="empty">Просрочек нет: этапы, задачи, оплаты и поверки в порядке.</div>';
    return '<p class="assist-sum">Просрочено по <b>' + out.length + '</b> объект' + (out.length === 1 ? 'у' : 'ам') + '.</p>' + out.join('') + extra;
  }
  function assistantEarnings(q) {
    var o = assistantFindObject(q);
    if (!o) {
      var sum = (data.objects || []).reduce(function (s, x) { return s + totals(x).margin; }, 0);
      var list = (data.objects || []).map(function (x) { return '<div class="assist-item"><b>' + esc(x.name) + '</b> — маржа ' + money(totals(x).margin) + ' ' + assistantObjectLink(x) + '</div>'; }).join('');
      return '<p class="assist-sum">Объект не распознан. Прибыль (маржа) по всем объектам: <b>' + money(sum) + '</b>.</p>' + list;
    }
    var t = totals(o);
    return '<div class="assist-item"><b>' + esc(o.name) + '</b><p class="assist-sum">Заработал <b style="color:' + (t.margin >= 0 ? 'var(--green)' : 'var(--red)') + '">' + money(t.margin) + '</b> маржи · ' + pct(t.pct) + '</p><div class="muted">Смета ' + money(o.contract) + ' · материалы ' + money(t.mat) + ' · бригада ' + money(t.lab) + ' · оплачено ' + money(t.paid) + ' · долг ' + money(t.debt) + '</div>' + assistantObjectLink(o) + '</div>';
  }
  function assistantOverspend() {
    var blocks = [];
    (data.objects || []).forEach(function (o) {
      var t = totals(o), lines = [], mb = Number(o.matBudget) || 0, mm = Number(o.marginMin) || 0;
      if (mb > 0 && t.mat > mb) lines.push('материалы: факт ' + money(t.mat) + ' при лимите ' + money(mb) + ' — перерасход +' + money(t.mat - mb));
      if (mm > 0 && t.pct < mm) lines.push('маржа ' + pct(t.pct) + ' ниже минимальной ' + mm + '%');
      (o.stages || []).forEach(function (s) { var b = Number(s.budget) || 0; if (b > 0) { var f = stageFact(o, s.id); if (f.total > b) lines.push('этап «' + esc(s.name) + '»: факт ' + money(f.total) + ' при лимите ' + money(b) + ' — перерасход +' + money(f.total - b)); } });
      if (lines.length) blocks.push('<div class="assist-item"><b>' + esc(o.name) + '</b><ul>' + lines.map(function (x) { return '<li>' + x + '</li>'; }).join('') + '</ul>' + assistantObjectLink(o) + '</div>');
    });
    return blocks.length ? '<p class="assist-sum">Найдено превышений: <b>' + blocks.length + '</b>.</p>' + blocks.join('') : '<div class="empty">Перерасхода и превышений лимитов не найдено.</div>';
  }
  function assistantAnomalies() {
    var ae = assistantAnomalyEvents();
    if (!ae.length) return '<div class="empty">Резких отклонений пока не зафиксировано. Аномалия появится при росте материалов на 20% и более (от 500 BYN за изменение) или падении маржи на 5 п.п. и более.</div>';
    var html = ae.slice(0, 12).map(function (e) { var o = obj(e.objectId || ''); return '<div class="assist-item anomaly"><b>' + esc(e.text) + '</b><div class="muted">' + esc(new Date(e.at).toLocaleString('ru-RU')) + '</div>' + (o ? assistantObjectLink(o) : '') + '</div>'; }).join('');
    return '<p class="assist-sum">Аномалий: <b>' + ae.length + '</b>.</p>' + html;
  }
  function assistantSummary() {
    var objs = data.objects || [], contract = 0, margin = 0;
    objs.forEach(function (o) { var t = totals(o); contract += t.contract; margin += t.margin; });
    var rows = objs.slice().sort(function (a, b) { return totals(b).margin - totals(a).margin; }).slice(0, 8).map(function (o) { var t = totals(o); return '<div class="assist-item"><b>' + esc(o.name) + '</b> — маржа ' + money(t.margin) + ' · ' + pct(t.pct) + ' ' + assistantObjectLink(o) + '</div>'; }).join('');
    return '<p class="assist-sum">Объектов: <b>' + objs.length + '</b> · сметы ' + money(contract) + ' · маржа ' + money(margin) + '</p>' + rows;
  }
  function answerAssistant(q) {
    var qn = assistantNorm(q);
    if (/просроч|дедлайн|горит|задолж/.test(qn)) return assistantOverdue();
    if (/аномал|резк|падени|рост расход/.test(qn)) return assistantAnomalies();
    if (/сколько.*(заработ|прибыл|марж)|заработ|прибыл|маржа|маржальн/.test(qn)) return assistantEarnings(q);
    if (/перерасход|лимит|бюджет/.test(qn)) return assistantOverspend();
    if (/итог|сводк|обзор|дела|коротко/.test(qn)) return assistantSummary();
    return '<div class="empty">Не понял вопрос. Примеры: «Что просрочено?», «Сколько заработал ЖК Северный?», «Где перерасход?», «Какие аномалии?»</div>';
  }
  function askAssistant(q) { q = String(q || '').trim(); if (!q) return; assistantQuery = q; assistantAnswer = answerAssistant(q); render(); }
  async function openAssistant() {
    state.view = 'assistant'; render();
    try { if (hasMod('tasks')) tasksData = await api('GET', '/api/tasks'); } catch (e) {}
    try { if (hasMod('tools')) toolsData = await api('GET', '/api/tools'); } catch (e) {}
    try { notifData = await api('GET', '/api/notifications'); } catch (e) {}
    render();
  }
  function canQuickActions() { return mode === 'demo' || (mode === 'server' && me && (me.role === 'owner' || me.role === 'foreman')); }
  async function quickAction(k) {
    closeDrawer();
    trackEvent('quick_action', { action: k });
    if (k === 'object') { newObjectModal(); return; }
    var opener = k === 'task' ? openTasks : k === 'stock' ? openStock : openTools;
    var sel = k === 'task' ? '#taskForm input[name="title"]' : k === 'stock' ? '#stockInForm input[name="name"]' : '#toolForm input[name="name"]';
    await opener();
    var f = $(sel);
    if (f) { try { f.scrollIntoView({ block: 'center' }); f.focus(); } catch (e) {} }
  }
  function quickActionsModal() {
    var items = [['object', 'Новый объект', 'Название, заказчик, смета'], ['task', 'Поставить задачу', 'Кто отвечает и срок'], ['stock', 'Оприходовать материал', 'Приход на склад'], ['tool', 'Добавить инструмент', 'Серийный номер и поверка']];
    var m = document.createElement('div'); m.className = 'modal';
    m.innerHTML = '<div class="sheet"><h2>Быстрое действие</h2><p class="muted" style="margin:0 0 12px">Частые операции в один клик.</p>' +
      '<div class="quick-grid">' + items.map(function (x) { return '<button type="button" class="quick-opt" data-qact="' + x[0] + '"><b>' + x[1] + '</b><small>' + x[2] + '</small></button>'; }).join('') + '</div>' +
      '<div class="actions"><button class="btn ghost-dark" type="button" id="quickCancel">Отмена</button></div></div>';
    document.body.appendChild(m);
    m.addEventListener('click', function (e) { if (e.target === m) m.remove(); });
    var qc = $('#quickCancel', m); if (qc) qc.addEventListener('click', function () { m.remove(); });
    $$('[data-qact]', m).forEach(function (b) { b.addEventListener('click', function () { var k = b.getAttribute('data-qact'); m.remove(); quickAction(k); }); });
  }
  function assistantView() {
    var suggestions = ['Что просрочено?', 'Сколько заработал ЖК Северный?', 'Где перерасход?', 'Какие аномалии?'];
    return '<button class="back" data-act="assistant-back">← Все объекты</button>' +
      '<div class="page-head"><div><h1>Помощник</h1><p class="sub">Спросите о сроках, прибыли и перерасходе.</p></div></div>' +
      '<div class="panel"><form class="assistant-form" data-assistant-form><input name="q" value="' + esc(assistantQuery) + '" placeholder="Например: где перерасход?" autocomplete="off"><button class="btn" type="submit">Спросить</button></form>' +
      '<div class="assist-chips">' + suggestions.map(function (s) { return '<button type="button" class="chip" data-assist-ask="' + esc(s) + '">' + esc(s) + '</button>'; }).join('') + '</div>' +
      (assistantAnswer ? '<div class="assistant-answer">' + assistantAnswer + '</div>' : '') +
      '</div>' +
      '<div class="panel" style="margin-top:14px"><h2>Предупреждения об аномалиях</h2>' + assistantAnomalies() + '</div>';
  }
  async function openNotifications() {
    try {
      notifData = await api('GET', '/api/notifications'); state.view = 'notifications'; notifUnread = 0; render();
      try { await api('POST', '/api/notifications/read'); } catch (e) {}
    } catch (e) { toast(e.message); }
  }
  function notificationsView() {
    var n = notifData || { reminders: [], events: [] };
    var rem = n.reminders || [], ev = n.events || [];
    var evHtml = ev.map(function (x) {
      var dt = x.at ? new Date(x.at).toLocaleString('ru-RU') : '';
      return '<div class="notif-item' + (x.read ? '' : ' unread') + '"><div><b>' + esc(x.text) + '</b><div class="muted">' + esc(dt) + (x.kind === 'client_review' ? ' · приёмка этапа' : '') + '</div></div></div>';
    }).join('');
    return '<button class="back" data-act="notifications-back">← Все объекты</button>' +
      '<div class="page-head"><div><h1>Уведомления</h1><p class="sub">Сроки оплат, задачи, поверка инструментов и замечания заказчика.</p></div></div>' +
      '<div class="panel"><h2>Сейчас важно</h2>' + (rem.length ? rem.map(function (t) { return '<div class="notif-rem">' + esc(t.replace(/^•\s*/, '')) + '</div>'; }).join('') : '<div class="empty">Срочных напоминаний нет.</div>') + '</div>' +
      '<div class="panel" style="margin-top:14px"><h2>Последние события</h2>' + (evHtml || '<div class="empty">Пока нет событий.</div>') + '<div class="auth-hint" style="margin-top:12px">Telegram-уведомления приходят на chat ID, указанный в профиле (нажмите на имя в шапке). Бот должен быть настроен на сервере.</div></div>';
  }
  async function openTemplates() {
    try { templatesData = await api('GET', '/api/templates'); state.view = 'templates'; render(); } catch (e) { toast(e.message); }
  }
  function templatesView() {
    var ts = (templatesData && templatesData.templates) || [];
    var canUse = me && (me.role === 'owner' || me.role === 'foreman');
    var cards = ts.map(function (t) {
      return '<div class="invoice-row"><div><b>' + esc(t.name) + '</b>' + (t.builtin ? ' <span class="pill green">готовый</span>' : '') + '<div class="muted">Этапов: ' + ((t.stages || []).length) + ' · материалов: ' + ((t.materials || []).length) + ' · работ: ' + ((t.labor || []).length) + ' · задач: ' + ((t.tasks || []).length) + '</div></div><div class="head-right">' + (canUse ? '<button type="button" class="btn small" data-tpl-use="' + esc(t.id) + '">Создать объект</button>' : '') + (me && me.role === 'owner' && !t.builtin ? '<button type="button" class="btn small danger" data-del-template="' + esc(t.id) + '">Удалить</button>' : '') + '</div></div>';
    }).join('');
    return '<button class="back" data-act="templates-back">← Все объекты</button>' +
      '<div class="page-head"><div><h1>Шаблоны объектов</h1><p class="sub">Готовые этапы, материалы и задачи — новый объект создаётся в один клик. Шаблон можно сохранить из любого объекта.</p></div></div>' +
      (cards ? '<div class="panel">' + cards + '</div>' : '<div class="panel"><div class="empty">Шаблонов пока нет.</div></div>');
  }
  async function useTemplate(id) {
    var ts = (templatesData && templatesData.templates) || []; var t = ts.filter(function (x) { return x.id === id; })[0]; if (!t) return;
    var name = prompt('Название нового объекта:', t.name); if (!name) return;
    var client = prompt('Заказчик (необязательно):', ''); if (client === null) return;
    try { var r = await api('POST', '/api/templates/use', { templateId: id, name: name, client: client, contract: t.contract || 0 }); await loadState(); state.view = 'obj'; state.id = r.object.id; state.tab = 'stages'; render(); toast('Объект создан из шаблона' + (r.tasksCreated ? ', задач: ' + r.tasksCreated : '')); } catch (e) { toast(e.message); }
  }
  async function saveTemplateFromObject() {
    var o = obj(state.id); if (!o) return;
    var name = prompt('Название шаблона:', o.name); if (!name) return;
    var taskList = [];
    try { var td = await api('GET', '/api/tasks'); taskList = (td.tasks || []).filter(function (t) { return t.objectId === o.id; }).map(function (t) { return { title: t.title, assignee: t.assignee || '', note: t.note || '' }; }); } catch (e) {}
    try {
      await api('POST', '/api/templates', { name: name, contract: o.contract, stages: (o.stages || []).map(function (s) { return { name: s.name, budget: Number(s.budget) || 0 }; }), materials: (o.materials || []).map(function (m) { return { name: m.name, unit: m.unit || '', qty: n(m.qty), price: n(m.price) }; }), labor: (o.labor || []).map(function (l) { return { name: l.name, amount: n(l.amount) }; }), tasks: taskList });
      toast('Шаблон «' + name + '» сохранён');
    } catch (e) { toast(e.message); }
  }

  function closeDrawer() {
    var mask = $('#drawerMask'); if (mask) mask.remove();
    var mb = $('#menuBtn'); if (mb) mb.setAttribute('aria-expanded', 'false');
    var fmb = $('#floatMenuBtn'); if (fmb) fmb.setAttribute('aria-expanded', 'false');
    var bmb = $('[data-bottom-nav="menu"]'); if (bmb) bmb.setAttribute('aria-expanded', 'false');
    document.body.style.overflow = '';
  }
  function openDrawer() {
    closeDrawer();
    var items = [];
    var pendingGroup = '';
    var group = function (title) { pendingGroup = title; };
    var add = function (label, act, active) {
      if (pendingGroup) { items.push({ section: pendingGroup }); pendingGroup = ''; }
      items.push({ label: label, act: act, active: !!active });
    };
    var cur = state.view === 'obj' ? obj(state.id) : null;
    if (cur) {
      var tabItems = [['overview', 'Обзор'], ['money', 'Деньги'], ['stages', 'Этапы'], ['mat', 'Материалы'], ['lab', 'Бригада'], ['photo', 'Фотоотчёт']];
      if (hasMod('tools')) tabItems.push(['tools', 'Инструменты']);
      tabItems.push(['docs', 'Документы']);
      tabItems.push(['chat', 'Комментарии']);
      tabItems.push(['history', 'История']);
      add('↳ ' + cur.name, function () { render(); }, false);
      tabItems.forEach(function (t) { add('    ' + t[1], function () { state.tab = t[0]; render(); if (t[0] === 'tools' && !toolsData) { api('GET', '/api/tools').then(function (d) { toolsData = d; render(); }, function (e) { toast(e.message); }); } if (t[0] === 'lab' && !staffData) { api('GET', '/api/staff').then(function (d) { staffData = d; render(); }, function (e) { toast(e.message); }); } if (t[0] === 'history') loadObjectHistory(state.id); }, state.tab === t[0]); });
      items.push({ divider: 'Остальные разделы' });
    }
    group('Объекты и отчёты');
    add('Объекты', function () { state.view = 'list'; state.id = null; render(); }, state.view === 'list');
    add('Архив сданных', function () { applyQuickFilter('archive'); }, state.view === 'list' && listFilter.status === 'done');
    if (me && me.role !== 'client') {
      add('Шаблоны', openTemplates, state.view === 'templates');
      add('Отчёт', function () { state.view = 'report'; render(); }, state.view === 'report');
    }
    group('Работа и помощь');
    if (!me || (me.role !== 'brigade' && me.role !== 'client')) add('Помощник', openAssistant, state.view === 'assistant');
    if (!me || me.role !== 'client') add('Обучение', function () { startTour(true); }, false);
    add('Что нового', showWhatsNew, false);
    if (me && me.role !== 'client') {
      if (hasMod('tasks')) add('Задачи', openTasks, state.view === 'tasks');
      if (hasMod('docs')) add('База знаний', openDocs, state.view === 'docs');
      add('Уведомления' + (notifUnread ? ' · ' + notifUnread : ''), openNotifications, state.view === 'notifications');
      add('История изменений', openHistory, state.view === 'history');
    }
    group('Деньги');
    if (me && me.role !== 'client') {
      add('Дашборд', openDashboard, state.view === 'dashboard');
      add('ДДС', openCash, state.view === 'cash');
      add('Табель', openPayroll, state.view === 'payroll');
      add('Справочник', openPrices, state.view === 'prices');
      if (isOwner()) add('Тарифы', openPlan, state.view === 'plan');
    }
    group('Люди и ресурсы');
    if (me && me.role !== 'client') {
      if (hasMod('team')) add('Персонал', openStaff, state.view === 'staff');
      if (hasMod('tools')) add('Журнал инструментов', openTools, state.view === 'tools');
      if (hasMod('stock')) add('Склад', openStock, state.view === 'stock');
      if (isOwner() && hasMod('team')) add('Команда', openTeam, state.view === 'team');
    }
    group('Настройки');
    if (me && me.role !== 'client') {
      if (hasMod('api')) add('API', openApi, state.view === 'api');
      if (isOwner()) {
        add('Корзина', openTrash, state.view === 'trash');
        add('Безопасность', openAudit, state.view === 'audit');
        add('Интеграции', function () { state.view = 'integrations'; render(); }, state.view === 'integrations');
      }
    }
    var mask = document.createElement('div'); mask.id = 'drawerMask'; mask.className = 'drawer-mask';
    mask.innerHTML = '<aside id="sideDrawer" class="side-drawer" role="dialog" aria-modal="true" aria-label="Разделы приложения"><div class="drawer-head"><button type="button" class="drawer-brand" data-drawer-home title="На главную" aria-label="IMPULSE PROJECT — на главную"><b>IMPULSE</b> <span>Project</span></button><button type="button" class="drawer-close" aria-label="Закрыть меню">×</button></div><div class="drawer-list" id="drawerList"></div><div class="drawer-foot">' + (mode === 'server' && company ? esc(company.name) : 'Демо-режим') + '</div></aside>';
    document.body.appendChild(mask);
    var dhome = $('[data-drawer-home]', mask); if (dhome) dhome.addEventListener('click', goHome);
    var list = $('#drawerList', mask);
    if (canQuickActions()) {
      var qbox = document.createElement('div'); qbox.className = 'drawer-quick-block';
      qbox.innerHTML = '<div class="drawer-quick-title">Быстрое действие</div><div class="drawer-quick">' +
        [['object', '+ Объект'], ['task', '+ Задача'], ['stock', '+ Приход'], ['tool', '+ Инструмент']].map(function (x) { return '<button type="button" class="btn small ghost-dark" data-quick="' + x[0] + '">' + x[1] + '</button>'; }).join('') + '</div>';
      list.appendChild(qbox);
      $$('[data-quick]', qbox).forEach(function (b) { b.addEventListener('click', function () { var k = b.getAttribute('data-quick'); closeDrawer(); quickAction(k); }); });
    }
    items.forEach(function (it) {
      if (it.section) { var sh = document.createElement('div'); sh.className = 'drawer-section'; sh.textContent = it.section; list.appendChild(sh); return; }
      if (it.divider) { var sep = document.createElement('div'); sep.className = 'drawer-sep'; sep.textContent = it.divider; list.appendChild(sep); return; }
      var b = document.createElement('button'); b.type = 'button'; b.textContent = it.label; if (it.active) b.className = 'active';
      b.addEventListener('click', function () { closeDrawer(); it.act(); });
      list.appendChild(b);
    });
    if (!cur) {
      var activeItem = list.querySelector('button.active');
      var drawerEl = $('#sideDrawer', mask);
      if (activeItem && drawerEl) {
        var itemTop = activeItem.getBoundingClientRect().top - drawerEl.getBoundingClientRect().top + drawerEl.scrollTop;
        drawerEl.scrollTop = Math.max(0, itemTop - 8);
      }
    }
    mask.addEventListener('click', function (e) { if (e.target === mask) closeDrawer(); });
    $('.drawer-close', mask).addEventListener('click', closeDrawer);
    document.body.style.overflow = 'hidden';
    var mb = $('#menuBtn'); if (mb) mb.setAttribute('aria-expanded', 'true');
    var fmb = $('#floatMenuBtn'); if (fmb) fmb.setAttribute('aria-expanded', 'true');
    var bmb = $('[data-bottom-nav="menu"]'); if (bmb) bmb.setAttribute('aria-expanded', 'true');
  }

  /* ---------------- обучение новых пользователей ---------------- */
  function tourSeenKey() { return 'impulse_tour_v1_' + (me && me.id ? me.id : 'anon'); }
  function tourHasSeen() { try { return localStorage.getItem(tourSeenKey()) === '1'; } catch (e) { return false; } }
  function tourMarkSeen() { try { localStorage.setItem(tourSeenKey(), '1'); } catch (e) {} }
  function makeTourSteps() {
    var steps = [], isBrigade = me && me.role === 'brigade';
    steps.push({ target: null, title: 'Добро пожаловать в Impulse Project', text: isBrigade ? 'Коротко покажем, где ваши объекты, фотоотчёты и меню.' : 'Коротко покажем, где находятся объекты, деньги, этапы, команда и настройки. Это займёт меньше минуты.', nextLabel: 'Начать' });
    if (isBrigade) {
      steps.push({ target: function () { return document.querySelector('.card[data-open]') || document.querySelector('.cards'); }, title: 'Ваши объекты', text: 'Откройте объект, чтобы посмотреть фотоотчёт и добавить фото с площадки.' });
    } else {
      steps.push({ target: function () { return document.querySelector('.stats'); }, title: 'Главная сводка', text: 'Здесь видно, сколько объектов, общая сумма смет и маржа. Ниже — список объектов и фильтры.', optional: true });
      steps.push({ target: function () { return document.querySelector('[data-act="new"]'); }, title: 'Создать первый объект', text: 'Кнопка «+ Объект» открывает форму. Внутри — смета, материалы, этапы, оплаты и команда.', optional: true });
      steps.push({ target: function () { return document.querySelector('[data-act="templates"]'); }, title: 'Готовые шаблоны', text: 'Если не хотите заполнять с нуля, откройте «Шаблоны»: электрика квартиры, вентиляция, типовой монтаж. Объект создаётся сразу с этапами, материалами и задачами.', optional: true });
      steps.push({ target: function () { return document.querySelector('.onboarding'); }, title: 'Быстрый старт', text: 'Подсказка ведёт по первым шагам: завести объект, добавить этапы и пригласить бригаду. Когда всё готово — блок исчезнет.', optional: true });
    }
    steps.push({ target: function () { return document.querySelector('#menuBtn'); }, title: 'Всё в одном меню', text: 'Кнопка «Меню» открывает выдвижную панель со всеми разделами. Она доступна с любого экрана.', before: function () { closeDrawer(); window.scrollTo({ top: 0, behavior: 'auto' }); } });
    steps.push({ target: function () { return document.querySelector('#sideDrawer'); }, title: 'Разделы приложения', text: 'Здесь: объекты, архив, помощник, шаблоны, уведомления, финансы, склад, инструменты, команда и настройки. А внутри объекта здесь же переключаются Деньги, Этапы, Материалы, Бригада, Фотоотчёт, Инструменты, Документы и Комментарии.', before: function () { openDrawer(); } });
    steps.push({ target: function () { return document.querySelector('#userChip'); }, title: 'Профиль и Telegram', text: 'Клик по имени открывает профиль: имя, пароль и Telegram chat ID для уведомлений. А раздел «Уведомления» в меню показывает напоминания и события.', before: function () { closeDrawer(); } });
    steps.push({ target: null, title: 'Готово — можно работать', text: 'Начните с объекта или шаблона. Пройти обучение снова можно в меню → «Обучение».', nextLabel: 'Начать работу' });
    return steps.filter(function (s) { return !s.optional || (s.target && s.target()); });
  }
  function startTour(manual) {
    if (!manual && tourHasSeen()) return;
    var old = $('#tourRoot'); if (old) old.remove();
    closeDrawer();
    var steps = makeTourSteps(); if (!steps.length) return;
    if (!manual) tourMarkSeen();
    var idx = 0;
    var root = document.createElement('div');
    root.id = 'tourRoot'; root.className = 'tour-root'; root.setAttribute('role', 'dialog'); root.setAttribute('aria-modal', 'true'); root.setAttribute('aria-label', 'Обучение Impulse Project');
    root.innerHTML = '<div class="tour-spot" id="tourSpot"></div><div class="tour-tip" id="tourTip"></div>';
    document.body.appendChild(root);
    var tip = $('#tourTip', root), spot = $('#tourSpot', root);
    function position() {
      if (!root.parentNode) return;
      var step = steps[idx], el = step && step.target ? step.target() : null;
      root.classList.toggle('has-target', !!el);
      if (el) {
        var r = el.getBoundingClientRect();
        spot.style.left = Math.max(0, r.left - 4) + 'px'; spot.style.top = Math.max(0, r.top - 4) + 'px';
        spot.style.width = Math.max(1, r.width + 8) + 'px'; spot.style.height = Math.max(1, r.height + 8) + 'px';
      }
      var tw = tip.offsetWidth, th = tip.offsetHeight, vw = window.innerWidth, vh = window.innerHeight, gap = 16, x, y;
      if (el) {
        var rr = el.getBoundingClientRect();
        if (vw >= 760 && rr.right + gap + tw <= vw - 12) { x = rr.right + gap; y = rr.top; }
        else if (rr.bottom + gap + th <= vh - 12) { x = rr.left; y = rr.bottom + gap; }
        else if (rr.top - gap - th >= 12) { x = rr.left; y = rr.top - gap - th; }
        else { x = rr.left; y = rr.bottom + gap; }
      } else { x = (vw - tw) / 2; y = (vh - th) / 2; }
      x = Math.max(12, Math.min(x, vw - tw - 12)); y = Math.max(12, Math.min(y, vh - th - 12));
      tip.style.left = Math.round(x) + 'px'; tip.style.top = Math.round(y) + 'px';
    }
    function onKey(e) { if (e.key === 'Escape') finish(true); }
    function renderStep() {
      var step = steps[idx]; if (step.before) step.before();
      tip.innerHTML = '<div class="tour-top"><span class="tour-count">Шаг ' + (idx + 1) + ' из ' + steps.length + '</span><button type="button" class="tour-skip" data-tour="skip">Пропустить</button></div>' +
        '<h2>' + esc(step.title) + '</h2><p>' + esc(step.text) + '</p><div class="tour-actions">' +
        (idx > 0 ? '<button type="button" class="btn small ghost-dark" data-tour="prev">Назад</button>' : '<span></span>') +
        '<button type="button" class="btn small" data-tour="next">' + esc(step.nextLabel || (idx === steps.length - 1 ? 'Готово' : 'Далее')) + '</button></div>';
      var el = step.target ? step.target() : null;
      if (el) { try { el.scrollIntoView({ block: 'center', inline: 'nearest', behavior: 'auto' }); } catch (e) {} }
      root.classList.toggle('has-target', !!el);
      position(); requestAnimationFrame(position); setTimeout(position, 120);
      var nb = tip.querySelector('[data-tour="next"]'); if (nb) { try { nb.focus({ preventScroll: true }); } catch (e) {} }
    }
    function finish(mark) {
      window.removeEventListener('resize', position); window.removeEventListener('scroll', position, true); document.removeEventListener('keydown', onKey);
      closeDrawer();
      if (root.parentNode) root.remove();
      if (mark) tourMarkSeen();
    }
    window.addEventListener('resize', position); window.addEventListener('scroll', position, true); document.addEventListener('keydown', onKey);
    root.addEventListener('click', function (e) {
      var b = e.target && e.target.closest ? e.target.closest('[data-tour]') : null; if (!b) return;
      var a = b.getAttribute('data-tour');
      if (a === 'skip') { finish(true); toast('Обучение пропущено — запустить снова: Меню → «Обучение»'); return; }
      if (a === 'prev') { if (idx > 0) { idx--; renderStep(); } return; }
      if (a === 'next') { if (idx >= steps.length - 1) { finish(true); toast('Обучение завершено'); } else { idx++; renderStep(); } }
    });
    renderStep();
  }

  /* ---------------- render ---------------- */
  function phoneBanner() {
    return '<div class="phone-bar"><b>Телефон не подтверждён</b><span>Подтвердите номер — так вы сможете восстановить доступ и получать уведомления.</span><button type="button" class="btn small" data-act="verify-phone">Подтвердить телефон</button></div>';
  }

  async function openVerifyPhone() {
    try {
      var r = await api('POST', '/api/phone/send');
      var m = document.createElement('div'); m.className = 'modal';
      m.innerHTML = '<div class="sheet"><h2>Подтверждение телефона</h2>' +
        '<p class="muted" style="margin:0 0 10px">Код отправлен на номер ' + esc(me.phone) + '. Он действует 10 минут.</p>' +
        (r.dev ? '<div class="dev-code">Демо-режим SMS: код <b>' + esc(r.code) + '</b> (в боевом режиме придёт по SMS)</div>' : '') +
        '<form id="phoneForm"><div class="field-row"><label class="lbl">Код из SMS</label><input name="code" inputmode="numeric" maxlength="6" placeholder="6 цифр" required autocomplete="one-time-code"></div>' +
        '<div class="auth-err" id="phoneErr"></div><div class="actions"><button class="btn ghost-dark" type="button" id="cancelPhone">Отмена</button><button class="btn" type="submit">Подтвердить</button></div></form></div>';
      document.body.appendChild(m);
      var close = function () { m.remove(); };
      m.addEventListener('click', function (e) { if (e.target === m) close(); });
      $('#cancelPhone', m).addEventListener('click', close);
      $('#phoneForm', m).addEventListener('submit', async function (e) {
        e.preventDefault();
        try {
          var rr = await api('POST', '/api/phone/verify', { code: new FormData(e.target).get('code') });
          me = rr.user; close(); render(); toast('Телефон подтверждён');
        } catch (err) { $('#phoneErr', m).textContent = err.message; }
      });
      $('input[name="code"]', m).focus();
    } catch (e) { toast(e.message); }
  }

  function goBackNav() {
    if (state.view === 'list') return;
    var prev = navHist.pop();
    skipHistory = true;
    if (!prev) { state.view = 'list'; state.id = null; render(); return; }
    var p = prev.split('|');
    state.view = p[0]; state.id = p[1] || null;
    if (state.view === 'obj') state.tab = 'overview';
    render();
  }

  function render() {
    var root = $('#app');
    if (mode === 'server' && !me) { renderAuth(authTab || 'login'); return; }
    syncHeader();
    if (mode === 'server' && me && me.role === 'client') {
      document.body.classList.remove("auth-mode");
      document.body.setAttribute('data-role', 'client');
      root.innerHTML = clientView();
      $$('[data-client-open]').forEach(function (el) { el.addEventListener('click', function () { clientObjId = el.getAttribute('data-client-open'); render(); }); });
      $$('[data-client-accept]').forEach(function (b) { b.addEventListener('click', async function () {
        if (!confirm('Принять выполненный этап?')) return;
        try { await api('POST', '/api/client/stage-review', { stageId: b.getAttribute('data-client-accept'), action: 'accept', comment: '' }); await loadState(); render(); toast('Этап принят'); } catch (e) { toast(e.message); }
      }); });
      $$('[data-client-remark]').forEach(function (b) { b.addEventListener('click', function () { clientRemarkModal(b.getAttribute('data-client-remark')); }); });
      bindCommentForms();
      var cback = $('[data-client-back]'); if (cback) cback.addEventListener('click', function () { clientObjId = null; render(); });
      window.scrollTo(0, 0);
      return;
    }
    document.body.classList.remove("auth-mode");
    document.body.setAttribute('data-role', mode === 'server' ? (me ? me.role : 'guest') : 'demo');
    var __vk = state.view + '|' + (state.id || '');
    if (__vk !== lastViewKey) {
      if (lastViewKey && !skipHistory && state.view !== 'list') navHist.push(lastViewKey);
      if (state.view === 'list') navHist = [];
      lastViewKey = __vk;
    }
    skipHistory = false;
    var html;
    if (state.view === 'team') html = teamView();
    else if (state.view === 'staff') html = staffView();
    else if (state.view === 'tools') html = toolsView();
    else if (state.view === 'tasks') html = tasksView();
    else if (state.view === 'stock') html = stockView();
    else if (state.view === 'docs') html = docsView();
    else if (state.view === 'cash') html = cashView();
    else if (state.view === 'dashboard') html = dashboardView();
    else if (state.view === 'payroll') html = payrollView();
    else if (state.view === 'prices') html = pricesView();
    else if (state.view === 'trash') html = trashView();
    else if (state.view === 'notifications') html = notificationsView();
    else if (state.view === 'assistant') html = assistantView();
    else if (state.view === 'templates') html = templatesView();
    else if (state.view === 'api') html = apiView();
    else if (state.view === 'audit') html = auditView();
    else if (state.view === 'integrations') html = integrationsView();
    else if (state.view === 'plan') html = planView();
    else if (state.view === 'report') html = reportView();
    else if (state.view === 'reminders') html = remindersView();
    else if (state.view === 'history') html = historyView();
    else if (state.view === 'list') html = listView();
    else html = objView(obj(state.id));
    if (offline) html = offlineBanner() + html;
    if (mode === 'server' && me && me.phoneVerified === false) html = phoneBanner() + html;
    root.innerHTML = html;
    bind();
    ensureOverviewLoaded();
    window.scrollTo(0, 0);
  }

  var overviewFetch = { tools: false, staff: false };
  function ensureOverviewLoaded() {
    if (mode === 'server' && !me) return;
    if (state.view !== 'obj' || state.tab !== 'overview') return;
    if (hasMod('tools') && !toolsData && !overviewFetch.tools) {
      overviewFetch.tools = true;
      api('GET', '/api/tools').then(function (d) { toolsData = d; overviewFetch.tools = false; if (state.view === 'obj' && state.tab === 'overview') render(); }, function () { overviewFetch.tools = false; toolsData = { tools: [] }; });
    }
    if (hasMod('team') && !staffData && !overviewFetch.staff) {
      overviewFetch.staff = true;
      api('GET', '/api/staff').then(function (d) { staffData = d; overviewFetch.staff = false; if (state.view === 'obj' && state.tab === 'overview') render(); }, function () { overviewFetch.staff = false; staffData = { staff: [], brigades: [] }; });
    }
  }

  function centerActiveTab() {
    var at = $('.tabs button.active'); if (!at) return;
    var box = at.parentNode; if (!box || box.scrollWidth <= box.clientWidth + 1) return;
    box.scrollLeft = Math.max(0, at.offsetLeft - (box.clientWidth - at.offsetWidth) / 2);
  }

  function showPendingPhotos() {
    var form = $('#pcForm'), box = $('#photoPending'), count = $('#photoSelectedCount'), drop = $('#drop');
    if (drop) drop.classList.remove('loading');
    if (!pendingPhotos.length) {
      if (form) form.style.display = 'none';
      if (box) { box.hidden = true; box.innerHTML = ''; }
      if (count) count.textContent = '';
      return;
    }
    if (box) {
      box.hidden = false;
      box.innerHTML = pendingPhotos.map(function (src) { return '<img src="' + src + '" alt="Выбранное фото">'; }).join('');
    }
    if (count) count.textContent = 'Выбрано: ' + pendingPhotos.length;
    if (form) {
      form.style.display = 'grid';
      var btn = form.querySelector('button[type="submit"]');
      if (btn) btn.textContent = pendingPhotos.length === 1 ? 'Сохранить фото' : 'Сохранить фото · ' + pendingPhotos.length;
      var inp = form.querySelector('input[name="comment"]');
      if (inp && document.activeElement !== inp) { try { inp.focus(); } catch (e) {} }
    }
  }
  function preparePhotoFiles(files) {
    var arr = Array.prototype.slice.call(files || []).filter(function (f) { return f && /^image\//i.test(f.type || 'image/'); });
    if (!arr.length) return;
    pendingPhotos = [];
    var results = new Array(arr.length), left = arr.length;
    var drop = $('#drop'); if (drop) drop.classList.add('loading');
    var form = $('#pcForm'); if (form) form.style.display = 'none';
    var box = $('#photoPending'); if (box) { box.hidden = true; box.innerHTML = ''; }
    var count = $('#photoSelectedCount'); if (count) count.textContent = 'Обработка фото…';
    arr.forEach(function (file, idx) {
      shrink(file, function (src) {
        results[idx] = src || '';
        left--;
        if (left === 0) {
          pendingPhotos = results.filter(Boolean);
          showPendingPhotos();
          if (!pendingPhotos.length) toast('Не удалось прочитать изображения');
        }
      });
    });
  }
  function openPhotoViewer(items, start) {
    if (!items || !items.length) return;
    var old = $('#photoViewer'); if (old) old.remove();
    var idx = Number(start) || 0;
    var root = document.createElement('div');
    root.id = 'photoViewer'; root.className = 'photo-viewer'; root.setAttribute('role', 'dialog'); root.setAttribute('aria-modal', 'true'); root.setAttribute('aria-label', 'Просмотр фото');
    root.innerHTML = '<div class="photo-viewer-inner"><button type="button" class="photo-viewer-close" data-photo-view="close" aria-label="Закрыть">×</button><button type="button" class="photo-viewer-nav prev" data-photo-view="prev" aria-label="Предыдущее фото">‹</button><figure><img id="photoViewerImg" alt=""><figcaption><span id="photoViewerCap"></span><small id="photoViewerMeta"></small></figcaption></figure><button type="button" class="photo-viewer-nav next" data-photo-view="next" aria-label="Следующее фото">›</button></div>';
    document.body.appendChild(root);
    var img = $('#photoViewerImg', root), cap = $('#photoViewerCap', root), meta = $('#photoViewerMeta', root);
    var prev = root.querySelector('[data-photo-view="prev"]'), next = root.querySelector('[data-photo-view="next"]');
    var prevFocus = document.activeElement, prevOverflow = document.body.style.overflow;
    function show(n) {
      idx = (n + items.length) % items.length;
      var it = items[idx] || {};
      img.src = it.src || ''; img.alt = it.alt || it.title || 'Фото';
      cap.textContent = it.title || it.alt || ('Фото ' + (idx + 1));
      meta.textContent = [it.meta || '', (idx + 1) + ' из ' + items.length].filter(Boolean).join(' · ');
      var multi = items.length > 1;
      if (prev) prev.hidden = !multi; if (next) next.hidden = !multi;
    }
    function onKey(e) {
      if (e.key === 'Escape') { e.preventDefault(); close(); }
      else if (e.key === 'ArrowLeft' && items.length > 1) { e.preventDefault(); show(idx - 1); }
      else if (e.key === 'ArrowRight' && items.length > 1) { e.preventDefault(); show(idx + 1); }
    }
    function close() {
      document.removeEventListener('keydown', onKey);
      if (root.parentNode) root.remove();
      document.body.style.overflow = prevOverflow;
      if (prevFocus && prevFocus.focus) { try { prevFocus.focus({ preventScroll: true }); } catch (e) {} }
    }
    root.addEventListener('click', function (e) {
      if (e.target === root) { close(); return; }
      var b = e.target && e.target.closest ? e.target.closest('[data-photo-view]') : null; if (!b) return;
      var act = b.getAttribute('data-photo-view');
      if (act === 'close') close(); else if (act === 'prev') show(idx - 1); else if (act === 'next') show(idx + 1);
    });
    document.addEventListener('keydown', onKey);
    document.body.style.overflow = 'hidden';
    show(idx);
    try { root.querySelector('[data-photo-view="close"]').focus({ preventScroll: true }); } catch (e) {}
  }
  function openPhotoFromImg(img) {
    var gallery = img.closest('.photos');
    var imgs = gallery ? Array.prototype.slice.call(gallery.querySelectorAll('.photo img')) : [img];
    var items = imgs.map(function (im) {
      var box = im.closest('.photo'), capt = box ? box.querySelector('.cap') : null;
      return { src: im.currentSrc || im.src, alt: im.alt || '', title: capt && capt.querySelector('b') ? capt.querySelector('b').textContent : (im.alt || ''), meta: capt && capt.querySelector('span') ? capt.querySelector('span').textContent : '' };
    });
    openPhotoViewer(items, imgs.indexOf(img));
  }

  function bind() {
    bindCommentForms();
    var ofs = $('#objSearch'); if (ofs) ofs.addEventListener('input', function () { listFilter.q = ofs.value; render(); var nf = $('#objSearch'); if (nf) { nf.focus(); try { nf.setSelectionRange(nf.value.length, nf.value.length); } catch (e) {} } });
    [['#fltStatus', 'status'], ['#fltDebt', 'debt'], ['#fltMargin', 'margin'], ['#fltBranch', 'branch'], ['#fltPeriod', 'period']].forEach(function (x) { var el = $(x[0]); if (el) el.addEventListener('change', function () { listFilter[x[1]] = el.value; render(); }); });
    $$('[data-quick-filter]').forEach(function (b) { b.addEventListener('click', function () { applyQuickFilter(b.getAttribute('data-quick-filter')); }); });
    $$('[data-onboard-step]').forEach(function (b) { b.addEventListener('click', function () { var k = b.getAttribute('data-onboard-step'); if (k === 'objects') { newObjectModal(); return; } if (k === 'team') { openTeam(); return; } if (k === 'stages') { var oo = (data.objects || []).filter(function (x) { return !(x.stages || []).length; })[0] || (data.objects || [])[0]; if (!oo) { newObjectModal(); return; } state.view = 'obj'; state.id = oo.id; state.tab = 'stages'; render(); } }); });
    $$('[data-act="whats-new-open"]').forEach(function (b) { b.addEventListener('click', showWhatsNew); });
    $$('[data-act="whats-new-dismiss"]').forEach(function (b) { b.addEventListener('click', dismissWhatsNew); });
    var offlineRetry = $('#offlineRetry'); if (offlineRetry) offlineRetry.addEventListener('click', flushOfflineQueue);
    $$('[data-open]').forEach(function (el) {
      el.addEventListener('click', function () { state.view = 'obj'; state.id = el.getAttribute('data-open'); state.tab = isBrigade() ? 'photo' : 'overview'; render(); if (mode === 'demo') demoMarkStep('object'); trackEvent('object_open', { demo: mode === 'demo' }); });
      if (!el.hasAttribute('tabindex')) { el.setAttribute('tabindex', '0'); el.setAttribute('role', 'button'); }
      el.addEventListener('keydown', function (e) { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); el.click(); } });
    });
    $$('[data-obj-quick]').forEach(function (b) {
      b.addEventListener('click', function () {
        var k = b.getAttribute('data-obj-quick');
        var map = { stage: 'stages', mat: 'mat', payment: 'money', photo: 'photo', brigade: 'lab', tools: 'tools' };
        state.tab = map[k] || 'overview';
        render();
        if (k === 'brigade' && !staffData && hasMod('team')) { api('GET', '/api/staff').then(function (d) { staffData = d; if (state.view === 'obj' && state.tab === 'lab') render(); }, function (e) { toast(e.message); }); }
        if (k === 'tools' && !toolsData && hasMod('tools')) { api('GET', '/api/tools').then(function (d) { toolsData = d; if (state.view === 'obj' && state.tab === 'tools') render(); }, function (e) { toast(e.message); }); }
        var focusSel = k === 'stage' ? '[data-form="stage"] input[name="name"]' : k === 'mat' ? '[data-form="mat"] input[name="name"]' : k === 'payment' ? '[data-form="pay"] input[name="amount"]' : null;
        if (focusSel) { var f = $(focusSel); if (f) { try { f.focus(); f.scrollIntoView({ block: 'center' }); } catch (e) {} } }
      });
    });
    $$('[data-tab]').forEach(function (b) { b.addEventListener('click', function () {
      state.tab = b.getAttribute('data-tab'); render(); centerActiveTab();
      if (state.view === 'obj' && state.tab === 'tools' && !toolsData) {
        api('GET', '/api/tools').then(function (d) { toolsData = d; if (state.view === 'obj' && state.tab === 'tools') { render(); centerActiveTab(); } }, function (e) { toast(e.message); });
      }
    }); });
    var back = $('[data-act="back"]'); if (back) back.addEventListener('click', function () { state.view = 'list'; state.id = null; render(); });
    var oom = $('[data-act="open-object-menu"]'); if (oom) oom.addEventListener('click', openDrawer);
    var tb = $('[data-act="team-back"]'); if (tb) tb.addEventListener('click', function () { state.view = 'list'; render(); });
    var nb = $('[data-act="new"]'); if (nb) nb.addEventListener('click', newObjectModal);
    var stf = $('[data-act="staff"]'); if (stf) stf.addEventListener('click', openStaff);
    var tlb = $('[data-act="tools"]'); if (tlb) tlb.addEventListener('click', openTools);
    var tkb = $('[data-act="tasks"]'); if (tkb) tkb.addEventListener('click', openTasks);
    var skb = $('[data-act="stock"]'); if (skb) skb.addEventListener('click', openStock);
    var dcb = $('[data-act="docs"]'); if (dcb) dcb.addEventListener('click', openDocs);
    var dashb = $('[data-act="dashboard"]'); if (dashb) dashb.addEventListener('click', openDashboard);
    var cashb = $('[data-act="cash"]'); if (cashb) cashb.addEventListener('click', openCash);
    var payb = $('[data-act="payroll"]'); if (payb) payb.addEventListener('click', openPayroll);
    var priceb = $('[data-act="prices"]'); if (priceb) priceb.addEventListener('click', openPrices);
    var trashb = $('[data-act="trash"]'); if (trashb) trashb.addEventListener('click', openTrash);
    var notifb = $('[data-act="notifications"]'); if (notifb) notifb.addEventListener('click', openNotifications);
    var notifback = $('[data-act="notifications-back"]'); if (notifback) notifback.addEventListener('click', function () { state.view = 'list'; render(); });
    var templatesb = $('[data-act="templates"]'); if (templatesb) templatesb.addEventListener('click', openTemplates);
    var templatesback = $('[data-act="templates-back"]'); if (templatesback) templatesback.addEventListener('click', function () { state.view = 'list'; render(); });
    $$('[data-tpl-use]').forEach(function (b) { b.addEventListener('click', function () { useTemplate(b.getAttribute('data-tpl-use')); }); });
    $$('[data-del-template]').forEach(function (b) { b.addEventListener('click', async function () { if (!confirm('Удалить шаблон?')) return; try { await api('DELETE', '/api/templates/' + b.getAttribute('data-del-template')); await openTemplates(); toast('Шаблон удалён'); } catch (e) { toast(e.message); } }); });
    var savetpl = $('[data-act="save-template"]'); if (savetpl) savetpl.addEventListener('click', saveTemplateFromObject);
    var asb = $('[data-act="assistant-back"]'); if (asb) asb.addEventListener('click', function () { state.view = 'list'; render(); });
    var asf = $('[data-assistant-form]'); if (asf) asf.addEventListener('submit', function (e) { e.preventDefault(); askAssistant(new FormData(asf).get('q')); });
    $$('[data-assist-ask]').forEach(function (b) { b.addEventListener('click', function () { askAssistant(b.getAttribute('data-assist-ask')); }); });
    $$('[data-assist-open]').forEach(function (b) { b.addEventListener('click', function () { state.view = 'obj'; state.id = b.getAttribute('data-assist-open'); state.tab = 'overview'; render(); }); });
    var catb = $('[data-act="client-acceptance-toggle"]'); if (catb) catb.addEventListener('click', async function () {
      try { var ca = await api('POST', '/api/company/client-acceptance', { enabled: !clientAcceptance }); clientAcceptance = !!ca.clientAcceptance; render(); toast(clientAcceptance ? 'Приёмка этапов заказчиком включена' : 'Приёмка этапов заказчиком выключена'); } catch (e) { toast(e.message); }
    });
    var trashback = $('[data-act="trash-back"]'); if (trashback) trashback.addEventListener('click', function () { state.view = 'list'; render(); });
    $$('[data-trash-restore]').forEach(function (b) { b.addEventListener('click', async function () {
      try { await api('POST', '/api/trash/' + b.getAttribute('data-trash-restore') + '/restore'); await loadState(); await openTrash(); toast('Восстановлено'); } catch (e) { toast(e.message); }
    }); });
    $$('[data-trash-del]').forEach(function (b) { b.addEventListener('click', async function () {
      if (!confirm('Удалить навсегда? Восстановить будет нельзя.')) return;
      try { await api('DELETE', '/api/trash/' + b.getAttribute('data-trash-del')); await openTrash(); toast('Удалено навсегда'); } catch (e) { toast(e.message); }
    }); });
    var cback = $('[data-act="cash-back"]'); if (cback) cback.addEventListener('click', function () { state.view = 'list'; render(); });
    var dback = $('[data-act="dashboard-back"]'); if (dback) dback.addEventListener('click', function () { state.view = 'list'; render(); });
    var pback = $('[data-act="payroll-back"]'); if (pback) pback.addEventListener('click', function () { state.view = 'list'; render(); });
    var prback = $('[data-act="prices-back"]'); if (prback) prback.addEventListener('click', function () { state.view = 'list'; render(); });
    var cf = $('#cashForm'); if (cf) cf.addEventListener('submit', async function (e) {
      e.preventDefault(); var fd = new FormData(cf);
      try { await api('POST', '/api/cash', { type: fd.get('type'), category: fd.get('category'), amount: Number(fd.get('amount')), date: fd.get('date'), supplier: fd.get('supplier'), objectId: fd.get('objectId'), note: fd.get('note') }); await openCash(); toast('Операция добавлена'); }
      catch (err) { toast(err.message); }
    });
    $$('[data-cash-del]').forEach(function (b) { b.addEventListener('click', async function () {
      if (!confirm('Удалить операцию?')) return;
      try { await api('DELETE', '/api/cash/' + b.getAttribute('data-cash-del')); await openCash(); toast('Удалено'); } catch (err) { toast(err.message); }
    }); });
    var sf = $('#shiftForm'); if (sf) sf.addEventListener('submit', async function (e) {
      e.preventDefault(); var fd = new FormData(sf);
      try { await api('POST', '/api/payroll/shifts', { date: fd.get('date'), workerName: fd.get('workerName'), kind: fd.get('kind'), hours: Number(fd.get('hours')) || 0, rate: Number(fd.get('rate')) || 0, amount: Number(fd.get('amount')) || 0, note: fd.get('note') }); await openPayroll(); toast('Смена добавлена'); }
      catch (err) { toast(err.message); }
    });
    var af = $('#advanceForm'); if (af) af.addEventListener('submit', async function (e) {
      e.preventDefault(); var fd = new FormData(af);
      try { await api('POST', '/api/payroll/advances', { date: fd.get('date'), workerName: fd.get('workerName'), amount: Number(fd.get('amount')), note: fd.get('note') }); await openPayroll(); toast('Аванс добавлен'); }
      catch (err) { toast(err.message); }
    });
    $$('[data-shift-del]').forEach(function (b) { b.addEventListener('click', async function () {
      if (!confirm('Удалить смену?')) return;
      try { await api('DELETE', '/api/payroll/shifts/' + b.getAttribute('data-shift-del')); await openPayroll(); toast('Удалено'); } catch (err) { toast(err.message); }
    }); });
    $$('[data-adv-del]').forEach(function (b) { b.addEventListener('click', async function () {
      if (!confirm('Удалить аванс?')) return;
      try { await api('DELETE', '/api/payroll/advances/' + b.getAttribute('data-adv-del')); await openPayroll(); toast('Удалено'); } catch (err) { toast(err.message); }
    }); });
    var pf = $('#priceForm'); if (pf) pf.addEventListener('submit', async function (e) {
      e.preventDefault(); var fd = new FormData(pf);
      try { await api('POST', '/api/prices', { name: fd.get('name'), unit: fd.get('unit'), price: Number(fd.get('price')), supplier: fd.get('supplier'), date: fd.get('date'), note: fd.get('note') }); await openPrices(); toast('Цена добавлена'); }
      catch (err) { toast(err.message); }
    });
    $$('[data-price-del]').forEach(function (b) { b.addEventListener('click', async function () {
      if (!confirm('Удалить запись?')) return;
      try { await api('DELETE', '/api/prices/' + b.getAttribute('data-price-del')); await openPrices(); toast('Удалено'); } catch (err) { toast(err.message); }
    }); });
    var intb = $('[data-act="integrations"]'); if (intb) intb.addEventListener('click', function () { state.view = 'integrations'; render(); });
    var intback = $('[data-act="integrations-back"]'); if (intback) intback.addEventListener('click', function () { state.view = 'list'; render(); });
    var ex1c = $('[data-act="export-1c"]'); if (ex1c) ex1c.addEventListener('click', function () {
      var lines = ['Объект;Заказчик;Статус;Смета;Материалы;Бригада;Маржа;Оплачено;Долг'];
      data.objects.forEach(function (o) { var t = totals(o); lines.push([o.name, o.client || '', o.status || '', n(o.contract), t.mat, t.lab, t.margin, t.paid, t.debt].map(function (x) { return '"' + String(x).replace(/"/g, '""') + '"'; }).join(';')); });
      downloadText('impulse-1c-export.csv', lines.join(String.fromCharCode(10))); toast('Файл для 1С скачан');
    });
    var exms = $('[data-act="export-ms"]'); if (exms) exms.addEventListener('click', function () {
      var map = {}; data.objects.forEach(function (o) { (o.materials || []).forEach(function (m) { var k = String(m.name || '').trim(); if (!k) return; map[k] = { name: k, unit: m.unit || 'шт', price: n(m.price) }; }); });
      var lines = ['Наименование;Ед.;Цена'];
      Object.keys(map).forEach(function (k) { lines.push([map[k].name, map[k].unit, map[k].price].map(function (x) { return '"' + String(x).replace(/"/g, '""') + '"'; }).join(';')); });
      downloadText('impulse-moysklad-nomenclature.csv', lines.join(String.fromCharCode(10))); toast('Номенклатура МойСклад скачана');
    });
    var bimp = $('#bankImport'); if (bimp) bimp.addEventListener('change', function () {
      var f = bimp.files && bimp.files[0]; if (!f) return;
      var rd = new FileReader();
      rd.onload = async function () {
        try { var b64 = String(rd.result).split(',')[1]; var br = await api('POST', '/api/integrations/bank-import', { filename: f.name, data: b64 }); var msg = $('#bankImportMsg'); if (msg) msg.textContent = 'Импортировано операций: ' + br.imported + (br.skipped ? ', пропущено строк: ' + br.skipped : ''); toast('Импорт выписки: ' + br.imported); }
        catch (e) { toast(e.message); }
      };
      rd.readAsDataURL(f);
    });
    var auditb = $('[data-act="audit"]'); if (auditb) auditb.addEventListener('click', openAudit);
    var expb = $('[data-act="export-data"]'); if (expb) expb.addEventListener('click', async function () {
      try { var jd = await api('GET', '/api/export'); var blob = new Blob([JSON.stringify(jd, null, 2)], { type: 'application/json' }); var link = document.createElement('a'); link.href = URL.createObjectURL(blob); link.download = 'impulse-export-' + new Date().toISOString().slice(0, 10) + '.json'; document.body.appendChild(link); link.click(); link.remove(); toast('Экспорт скачан'); } catch (e) { toast(e.message); }
    });
    var delcb = $('[data-act="delete-company"]'); if (delcb) delcb.addEventListener('click', async function () {
      var conf = prompt('Это удалит все данные компании без возможности восстановления. Введите УДАЛИТЬ:');
      if (!conf) return;
      try { await api('DELETE', '/api/company', { confirm: conf }); try { localStorage.removeItem(AUTO_KEY); } catch (e) {} me = null; company = null; data = { objects: [] }; state = { view: 'list', id: null, tab: 'money' }; renderAuth('login'); toast('Компания удалена'); } catch (e) { toast(e.message); }
    });
    var demob = $('[data-act="demo-object"]'); if (demob) demob.addEventListener('click', async function () {
      try {
        var dr = await api('POST', '/api/objects', { name: 'Демо: квартира 65 м² — электрика', client: 'ООО «Демо-Заказчик»', contract: 150000, branch: '' });
        var oo = dr.object; oo.stages = [{ id: uid(), name: 'Демонтаж и штробление', status: 'done' }, { id: uid(), name: 'Прокладка кабеля', status: 'doing' }, { id: uid(), name: 'Установка розеток и щитка', status: 'todo' }];
        oo.materials = [{ id: uid(), name: 'Кабель ВВГнг 3×2,5', qty: 150, price: 25 }, { id: uid(), name: 'Автомат 16А', qty: 8, price: 40 }, { id: uid(), name: 'Подрозетник', qty: 24, price: 4 }];
        oo.labor = [{ id: uid(), name: 'Монтаж электрики (сдельно)', amount: 45000 }];
        oo.payments = [{ id: uid(), amount: 60000, date: new Date().toLocaleDateString('ru-RU') }];
        await api('PUT', '/api/objects/' + oo.id, Object.assign({}, oo));
        await loadState(); state.view = 'obj'; state.id = oo.id; state.tab = 'money'; render(); toast('Демо-объект загружен');
      } catch (e) { toast(e.message); }
    });
    var auditback = $('[data-act="audit-back"]'); if (auditback) auditback.addEventListener('click', function () { state.view = 'list'; render(); });
    var historyback = $('[data-act="history-back"]'); if (historyback) historyback.addEventListener('click', function () { state.view = 'list'; render(); });
    var tbat = $('[data-act="twofa-toggle"]'); if (tbat) tbat.addEventListener('click', async function () {
      try { await api('POST', '/api/2fa', { enable: !(me && me.twofa) }); await loadState(); await openAudit(); toast(me.twofa ? '2FA включён' : '2FA выключен'); } catch (err) { toast(err.message); }
    });
    var apib = $('[data-act="api"]'); if (apib) apib.addEventListener('click', openApi);
    var apiback = $('[data-act="api-back"]'); if (apiback) apiback.addEventListener('click', function () { state.view = 'list'; render(); });
    var apif = $('#apiKeyForm'); if (apif) apif.addEventListener('submit', async function (e) {
      e.preventDefault(); var fd = new FormData(apif);
      try { var kr = await api('POST', '/api/apikeys', { name: fd.get('name') }); await openApi(); toast('Ключ создан: ' + kr.key.key); } catch (err) { toast(err.message); }
    });
    $$('[data-api-del]').forEach(function (b) { b.addEventListener('click', async function () {
      if (!confirm('Удалить ключ?')) return;
      try { await api('DELETE', '/api/apikeys/' + b.getAttribute('data-api-del')); await openApi(); toast('Ключ удалён'); } catch (err) { toast(err.message); }
    }); });
    var dcbk = $('[data-act="docs-back"]'); if (dcbk) dcbk.addEventListener('click', function () { state.view = 'list'; render(); });
    var docf = $('#docForm'); if (docf) docf.addEventListener('submit', async function (e) {
      e.preventDefault(); var fd = new FormData(docf);
      try { await api('POST', '/api/docs', { title: fd.get('title'), tag: fd.get('tag'), body: fd.get('body') }); await openDocs(); toast('Документ добавлен'); }
      catch (err) { toast(err.message); }
    });
    $$('[data-ack]').forEach(function (b) { b.addEventListener('click', async function () {
      try { await api('POST', '/api/docs/' + b.getAttribute('data-ack') + '/ack'); await openDocs(); toast('Ознакомление отмечено'); }
      catch (err) { toast(err.message); }
    }); });
    $$('[data-del-doc]').forEach(function (b) { b.addEventListener('click', async function () {
      if (!confirm('Удалить документ?')) return;
      try { await api('DELETE', '/api/docs/' + b.getAttribute('data-del-doc')); await openDocs(); toast('Документ удалён'); } catch (err) { toast(err.message); }
    }); });
    var dsInput = $('#docsSearch'); if (dsInput) dsInput.addEventListener('input', function () {
      var q = dsInput.value.toLowerCase();
      $$('.doc-card').forEach(function (el) { el.style.display = el.textContent.toLowerCase().indexOf(q) >= 0 ? '' : 'none'; });
    });
    var skback = $('[data-act="stock-back"]'); if (skback) skback.addEventListener('click', function () { state.view = 'list'; render(); });
    var sif = $('#stockInForm'); if (sif) sif.addEventListener('submit', async function (e) {
      e.preventDefault(); var fd = new FormData(sif);
      try { await api('POST', '/api/stock/in', { name: fd.get('name'), unit: fd.get('unit'), qty: Number(fd.get('qty')), price: Number(fd.get('price')) || 0 }); await openStock(); trackEvent('stock_in', { name: String(fd.get('name')), qty: Number(fd.get('qty')) }); toast('Приход оформлен'); }
      catch (err) { toast(err.message); }
    });
    var mimp = $('#matImport'); if (mimp) mimp.addEventListener('change', function () {
      var f = mimp.files && mimp.files[0]; if (!f) return;
      var rd = new FileReader();
      rd.onload = async function () {
        try {
          var b64 = String(rd.result).split(',')[1];
          var rr = await api('POST', '/api/objects/' + state.id + '/estimate/import', { filename: f.name, data: b64 });
          await loadState(); render(); toast('Импортировано строк: ' + rr.imported);
        } catch (e) { toast(e.message); }
      };
      rd.readAsDataURL(f);
    });
    var sof = $('#stockOutForm'); if (sof) sof.addEventListener('submit', async function (e) {
      e.preventDefault(); var fd = new FormData(sof);
      try { await api('POST', '/api/stock/writeoff', { itemId: fd.get('itemId'), objectId: fd.get('objectId'), qty: Number(fd.get('qty')) }); await loadState(); await openStock(); trackEvent('stock_writeoff', { objectId: String(fd.get('objectId') || ''), qty: Number(fd.get('qty')) }); toast('Списано на объект'); }
      catch (err) { toast(err.message); }
    });
    $$('[data-stock-defect]').forEach(function (b) { b.addEventListener('click', async function () {
      var q = prompt('Сколько списать в брак?'); if (!q) return;
      try { await api('POST', '/api/stock/defect', { itemId: b.getAttribute('data-stock-defect'), qty: Number(q.replace(',', '.')) }); await openStock(); trackEvent('stock_defect', { qty: Number(q.replace(',', '.')) }); toast('Списано в брак'); }
      catch (err) { toast(err.message); }
    }); });
    var tkback = $('[data-act="tasks-back"]'); if (tkback) tkback.addEventListener('click', function () { state.view = 'list'; render(); });
    var tkf = $('#taskForm'); if (tkf) tkf.addEventListener('submit', async function (e) {
      e.preventDefault(); var fd = new FormData(tkf);
      try { await api('POST', '/api/tasks', { title: fd.get('title'), objectId: fd.get('objectId') || '', assignee: fd.get('assignee') || '', due: fd.get('due') || '' }); await openTasks(); trackEvent('task_add', { name: String(fd.get('title')), objectId: String(fd.get('objectId') || '') }); toast('Задача поставлена'); }
      catch (err) { toast(err.message); }
    });
    $$('[data-task-next]').forEach(function (b) { b.addEventListener('click', async function () {
      var pr = b.getAttribute('data-task-next').split('|');
      try { var tsk = ((tasksData && tasksData.tasks) || []).filter(function (x) { return x.id === pr[0]; })[0]; await api('POST', '/api/tasks/' + pr[0] + '/status', { status: pr[1] }); await openTasks(); trackEvent('task_status', { status: pr[1], title: tsk ? tsk.title : '', objectId: tsk ? (tsk.objectId || '') : '' }); toast('Статус задачи изменён'); }
      catch (err) {
        if (err.offline) {
          offline = true;
          if (tasksData && tasksData.tasks) { var tq = tasksData.tasks.filter(function (x) { return x.id === pr[0]; })[0]; if (tq) tq.status = pr[1]; }
          queueOffline('POST', '/api/tasks/' + pr[0] + '/status', { status: pr[1] }, 'Статус задачи'); writeOfflineCache(); render(); toast('Статус сохранён на устройстве — отправим при связи');
        } else toast(err.message);
      }
    }); });
    $$('[data-del-task]').forEach(function (b) { b.addEventListener('click', async function () {
      if (!confirm('Удалить задачу?')) return;
      try { await api('DELETE', '/api/tasks/' + b.getAttribute('data-del-task')); await openTasks(); toast('Задача удалена'); } catch (err) { toast(err.message); }
    }); });
    var tlbk = $('[data-act="tools-back"]'); if (tlbk) tlbk.addEventListener('click', function () { state.view = 'list'; render(); });
    var tlf = $('#toolForm'); if (tlf) tlf.addEventListener('submit', async function (e) {
      e.preventDefault(); var fd = new FormData(tlf);
      try { await api('POST', '/api/tools', { name: fd.get('name'), serial: fd.get('serial'), category: fd.get('category'), locationId: fd.get('locationId') || '', dueCheck: fd.get('dueCheck') || '' }); await openTools(); trackEvent('tool_add', { name: String(fd.get('name')) }); toast('Инструмент добавлен'); }
      catch (err) { toast(err.message); }
    });
    $$('[data-tool-act]').forEach(function (b) { b.addEventListener('click', async function () {
      var pr = b.getAttribute('data-tool-act').split('|'), id = pr[0], act = pr[1], payload = { action: act };
      if (act === 'issue') { toolIssueModal(id); return; }
      if (act === 'writeoff' && !confirm('Списать инструмент? Он останется в истории.')) return;
      try { var tl = ((toolsData && toolsData.tools) || []).filter(function (x) { return x.id === id; })[0]; await api('POST', '/api/tools/' + id + '/action', payload); await openTools(); trackEvent('tool_action', { action: act, name: tl ? tl.name : '' }); toast('Готово'); }
      catch (err) { toast(err.message); }
    }); });
    $$('[data-del-tool]').forEach(function (b) { b.addEventListener('click', async function () {
      if (!confirm('Удалить инструмент из учёта?')) return;
      try { await api('DELETE', '/api/tools/' + b.getAttribute('data-del-tool')); await openTools(); toast('Удалён'); } catch (err) { toast(err.message); }
    }); });
    $$('[data-object-add-tool]').forEach(function (b) { b.addEventListener('click', function () { objectToolAddModal(obj(b.getAttribute('data-object-add-tool'))); }); });
    $$('[data-object-move-tool]').forEach(function (b) { b.addEventListener('click', function () { toolIssueModal(b.getAttribute('data-object-move-tool')); }); });
    var stfb = $('[data-act="staff-back"]'); if (stfb) stfb.addEventListener('click', function () { state.view = 'list'; render(); });
    $$('[data-open-brigade]').forEach(function (b) { b.addEventListener('click', function () { openBrigadeCard(b.getAttribute('data-open-brigade')); }); });
    var bf = $('#brigadeForm'); if (bf) bf.addEventListener('submit', async function (e) {
      e.preventDefault();
      var fd = new FormData(bf);
      try { await api('POST', '/api/brigades', { name: fd.get('name'), leader: fd.get('leader'), headcount: Number(fd.get('headcount')) || 0, objectId: fd.get('objectId') || '' }); await openStaff(); toast('Бригада добавлена'); }
      catch (err) { toast(err.message); }
    });
    var wf = $('#workerForm'); if (wf) wf.addEventListener('submit', async function (e) {
      e.preventDefault();
      var fd = new FormData(wf);
      try { await api('POST', '/api/workers', { name: fd.get('name'), role: fd.get('role'), phone: fd.get('phone'), brigadeId: fd.get('brigadeId') || '', qualification: fd.get('qualification') }); await openStaff(); toast('Работник добавлен'); }
      catch (err) { toast(err.message); }
    });
    $$('[data-worker-brigade]').forEach(function (sel) {
      sel.addEventListener('change', async function () {
        try {
          await api('PUT', '/api/workers/' + sel.getAttribute('data-worker-brigade'), { brigadeId: sel.value });
          await openStaff();
          toast(sel.value ? 'Сотрудник переведён в бригаду' : 'Сотрудник без бригады');
        } catch (err) { toast(err.message); }
      });
    });
    $$('[data-hc]').forEach(function (b) { b.addEventListener('click', async function () {
      var id = b.getAttribute('data-id'), step = Number(b.getAttribute('data-hc')) || 0;
      var br = (staffData && staffData.brigades || []).filter(function (x) { return x.id === id; })[0]; if (!br) return;
      var next = Math.max(0, Math.min(999, (Number(br.headcount) || 0) + step));
      try {
        var r = await api('POST', '/api/brigades/' + id + '/headcount', { headcount: next });
        br.headcount = r.brigade.headcount; render(); toast('По штату: ' + br.headcount);
      } catch (err) { toast(err.message); }
    }); });
    $$('[data-del-brigade]').forEach(function (b) { b.addEventListener('click', async function () {
      if (!confirm('Удалить бригаду?')) return;
      try { await api('DELETE', '/api/brigades/' + b.getAttribute('data-del-brigade')); await openStaff(); toast('Бригада удалена'); } catch (err) { toast(err.message); }
    }); });
    $$('[data-del-worker]').forEach(function (b) { b.addEventListener('click', async function () {
      if (!confirm('Удалить работника из списка?')) return;
      try { await api('DELETE', '/api/workers/' + b.getAttribute('data-del-worker')); await openStaff(); toast('Работник удалён'); } catch (err) { toast(err.message); }
    }); });
    var vpb = $('[data-act="verify-phone"]'); if (vpb) vpb.addEventListener('click', openVerifyPhone);
    var pn = $('[data-act="plan"]'); if (pn) pn.addEventListener('click', openPlan);
    var rp = $('[data-act="report"]'); if (rp) rp.addEventListener('click', function () { state.view = 'report'; render(); });
    var rmb = $('[data-act="reminders"]'); if (rmb) rmb.addEventListener('click', function () { state.view = 'reminders'; render(); });
    var rmbk = $('[data-act="reminders-back"]'); if (rmbk) rmbk.addEventListener('click', function () { state.view = 'list'; render(); });
    var rback = $('[data-act="report-back"]'); if (rback) rback.addEventListener('click', function () { state.view = 'list'; render(); });
    var rprint = $('[data-act="print-report"]'); if (rprint) rprint.addEventListener('click', function () { window.print(); });
    var rcsv = $('[data-act="csv"]'); if (rcsv) rcsv.addEventListener('click', downloadCsv);
    var rtpl = $('[data-act="csv-template"]'); if (rtpl) rtpl.addEventListener('click', csvTemplate);
    var cinp = $('#csvInput'), cbtn = $('[data-act="import-csv"]');
    if (cbtn && cinp) cbtn.addEventListener('click', function () { cinp.click(); });
    if (cinp) cinp.addEventListener('change', function () {
      var file = cinp.files && cinp.files[0]; if (!file) return;
      var rd = new FileReader(); rd.onload = function () { importCsv(rd.result); cinp.value = ''; }; rd.readAsText(file);
    });
    var pback = $('[data-act="plan-back"]'); if (pback) pback.addEventListener('click', function () { state.view = 'list'; render(); });
    $$('[data-plan]').forEach(function (b) { b.addEventListener('click', async function () {
      try {
        var invRes = await api('POST', '/api/invoices', { plan: b.getAttribute('data-plan'), period: b.getAttribute('data-period') });
        await openPlan();
        invoiceModal(invRes.invoice);
      } catch (err) { toast(err.message); }
    }); });
    $$('[data-doc]').forEach(function (b) { b.addEventListener('click', function () { openDocPrint(state.id, b.getAttribute('data-doc')); }); });
    var eo = $('[data-act="edit-obj"]'); if (eo) eo.addEventListener('click', function () { editObjectModal(obj(state.id)); });
    var be = $('[data-act="budget-edit"]'); if (be) be.addEventListener('click', function () { budgetEditModal(obj(state.id)); });
    var shb = $('[data-act="share-obj"]'); if (shb) shb.addEventListener('click', async function () {
      try {
        var sr = await api('POST', '/api/objects/' + state.id + '/share');
        var link = (API_BASE || location.origin) + '/client/index.html?token=' + sr.token;
        var mm = document.createElement('div'); mm.className = 'modal';
        mm.innerHTML = '<div class="sheet"><h2>Ссылка для заказчика</h2><p class="muted">Отправьте заказчику — он увидит этапы, прогресс и фото без входа. Деньги и внутренние данные не показываются.</p><input id="shareLinkInput" readonly value="' + esc(link) + '"><div class="actions"><button type="button" class="btn" id="shareCopy">Скопировать</button><button type="button" class="btn ghost-dark" id="shareClose">Закрыть</button></div></div>';
        document.body.appendChild(mm);
        mm.addEventListener('click', function (e) { if (e.target === mm) mm.remove(); });
        $('#shareCopy', mm).addEventListener('click', function () { var inp = $('#shareLinkInput', mm); inp.select(); try { navigator.clipboard.writeText(link); toast('Ссылка скопирована'); } catch (e) { try { document.execCommand('copy'); toast('Ссылка скопирована'); } catch (e2) {} } });
        $('#shareClose', mm).addEventListener('click', function () { mm.remove(); });
      } catch (e) { toast(e.message); }
    });
    var cib = $('[data-act="client-invite"]'); if (cib) cib.addEventListener('click', async function () {
      try {
        var cr = await api('POST', '/api/objects/' + state.id + '/client-invite');
        var code = cr.invite.code;
        var mm = document.createElement('div'); mm.className = 'modal';
        mm.innerHTML = '<div class="sheet"><h2>Доступ заказчика</h2><p class="muted">Бесплатный доступ только для просмотра: этапы, прогресс и фото. Деньги, материалы, сотрудники и другие объекты не видны.</p><p class="muted">Передайте код заказчику. На экране входа он нажимает «Регистрация», вводит код в поле «Код приглашения» и задаёт пароль.</p><input id="clientInviteCode" readonly value="' + esc(code) + '"><div class="actions"><button type="button" class="btn" id="clientInviteCopy">Скопировать код</button><button type="button" class="btn ghost-dark" id="clientInviteClose">Закрыть</button></div></div>';
        document.body.appendChild(mm);
        mm.addEventListener('click', function (e) { if (e.target === mm) mm.remove(); });
        $('#clientInviteCopy', mm).addEventListener('click', function () { var inp = $('#clientInviteCode', mm); inp.select(); try { navigator.clipboard.writeText(code); toast('Код скопирован'); } catch (e) { try { document.execCommand('copy'); toast('Код скопирован'); } catch (e2) {} } });
        $('#clientInviteClose', mm).addEventListener('click', function () { mm.remove(); });
      } catch (e) { toast(e.message); }
    });
    var po = $('[data-act="print-obj"]'); if (po) po.addEventListener('click', function () { window.print(); });
    var dobj = $('[data-act="del-obj"]'); if (dobj) dobj.addEventListener('click', function () { deleteObject(obj(state.id)); });
    $$('[data-stage-toggle]').forEach(function (b) { b.addEventListener('click', function () {
      var o = obj(state.id); if (!o) return;
      var st = (o.stages || []).filter(function (x) { return x.id === b.getAttribute('data-stage-toggle'); })[0]; if (!st) return;
      st.status = st.status === 'done' ? 'todo' : st.status === 'doing' ? 'done' : 'doing';
      if (st.status !== 'done') delete st.review;
      persist(o).then(function () { render(); toast('Этап: ' + (st.status === 'done' ? 'готово' : st.status === 'doing' ? 'в работе' : 'не начат')); }, function (e) { toast(e.message); });
    }); });
    $$('[data-del-stage]').forEach(function (b) { b.addEventListener('click', function () {
      var o = obj(state.id); if (!o) return;
      if (!confirm('Удалить этап?')) return;
      o.stages = (o.stages || []).filter(function (x) { return x.id !== b.getAttribute('data-del-stage'); });
      persist(o).then(function () { render(); }, function (e) { toast(e.message); });
    }); });
    $$('[data-revoke]').forEach(function (b) { b.addEventListener('click', async function () {
      if (!confirm('Отозвать код ' + b.getAttribute('data-revoke') + '?')) return;
      try { await api('DELETE', '/api/invites/' + b.getAttribute('data-revoke')); team = await api('GET', '/api/team'); render(); toast('Код отозван'); } catch (err) { toast(err.message); }
    }); });
    $$('[data-remove-user]').forEach(function (b) { b.addEventListener('click', async function () {
      if (!confirm('Удалить сотрудника? Он потеряет доступ к компании.')) return;
      try { await api('DELETE', '/api/users/' + b.getAttribute('data-remove-user')); team = await api('GET', '/api/team'); render(); toast('Сотрудник удалён'); } catch (err) { toast(err.message); }
    }); });
    $$('[data-del]').forEach(function (b) { b.addEventListener('click', function (e) { e.stopPropagation(); var p = b.getAttribute('data-del').split(':'); removeItem(p[0], p[1]); }); });
    $$('form[data-form]').forEach(function (f) { f.addEventListener('submit', function (e) { e.preventDefault(); onSubmit(f); }); });
    $$('[data-copy]').forEach(function (b) { b.addEventListener('click', function () {
      var code = b.getAttribute('data-copy');
      if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(code).then(function () { toast('Код скопирован: ' + code); }, function () { prompt('Скопируйте код', code); });
      else prompt('Скопируйте код', code);
    }); });
    var tf = $('#teamForm'); if (tf) tf.addEventListener('submit', async function (e) {
      e.preventDefault();
      try { var r = await api('POST', '/api/invites', { role: new FormData(tf).get('role') }); team = await api('GET', '/api/team'); render(); toast('Код создан: ' + r.invite.code); }
      catch (err) { toast(err.message); }
    });

    var pi = $('#photoInput'), pb = $('#photoBtn');
    if (pb && pi) pb.addEventListener('click', function () { pi.click(); });
    if (pi) pi.addEventListener('change', function () { preparePhotoFiles(pi.files); pi.value = ''; });
    var drop = $('#drop');
    if (drop) {
      ['dragover', 'dragenter'].forEach(function (ev) { drop.addEventListener(ev, function (e) { e.preventDefault(); drop.classList.add('hot'); }); });
      ['dragleave', 'drop'].forEach(function (ev) { drop.addEventListener(ev, function (e) { e.preventDefault(); drop.classList.remove('hot'); }); });
      drop.addEventListener('drop', function (e) { preparePhotoFiles(e.dataTransfer && e.dataTransfer.files); });
    }
  }

  async function onSubmit(f) {
    var kind = f.getAttribute('data-form');
    var o = obj(state.id); if (!o) return;
    var fd = new FormData(f);
    var doneMsg = 'Сохранено';
    try {
      if (kind === 'mat') {
        if (!fd.get('name')) return;
        o.materials.push({ id: uid(), name: fd.get('name'), qty: n(fd.get('qty')), price: n(fd.get('price')), stageId: fd.get('stageId') || '', by: me.name, byPosition: me.position || '', createdAt: new Date().toISOString() });
        await persist(o);
        trackEvent('material_add', { objectId: o.id, name: String(fd.get('name')) });
      } else if (kind === 'lab') {
        if (!fd.get('name')) return;
        o.labor.push({ id: uid(), name: fd.get('name'), amount: n(fd.get('amount')), stageId: fd.get('stageId') || '', by: me.name, byPosition: me.position || '', createdAt: new Date().toISOString() });
        await persist(o);
        trackEvent('labor_add', { objectId: o.id, name: String(fd.get('name')) });
      } else if (kind === 'pay') {
        if (!n(fd.get('amount'))) return;
        o.payments.push({ id: uid(), amount: n(fd.get('amount')), date: new Date().toLocaleDateString('ru-RU'), by: me.name, byPosition: me.position || '', createdAt: new Date().toISOString() });
        await persist(o);
        trackEvent('payment_add', { objectId: o.id, amount: n(fd.get('amount')) });
      } else if (kind === 'stage') {
        if (!fd.get('name')) return;
        if (!Array.isArray(o.stages)) o.stages = [];
        o.stages.push({ id: uid(), name: String(fd.get('name')).trim(), status: 'todo', due: fd.get('due') ? String(fd.get('due')) : '', budget: Math.max(0, n(fd.get('budget'))), by: me.name, byPosition: me.position || '', createdAt: new Date().toISOString() });
        await persist(o);
        trackEvent('stage_add', { objectId: o.id, name: String(fd.get('name')).trim() });
      } else if (kind === 'photocomment') {
        if (!pendingPhotos.length) return;
        var comment = fd.get('comment') || '';
        var submitBtn = f.querySelector('button[type="submit"]'); if (submitBtn) submitBtn.disabled = true;
        var batch = pendingPhotos.slice(), added = 0, failed = [];
        for (var pi = 0; pi < batch.length; pi++) {
          var src = batch[pi], localPhotoId = uid();
          if (mode === 'server' && !offline) {
            try {
              var phRes = await api('POST', '/api/objects/' + o.id + '/photos', { src: src, comment: comment, clientId: localPhotoId });
              o.photos.push(phRes.photo); added++; writeOfflineCache(); continue;
            } catch (phErr) {
              if (!phErr.offline) { failed.push(phErr.message); continue; }
              offline = true;
            }
          }
          if (mode === 'server') {
            o.photos.push({ id: localPhotoId, clientId: localPhotoId, src: src, comment: comment, date: new Date().toLocaleDateString('ru-RU'), author: me.name, authorPosition: me.position || '' });
            queueOffline('POST', '/api/objects/' + o.id + '/photos', { src: src, comment: comment, clientId: localPhotoId }, 'Фото', localPhotoId);
            writeOfflineCache();
          } else {
            o.photos.push({ id: localPhotoId, src: src, comment: comment, date: new Date().toLocaleDateString('ru-RU'), author: me.name, authorPosition: me.position || '' });
            lsSet(KEY, JSON.stringify(data));
          }
          added++;
        }
        pendingPhotos = [];
        doneMsg = added ? ('Добавлено фото: ' + added + (failed.length ? ' · не удалось: ' + failed.length : '')) : (failed[0] || 'Не удалось добавить фото');
        if (added) { trackEvent('photo_add', { count: added, demo: mode === 'demo', objectId: o.id }); if (mode === 'demo') demoMarkStep('photo'); }
      }
      render();
      toast(doneMsg);
    } catch (err) {
      if (kind === 'photocomment') { var sb = f.querySelector('button[type="submit"]'); if (sb) sb.disabled = false; }
      toast(err.message);
    }
  }

  async function deleteObject(o) {
    if (!o) return;
    if (!confirm('Удалить объект «' + o.name + '»? Он попадёт в «Корзину», откуда его можно вернуть.')) return;
    var typed = prompt('Для подтверждения введите название объекта:');
    if (typed === null) return;
    if (typed.trim().toLowerCase() !== String(o.name).trim().toLowerCase()) { toast('Название не совпало — удаление отменено'); return; }
    try {
      if (mode === 'server') await api('DELETE', '/api/objects/' + o.id);
      data.objects = data.objects.filter(function (x) { return x.id !== o.id; });
      if (mode === 'demo') lsSet(KEY, JSON.stringify(data));
      state.view = 'list'; state.id = null; render(); toast('Объект перемещён в корзину — его можно вернуть');
    } catch (e) { toast(e.message); }
  }

  function editObjectModal(o) {
    if (!o) return;
    var m = document.createElement('div'); m.className = 'modal';
    m.innerHTML = '<div class="sheet"><h2>Изменить объект</h2><form id="editObj">' +
      '<div class="field-row"><label class="lbl">Название объекта</label><input name="name" value="' + esc(o.name) + '" required></div>' +
      '<div class="field-row"><label class="lbl">Заказчик</label><input name="client" value="' + esc(o.client) + '"></div>' +
      '<div class="grid2"><div class="field-row"><label class="lbl">Сумма сметы</label><input name="contract" type="number" min="0" step="0.01" value="' + n(o.contract) + '"></div>' +
      '<div class="field-row"><label class="lbl">Статус</label><select class="field" name="status">' +
        '<option value="work"' + (o.status === 'work' ? ' selected' : '') + '>В работе</option>' +
        '<option value="done"' + (o.status === 'done' ? ' selected' : '') + '>Сдан</option>' +
        '<option value="pause"' + (o.status === 'pause' ? ' selected' : '') + '>Пауза</option></select></div></div>' +
      '<div class="field-row"><label class="lbl">Срок оплаты по договору (необязательно)</label><input name="payDue" type="date" value="' + esc(o.payDue || '') + '"></div>' +
      '<div class="field-row"><label class="lbl">Филиал (для тарифа «Сеть»)</label><input name="branch" value="' + esc(o.branch || '') + '" placeholder="Минск / Брест / …"></div>' +
      '<div class="actions"><button class="btn ghost-dark" type="button" id="cancelEdit">Отмена</button><button class="btn" type="submit">Сохранить</button></div></form></div>';
    document.body.appendChild(m);
    var close = function () { m.remove(); };
    m.addEventListener('click', function (e) { if (e.target === m) close(); });
    $('#cancelEdit', m).addEventListener('click', close);
    $('#editObj', m).addEventListener('submit', async function (e) {
      e.preventDefault();
      var fd = new FormData(e.target);
      var patch = { name: String(fd.get('name') || '').trim(), client: String(fd.get('client') || '').trim(), contract: n(fd.get('contract')), status: fd.get('status') || 'work', payDue: String(fd.get('payDue') || ''), branch: String(fd.get('branch') || '').trim() };
      try {
        if (mode === 'server') { var r = await api('PUT', '/api/objects/' + o.id, Object.assign({}, o, patch)); Object.assign(o, r.object); }
        else { Object.assign(o, patch); o.updatedBy = me.name; o.updatedByPosition = me.position || ''; o.updatedAt = new Date().toISOString(); lsSet(KEY, JSON.stringify(data)); trackEvent('object_edit', { objectId: o.id, name: o.name }); }
        close(); render(); toast('Сохранено');
      } catch (err) { toast(err.message); }
    });
    $('input[name="name"]', m).focus();
  }

  function newObjectModal() {
    var m = document.createElement('div'); m.className = 'modal';
    m.innerHTML = '<div class="sheet"><h2>Новый объект</h2><form id="newObj">' +
      '<div class="field-row"><label class="lbl">Название объекта</label><input name="name" placeholder="ЖК «Северный», корпус 2 — электрика" required></div>' +
      '<div class="field-row"><label class="lbl">Заказчик</label><input name="client" placeholder="ООО «СтройМонтаж»" required></div>' +
      '<div class="grid2"><div class="field-row"><label class="lbl">Сумма сметы</label><input name="contract" type="number" min="0" step="0.01" placeholder="420000" required></div>' +
      '<div class="field-row"><label class="lbl">Статус</label><select class="field" name="status"><option value="work">В работе</option><option value="done">Сдан</option><option value="pause">Пауза</option></select></div></div>' +
      '<div class="field-row"><label class="lbl">Срок оплаты по договору (необязательно)</label><input name="payDue" type="date"></div>' +
      '<div class="field-row"><label class="lbl">Филиал (необязательно, для тарифа «Сеть»)</label><input name="branch" placeholder="Минск"></div>' +
      '<div class="actions"><button class="btn ghost-dark" type="button" id="cancel">Отмена</button><button class="btn" type="submit">Создать</button></div></form></div>';
    document.body.appendChild(m);
    var close = function () { m.remove(); };
    m.addEventListener('click', function (e) { if (e.target === m) close(); });
    $('#cancel', m).addEventListener('click', close);
    $('#newObj', m).addEventListener('submit', async function (e) {
      e.preventDefault();
      var fd = new FormData(e.target);
      var payload = { name: fd.get('name'), client: fd.get('client'), contract: n(fd.get('contract')), status: fd.get('status') || 'work', payDue: String(fd.get('payDue') || ''), branch: String(fd.get('branch') || '') };
      try {
        var created;
        if (mode === 'server') {
          var r = await api('POST', '/api/objects', payload);
          created = r.object;
        } else {
          created = { id: uid(), name: payload.name, client: payload.client, contract: payload.contract, status: payload.status, payDue: payload.payDue, created: new Date().toLocaleDateString('ru-RU'), materials: [], labor: [], payments: [], photos: [], stages: [], createdByName: me.name, createdByPosition: me.position || '' };
        }
        data.objects.unshift(created); lsSet(KEY, JSON.stringify(data)); close();
        if (mode === 'demo') trackEvent('object_create', { objectId: created.id, name: created.name });
        state.view = 'obj'; state.id = created.id; state.tab = 'overview'; render(); toast('Объект создан');
      } catch (err) { toast(err.message); }
    });
    $('input[name="name"]', m).focus();
  }

  function shrink(file, cb) {
    var reader = new FileReader();
    reader.onload = function () {
      var img = new Image();
      img.onload = function () {
        var max = 720, k = Math.min(1, max / Math.max(img.width, img.height));
        var c = document.createElement('canvas'); c.width = Math.round(img.width * k); c.height = Math.round(img.height * k);
        c.getContext('2d').drawImage(img, 0, 0, c.width, c.height);
        cb(c.toDataURL('image/jpeg', 0.62));
      };
      img.onerror = function () { toast('Не удалось прочитать изображение'); cb(null); };
      img.src = reader.result;
    };
    reader.readAsDataURL(file);
  }

  /* ---------------- старт ---------------- */
  async function boot() {
    applyTheme(lightTheme ? 'light' : 'dark', false);
    trackEvent('app_open');
    try { if (new URLSearchParams(location.search).get('demo') === '1') { mode = 'demo'; loadDemo(); initChrome(); render(); trackEvent('demo_enter', { via: 'url' }); return; } } catch (e) {}
    try {
      var r = await fetch(apiUrl('/api/me'), { credentials: 'same-origin', headers: authHeader({}) });
      if (r.status === 401) {
        var savedTok = lsGet(AUTO_KEY);
        if (savedTok) {
          try {
            var ar = await fetch(apiUrl('/api/autologin'), { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ token: savedTok }) });
            if (ar.ok) {
              var ad = await ar.json(); me = ad.user; company = ad.company; mode = 'server';
              await loadState(); initChrome(); render(); return;
            }
          } catch (e) {}
          try { localStorage.removeItem(AUTO_KEY); } catch (e) {}
        }
        mode = 'server'; me = null; initChrome(); renderAuth('login'); return;
      }
      if (!r.ok) throw new Error('no api');
      var d = await r.json(); me = d.user; company = d.company; mode = 'server';
      await loadState(); initChrome(); render();
    } catch (e) {
      var oc = offlineCacheRead();
      if (oc && oc.user) { me = oc.user; company = oc.company; data.objects = oc.objects || []; myPlan = oc.plan || null; tasksData = { tasks: oc.tasks || [] }; mode = 'server'; offline = true; normalizeObjects(); initChrome(); render(); return; }
      mode = 'demo'; loadDemo(); initChrome(); render();
    }
  }

  window.addEventListener('error', function (ev) { try { fetch(apiUrl('/api/client-error'), { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ message: String(ev.message || ''), stack: (ev.error && ev.error.stack) || '', page: location.pathname + location.search, ua: navigator.userAgent }) }); } catch (e) {} });
  window.addEventListener('unhandledrejection', function (ev) { try { var rr = ev.reason; fetch(apiUrl('/api/client-error'), { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ message: String((rr && rr.message) || rr || 'unhandledrejection'), stack: (rr && rr.stack) || '', page: location.pathname + location.search, ua: navigator.userAgent }) }); } catch (e) {} });
  if ('serviceWorker' in navigator && !API_BASE) { try { navigator.serviceWorker.register('./sw.js'); } catch (e) {} }
  var deferredInstall = null;
  window.addEventListener('beforeinstallprompt', function (e) { e.preventDefault(); deferredInstall = e; var ib = document.getElementById('installBtn'); if (ib) ib.hidden = false; });
  (function () { var ib = document.getElementById('installBtn'); if (ib) ib.addEventListener('click', function () { if (!deferredInstall) { toast('Откройте меню браузера и выберите «Установить приложение»'); return; } deferredInstall.prompt(); deferredInstall = null; ib.hidden = true; }); })();

  window.addEventListener('online', function () { if (mode === 'server' && me) flushOfflineQueue(); });
  document.addEventListener('click', function (e) { var b = e.target && e.target.closest ? e.target.closest('#menuBtn, #floatMenuBtn') : null; if (b) openDrawer(); });
  document.addEventListener('click', function (e) { var b = e.target && e.target.closest ? e.target.closest('[data-demo-step]') : null; if (b) demoGo(b.getAttribute('data-demo-step')); });
  $$('[data-bottom-nav]').forEach(function (b) {
    b.addEventListener('click', function () {
      var k = b.getAttribute('data-bottom-nav');
      if (k === 'objects') { state.view = 'list'; state.id = null; render(); }
      else if (k === 'tasks') openTasks();
      else if (k === 'stock') openStock();
      else openDrawer();
    });
  });
  document.addEventListener('click', function (e) { var img = e.target && e.target.closest ? e.target.closest('.photo img') : null; if (img) openPhotoFromImg(img); });
  document.addEventListener('keydown', function (e) {
    if (e.key !== 'Enter' && e.key !== ' ') return;
    var img = e.target && e.target.closest ? e.target.closest('.photo img') : null;
    if (!img) return;
    e.preventDefault(); openPhotoFromImg(img);
  });
  var themeBtn = $('#themeBtn'); if (themeBtn) themeBtn.addEventListener('click', toggleTheme);
  document.addEventListener('keydown', function (e) { if (e.key === 'Escape') closeDrawer(); });
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
  else boot();
})();

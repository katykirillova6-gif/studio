"""Телеграм-бот «Тайный Санта»: принимает заявки на подарки и присылает их администратору.

Настройки берутся из переменных окружения (в коде секретов нет):
  BOT_TOKEN       токен из BotFather (обязательно)
  ADMIN_CHAT_ID   числовой id чата, куда приходят заявки (узнать: команда /myid)
  POLICY_URL      ссылка на политику конфиденциальности
  TERMS_URL       ссылка на условия акции
  MAX_URL         ссылка на мессенджер MAX (кнопка связи и для тех, кто отказался от согласия)
  SITE_URL        адрес страницы акции (по умолчанию studio.esagensy.ru/santa)
  ORGANIZER_URL   ссылка на личный Telegram организатора для связи
"""
import asyncio
import json
import logging
import os
import re
import socket
from datetime import datetime, timedelta, timezone

from aiogram import Bot, Dispatcher, F, Router
from aiogram.client.session.aiohttp import AiohttpSession
from aiogram.exceptions import TelegramNetworkError


class RetrySession(AiohttpSession):
    """Повторяет запрос при сетевом таймауте: связь сервера с Telegram нестабильна."""

    async def make_request(self, bot, method, timeout=None):
        last = None
        for i in range(4):
            try:
                return await super().make_request(bot, method, timeout=timeout)
            except TelegramNetworkError as e:
                last = e
                logging.warning("Сетевой сбой при %s, попытка %s из 4", type(method).__name__, i + 1)
                await asyncio.sleep(1 + i)
        raise last
from aiogram.filters import Command, CommandObject
from aiogram.fsm.context import FSMContext
from aiogram.fsm.state import State, StatesGroup
from aiogram.types import (
    CallbackQuery,
    FSInputFile,
    InlineKeyboardButton,
    InlineKeyboardMarkup,
    Message,
)

BOT_TOKEN = os.getenv("BOT_TOKEN", "")
ADMIN_CHAT_ID = os.getenv("ADMIN_CHAT_ID", "").strip()
POLICY_URL = os.getenv("POLICY_URL", "").strip()
CHECKLIST_PATH = os.path.join(os.path.dirname(os.path.abspath(__file__)), "checklist.pdf")
CHECKLIST_FILE_ID = ""  # после первой отправки Telegram отдаёт id файла, дальше шлём по нему


async def send_checklist(message: Message):
    """Чек-лист в подарок к любому подарку. Ошибка отправки не должна ломать приём заявки."""
    global CHECKLIST_FILE_ID
    caption = (
        "🎁 И ещё один подарок от Санты — ваш новогодний чек-лист для проверки своего сайта ✨🎄\n\n"
        "Если хотите, чтобы я проверила ваш сайт по этому списку, напишите мне: @Katya_Kiyatkina. Обсудим формат и условия 💬"
    )
    try:
        if CHECKLIST_FILE_ID:
            doc = CHECKLIST_FILE_ID
        elif os.path.exists(CHECKLIST_PATH):
            doc = FSInputFile(CHECKLIST_PATH, filename="Чек-лист проверки сайта.pdf")
        else:
            logging.warning("Файл чек-листа не найден: %s", CHECKLIST_PATH)
            return
        sent = await message.answer_document(doc, caption=caption)
        if sent and sent.document:
            CHECKLIST_FILE_ID = sent.document.file_id
    except Exception as e:  # noqa: BLE001
        logging.warning("Не удалось отправить чек-лист: %s", e)

TERMS_URL = os.getenv("TERMS_URL", "").strip()
MAX_URL = os.getenv("MAX_URL", "").strip()
SITE_URL = os.getenv("SITE_URL", "https://studio.esagensy.ru/santa/").strip()
ORGANIZER_URL = os.getenv("ORGANIZER_URL", "https://t.me/Katya_Kiyatkina").strip()
TZ = timezone(timedelta(hours=int(os.getenv("TZ_OFFSET_HOURS", "4"))))  # Самара

MAX_ANSWER_LEN = 500

# ---------- Сценарии ----------
GIFT_TITLES = {
    "gift1": "видеоразбор вашего сайта",
    "gift2": "скидка до 15% на разработку сайта",
    "gift3": "первый экран вашего сайта",
    "gift4": "структура вашего сайта",
}

GIFT_TERMS = {
    "gift1": "Видеоразбор вашего сайта будет готов в течение 3 рабочих дней.",
    "gift3": "Первый экран вашего сайта будет готов в течение 5 рабочих дней.",
    "gift4": "Структура вашего сайта будет готова в течение 3 рабочих дней.",
}

GIFT_NAMES = {
    "gift1": "№ 1, видеоразбор сайта",
    "gift2": "№ 2, скидка до 15%",
    "gift3": "№ 3, первый экран",
    "gift4": "№ 4, структура сайта",
    "site": "Хочу такой же сайт",
}

# шаг: (ключ, вопрос, варианты кнопок или None для свободного текста)
HAS_SITE = ("Есть ли сайт", "У вас уже есть сайт?", ["Сайта ещё нет", "Сайт есть"])

FLOWS = {
    "gift1": [
        ("Сайт", "Пришлите ссылку на ваш сайт.", None),
        ("Что не нравится",
         "Есть ли что-то в вашем сайте, что не нравится или вызывает сомнения? "
         "Или что-то работает не так, как должно?", None),
    ],
    "gift2": [
        HAS_SITE,
        ("Чем занимается", "Напишите в двух словах, чем вы занимаетесь.", None),
        ("Тип сайта", "Какой сайт хотите сделать?",
         ["Лендинг", "Многостраничный сайт", "Пока не знаю"]),
        ("Когда начать",
         "Скидка 15% действует при предоплате до 31 декабря, 10% — до 15 января, 5% — до 31 января. Когда хотите начать?",
         ["В декабре", "В январе", "Пока не знаю"]),
    ],
    "gift3": [
        HAS_SITE,
        ("Чем занимается", "Кратко опишите вашу деятельность.", None),
        ("Первый экран и цель сайта",
         "Что вы хотели бы показать на первом экране сайта: какую услугу или продукт? "
         "И какая главная цель у будущего сайта?", None),
    ],
    "gift4": [
        HAS_SITE,
        ("Чем занимается",
         "Кратко опишите вашу деятельность: чем занимаетесь, что продаёте или какие услуги оказываете "
         "и кто к вам обращается.", None),
        ("Для чего сайт", "Для чего вам нужен сайт и какие у него цели?", None),
    ],
    "site": [
        ("Бизнес и подарки", "Какой у вас бизнес и какие подарки вы хотите приготовить своим клиентам?", None),
        ("Задумка", "Есть своя задумка или хотите, чтобы я что-то предложила?", ["Есть задумка", "Нужны идеи"]),
    ],
}
# если на первом шаге выбрано «Сайт есть», остальные вопросы берутся отсюда
EXISTING_SITE_FLOWS = {
    "gift2": [
        HAS_SITE,
        ("Сайт", "Пришлите ссылку на ваш сайт.", None),
        ("Что не устраивает", "Есть ли что-то, что вас не устраивает в текущем сайте? Если всё устраивает, так и напишите.", None),
        ("Тип сайта", "Какой сайт вам хотелось бы сделать?",
         ["Лендинг", "Многостраничный сайт", "Пока не знаю"]),
        ("Когда начать",
         "Скидка 15% действует при предоплате до 31 декабря, 10% — до 15 января, 5% — до 31 января. Когда вы хотели бы начать?",
         ["В декабре", "В январе", "Пока не знаю"]),
    ],
    "gift3": [
        HAS_SITE,
        ("Сайт", "Пришлите ссылку на ваш сайт.", None),
        ("Первый экран",
         "Что вас не устраивает в текущем первом экране и какую услугу или продукт на нём нужно показать?", None),
    ],
    "gift4": [
        HAS_SITE,
        ("Сайт", "Пришлите ссылку на ваш сайт.", None),
        ("Что изменить", "Что вас не устраивает в сайте и какого результата вы от него ждёте?", None),
    ],
}

INTRO = {"gift2": "Скидка до 15% действует при заказе нового сайта, в том числе вместо текущего. Точечные доработки и правки старых сайтов в неё не входят."}

CONTACT_OPTIONS = {"tg": "В Telegram", "max": "В MAX", "phone": "По телефону"}

# Кто уже получил подарок (1-4). Хранится в памяти: после перезапуска бота сбрасывается.
REQUESTED_GIFT: dict[int, str] = {}
SUBMITTED: set[tuple[int, str]] = set()
CONSENT_AT: dict[int, str] = {}


class Form(StatesGroup):
    consent = State()
    menu = State()
    answering = State()
    contact = State()
    contact_value = State()
    confirm_delete = State()


router = Router()


def kb(rows):
    return InlineKeyboardMarkup(
        inline_keyboard=[[InlineKeyboardButton(text=t, callback_data=d) for t, d in row] for row in rows]
    )


def links_line() -> str:
    parts = []
    if POLICY_URL:
        parts.append(f"Политика: {POLICY_URL}")
    if TERMS_URL:
        parts.append(f"Условия акции: {TERMS_URL}")
    return "\n" + "\n".join(parts) if parts else ""


CONSENT_TEXT = (
    "Чтобы принять заявку, мне нужно ваше согласие на обработку данных. "
    "Я сохраню только то, что вы напишете здесь, и использую это, чтобы подготовить подарок и связаться с вами."
)


def consent_intro(gift: str | None) -> str:
    head = "🎄 Привет! Это секретная комната Санты."
    if gift in GIFT_TITLES:
        return f"{head}\n🎁 Ваш подарок: {GIFT_TITLES[gift]}\n\n"
    if gift == "site":
        return f"{head}\n✨ Расскажете, какой сайт с подарками хотите для своих клиентов, и я отвечу.\n\n"
    return head + "\n\n"


async def ask_consent(message: Message, state: FSMContext, gift: str | None):
    await state.clear()
    await state.update_data(gift=gift)
    await state.set_state(Form.consent)
    await message.answer(
        consent_intro(gift) + CONSENT_TEXT + links_line(),
        reply_markup=kb([[("Согласен(на)", "consent:yes"), ("Не согласен(на)", "consent:no")]]),
        disable_web_page_preview=True,
    )


def contact_kb(with_site: bool = True):
    rows = []
    if with_site:
        rows.append([InlineKeyboardButton(text="Открыть страницу акции", url=SITE_URL)])
    rows.append([InlineKeyboardButton(text="Написать организатору в Telegram", url=ORGANIZER_URL)])
    if MAX_URL:
        rows.append([InlineKeyboardButton(text="Написать в MAX", url=MAX_URL)])
    return InlineKeyboardMarkup(inline_keyboard=rows)


async def show_info(message: Message, state: FSMContext):
    await state.clear()
    await message.answer(
        "Подарок выбирается на странице акции: откройте конверт и нажмите кнопку заявки. "
        "Если есть вопросы, можно написать организатору напрямую.",
        reply_markup=contact_kb(),
    )


# ---------- Команды ----------
@router.message(Command("start"))
async def cmd_start(message: Message, command: CommandObject, state: FSMContext):
    gift = (command.args or "").strip()
    if gift not in GIFT_NAMES:
        await show_info(message, state)
        return
    await ask_consent(message, state, gift)


@router.message(Command("help"))
async def cmd_help(message: Message):
    text = (
        "Здесь можно оставить заявку на подарок от Санты. Один человек получает один подарок.\n"
        "Команды: /start — связь и страница акции, /delete — удалить мои данные."
    ) + links_line()
    await message.answer(text, disable_web_page_preview=True)


@router.message(Command("myid"))
async def cmd_myid(message: Message):
    await message.answer(f"id этого чата: {message.chat.id}")


@router.message(Command("delete"))
async def cmd_delete(message: Message, state: FSMContext):
    await state.set_state(Form.confirm_delete)
    await message.answer(
        "Точно удалить ваши данные?",
        reply_markup=kb([[("Да, удалить", "del:yes"), ("Нет", "del:no")]]),
    )


@router.callback_query(F.data == "del:no")
async def del_no(cb: CallbackQuery, state: FSMContext):
    await state.clear()
    await cb.message.answer("Хорошо, ничего не удаляю. Чтобы вернуться к подаркам, нажмите /start.")
    await cb.answer()


@router.callback_query(F.data == "del:yes")
async def del_yes(cb: CallbackQuery, state: FSMContext, bot: Bot):
    uid = cb.from_user.id
    REQUESTED_GIFT.pop(uid, None)
    outbox_purge_user(uid)
    for key in [k for k in SUBMITTED if k[0] == uid]:
        SUBMITTED.discard(key)
    await state.clear()
    await notify_admin(
        bot,
        f"Запрос на удаление данных от {display_name(cb.from_user)}. "
        "Удалите его заявки из своей переписки и записей.",
    )
    await cb.message.answer("Данные удалены.")
    await cb.answer()


# ---------- Согласие ----------
@router.callback_query(Form.consent, F.data == "consent:no")
async def consent_no(cb: CallbackQuery, state: FSMContext):
    await state.clear()
    text = "Тогда я не могу принять заявку. Если передумаете, нажмите /start."
    if MAX_URL:
        text += f"\nИли напишите мне в MAX: {MAX_URL}"
    await cb.message.answer(text, disable_web_page_preview=True)
    await cb.answer()


@router.callback_query(Form.consent, F.data == "consent:yes")
async def consent_yes(cb: CallbackQuery, state: FSMContext):
    data = await state.get_data()
    CONSENT_AT[cb.from_user.id] = now_str()
    await cb.answer()
    if data.get("gift"):
        await start_gift(cb.message, state, cb.from_user.id, data["gift"])
    else:
        await show_info(cb.message, state)


@router.message(Form.consent)
async def consent_text_reply(message: Message):
    await message.answer(
        "Чтобы продолжить, нажмите одну из кнопок.",
        reply_markup=kb([[("Согласен(на)", "consent:yes"), ("Не согласен(на)", "consent:no")]]),
    )


async def start_gift(message: Message, state: FSMContext, uid: int, gift: str):
    if gift not in FLOWS:
        await show_info(message, state)
        return
    have = REQUESTED_GIFT.get(uid)
    if gift != "site" and have:
        if have == gift:
            await state.clear()
            await message.answer("Эта заявка уже у меня. Я отвечу в течение 1 рабочего дня.")
        else:
            await state.clear()
            await message.answer(
                "В этой акции один подарок на человека, второй получить нельзя. "
                "По любым вопросам можно написать организатору напрямую.",
                reply_markup=contact_kb(with_site=False),
            )
        return
    if gift == "site" and (uid, "site") in SUBMITTED:
        await state.clear()
        await message.answer("Эта заявка уже у меня. Я отвечу в течение 1 рабочего дня.")
        return
    await state.update_data(gift=gift, step=0, answers=[], existing=False)
    await state.set_state(Form.answering)
    if gift in INTRO:
        await message.answer(INTRO[gift])
    await ask_step(message, gift, 0)


def get_flow(gift: str, existing: bool = False) -> list:
    if existing and gift in EXISTING_SITE_FLOWS:
        return EXISTING_SITE_FLOWS[gift]
    return FLOWS[gift]


async def ask_step(message: Message, gift: str, step: int, existing: bool = False):
    key, question, options = get_flow(gift, existing)[step]
    markup = None
    if options:
        markup = kb([[(o, f"ans:{i}")] for i, o in enumerate(options)])
    await message.answer(question, reply_markup=markup)


async def record_answer(message: Message, state: FSMContext, answer: str):
    data = await state.get_data()
    gift, step = data["gift"], data["step"]
    existing = data.get("existing", False)
    if step == 0 and gift in EXISTING_SITE_FLOWS and answer == "Сайт есть":
        existing = True
    flow = get_flow(gift, existing)
    answers = data["answers"] + [(flow[step][0], answer)]
    step += 1
    await state.update_data(answers=answers, step=step, existing=existing)
    if step < len(flow):
        await ask_step(message, gift, step, existing)
    else:
        await state.set_state(Form.contact)
        await message.answer(
            "Как с вами удобнее связаться?",
            reply_markup=kb([[(v, f"contact:{k}")] for k, v in CONTACT_OPTIONS.items()]),
        )


@router.message(Form.answering, F.text)
async def answer_text(message: Message, state: FSMContext):
    data = await state.get_data()
    options = get_flow(data["gift"], data.get("existing", False))[data["step"]][2]
    if options:
        await message.answer("Выберите вариант кнопкой.")
        return
    await record_answer(message, state, clean(message.text))


@router.callback_query(Form.answering, F.data.startswith("ans:"))
async def answer_button(cb: CallbackQuery, state: FSMContext):
    data = await state.get_data()
    options = get_flow(data["gift"], data.get("existing", False))[data["step"]][2]
    idx = int(cb.data.split(":", 1)[1])
    await cb.answer()
    if not options or idx >= len(options):
        return
    await record_answer(cb.message, state, options[idx])


# ---------- Контакт ----------
@router.callback_query(Form.contact, F.data.startswith("contact:"))
async def pick_contact(cb: CallbackQuery, state: FSMContext, bot: Bot):
    kind = cb.data.split(":", 1)[1]
    await cb.answer()
    if kind == "tg":
        if cb.from_user.username:
            await state.update_data(contact="В Telegram")
            await finish(cb.message, state, bot, cb.from_user)
        else:
            await state.update_data(contact_kind="tg")
            await state.set_state(Form.contact_value)
            await cb.message.answer(
                "У вас в Telegram не указан ник, и мне будет сложно найти вас в чате. "
                "Напишите, пожалуйста, ваш ник (например, @name) или другой удобный способ связи."
            )
    elif kind in ("phone", "max"):
        await state.update_data(contact_kind=kind)
        await state.set_state(Form.contact_value)
        await cb.message.answer(
            "Напишите номер телефона одним сообщением." if kind == "phone"
            else "Напишите номер телефона, на который зарегистрирован MAX, одним сообщением."
        )


@router.message(Form.contact_value, F.text)
async def contact_value(message: Message, state: FSMContext, bot: Bot):
    data = await state.get_data()
    text = clean(message.text)
    if data.get("contact_kind") == "tg":
        if len(text) < 3:
            await message.answer("Напишите ник в Telegram, например @name, или другой способ связи.")
            return
        await state.update_data(contact=f"В Telegram, ника в профиле нет. Написал: {text}")
        await finish(message, state, bot, message.from_user)
        return
    digits = re.sub(r"\D", "", text)
    if not 10 <= len(digits) <= 15:
        await message.answer("Не похоже на номер телефона. Напишите его ещё раз, например +7 900 000-00-00.")
        return
    label = "В MAX, номер" if data["contact_kind"] == "max" else "По телефону"
    await state.update_data(contact=f"{label}: {text}")
    await finish(message, state, bot, message.from_user)


@router.message(Form.contact)
async def contact_text_reply(message: Message):
    await message.answer(
        "Выберите способ связи кнопкой.",
        reply_markup=kb([[(v, f"contact:{k}")] for k, v in CONTACT_OPTIONS.items()]),
    )


# ---------- Завершение ----------
async def finish(message: Message, state: FSMContext, bot: Bot, user):
    data = await state.get_data()
    gift = data["gift"]
    lines = [
        f"Новая заявка. Подарок: {GIFT_NAMES[gift]}",
        f"Имя: {display_name(user)}",
        "Ответы:",
    ]
    lines += [f"  {k}: {v}" for k, v in data["answers"]]
    lines += [f"Связь: {data['contact']}", f"Согласие: {CONSENT_AT.get(user.id, '-')}", f"Время: {now_str()}"]
    text = "\n".join(lines)
    uid = user.id
    outbox_add(uid, text)
    if await notify_admin(bot, text):
        outbox_remove(uid, text)
    SUBMITTED.add((uid, gift))
    if gift != "site":
        REQUESTED_GIFT[uid] = gift
    await state.clear()
    parts = ["🎅 Санта принял вашу заявку и ответит в течение 1 рабочего дня."]
    if gift in GIFT_TITLES:
        parts.append(f"🎁 Ваш подарок: {GIFT_TITLES[gift]}")
    if gift == "gift2":
        parts.append("💰 Скидка закрепляется предоплатой: 15% до 31 декабря, 10% до 15 января, 5% до 31 января включительно.")
    elif gift in GIFT_TITLES:
        parts.append(
            f"🕰 {GIFT_TERMS[gift]} Подарок готовится в порядке очереди, "
            "поэтому срок может меняться в зависимости от загруженности."
        )
        parts.append(
            "❄️ Новогодние праздники рабочими днями не считаются: если заявка пришла в конце декабря, "
            "подарок будет отправлен после них."
        )
    parts.append("🔒 Если захотите удалить свои данные, напишите /delete.")
    await message.answer("\n\n".join(parts), reply_markup=contact_kb(with_site=False))
    if gift != "site":
        await send_checklist(message)
    if gift != "site":
        await message.answer(
            "✨ А если хотите такой же сайт для своих клиентов, обратитесь ко мне, "
            "и вместе решим, что можно сделать.",
            reply_markup=contact_kb(with_site=False),
        )


@router.callback_query(F.data == "del:ask")
async def del_ask(cb: CallbackQuery, state: FSMContext):
    await cb.answer()
    await state.set_state(Form.confirm_delete)
    await cb.message.answer(
        "Точно удалить ваши данные?",
        reply_markup=kb([[("Да, удалить", "del:yes"), ("Нет", "del:no")]]),
    )


@router.callback_query(Form.menu, F.data == "consent:yes")
async def _noop(cb: CallbackQuery):
    await cb.answer()


@router.message(~F.text)
async def not_text(message: Message):
    await message.answer("Я принимаю только текст. Напишите ответ сообщением.")


@router.message()
async def fallback(message: Message):
    await message.answer(
        "Подарок выбирается на странице акции. Если есть вопрос, напишите организатору.",
        reply_markup=contact_kb(),
    )


# ---------- Вспомогательное ----------
def now_str() -> str:
    return datetime.now(TZ).strftime("%d.%m.%Y, %H:%M")


def clean(text: str) -> str:
    return text.strip()[:MAX_ANSWER_LEN]


def display_name(user) -> str:
    name = " ".join(filter(None, [user.first_name, user.last_name])) or "Без имени"
    return f"{name} · @{user.username}" if user.username else name


# ---------- Очередь недоставленных заявок ----------
# Заявка сначала записывается в файл и удаляется оттуда только после того, как
# сообщение ушло администратору. Так заявка не теряется при сетевом таймауте.
OUTBOX_PATH = os.path.join(os.getenv("DATA_DIR", os.path.dirname(os.path.abspath(__file__))), "outbox.json")


def outbox_load() -> list[dict]:
    try:
        with open(OUTBOX_PATH, encoding="utf-8") as f:
            return json.load(f)
    except FileNotFoundError:
        return []
    except Exception:
        logging.exception("Не удалось прочитать очередь заявок")
        return []


def outbox_save(items: list[dict]) -> None:
    try:
        tmp = OUTBOX_PATH + ".tmp"
        with open(tmp, "w", encoding="utf-8") as f:
            json.dump(items, f, ensure_ascii=False)
        os.replace(tmp, OUTBOX_PATH)
    except Exception:
        logging.exception("Не удалось записать очередь заявок")


def outbox_add(uid: int, text: str) -> None:
    items = outbox_load()
    items.append({"uid": uid, "text": text, "at": now_str()})
    outbox_save(items)


def outbox_remove(uid: int, text: str) -> None:
    outbox_save([i for i in outbox_load() if not (i["uid"] == uid and i["text"] == text)])


def outbox_purge_user(uid: int) -> None:
    outbox_save([i for i in outbox_load() if i["uid"] != uid])


async def outbox_worker(bot: Bot):
    """Раз в 30 секунд пытается доставить заявки, которые не ушли сразу."""
    while True:
        await asyncio.sleep(30)
        for item in outbox_load():
            text = item["text"] + f"\n(Доставлено с задержкой, заявка принята {item['at']})"
            if await notify_admin(bot, text):
                outbox_remove(item["uid"], item["text"])
                logging.info("Отложенная заявка доставлена")


async def notify_admin(bot: Bot, text: str) -> bool:
    if not ADMIN_CHAT_ID:
        logging.error("ADMIN_CHAT_ID не задан")
        return False
    try:
        await bot.send_message(ADMIN_CHAT_ID, text)
        return True
    except Exception:
        logging.exception("Не удалось отправить сообщение администратору")
        return False


async def main():
    if not BOT_TOKEN:
        raise SystemExit("Не задана переменная окружения BOT_TOKEN")
    logging.basicConfig(level=logging.INFO, format="%(asctime)s %(levelname)s %(name)s: %(message)s")
    proxy = os.getenv("TELEGRAM_PROXY", "").strip() or None  # например socks5://host:port или http://host:port
    dp = Dispatcher()
    dp.include_router(router)
    attempt = 0
    while True:
        attempt += 1
        session = RetrySession(proxy=proxy, timeout=20)
        # только IPv4: на части серверов IPv6-маршрут до Telegram не работает и запросы зависают
        session._connector_init["family"] = socket.AF_INET
        bot = Bot(BOT_TOKEN, session=session)
        try:
            logging.info("Попытка подключения к Telegram № %s (прокси: %s)", attempt, "да" if proxy else "нет")
            me = await bot.get_me()
            logging.info("Telegram отвечает. Бот @%s", me.username)
            worker = asyncio.create_task(outbox_worker(bot))
            try:
                await dp.start_polling(bot, polling_timeout=20)
            finally:
                worker.cancel()
        except Exception:
            logging.exception("Сбой связи с Telegram, повторю через 10 секунд")
        finally:
            await bot.session.close()
        await asyncio.sleep(10)


if __name__ == "__main__":
    asyncio.run(main())

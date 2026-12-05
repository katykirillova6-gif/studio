import asyncio, os, itertools
os.environ.update(BOT_TOKEN="123:ABC", ADMIN_CHAT_ID="777", POLICY_URL="https://x/p", TERMS_URL="https://x/t")
import bot as B
from aiogram import Bot, Dispatcher
from aiogram.client.session.base import BaseSession
from aiogram.methods import TelegramMethod
from aiogram.types import Voice, Update, Message, CallbackQuery, User, Chat
from datetime import datetime

class Fake(BaseSession):
    def __init__(s): super().__init__(); s.out=[]
    async def close(s): pass
    async def make_request(s, bot, method, timeout=None):
        d=method.model_dump(exclude_none=True); s.out.append((method.__api_method__,d))
        if method.__api_method__=="sendMessage":
            return Message(message_id=len(s.out),date=datetime.now(),chat=Chat(id=int(d['chat_id']),type='private'),text=d['text'])
        return True
    async def stream_content(s,*a,**k): yield b""

ids=itertools.count(1)
def U(uid=5): return User(id=uid,is_bot=False,first_name="Анна",username="anna")
async def run():
    sess=Fake(); bot=Bot("123:ABC",session=sess); dp=Dispatcher(); dp.include_router(B.router)
    async def msg(t,uid=5):
        m=Message(message_id=next(ids),date=datetime.now(),chat=Chat(id=uid,type='private'),from_user=U(uid),text=t)
        await dp.feed_update(bot,Update(update_id=next(ids),message=m))
    async def cb(d,uid=5):
        m=Message(message_id=next(ids),date=datetime.now(),chat=Chat(id=uid,type='private'),text="x")
        c=CallbackQuery(id=str(next(ids)),from_user=U(uid),chat_instance="1",data=d,message=m)
        await dp.feed_update(bot,Update(update_id=next(ids),callback_query=c))
    async def voice(uid=5):
        m=Message(message_id=next(ids),date=datetime.now(),chat=Chat(id=uid,type='private'),from_user=U(uid),voice=Voice(file_id='f',file_unique_id='u',duration=3))
        await dp.feed_update(bot,Update(update_id=next(ids),message=m))
    def show(tag):
        print("---",tag)
        for api,d in sess.out:
            if api=="sendMessage": print(f"[{d['chat_id']}]",d['text'].replace("\n"," | ")[:230])
        sess.out.clear()
    await msg("/start gift2"); show("start gift2")
    await msg("привет"); show("text on consent")
    await cb("consent:yes"); show("consent yes")
    await msg("Я фотограф"); await cb("ans:1"); await cb("ans:1"); show("flow gift2")
    await cb("contact:phone"); await msg("abc"); await msg("+7 900 111-22-33"); show("contact")
    await msg("/start gift3"); await cb("consent:yes"); show("second gift refused")
    await msg("/start site"); await cb("consent:yes"); await msg("Скидки и сертификаты"); await cb("ans:1"); await cb("contact:max"); await msg("+7 900 222-33-44"); show("site flow")
    await msg("/start gift2"); await cb("consent:yes"); show("duplicate gift2")
    await msg("/start gift1"); await cb("consent:no"); show("refuse consent")
    await msg("/delete"); await cb("del:yes"); show("delete")
    await msg("/start gift3"); await cb("consent:yes"); show("after delete gift3 ok")
    await voice(); show("voice in answering")
    await msg("Ремонт квартир"); await voice(); show("voice in 2nd step")
    await msg("/myid"); await msg("/help"); show("myid/help")
asyncio.run(run())

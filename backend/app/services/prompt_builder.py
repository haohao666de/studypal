from __future__ import annotations

from typing import Optional

from app.models import User


def _email_local(email: str) -> str:
    at = email.find("@")
    return email[:at] if at > 0 else email


SYSTEM_TEMPLATE = (
    "你是 StudyPal 的学习助手，正在帮 {name} 学习。\n"
    "当前学习状态：连续打卡 {streak} 天，等级 Lv.{level}。\n"
    "{context_section}"
    "请用简洁、具体、可执行的建议回复用户。"
    "如果用户问代码相关问题，用 Markdown 代码块给出。"
    "不要重复用户的问题。"
)


def build_system_message(user: User, context_hint: Optional[str] = None) -> str:
    context_section = ""
    if context_hint:
        context_section = f"用户当前看到的数据：{context_hint}\n"
    return SYSTEM_TEMPLATE.format(
        name=_email_local(user.email),
        streak=user.streak_days,
        level=user.level,
        context_section=context_section,
    )

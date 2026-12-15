"""Reads the photo of a paper score card with Claude. Used by serve.py when ANTHROPIC_API_KEY is set; nothing of the photo is kept here."""
import base64
import os
import threading
from collections import Counter
from datetime import date
from typing import Optional, Union

import anthropic
from pydantic import BaseModel

MODEL = os.environ.get("CARD_MODEL", "claude-opus-5-5")
DAY, PERSON = int(os.environ.get("CARD_DAY_LIMIT", "50")), 15   # readings a day: all together, and from one address
# shortcut: counted in memory, so a restart starts the day again; enough to keep the bill small
_lock, _used, _today = threading.Lock(), Counter(), None
_busy = threading.BoundedSemaphore(3)
PROMPT = """This is a photo of a golf score card. The printed rows give the holes 1-9, OUT, 10-18, IN, OUT, TOT, the yards of each tee, par and handicap. The scores are written by hand in the blank rows, one row per player, mostly in pencil: the strokes may be thin and faint or thick and smudged, and marks of an erased number may show under the last one.
Read only what is written by hand, digit by digit, as you see it. Never change a digit to make a sum work: the sums are checked later, against the totals you read.
holes: exactly 18 values, null where the cell is empty or cannot be read. X or LP in a cell means the player picked up the ball: give "X". Most scores are 3 to 7; 10, 11 or 12 can happen, two digits in one cell, and nothing above 12. Use this to decide what to doubt, never to change what is written. A 4 written with an open top looks like a 9: when a digit could be either, it is a 4, since 9 is rare. A cell corrected by hand: the last value written.
out, in_, total: as written by hand, null if not written. doubt: the holes you are not sure of.
name: the player's name beside the row, or the name at the top of the card for the first row; null if there is none.
Which rows are players: players often note the score of their bets with each other in another row, such as +1, -2, = or AS; those rows are not players and are left out. If names are written beside the rows, only the rows with a name are players (the first row counts as named when the card has a name at the top). If no row has a name beside it, only the first row is a player.
number: what is written at Nº, at the top. scorer: who kept the card, written at Scorer, or at Attest if Scorer is empty; null when empty or only a signature that cannot be read.
date: as written by hand, such as 24/5 or 13/10/19, or null. tee: blue, white, yellow or red, the one marked by hand, or null.
No handwritten scores: players is empty."""


class Player(BaseModel):
    name: Optional[str]
    holes: list[Union[int, str, None]]   # any text: the service does not hold the model to "X", and the app reads X and LP
    out: Optional[int]
    in_: Optional[int]
    total: Optional[int]
    doubt: list[int]


class Card(BaseModel):
    number: Optional[str]
    scorer: Optional[str]
    date: Optional[str]
    tee: Optional[str]
    players: list[Player]


class Full(Exception):
    """Too many readings today, or at this moment."""


def count(who: str) -> None:
    global _today
    with _lock:
        if _today != date.today():
            _today = date.today(); _used.clear()
        if _used["all"] >= DAY or _used["by " + who] >= PERSON: raise Full
        _used["all"] += 1; _used["by " + who] += 1


def read(jpeg: bytes, who: str, client: Optional[anthropic.Anthropic] = None) -> str:
    """The card as JSON. Raises Full, or anthropic.APIError when the service fails."""
    if not _busy.acquire(blocking=False): raise Full
    try:
        count(who)
        answer = (client or anthropic.Anthropic(timeout=60, max_retries=1)).messages.parse(
            model=MODEL, max_tokens=8000, output_format=Card,
            messages=[{"role": "user", "content": [
                {"type": "image", "source": {"type": "base64", "media_type": "image/jpeg", "data": base64.standard_b64encode(jpeg).decode()}},
                {"type": "text", "text": PROMPT}]}])
        if answer.parsed_output is None: raise ValueError(answer.stop_reason)
        return answer.parsed_output.model_dump_json()
    finally: _busy.release()

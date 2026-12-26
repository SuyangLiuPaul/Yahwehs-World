# 雅伟之界 / Yahweh's World — which Bible editions the reader offers (decision, 2026-11-20)

The owner asked for **only the most reliable few editions**, using the text as it stands
after the fixes Yahweh's Words and Yahweh's Sword made this month.

**Decision: six, down from eight. Cut `kjv` and `asv-yhwh`.** Every UI language keeps at
least one edition and every default is unchanged.

Source of bytes: the Words harvest `/Volumes/androidbuild/offload-work/harvest-words`
(branch `harvest/words-1.8.4`), read-only. Comparison app: the Sword harvest
`/Volumes/androidbuild/offload-work/harvest-sword` (`ab4daeea` and later).

---

## 1. The list

| # | id | language | label | licence | default |
|---|---|---|---|---|---|
| 1 | `bsb-yhwh` | en | BSB (Yahweh) | CC0 (public domain) | **default for `en`** |
| 2 | `web-yhwh` | en | WEB | public domain | |
| 3 | `cuvs-yhwh` | zh-Hans | 和合本雅伟版 | © Yahweh De Hua Ministry · used with permission | **default for `zh-Hans`** |
| 4 | `cuvs-yhwh-tr` | zh-Hant | 和合本雅偉版 | © Yahweh De Hua Ministry · used with permission | **default for `zh-Hant`** |
| 5 | `rst-yhwh` | ru | СП (Яхве) | public domain base, name restored by Yahweh's Words | **default for `ru`** |
| 6 | `rst` | ru | СП | public domain | |

Cut: `kjv`, `asv-yhwh`.

The defaults are the ones the reader already had
(`{ en: 'bsb-yhwh', 'zh-Hans': 'cuvs-yhwh', 'zh-Hant': 'cuvs-yhwh-tr', ru: 'rst-yhwh' }`),
so nobody's saved choice moves except a reader who had picked KJV or ASV, who falls back
to that language's default.

---

## 2. The two cuts

### `kjv` — cut

**It carries the Johannine Comma, and the reader would print it as Scripture.** Words'
`assets/kjv.json` reads at 1 John 5:7:

> For there are three that bear record in heaven, the Father, the Word, and the Holy
> Ghost: and these three are one.

The other three English editions print the critical text there (BSB and WEB: "For there
are three that testify:"). The church teaches that Yahweh is the one God, and its rule is
that this vocabulary is never used, not even to deny it; the one bundled English edition
whose base text interpolates it is the wrong one to keep. This is a property of the
Textus Receptus the 1611/1769 KJV rests on, not a defect we could repair — the frozen
text is the publisher's.

Secondary: in the stored bytes the KJV's divine name is **not** restored at all
(`Yahweh` 0 verses, small-capital `LORD` 5,551). It reads Yahweh on screen only because
`src/reader/text.ts` rewrites it at display time. That is correct behaviour, ported from
Words, but it means the KJV is the one edition of the eight whose name comes entirely
from our own display rule rather than from the text.

### `asv-yhwh` — cut

**Words and Sword do not ship the same ASV, and the copy World pins is the damaged one.**
Measured over all 31,086 verses, after normalising footnote markup and whitespace:

| edition | verses differing, Words vs Sword | verses containing `[…]` |
|---|---|---|
| `web-yhwh` | 0 (files byte-identical) | — |
| `rst`, `rst-yhwh` | 0 (files byte-identical) | — |
| `bsb-yhwh` | 0 (notes only: Sword 237, Words 0) | — |
| `kjv` | 0 (trailing newline per verse only) | — |
| `cuvs-yhwh`, `cuvs-yhwh-tr` | 0 (note notation only, 83 verses each) | — |
| **`asv-yhwh`** | **3,602** | Words **63**, Sword **3,655** |

The ASV 1901 marks words supplied by the translators; Sword's copy keeps those marks,
Words' copy lost them in 3,592 verses. Example, Zechariah 11:12 — Sword `thirty [pieces
of silver]`, Words `thirty pieces of silver`. World pins Words' bytes, so World would
ship the copy that silently presents the translators' own insertions as the Hebrew.

Secondary: the ASV is superseded in its own line. The World English Bible, which World
keeps, **is** a revision of the ASV 1901 — same textual tradition, modern English, and
the divine name already printed as Yahweh instead of Jehovah. Keeping both means keeping
the archaic parent of an edition we already have. The ASV also still shouts `JEHOVAH` in
four quoted inscriptions (Exod 28:36, Exod 39:30, Deut 28:58, Zech 14:20), which the
ministry left as printed and Words records as deliberate.

---

## 3. Each keep, judged

Criteria asked for: textual reliability, copyright clarity, the divine name, known
defects, and whether Words and Sword ship the same text.

### `bsb-yhwh` — keep, default for English
Berean Standard Bible, public domain outright (CC0) since 2023-04-30 — the clearest
licence of the eight, and Words' permission register says nothing is owed. Modern
translation on a modern critical base (16 verses of the Byzantine additions are absent,
Matthew 17:21 among them). Divine name: the ministry's own editorial restoration, 5,939
verses. Words and Sword carry the same text (Sword adds 237 footnotes; the text is
identical). Defect of record: the restoration is incomplete in the data — 110 verses
still print small-capital `the LORD` (e.g. 1 Chronicles 10:14, 29:9). The display rule in
`src/reader/text.ts` turns every one of those into Yahweh on screen and on the clipboard,
and `tests/reader/editions.test.ts` already fails if one survives, so no reader sees
`LORD`; the shipped bytes nevertheless are not fully restored and that is why this is
written down.

### `web-yhwh` — keep
World English Bible, public domain, from eBible.org through Yahwehdehua (source code
`webs`). **The only edition World ships where the divine name is the translators' own
published choice, not our restoration**: Words records a counted restoration pass for BSB
(5,942 verses) and ASV (5,787) and none for the WEB, and the WEB's own text prints
Yahweh (5,792 verses here, one residual `LORD` that the display rule covers). Words and
Sword ship it **byte-identical**. Modern English in the ASV's line, so it carries the
textual tradition the cut ASV represented, in a form a reader can actually read. No
Apocrypha, as the credit says. Four verses absent by source versification.

### `cuvs-yhwh` — keep, default for Simplified Chinese
### `cuvs-yhwh-tr` — keep, default for Traditional Chinese
The church's own edition, and the only Chinese text we hold rights to — there is no
alternative to weigh it against. Licence is the weakest kind in the list (no public
domain: © Yahweh De Hua Ministry, used with permission, which is Words' own recorded
wording and what the reader is shown), but it is the church's own publisher and the
wording is pinned by `tests/gallery/editions-brief.test.ts` and `verify-gallery.mjs`.

**This is the edition the month's work fixed, and it is the reason to refresh the pin.**
On 2026-11-19 the owner ruled the thirteenth thaw (Words `907a5e8c`, Sword `ab4daeea`):
the publisher's frozen 2026-09-02 text, plus the pastor's rulings, plus the owner's
own recorded edits. Words changed 286 Simplified / 281 Traditional verses, Sword 36 / 33.
Verified here over all 31,102 verses of each script: with the note notation set aside,
**Words and Sword are now word-identical in both scripts** (83 verses differ in each, all
of them notation only — Words `<note: …>` against Sword's own form). Before this ruling
they differed in 404 / 396 verses. World's old pin (`9abbc010…`, `0f6a4056…`) is the
pre-ruling text, so the refresh in §5 is what puts the unified text in front of readers.

Defect of record, inherited and still open: `cuvs-yhwh-tr` writes 奮**鋭**黨 with U+92ED,
the Japanese form, in four verses (Matt 10:4, Mark 3:18, Luke 6:15, Acts 1:13); printed
Traditional has 奮**銳**黨 (U+92B3), which appears nowhere in the file. This is a hole in
the Traditional conversion layer, recorded in Words' TODO §2-W17 as belonging to the
conversion layer and not to this repo. It is four verses in the only Traditional text we
have; it is not a reason to cut, and it is on the owner list in §7.

### `rst-yhwh` — keep, default for Russian
Synodal 1876 — public domain — with the divine name restored by Words' own generator:
5,798 verses read Яхве, Adonai YHWH is «Владыка Яхве», the New Testament is untouched and
«Господь» stays where it is printed (951 verses). Built only from the public-domain
Synodal; never from RusSynodalLIO, which is copyrighted and test-only. Words and Sword
ship it **byte-identical**. The change list is public
(`yahwehword.com/rst-yhwh/changes.csv`), which is why an edition with an editorial layer
can be the default honestly.

Reliability caveat, carried over from Words §2ab(1) and still open: **160 of the verses
were decided by hand against the Hebrew and no Russian reader has reviewed them**, nor
the 856 multi-name verses. That is the reason the next edition stays.

### `rst` — keep
The printed Synodal as published, public domain, from eBible.org, no editorial layer at
all. Words and Sword ship it **byte-identical**. It earns its place as the witness behind
`rst-yhwh`: while the 160 hand decisions are unreviewed, a Russian reader in World can
see what the Synodal actually prints without leaving the app. Words keeps it selectable
for the same reason (TODO §2ab: "The printed `rst` stays selectable and unchanged"), so
World follows the sibling apps rather than inventing a different rule. Defect repaired
this cycle and verified here: the first half of the psalm titles of Psalms 51, 52, 54 and
60, which Words' importer used to overwrite, is present again in the pinned bytes.

**If the owner wants four instead of six**, the two to go are `web-yhwh` and `rst` — each
is the second edition of a language whose first edition already serves. Neither is
recommended: dropping `web-yhwh` leaves English with no edition whose divine name is the
publisher's own, and dropping `rst` leaves Russian with only the edition whose 160 hand
decisions are unreviewed.

---

## 4. Footnotes and the doctrine filter

World's reader shows footnotes inline (`src/reader/text.ts` `tokenize`) and applies **no**
doctrine filter. Checked against the rules-version-4 ruling of 2026-11-19
(`docs/audit/hosted-footnote-doctrine-audit-2026-11-19.md` §8.4): of the six editions
kept, only `cuvs-yhwh` and `cuvs-yhwh-tr` carry footnotes at all (1,218 each), and
version 4 hides **none** of them in either app. `bsb-yhwh`, `web-yhwh`, `rst` and
`rst-yhwh` carry no footnotes in Words' bytes. So World ships nothing version 4 would
hide, and needs no filter today.

This is a measured fact about today's six editions, not a property of the code. Any
edition added later — a 文言 text, CNET, OGT, LEB — would need Words'
`lib/utils/footnote_filter.dart` ported before it could ship here. Noted in §7.

---

## 5. What is pinned

`src/reader/sources.lock.json` moves from Words `b3c01be3` to the harvest commit. Of the
files World reads, these changed:

| file | old SHA-256 | new SHA-256 | why |
|---|---|---|---|
| `assets/cuvs-yhwh.json` | `9abbc010…` | `90bd32e0…` | the 11-19 unification, 286 verses |
| `assets/cuvs-yhwh-tr.json` | `0f6a4056…` | `834e92e8…` | the same, 281 verses |
| `assets/section_titles.json` | `f42aa3a6…` | `0e8a0459…` | headings follow the text |
| `lib/constants/bible_versions.dart` | `2bb28f9e…` | — | labels; NASB row removed in 1.8.4 |
| `lib/constants/book_name_mapping.dart` | `ae08823c…` | — | book names |
| `lib/utils/reference_parser.dart` | `fb00f239…` | — | reference abbreviations |

`bsb-yhwh`, `web-yhwh`, `rst-yhwh` and `rst` are **unchanged** — byte-identical to the
old pin, so the refresh touches only the Chinese text and the headings. `kjv` and
`asv-yhwh` leave the lock with the editions.

NASB is not a question here: Lockman refused it for new apps on 2026-10-31 and Words
deleted the text in 1.8.4. LEB is back in Words and Sword but has never been in World and
is not proposed — it is a licence request (`docs/leb-licence-request.md`), not a grant.

---

## 6. Size

Removing two editions removes 132 book files and their bytes from the shipped bundle:
`kjv` 7,604,380 and `asv-yhwh` 6,393,312 source bytes. Measured on the shipped book files (`dist-reader/data/reader/text/`): `kjv` 4,295,387 bytes
and `asv-yhwh` 4,205,164 bytes, 66 files each, **8,500,551 bytes saved** (the source files are larger
because they hold footnote and metadata fields the per-book cut leaves out). The generated reader tree is now 29,977,711 bytes.

---

## 7. For the owner

1. **Licence, Chinese.** 和合本雅伟版 is the only edition in the list that is not public
   domain. It ships on the ministry's own permission, with no written document on file
   (Words' register: "© Yahweh De Hua Ministry, used with permission"). Nothing new is
   asked; recorded because it is the one licence in the list that rests on a relayed
   permission.
2. **Russian editorial layer unreviewed.** The 160 hand decisions and 856 multi-name
   verses of `rst-yhwh` still want a Russian reader (Words §2ab(1)). Plain `rst` stays in
   the list because of this; if a Russian reader clears them, dropping `rst` becomes
   reasonable.
3. **繁體 conversion defect.** Four verses of 和合本雅偉版 write 奮鋭黨 (U+92ED) where
   printed Traditional has 奮銳黨 (U+92B3). The fix belongs in Words' Traditional
   conversion layer and would then flow here through the pin. Should it go on the
   rulings sheet?
4. **No footnote filter in World.** True today because the six editions carry nothing
   version 4 hides (§4). Before any further edition is added here, Words'
   `footnote_filter.dart` has to be ported.
5. **Six, or four?** The fallback in §3 is recorded if the owner wants the list shorter.

Nothing in this document was pushed, released, deployed or uploaded.

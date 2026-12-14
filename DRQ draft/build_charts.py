#!/usr/bin/env python3
"""Render the charts used by the DRQ drafts. Numbers are copied from the cited official series."""

from pathlib import Path

import matplotlib

matplotlib.use("Agg")
import matplotlib.pyplot as plt
from matplotlib import font_manager

font_manager.fontManager.addfont("/usr/share/fonts/truetype/wqy/wqy-microhei.ttc")
plt.rcParams["font.family"] = "WenQuanYi Micro Hei"
plt.rcParams["axes.unicode_minus"] = False
plt.rcParams["figure.facecolor"] = "white"
plt.rcParams["savefig.facecolor"] = "white"
plt.rcParams["axes.edgecolor"] = "#222222"
plt.rcParams["axes.labelcolor"] = "#222222"
plt.rcParams["xtick.color"] = "#222222"
plt.rcParams["ytick.color"] = "#222222"

ROOT = Path(__file__).resolve().parent
BLUE = "#1f4e79"
ORANGE = "#c45911"
GREEN = "#2e7d4f"
GREY = "#666666"


def footer(ax, text):
    ax.figure.text(0.01, 0.01, text, fontsize=8, color=GREY, ha="left", va="bottom")


def save(fig, path):
    fig.tight_layout(rect=(0, 0.03, 1, 1))
    fig.savefig(path, dpi=150)
    plt.close(fig)


def layoffs():
    years = ["2019", "2020", "2021", "2022", "2023", "2024"]
    values = [18911, 386877, 127085, 25114, 64855, 77565]
    fig, ax = plt.subplots(figsize=(8.2, 4.6))
    bars = ax.bar(years, values, color=BLUE, width=0.72)
    for bar, value in zip(bars, values):
        ax.text(
            bar.get_x() + bar.get_width() / 2,
            bar.get_height() + 6000,
            f"{value:,}".replace(",", " "),
            ha="center",
            va="bottom",
            fontsize=9,
        )
    ax.set_ylabel("受裁員影響的工人人數")
    ax.set_ylim(0, 460000)
    ax.set_axisbelow(True)
    ax.yaxis.grid(True, color="#e6e6e6")
    ax.spines["top"].set_visible(False)
    ax.spines["right"].set_visible(False)
    footer(ax, "人力部長 2025 年 5 月向國會提出的全年人數。2025 年只得首四個月，沒有畫進全年圖。")
    save(fig, ROOT / "01-印尼下游產業/images/layoffs.png")


def tech_crime():
    years = ["2020", "2021", "2022", "2023", "2024"]
    cases = [12916, 16159, 22797, 34112, 33903]
    losses = [2964.1, 3023.8, 3215.4, 5496.8, 5129.0]
    fig, axes = plt.subplots(1, 2, figsize=(9.2, 4.4))
    panels = (
        (axes[0], cases, "宗數", 46000, BLUE, lambda v: f"{v:,}".replace(",", " ")),
        (axes[1], losses, "損失（百萬港元）", 7500, ORANGE, lambda v: f"{v:.1f}"),
    )
    for ax, values, ylabel, ymax, color, fmt in panels:
        bars = ax.bar(years, values, color=color, width=0.68)
        ax.set_ylabel(ylabel)
        ax.set_ylim(0, ymax)
        for bar, value in zip(bars, values):
            ax.text(
                bar.get_x() + bar.get_width() / 2,
                bar.get_height() + ymax * 0.015,
                fmt(value),
                ha="center",
                va="bottom",
                fontsize=8,
            )
        ax.set_axisbelow(True)
        ax.yaxis.grid(True, color="#e6e6e6")
        ax.spines["top"].set_visible(False)
        ax.spines["right"].set_visible(False)
    footer(axes[0], "香港警務處回覆立法會財務委員會的科技罪案宗數及損失。2025 年損失未列入此圖。")
    save(fig, ROOT / "02-香港網絡安全/images/tech-crime.png")


def price_index():
    series = [
        ("01-2023", 338.3, ""), ("02-2023", 346.8, ""), ("03-2023", 352.3, ""),
        ("04-2023", 354.2, ""), ("05-2023", 350.4, ""), ("06-2023", 347.3, ""),
        ("07-2023", 344.0, ""), ("08-2023", 337.0, ""), ("09-2023", 329.1, ""),
        ("10-2023", 322.0, ""), ("11-2023", 315.6, ""), ("12-2023", 311.3, ""),
        ("01-2024", 307.3, ""), ("02-2024", 302.4, ""), ("03-2024", 308.1, ""),
        ("04-2024", 309.6, ""), ("05-2024", 305.5, ""), ("06-2024", 302.5, ""),
        ("07-2024", 297.6, ""), ("08-2024", 292.0, ""), ("09-2024", 287.9, ""),
        ("10-2024", 291.0, ""), ("11-2024", 291.5, ""), ("12-2024", 289.2, ""),
        ("01-2025", 287.2, ""), ("02-2025", 285.6, ""), ("03-2025", 284.9, ""),
        ("04-2025", 286.5, ""), ("05-2025", 286.5, ""), ("06-2025", 286.7, ""),
        ("07-2025", 288.1, ""), ("08-2025", 288.8, ""), ("09-2025", 293.4, ""),
        ("10-2025", 294.9, ""), ("11-2025", 298.7, ""), ("12-2025", 299.6, ""),
        ("01-2026", 302.8, ""), ("02-2026", 308.4, ""), ("03-2026", 314.0, ""),
        ("04-2026", 317.9, ""), ("05-2026", 322.6, ""), ("06-2026", 323.4, ""),
        ("07-2026", 319.9, ""), ("08-2026", 320.2, "P"), ("09-2026", 320.9, "P"),
        ("10-2026", 319.0, "P"),
    ]
    xs = list(range(len(series)))
    ys = [row[1] for row in series]
    fig, ax = plt.subplots(figsize=(8.6, 4.6))
    ax.plot(xs, ys, color=BLUE, linewidth=1.8)
    ax.axvline(13.5, color=ORANGE, linewidth=1, linestyle="--")
    ax.text(14.0, 360, "2月28日撤銷措施", color=ORANGE, fontsize=8, ha="left")
    ax.set_ylabel("售價指數（所有類別）")
    ax.set_ylim(270, 375)
    ticks = [i for i, row in enumerate(series) if row[0].startswith("01-") or row[0] == "10-2026"]
    ax.set_xticks(ticks)
    labels = []
    for i in ticks:
        month, year = series[i][0].split("-")
        labels.append(f"{year}年{int(month)}月")
    ax.set_xticklabels(labels)
    ax.set_axisbelow(True)
    ax.yaxis.grid(True, color="#e6e6e6")
    ax.spines["top"].set_visible(False)
    ax.spines["right"].set_visible(False)
    footer(ax, "差餉物業估價署私人住宅售價指數。2026年8月至10月為臨時數字。")
    save(fig, ROOT / "03-香港住宅印花稅/images/price-index.png")


def diesel():
    labels = [
        "漁民",
        "半島公共交通",
        "合資格物流",
        "沙巴、砂拉越\n及納閩零售",
        "半島一般零售\n（6月10日起）",
        "商業價格\n（部長所述曾達）",
    ]
    prices = [1.65, 1.88, 2.15, 2.15, 3.35, 3.50]
    fig, ax = plt.subplots(figsize=(8.4, 4.8))
    colors = [BLUE, BLUE, BLUE, GREEN, ORANGE, GREY]
    bars = ax.bar(labels, prices, color=colors, width=0.72)
    for bar, price in zip(bars, prices):
        ax.text(bar.get_x() + bar.get_width() / 2, price + 0.06, f"{price:.2f}", ha="center", fontsize=9)
    ax.set_ylabel("令吉／公升")
    ax.set_ylim(0, 4.2)
    ax.set_axisbelow(True)
    ax.yaxis.grid(True, color="#e6e6e6")
    ax.spines["top"].set_visible(False)
    ax.spines["right"].set_visible(False)
    footer(ax, "馬來西亞財政部 2024 年 6 月 9 日公布的價格；商業價格為部長所述曾達到的水平。")
    save(fig, ROOT / "04-馬來西亞柴油補貼/images/diesel-prices.png")


def subsidy_ratio():
    years = list(range(1, 26))
    within = []
    beyond = []
    for year in years:
        if year <= 3:
            within.append(50)
            beyond.append(50)
        elif year == 4:
            within.append(45)
            beyond.append(45)
        elif year == 5:
            within.append(40)
            beyond.append(40)
        elif year == 6:
            within.append(35)
            beyond.append(35)
        elif year == 7:
            within.append(30)
            beyond.append(30)
        elif year == 8:
            within.append(25)
            beyond.append(25)
        elif year == 9:
            within.append(20)
            beyond.append(20)
        elif year <= 11:
            within.append(20)
            beyond.append(15 if year == 10 else 10)
        elif year <= 13:
            within.append(15)
            beyond.append(5 if year == 12 else 0)
        elif year <= 19:
            within.append(10)
            beyond.append(0)
        else:
            within.append(5)
            beyond.append(0)
    def bands(values):
        xs = []
        ys = []
        for year, value in zip(years, values):
            xs.extend([year - 0.5, year + 0.5])
            ys.extend([value, value])
        return xs, ys

    fig, ax = plt.subplots(figsize=(8.4, 4.6))
    ax.plot(*bands(within), color=BLUE, linewidth=2, label="首 50 萬元以內")
    ax.plot(*bands(beyond), color=ORANGE, linewidth=2, linestyle="--", label="超出 50 萬元")
    ax.set_xlim(0.5, 25.5)
    ax.set_ylim(-2, 62)
    ax.set_xlabel("資助年")
    ax.set_ylabel("表列資助比例（%）")
    ax.set_xticks([1, 5, 9, 13, 19, 25])
    ax.legend(frameon=False, loc="upper right")
    ax.set_axisbelow(True)
    ax.yaxis.grid(True, color="#e6e6e6")
    ax.spines["top"].set_visible(False)
    ax.spines["right"].set_visible(False)
    footer(ax, "勞工處資助計劃表列比例。首 9 年在門檻以內另設僱主負擔上限，圖中未把上限折成更高的實際比例。")
    save(fig, ROOT / "05-香港強積金對沖/images/subsidy-ratio.png")


def cbam():
    labels = ["2026年第1季", "2026年第2季", "2026年第3季"]
    prices = [75.36, 75.28, 82.32]
    fig, ax = plt.subplots(figsize=(7.2, 4.4))
    bars = ax.bar(labels, prices, color=BLUE, width=0.62)
    for bar, price in zip(bars, prices):
        ax.text(bar.get_x() + bar.get_width() / 2, price + 0.8, f"{price:.2f}", ha="center", fontsize=10)
    ax.set_ylabel("歐元／噸二氧化碳")
    ax.set_ylim(0, 100)
    ax.set_axisbelow(True)
    ax.yaxis.grid(True, color="#e6e6e6")
    ax.spines["top"].set_visible(False)
    ax.spines["right"].set_visible(False)
    footer(ax, "歐盟委員會公布的 2026 年季度證書價格。第 4 季價格於 2027 年 1 月 4 日才公布。")
    save(fig, ROOT / "06-歐盟碳邊境調節/images/cbam-prices.png")


def departures():
    labels = ["羅湖", "落馬洲支線", "深圳灣", "香園圍", "港珠澳大橋", "高鐵西九龍"]
    y2024 = [25907, 22094, 12212, 10519, 9381, 6272]
    y2025 = [28730, 23438, 16141, 12034, 10525, 7243]
    import numpy as np

    xs = np.arange(len(labels))
    fig, ax = plt.subplots(figsize=(8.6, 4.6))
    ax.bar(xs - 0.18, y2024, width=0.36, color=BLUE, label="2024")
    ax.bar(xs + 0.18, y2025, width=0.36, color=ORANGE, label="2025")
    ax.set_xticks(xs)
    ax.set_xticklabels(labels)
    ax.set_ylabel("千人次")
    ax.legend(frameon=False)
    ax.set_axisbelow(True)
    ax.yaxis.grid(True, color="#e6e6e6")
    ax.spines["top"].set_visible(False)
    ax.spines["right"].set_visible(False)
    footer(ax, "政府統計處：離港香港居民，按管制站劃分。不包括司機及被拒入境者。")
    save(fig, ROOT / "07-港人北上消費/images/departures.png")


def retail():
    years = ["2023", "2024", "2025"]
    value = [121.3, 112.5, 113.5]
    volume = [113.9, 103.7, 103.3]
    fig, ax = plt.subplots(figsize=(7.2, 4.4))
    ax.plot(years, value, color=BLUE, marker="o", linewidth=2, label="價值指數")
    ax.plot(years, volume, color=ORANGE, marker="s", linewidth=2, label="數量指數")
    for x, y in zip(years, value):
        ax.text(x, y + 0.6, f"{y:.1f}", ha="center", color=BLUE, fontsize=9)
    for x, y in zip(years, volume):
        ax.text(x, y - 1.5, f"{y:.1f}", ha="center", color=ORANGE, fontsize=9)
    ax.set_ylabel("指數（2019年10月至2020年9月 = 100）")
    ax.set_ylim(95, 128)
    ax.legend(frameon=False)
    ax.set_axisbelow(True)
    ax.yaxis.grid(True, color="#e6e6e6")
    ax.spines["top"].set_visible(False)
    ax.spines["right"].set_visible(False)
    footer(ax, "政府統計處零售業銷貨價值及數量指數（全年）。")
    save(fig, ROOT / "07-港人北上消費/images/retail-index.png")


if __name__ == "__main__":
    layoffs()
    tech_crime()
    price_index()
    diesel()
    subsidy_ratio()
    cbam()
    departures()
    retail()
    print("ok")

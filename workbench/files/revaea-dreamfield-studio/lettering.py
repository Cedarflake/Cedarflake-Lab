from __future__ import annotations

import math
import re
import xml.etree.ElementTree as ET
from dataclasses import asdict, dataclass
from typing import Literal

from core import monochrome_palette
from font_library import FONT_ID
from PySide6.QtCore import Qt
from PySide6.QtGui import QFontMetricsF, QPainterPath, QTextLayout, QTransform

SVG_NS = "http://www.w3.org/2000/svg"
LEGACY_TEXT_COLOR = "#FF7075"
# WebP is selected by default and accepts at most 16383 pixels per side.
MAX_WORDMARK_WIDTH = 16383
ORIGIN_HEIGHT = 600
ORIGIN_DPI = 144
ORIGIN_FONT_SIZE = 368
ORIGIN_ICON_X = 128
ORIGIN_ICON_Y = 119
ORIGIN_ICON_SIDE = 360
ORIGIN_RIGHT_MARGIN = 192
ET.register_namespace("", SVG_NS)
ET.register_namespace("xlink", "http://www.w3.org/1999/xlink")


@dataclass(frozen=True)
class WordmarkLayout:
    path: QPainterPath
    width: float
    height: float
    icon_x: int
    icon_y: float
    icon_side: int
    width_error: str = ""


@dataclass(frozen=True)
class LetteringSettings:
    enabled: bool = False
    text: str = "Cedarflake - Lab"
    family: str = "Bauhaus 93"
    style: str = "Regular"
    asset_id: str | None = None
    size: float = 100
    tracking: float = 0
    gap: float = 26.7
    color: str = LEGACY_TEXT_COLOR
    follow_logo: bool = True
    canvas_width: int | Literal["auto"] | None = "auto"

    @property
    def font_pixels(self):
        return self.size * (1000 if self.canvas_width is None else ORIGIN_FONT_SIZE) / 100

    def to_dict(self):
        return asdict(self)

    @classmethod
    def from_dict(cls, data):
        if not isinstance(data, dict):
            raise ValueError("方案中的文字设置格式无效。")
        values = cls().to_dict() | {
            key: value for key, value in data.items() if key in cls.__dataclass_fields__
        }
        for key, limit in (("text", 80), ("family", 200), ("style", 120)):
            if not isinstance(values[key], str) or len(values[key]) > limit:
                raise ValueError("文字内容或字体名称过长，请重新输入。")
        if any(character in values["text"] for character in ("\n", "\r", "\t", "\x00")):
            raise ValueError("文字标识只支持单行文字。")
        if type(values["enabled"]) is not bool:
            raise ValueError("文字开关必须为 true 或 false。")
        # Earlier wordmark presets scale a single composition to several export widths.
        if "canvas_width" not in data:
            if values["enabled"]:
                values["canvas_width"] = None
                values["gap"] = data.get("gap", 20)
            elif values["gap"] == 20:
                values["gap"] = cls.gap
        width = values["canvas_width"]
        if width not in (None, "auto") and (
            type(width) is not int or not 1 <= width <= MAX_WORDMARK_WIDTH
        ):
            raise ValueError(f"画布宽度应为 1 到 {MAX_WORDMARK_WIDTH} 之间的整数。")
        if values["asset_id"] is not None and (
            not isinstance(values["asset_id"], str) or not FONT_ID.fullmatch(values["asset_id"])
        ):
            raise ValueError("方案中的字体编号无效。")
        if not isinstance(values["color"], str) or not re.fullmatch(
            r"#[a-fA-F0-9]{6}", values["color"]
        ):
            raise ValueError("文字颜色必须是 #RRGGBB 格式。")
        if "follow_logo" not in data and "color" in data:
            values["follow_logo"] = values["color"].upper() == LEGACY_TEXT_COLOR
        if type(values["follow_logo"]) is not bool:
            raise ValueError("跟随 Logo 配色必须为 true 或 false。")
        for key, low, high in (("size", 30, 150), ("tracking", -10, 40), ("gap", 0, 100)):
            try:
                number = float(values[key])
            except (TypeError, ValueError) as error:
                raise ValueError("文字大小和间距必须为有效数字。") from error
            if not math.isfinite(number) or not low <= number <= high:
                raise ValueError("文字大小或间距超出可用范围。")
            values[key] = number
        return cls(**values)


def resolve_lettering_color(settings, linked_color, color_mode="color"):
    if color_mode in ("black", "white"):
        return "#000000" if color_mode == "black" else "#FFFFFF"
    color = linked_color if settings.follow_logo else settings.color
    if color_mode == "grayscale":
        return monochrome_palette({"text": color})["text"]
    return color.upper()


def text_path(settings, font):
    if not settings.text.strip():
        raise ValueError("输入文字后即可预览和导出文字标识。")
    layout = QTextLayout(settings.text, font)
    layout.beginLayout()
    line = layout.createLine()
    line.setLineWidth(1000000)
    layout.endLayout()
    if any(0 in run.glyphIndexes() for run in layout.glyphRuns()):
        raise ValueError("部分文字缺少字形，请选择或导入支持这些文字的字体。")
    path = QPainterPath()
    path.setFillRule(Qt.WindingFill)
    path.addText(0, 0, font, settings.text)
    if path.boundingRect().isEmpty():
        raise ValueError("这个字体没有可导出的文字轮廓，请选择其他字体。")
    return path


def layout_wordmark(settings, font):
    path = text_path(settings, font)
    bounds = path.boundingRect()
    if settings.canvas_width is not None:
        if bounds.height() > ORIGIN_HEIGHT:
            raise ValueError("文字超出 600 px 画布高度，请调小文字。")
        # Match origin.clip. Descenders in a different name must not move the entire line.
        x = ORIGIN_ICON_X + ORIGIN_ICON_SIDE + round(settings.gap * ORIGIN_ICON_SIDE / 100)
        baseline = (ORIGIN_HEIGHT + QFontMetricsF(font).capHeight()) / 2
        baseline = max(-bounds.top(), min(baseline, ORIGIN_HEIGHT - bounds.bottom()))
        path.translate(x - bounds.left(), baseline)
        minimum = math.ceil(path.boundingRect().right())
        width = (
            minimum + ORIGIN_RIGHT_MARGIN
            if settings.canvas_width == "auto"
            else settings.canvas_width
        )
        if max(minimum, width) > MAX_WORDMARK_WIDTH:
            raise ValueError(
                f"画布超过 {MAX_WORDMARK_WIDTH} px，请缩短文字、调小字号或选择等比多尺寸。"
            )
        width_error = ""
        if width < minimum:
            width_error = f"文字需要至少 {minimum} px 宽。请加宽画布或选择跟随内容。"
            width = min(minimum + ORIGIN_RIGHT_MARGIN, MAX_WORDMARK_WIDTH)
        return WordmarkLayout(
            path, width, ORIGIN_HEIGHT, ORIGIN_ICON_X, ORIGIN_ICON_Y, ORIGIN_ICON_SIDE, width_error
        )

    height = max(1400, bounds.height() + 400)
    transform = QTransform.fromTranslate(
        1200 + settings.gap * 10 - bounds.left(), height / 2 - bounds.center().y()
    )
    path = transform.map(path)
    width = path.boundingRect().right() + 200
    return WordmarkLayout(path, width, height, 200, (height - 1000) / 2, 1000)


def path_data(path):
    commands = []
    index = 0
    while index < path.elementCount():
        element = path.elementAt(index)
        if element.isMoveTo():
            commands.append(f"M{element.x:.4f} {element.y:.4f}")
        elif element.isLineTo():
            commands.append(f"L{element.x:.4f} {element.y:.4f}")
        elif element.isCurveTo():
            control = path.elementAt(index + 1)
            end = path.elementAt(index + 2)
            commands.append(
                f"C{element.x:.4f} {element.y:.4f} {control.x:.4f} {control.y:.4f} {end.x:.4f} {end.y:.4f}"
            )
            index += 2
        index += 1
    return " ".join(commands)


def compose_lettering(icon_svg, settings, layout, width, color, opacity):
    design_width, design_height = layout.width, layout.height
    height = max(1, round(width * design_height / design_width))
    root = ET.Element(
        f"{{{SVG_NS}}}svg",
        width=str(width),
        height=str(height),
        viewBox=f"0 0 {design_width:.4f} {design_height:.4f}",
    )
    ET.SubElement(root, f"{{{SVG_NS}}}title").text = settings.text
    icon = ET.fromstring(icon_svg)
    left, top, icon_width, icon_height = (float(value) for value in icon.attrib["viewBox"].split())
    group = ET.SubElement(
        root,
        f"{{{SVG_NS}}}g",
        id="logo",
        transform=(
            f"translate({layout.icon_x} {layout.icon_y:.4f}) "
            f"scale({layout.icon_side / icon_width:.8f} {layout.icon_side / icon_height:.8f}) "
            f"translate({-left:.4f} {-top:.4f})"
        ),
    )
    # Qt SVG does not reliably render nested SVG viewports; transform their contents instead.
    group.extend(icon)
    ET.SubElement(
        root,
        f"{{{SVG_NS}}}path",
        id="wordmark",
        d=path_data(layout.path),
        fill=color,
        opacity=f"{opacity:.4f}",
        attrib={"fill-rule": "nonzero"},
    )
    return ET.tostring(root, encoding="unicode"), (int(width), height)
